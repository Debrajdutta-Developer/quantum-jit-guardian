import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLiveLedger } from "@/hooks/useVaultLive";
import { supabase } from "@/integrations/supabase/client";

// ───────────────────────────────────────────────────────────────────────
// SENTINEL STATE — enterprise-hardened shared bus
// Integrates live Supabase data with synthetic "look-ahead" behavior for 
// cinematic observability.
// ───────────────────────────────────────────────────────────────────────

export type AccessStatus = "ALLOW" | "DENY" | "REVOKE" | "KILLED";
export type LedgerStatus = "OK" | "DENY" | "REVOKE" | "KILLED";

export type AccessRequest = {
  id: string;
  ts: number;
  actor: string;
  resource: string;
  method: string;
  origin: string;
  status: AccessStatus;
  latencyMs: number;
};

export type LedgerEntry = {
  seq: number;
  ts: number;
  actor: string;
  action: string;
  status: LedgerStatus;
  hash: string;
  prev: string;
  block: number;
  isReal?: boolean;
};

export type DriftEvent = {
  id: string;
  ts: number;
  from: string;
  to: string;
  severity: "low" | "med" | "high";
  resolved: boolean;
};

export type BaselinePoint = { t: number; v: number };
export type Operator = {
  id: string;
  alias: string;
  baseline: BaselinePoint[]; // last 60 ticks of behavior score
  killed: boolean;
};

type Ctx = {
  access: AccessRequest[];
  ledger: LedgerEntry[];
  drifts: DriftEvent[];
  operators: Operator[];
  globalKilled: boolean;
  killCount: number;
  // actions
  triggerKillSwitch: (reason?: string) => void;
  resetKillSwitch: () => void;
  triggerDrift: (sev?: DriftEvent["severity"]) => void;
  killOperator: (id: string) => void;
  restoreOperator: (id: string) => void;
};

const SentinelCtx = createContext<Ctx | null>(null);

const ACTORS = ["op.k.malik", "op.r.chen", "op.n.alvarez", "op.j.park", "svc.api-gw", "svc.payments", "svc.ml-trainer", "svc.kafka"];
const RESOURCES = ["/v1/secrets/db", "/v1/keys/rotate", "/v1/svid/issue", "/mesh/peers", "/audit/seal", "/payments/charge", "/models/weights"];
const METHODS = ["GET", "POST", "PUT", "DELETE"];
const ORIGINS = ["eu-central-1", "us-east-1", "ap-south-1"];
const ACTIONS = ["ATTEST", "RENEW_SVID", "ROTATE_KEY", "CROSS_BOUNDARY", "SIGN_PAYLOAD", "REQUEST_SECRET", "EGRESS_PROXY"];
const NODES = ["api-gw", "auth-svc", "payments", "ml-trainer", "kafka", "vault-core", "egress"];

const hex = (n: number) =>
  Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export const SentinelProvider = ({ children }: { children: ReactNode }) => {
  const [access, setAccess] = useState<AccessRequest[]>([]);
  const [syntheticLedger, setSyntheticLedger] = useState<LedgerEntry[]>([]);
  const { rows: liveLedgerRows } = useLiveLedger(30);

  const [drifts, setDrifts] = useState<DriftEvent[]>([]);
  const [operators, setOperators] = useState<Operator[]>(() =>
    ACTORS.filter((a) => a.startsWith("op.")).map((a, i) => ({
      id: `op_${i}`,
      alias: a,
      baseline: Array.from({ length: 60 }, (_, k) => ({
        t: Date.now() - (60 - k) * 1000,
        v: 0.85 + Math.random() * 0.12,
      })),
      killed: false,
    })),
  );
  const [globalKilled, setGlobalKilled] = useState(false);
  const [killCount, setKillCount] = useState(0);

  const seqRef = useRef(298_440_000);
  const blockRef = useRef(48_201);
  const lastHashRef = useRef(`0x${hex(16)}`);

  // Merge live and synthetic ledger data
  const ledger = useMemo(() => {
    const live = liveLedgerRows.map(row => ({
      seq: row.seq,
      ts: new Date(row.ts).getTime(),
      actor: row.actor,
      action: row.action,
      status: row.status as LedgerStatus,
      hash: row.hash.substring(0, 18),
      prev: row.prev_hash.substring(0, 18),
      block: Math.floor(row.seq / 6),
      isReal: true
    }));
    
    // Interleave and sort by TS descending
    const combined = [...live, ...syntheticLedger].sort((a, b) => b.ts - a.ts);
    return combined.slice(0, 60);
  }, [liveLedgerRows, syntheticLedger]);

  // ── synthetic stream ────────────────────────────────────────────────
  useEffect(() => {
    const tick = () => {
      const killSpike = globalKilled;
      const actor = pick(ACTORS);
      const resource = pick(RESOURCES);
      const method = pick(METHODS);
      const origin = pick(ORIGINS);
      const roll = Math.random();
      let status: AccessStatus =
        killSpike ? (roll < 0.7 ? "KILLED" : "REVOKE")
        : roll < 0.82 ? "ALLOW"
        : roll < 0.93 ? "DENY"
        : "REVOKE";
      const req: AccessRequest = {
        id: `req_${hex(8)}`,
        ts: Date.now(),
        actor, resource, method, origin, status,
        latencyMs: Math.floor(2 + Math.random() * 38),
      };
      setAccess((p) => [req, ...p].slice(0, 80));

      const ledgerStatus: LedgerStatus = status === "ALLOW" ? "OK" : status;
      const prev = lastHashRef.current;
      const h = `0x${hex(16)}`;
      lastHashRef.current = h;
      seqRef.current += 1;
      if (seqRef.current % 6 === 0) blockRef.current += 1;
      const entry: LedgerEntry = {
        seq: seqRef.current,
        ts: req.ts,
        actor,
        action: pick(ACTIONS),
        status: ledgerStatus,
        hash: h,
        prev,
        block: blockRef.current,
      };
      setSyntheticLedger((p) => [entry, ...p].slice(0, 60));
    };

    tick();
    const i = setInterval(tick, 2000);
    return () => clearInterval(i);
  }, [globalKilled]);

  // ── operator baseline drift ─────────────────────────────────────────
  useEffect(() => {
    const i = setInterval(() => {
      setOperators((prev) =>
        prev.map((o) => {
          if (o.killed) return o;
          const last = o.baseline[o.baseline.length - 1]?.v ?? 0.9;
          const drift = (Math.random() - 0.5) * (globalKilled ? 0.2 : 0.06);
          const v = Math.max(0.2, Math.min(0.999, last + drift));
          const next = [...o.baseline.slice(-59), { t: Date.now(), v }];
          return { ...o, baseline: next };
        }),
      );
    }, 1000);
    return () => clearInterval(i);
  }, [globalKilled]);

  // ── auto-resolve drift events ───────────────────────────────────────
  useEffect(() => {
    if (drifts.some((d) => !d.resolved)) {
      const t = setTimeout(() => {
        setDrifts((p) => p.map((d) => ({ ...d, resolved: true })));
      }, 6000);
      return () => clearTimeout(t);
    }
  }, [drifts]);

  const triggerKillSwitch = useCallback(async (reason?: string) => {
    // 1. Instantly update UI for the cinematic effect (HUD changes instantly)
    setGlobalKilled(true);
    setKillCount((c) => c + 1);
    setOperators((prev) => prev.map((o) => ({ ...o, killed: true })));

    // 2. Fire the real enterprise backend edge function
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      if (token) {
        // We do not await this heavily to avoid blocking the UI thread
        supabase.functions.invoke('global-kill-switch', {
          body: { reason: reason ?? "SOC Terminal Manual Override" },
        }).then(({ error }) => {
          if (error) {
            console.warn("Backend Kill Switch Authorization Failed:", error);
            // In a real system, you might show a toast here if they lack admin clearance
          } else {
            console.log("Enterprise Backend: Global Kill Switch Engaged. All identities revoked.");
          }
        });
      }
    } catch (e) {
      console.error("Failed to communicate with Kill Switch broker", e);
    }
  }, []);

  const resetKillSwitch = useCallback(() => {
    setGlobalKilled(false);
    setOperators((prev) =>
      prev.map((o) => ({
        ...o,
        killed: false,
        baseline: Array.from({ length: 60 }, (_, k) => ({
          t: Date.now() - (60 - k) * 1000,
          v: 0.85 + Math.random() * 0.12,
        })),
      })),
    );
  }, []);

  const triggerDrift = useCallback((sev: DriftEvent["severity"] = "med") => {
    const a = pick(NODES);
    let b = pick(NODES);
    while (b === a) b = pick(NODES);
    setDrifts((p) => [
      { id: `dr_${hex(6)}`, ts: Date.now(), from: a, to: b, severity: sev, resolved: false },
      ...p,
    ].slice(0, 40));
  }, []);

  // periodically auto-spawn small drifts
  useEffect(() => {
    const i = setInterval(() => {
      if (Math.random() < (globalKilled ? 0.6 : 0.18)) {
        triggerDrift(Math.random() < 0.2 ? "high" : Math.random() < 0.5 ? "med" : "low");
      }
    }, 3500);
    return () => clearInterval(i);
  }, [globalKilled, triggerDrift]);

  const killOperator = useCallback((id: string) => {
    setOperators((p) => p.map((o) => (o.id === id ? { ...o, killed: true } : o)));
    setKillCount((c) => c + 1);
  }, []);

  const restoreOperator = useCallback((id: string) => {
    setOperators((p) =>
      p.map((o) =>
        o.id === id
          ? {
              ...o,
              killed: false,
              baseline: Array.from({ length: 60 }, (_, k) => ({
                t: Date.now() - (60 - k) * 1000,
                v: 0.85 + Math.random() * 0.12,
              })),
            }
          : o,
      ),
    );
  }, []);

  const value = useMemo<Ctx>(
    () => ({ access, ledger, drifts, operators, globalKilled, killCount,
             triggerKillSwitch, resetKillSwitch, triggerDrift, killOperator, restoreOperator }),
    [access, ledger, drifts, operators, globalKilled, killCount,
     triggerKillSwitch, resetKillSwitch, triggerDrift, killOperator, restoreOperator],
  );

  return <SentinelCtx.Provider value={value}>{children}</SentinelCtx.Provider>;
};

export const useSentinel = () => {
  const v = useContext(SentinelCtx);
  if (!v) throw new Error("useSentinel must be used inside <SentinelProvider>");
  return v;
};
