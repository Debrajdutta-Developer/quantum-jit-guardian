import { useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useLiveLedger, type LiveLedgerRow } from "@/hooks/useVaultLive";
import { ShieldCheck, Database } from "lucide-react";

const fmtTs = (t: string) => new Date(t).toISOString().slice(11, 19) + "Z";

const PQCLedgerViewer = () => {
  const { rows: ledger, loading, error } = useLiveLedger(60);
  const [selectedSeq, setSelectedSeq] = useState<number | null>(null);
  const active = ledger.find((l) => l.seq === selectedSeq) ?? ledger[0];

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.02" title="PQC_LEDGER_VIEWER" subtitle="ML-DSA-65 signed audit chain · live Postgres replication." />
      {error && (
        <div className="mb-3 border border-warning/60 bg-warning/10 p-2.5 font-mono text-[11px] text-warning">
          ⚠ {error}
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">RECENT_ENTRIES</div>
          <div className="border border-border bg-background/40 max-h-[360px] overflow-auto divide-y divide-border/40">
            <div className="min-w-[560px]">
              {loading && <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center">// loading…</div>}
              {!loading && ledger.length === 0 && (
                <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center flex flex-col items-center gap-2">
                  <Database className="h-4 w-4 text-primary" />
                  <span>// genesis — no entries yet</span>
                </div>
              )}
              {ledger.map((e: LiveLedgerRow) => {
                const isActive = active?.seq === e.seq;
                return (
                  <button key={e.seq} onClick={() => setSelectedSeq(e.seq)}
                    className={`w-full grid grid-cols-12 gap-2 px-3 py-2 font-mono text-[11px] text-left transition-colors ${isActive ? "bg-primary/10" : "hover:bg-primary/5"}`}>
                    <span className="col-span-2 text-muted-foreground">#{String(e.seq).slice(-5)}</span>
                    <span className="col-span-2 text-foreground">{fmtTs(e.ts)}</span>
                    <span className="col-span-3 text-primary-glow truncate">{e.actor}</span>
                    <span className="col-span-2 text-foreground truncate">{e.action}</span>
                    <span className={`col-span-1 ${e.status === "OK" ? "text-success" : e.status === "DENY" ? "text-warning" : "text-destructive"}`}>{e.status}</span>
                    <span className="col-span-2 text-muted-foreground truncate">{e.hash.slice(0, 8)}…</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">INSPECTOR</div>
          {active ? (
            <div className="border border-primary/40 bg-background/40 p-4 space-y-2.5 font-mono text-xs">
              <div className="flex items-center gap-2 text-primary text-glow">
                <ShieldCheck className="h-4 w-4" /> {active.pqc_algorithm} · CHAIN_LINKED
              </div>
              <Field k="seq" v={`#${active.seq}`} />
              <Field k="ts" v={fmtTs(active.ts)} />
              <Field k="actor" v={active.actor} accent />
              <Field k="action" v={active.action} />
              <Field k="status" v={active.status} status={active.status} />
              {active.ai_narrative && (
                <div>
                  <div className="text-muted-foreground">ai_narrative</div>
                  <div className="text-foreground italic">{active.ai_narrative}</div>
                </div>
              )}
              <div>
                <div className="text-muted-foreground">hash (SHA-256)</div>
                <div className="text-foreground break-all">{active.hash}</div>
              </div>
              <div>
                <div className="text-muted-foreground">prev_hash</div>
                <div className="text-muted-foreground break-all">{active.prev_hash}</div>
              </div>
              {active.pqc_signature && (
                <div>
                  <div className="text-muted-foreground">sig ({active.pqc_algorithm})</div>
                  <div className="text-primary-glow break-all">{active.pqc_signature.slice(0, 96)}…</div>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-border bg-background/40 p-4 font-mono text-xs text-muted-foreground">
              // awaiting first sealed entry
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const Field = ({ k, v, accent, status }: { k: string; v: string; accent?: boolean; status?: string }) => (
  <div className="flex justify-between gap-3 border-b border-border/50 pb-1.5">
    <span className="text-muted-foreground">{k}</span>
    <span className={
      status === "OK" ? "text-success" :
      status === "DENY" ? "text-warning" :
      status === "REVOKE" || status === "KILLED" || status === "ERROR" ? "text-destructive" :
      accent ? "text-primary-glow" : "text-foreground"
    }>{v}</span>
  </div>
);

export default PQCLedgerViewer;
