import { ModuleHeader } from "./HotTokenForge";
import { useLiveSvids, useLiveRequests } from "@/hooks/useVaultLive";
import { KeyRound, Mailbox, ShieldOff, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "react-router-dom";

const fmtTs = (t: string) => new Date(t).toISOString().slice(0, 19).replace("T", " ");

export const LiveSvidPanel = () => {
  const { rows, loading, error } = useLiveSvids(40);
  const { user } = useAuth();
  const now = Date.now();

  return (
    <section className="bg-surface/60 p-6 lg:col-span-1">
      <ModuleHeader code="I.05" title="SVID_FLEET" subtitle="Live JWT-SVIDs · svid_tokens · RS256 issued by edge function." />
      {error && (
        <div className="mb-3 border border-warning/60 bg-warning/10 p-2 font-mono text-[10px] text-warning">⚠ {error}</div>
      )}
      {!user && (
        <div className="border border-border bg-background/40 p-4 font-mono text-xs text-muted-foreground">
          // <Link to="/auth" className="text-primary underline">sign in</Link> to view your issued SVIDs · admins see the full fleet
        </div>
      )}
      {user && (
        <div className="border border-border bg-background/40 max-h-[320px] overflow-auto divide-y divide-border/40">
          {loading && <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center">// loading…</div>}
          {!loading && rows.length === 0 && (
            <div className="px-3 py-8 font-mono text-xs text-muted-foreground text-center flex flex-col items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <span>// no tokens issued yet — admins can mint one in /admin</span>
            </div>
          )}
          {rows.map((r) => {
            const expired = new Date(r.expires_at).getTime() < now;
            const dead = r.revoked || expired;
            return (
              <div key={r.id} className="px-3 py-2.5 font-mono text-[11px] hover:bg-primary/5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-primary-glow truncate">
                    {dead ? <ShieldOff className="h-3 w-3 text-destructive shrink-0" /> : <ShieldCheck className="h-3 w-3 text-success shrink-0" />}
                    <span className="truncate">{r.spiffe_id}</span>
                  </span>
                  <span className={`text-[10px] tracking-widest shrink-0 ${dead ? "text-destructive" : "text-success"}`}>
                    {r.revoked ? "REVOKED" : expired ? "EXPIRED" : r.tier.toUpperCase()}
                  </span>
                </div>
                <div className="text-muted-foreground mt-0.5 flex justify-between">
                  <span>aud: {r.audience}</span>
                  <span>exp {fmtTs(r.expires_at)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const LiveRequestsPanel = () => {
  const { rows, loading, error } = useLiveRequests(20);
  const { user, isAdmin } = useAuth();

  return (
    <section className="bg-surface/60 p-6 lg:col-span-1">
      <ModuleHeader code="I.06" title="CLEARANCE_QUEUE" subtitle="Live clearance_requests · tenant onboarding pipeline." />
      {error && (
        <div className="mb-3 border border-warning/60 bg-warning/10 p-2 font-mono text-[10px] text-warning">⚠ {error}</div>
      )}
      {!user && (
        <div className="border border-border bg-background/40 p-4 font-mono text-xs text-muted-foreground">
          // <Link to="/auth" className="text-primary underline">sign in</Link> to track your submissions
        </div>
      )}
      {user && (
        <div className="border border-border bg-background/40 max-h-[320px] overflow-auto divide-y divide-border/40">
          {loading && <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center">// loading…</div>}
          {!loading && rows.length === 0 && (
            <div className="px-3 py-8 font-mono text-xs text-muted-foreground text-center flex flex-col items-center gap-2">
              <Mailbox className="h-4 w-4 text-primary" />
              <span>// queue empty {isAdmin ? "— no pending tenant requests" : "— your submissions appear here"}</span>
            </div>
          )}
          {rows.map((r) => (
            <div key={r.id} className="px-3 py-2.5 font-mono text-[11px] hover:bg-primary/5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-primary-glow truncate">{r.name} · {r.organization ?? "—"}</span>
                <span className={`text-[10px] tracking-widest shrink-0 ${
                  r.status === "approved" ? "text-success" :
                  r.status === "denied" ? "text-destructive" :
                  r.status === "in_review" ? "text-warning" : "text-muted-foreground"
                }`}>{r.status.toUpperCase()}</span>
              </div>
              <div className="text-muted-foreground mt-0.5 flex justify-between gap-2">
                <span className="truncate">{r.kind}{r.tier ? ` · ${r.tier}` : ""}</span>
                <span>{fmtTs(r.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
