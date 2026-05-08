import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import HackerBackdrop from "@/components/sentinel/HackerBackdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, CheckCircle2, XCircle, Loader2, PlayCircle } from "lucide-react";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

type StepStatus = "pending" | "running" | "ok" | "fail";
type Step = {
  key: string;
  label: string;
  status: StepStatus;
  detail?: string;
  data?: unknown;
  ms?: number;
};

const initialSteps: Step[] = [
  { key: "auth", label: "Verify authenticated session", status: "pending" },
  { key: "admin", label: "Verify admin clearance", status: "pending" },
  { key: "issue", label: "Request SVID via issue-svid edge function", status: "pending" },
  { key: "verify-jwt", label: "Decode + sanity-check JWT structure", status: "pending" },
  { key: "verify-row", label: "Verify SVID row persisted in svid_tokens", status: "pending" },
  { key: "ledger", label: "Sign ledger entry via sign-ledger-entry", status: "pending" },
  { key: "verify-ledger", label: "Verify ledger entry persisted with PQC signature", status: "pending" },
  { key: "pqc-verify", label: "Re-verify PQC signature client-side (ML-DSA-65)", status: "pending" },
  { key: "chain", label: "Verify hash chain integrity (prev_hash linkage)", status: "pending" },
];

const StatusIcon = ({ s }: { s: StepStatus }) => {
  if (s === "ok") return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
  if (s === "fail") return <XCircle className="h-4 w-4 text-red-400" />;
  if (s === "running") return <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />;
  return <span className="h-4 w-4 inline-block rounded-full border border-white/20" />;
};

const decodeJwt = (jwt: string) => {
  const parts = jwt.split(".");
  if (parts.length !== 3) throw new Error("JWT must have 3 parts");
  const pad = (s: string) => s + "=".repeat((4 - (s.length % 4)) % 4);
  const b64 = (s: string) => atob(pad(s.replace(/-/g, "+").replace(/_/g, "/")));
  return {
    header: JSON.parse(b64(parts[0])),
    payload: JSON.parse(b64(parts[1])),
    sigLen: parts[2].length,
  };
};

const E2ETest = () => {
  const { session, user, isAdmin, loading } = useAuth();
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [running, setRunning] = useState(false);
  const [tier, setTier] = useState<"alpha" | "sigma" | "omega">("alpha");
  const [targetUserId, setTargetUserId] = useState<string>("");
  const [overall, setOverall] = useState<"idle" | "ok" | "fail">("idle");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!session) return <Navigate to="/auth" replace />;

  const update = (key: string, patch: Partial<Step>) =>
    setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  const runStep = async <T,>(key: string, fn: () => Promise<T>): Promise<T> => {
    update(key, { status: "running", detail: undefined });
    const t0 = performance.now();
    try {
      const out = await fn();
      update(key, { status: "ok", ms: Math.round(performance.now() - t0), data: out });
      return out;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      update(key, { status: "fail", detail: msg, ms: Math.round(performance.now() - t0) });
      throw e;
    }
  };

  const run = async () => {
    setRunning(true);
    setOverall("idle");
    setSteps(initialSteps.map((s) => ({ ...s, status: "pending", detail: undefined, data: undefined, ms: undefined })));

    try {
      await runStep("auth", async () => {
        if (!session?.access_token) throw new Error("No active session");
        return { user_id: user?.id, email: user?.email };
      });

      await runStep("admin", async () => {
        if (!isAdmin) throw new Error("Caller is not admin — issue-svid will reject");
        return { isAdmin: true };
      });

      const target = (targetUserId.trim() || user?.id) as string;

      const issued = await runStep("issue", async () => {
        const { data, error } = await supabase.functions.invoke("issue-svid", {
          body: { target_user_id: target, tier, audience: "vault.e2e", workload: "e2e-test" },
        });
        if (error) throw new Error(error.message);
        if (!data?.jwt || !data?.token) throw new Error("Edge function returned no JWT");
        return data as { jwt: string; token: { id: string; spiffe_id: string; expires_at: string }; spiffe_id: string };
      });

      await runStep("verify-jwt", async () => {
        const d = decodeJwt(issued.jwt);
        if (d.header.alg !== "RS256") throw new Error(`Expected RS256, got ${d.header.alg}`);
        if (!d.payload.sub?.startsWith("spiffe://")) throw new Error("Subject is not a SPIFFE ID");
        if (d.payload.aud !== "vault.e2e") throw new Error(`Audience mismatch: ${d.payload.aud}`);
        if (d.payload.exp * 1000 < Date.now()) throw new Error("Token already expired");
        return { alg: d.header.alg, kid: d.header.kid, sub: d.payload.sub, exp: d.payload.exp, sigLen: d.sigLen };
      });

      await runStep("verify-row", async () => {
        const { data, error } = await supabase
          .from("svid_tokens")
          .select("id,spiffe_id,tier,audience,expires_at,revoked")
          .eq("id", issued.token.id)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (!data) throw new Error("SVID row not found in svid_tokens");
        if (data.revoked) throw new Error("SVID row is unexpectedly revoked");
        return data;
      });

      const ledgerResp = await runStep("ledger", async () => {
        const action = `E2E_TEST_${Date.now()}`;
        const { data, error } = await supabase.functions.invoke("sign-ledger-entry", {
          body: {
            actor: `e2e:${user?.email ?? user?.id}`,
            action,
            status: "OK",
            payload: { svid_id: issued.token.id, spiffe_id: issued.spiffe_id, tier, harness: "E2ETest" },
          },
        });
        if (error) throw new Error(error.message);
        if (!data?.entry) throw new Error("No ledger entry returned");
        return { action, entry: data.entry as { seq: number; hash: string; prev_hash: string; pqc_algorithm: string; pqc_signature: string } };
      });

      await runStep("verify-ledger", async () => {
        const { data, error } = await supabase
          .from("ledger_entries")
          .select("seq,action,status,hash,prev_hash,pqc_algorithm,pqc_signature,pqc_public_key,ai_narrative")
          .eq("seq", ledgerResp.entry.seq)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (!data) throw new Error("Ledger row not found");
        if (data.action !== ledgerResp.action) throw new Error("Action mismatch on persisted row");
        if (data.pqc_algorithm !== "ML-DSA-65") throw new Error(`Unexpected PQC alg: ${data.pqc_algorithm}`);
        if (!data.pqc_signature || data.pqc_signature.length < 32) throw new Error("Missing/short PQC signature");
        if (!/^[0-9a-f]{64}$/.test(data.hash)) throw new Error("Hash is not a 64-char hex SHA-256");
        return { seq: data.seq, sigBytes: Math.floor(data.pqc_signature.length * 0.75), narrative: data.ai_narrative };
      });

      await runStep("pqc-verify", async () => {
        const { data, error } = await supabase
          .from("ledger_entries")
          .select("ts,actor,action,status,payload,prev_hash,pqc_signature,pqc_public_key,pqc_algorithm")
          .eq("seq", ledgerResp.entry.seq)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (!data) throw new Error("Ledger row not found for PQC verification");
        if (!data.pqc_public_key) throw new Error("Row has no pqc_public_key — cannot verify");
        if (data.pqc_algorithm !== "ML-DSA-65") throw new Error(`Unsupported alg ${data.pqc_algorithm}`);

        // Reconstruct the exact canonical message signed by the edge function:
        // JSON.stringify({ ts, actor, action, status, payload, prev: prevHash })
        const canonical = JSON.stringify({
          ts: data.ts,
          actor: data.actor,
          action: data.action,
          status: data.status,
          payload: data.payload,
          prev: data.prev_hash,
        });
        const msg = new TextEncoder().encode(canonical);

        const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
        const pk = fromB64(data.pqc_public_key);
        const sig = fromB64(data.pqc_signature);

        const ok = ml_dsa65.verify(pk, msg, sig);
        if (!ok) throw new Error("ML-DSA-65 signature verification FAILED on client");

        // Negative control: tamper one byte and ensure verification flips to false
        const tampered = new Uint8Array(msg);
        tampered[0] ^= 0x01;
        const tamperedOk = ml_dsa65.verify(pk, tampered, sig);
        if (tamperedOk) throw new Error("Verifier accepted tampered message — broken oracle");

        return {
          algorithm: data.pqc_algorithm,
          msg_bytes: msg.length,
          pk_bytes: pk.length,
          sig_bytes: sig.length,
          verified: true,
          tamper_rejected: !tamperedOk,
        };
      });

      await runStep("chain", async () => {
        const { data, error } = await supabase
          .from("ledger_entries")
          .select("seq,hash,prev_hash")
          .lte("seq", ledgerResp.entry.seq)
          .order("seq", { ascending: false })
          .limit(2);
        if (error) throw new Error(error.message);
        if (!data || data.length < 1) throw new Error("Could not load chain neighbours");
        const current = data.find((d) => d.seq === ledgerResp.entry.seq);
        const prior = data.find((d) => d.seq === ledgerResp.entry.seq - 1);
        if (!current) throw new Error("Current entry missing from chain query");
        if (prior && current.prev_hash !== prior.hash) {
          throw new Error(`Hash chain broken: prev_hash(${current.prev_hash.slice(0, 8)}…) ≠ prior.hash(${prior.hash.slice(0, 8)}…)`);
        }
        return { current_seq: current.seq, prior_seq: prior?.seq ?? null, linked: !!prior };
      });

      setOverall("ok");
    } catch {
      setOverall("fail");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-black text-white overflow-hidden">
      <HackerBackdrop />
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-xs text-white/60 hover:text-white">
            <ArrowLeft className="h-3 w-3" /> Back to Vault
          </Link>
          <div className="text-[10px] tracking-[0.3em] text-white/40">E.2.E / SVID → LEDGER</div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur p-6">
          <h1 className="text-2xl font-semibold tracking-tight">End-to-End Trust Pipeline Test</h1>
          <p className="text-sm text-white/60 mt-1">
            Issues a real RS256 JWT-SVID, then signs a PQC ledger entry referencing it, and verifies every link in the chain.
          </p>

          {!isAdmin && (
            <div className="mt-4 rounded border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              Your account is not admin. The <code>issue-svid</code> step will be denied. Promote your user via the Admin page first.
            </div>
          )}

          <div className="mt-5 grid sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="text-[10px] tracking-widest text-white/50 uppercase">Target user id (defaults to self)</label>
              <Input
                value={targetUserId}
                placeholder={user?.id ?? ""}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="mt-1 bg-black/40 border-white/10"
              />
            </div>
            <div>
              <label className="text-[10px] tracking-widest text-white/50 uppercase">Tier</label>
              <Select value={tier} onValueChange={(v) => setTier(v as typeof tier)}>
                <SelectTrigger className="mt-1 bg-black/40 border-white/10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="alpha">alpha (15m)</SelectItem>
                  <SelectItem value="sigma">sigma (30m)</SelectItem>
                  <SelectItem value="omega">omega (60m)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <Button onClick={run} disabled={running} className="bg-cyan-500/90 hover:bg-cyan-400 text-black">
              {running ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <PlayCircle className="h-4 w-4 mr-2" />}
              {running ? "Running pipeline…" : "Run end-to-end test"}
            </Button>
            {overall === "ok" && <span className="text-emerald-400 text-sm inline-flex items-center gap-1"><CheckCircle2 className="h-4 w-4" /> All checks passed</span>}
            {overall === "fail" && <span className="text-red-400 text-sm inline-flex items-center gap-1"><XCircle className="h-4 w-4" /> Pipeline failed — see step detail</span>}
          </div>
        </div>

        <ol className="mt-6 space-y-2">
          {steps.map((s, i) => (
            <li key={s.key} className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-center gap-3">
                <StatusIcon s={s.status} />
                <span className="text-xs text-white/40 w-6">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-sm flex-1">{s.label}</span>
                {s.ms !== undefined && <span className="text-[10px] text-white/40">{s.ms}ms</span>}
              </div>
              {s.detail && (
                <pre className="mt-2 ml-9 text-xs text-red-300 whitespace-pre-wrap break-all">{s.detail}</pre>
              )}
              {s.status === "ok" && s.data !== undefined && (
                <pre className="mt-2 ml-9 text-[11px] text-emerald-200/80 whitespace-pre-wrap break-all max-h-40 overflow-auto">
                  {JSON.stringify(s.data, null, 2)}
                </pre>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

export default E2ETest;
