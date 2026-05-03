import { useLiveLedger } from "@/hooks/useVaultLive";
import { Database } from "lucide-react";

const fmtTs = (t: string) => new Date(t).toISOString().slice(11, 23) + "Z";

const Ledger = () => {
  const { rows: entries, loading, error } = useLiveLedger(12);

  return (
    <section id="ledger" className="relative py-24 border-t border-border/60 bg-surface/30">
      <div className="container">
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-3">// 04 — POST_QUANTUM_LEDGER</div>
            <h2 className="font-display text-4xl md:text-5xl font-light tracking-tight">
              The <span className="text-primary text-glow">immutable</span> witness.
            </h2>
          </div>
          <p className="max-w-sm font-mono text-xs text-muted-foreground">
            Live append-only feed from <code className="text-primary">ledger_entries</code>. Every row is ML-DSA-65 signed and hash-chained to its predecessor.
          </p>
        </div>

        {error && (
          <div className="mb-4 border border-warning/60 bg-warning/10 p-3 font-mono text-xs text-warning">
            ⚠ {error}
          </div>
        )}
        <div className="panel corner-frame overflow-hidden">
          <span className="corner-tl" /><span className="corner-br" />
          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <div className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-border/60 font-mono text-[10px] tracking-widest text-muted-foreground bg-background/40">
                <div className="col-span-1">SEQ</div>
                <div className="col-span-2">TIMESTAMP</div>
                <div className="col-span-3">PRINCIPAL</div>
                <div className="col-span-2">ACTION</div>
                <div className="col-span-1">STATE</div>
                <div className="col-span-3">CHAIN_HASH</div>
              </div>
              <div className="divide-y divide-border/40 max-h-[480px] overflow-hidden">
                {loading && <div className="px-4 py-8 font-mono text-xs text-muted-foreground text-center">// connecting to ledger…</div>}
                {!loading && entries.length === 0 && (
                  <div className="px-4 py-10 font-mono text-xs text-muted-foreground text-center flex flex-col items-center gap-3">
                    <Database className="h-5 w-5 text-primary" />
                    <span>// genesis block — no audit entries committed yet.<br/>Submit a clearance request or issue an SVID to seal the first block.</span>
                  </div>
                )}
                {entries.map((e, i) => (
                  <div key={e.seq}
                    className="grid grid-cols-12 gap-2 px-4 py-2.5 font-mono text-xs items-center hover:bg-primary/5 transition-colors"
                    style={{ opacity: i === 0 ? 1 : Math.max(0.45, 1 - i * 0.06) }}>
                    <div className="col-span-1 text-muted-foreground">#{String(e.seq).slice(-6)}</div>
                    <div className="col-span-2 text-foreground">{fmtTs(e.ts)}</div>
                    <div className="col-span-3 text-primary-glow truncate">{e.actor}</div>
                    <div className="col-span-2 text-foreground">{e.action}</div>
                    <div className="col-span-1">
                      <span className={
                        e.status === "OK" ? "text-success" :
                        e.status === "DENY" ? "text-warning" : "text-destructive"
                      }>{e.status}</span>
                    </div>
                    <div className="col-span-3 text-muted-foreground truncate">{e.hash.slice(0, 18)}…</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Ledger;
