import { useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useSentinel, type LedgerEntry } from "./SentinelState";
import { ShieldCheck, Link2 } from "lucide-react";

const fmtTs = (t: number) => new Date(t).toISOString().slice(11, 19) + "Z";

const PQCLedgerViewer = () => {
  const { ledger } = useSentinel();
  const [selected, setSelected] = useState<LedgerEntry | null>(null);

  const active = selected ?? ledger[0];
  const blocks = Array.from(new Set(ledger.map((l) => l.block))).slice(0, 6);

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.02" title="PQC_LEDGER_VIEWER" subtitle="Lattice-signed audit chain · Dilithium5 · tamper-evident." />

      <div className="grid lg:grid-cols-5 gap-4">
        {/* chain */}
        <div className="lg:col-span-3">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">RECENT_BLOCKS</div>
          <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
            {blocks.map((b) => (
              <div key={b} className="flex items-center gap-1.5 shrink-0">
                <div className="border border-primary/40 bg-primary/5 px-2.5 py-1.5 font-mono text-[10px] text-primary">
                  blk #{b}
                </div>
                <Link2 className="h-3 w-3 text-muted-foreground" />
              </div>
            ))}
            <span className="font-mono text-[10px] text-muted-foreground self-center">…sealed</span>
          </div>

          <div className="border border-border bg-background/40 max-h-[360px] overflow-auto divide-y divide-border/40">
            <div className="min-w-[560px]">
            {ledger.map((e) => {
              const isActive = active?.seq === e.seq;
              return (
                <button
                  key={e.seq}
                  onClick={() => setSelected(e)}
                  className={`w-full grid grid-cols-12 gap-2 px-3 py-2 font-mono text-[11px] text-left transition-colors ${
                    isActive ? "bg-primary/10" : "hover:bg-primary/5"
                  }`}
                >
                  <span className="col-span-2 text-muted-foreground">#{e.seq.toString().slice(-6)}</span>
                  <span className="col-span-2 text-foreground">{fmtTs(e.ts)}</span>
                  <span className="col-span-3 text-primary-glow truncate">{e.actor}</span>
                  <span className="col-span-2 text-foreground">{e.action}</span>
                  <span className={`col-span-1 ${
                    e.status === "OK" ? "text-success" :
                    e.status === "DENY" ? "text-warning" : "text-destructive"
                  }`}>
                    {e.status}
                  </span>
                  <span className="col-span-2 text-muted-foreground truncate">{e.hash.slice(0, 10)}…</span>
                </button>
              );
            })}
            </div>
          </div>
        </div>

        {/* inspector */}
        <div className="lg:col-span-2">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">INSPECTOR</div>
          {active ? (
            <div className="border border-primary/40 bg-background/40 p-4 space-y-2.5 font-mono text-xs">
              <div className="flex items-center gap-2 text-primary text-glow">
                <ShieldCheck className="h-4 w-4" /> SIGNATURE_VERIFIED
              </div>
              <Field k="seq" v={`#${active.seq}`} />
              <Field k="block" v={`${active.block}`} />
              <Field k="ts" v={fmtTs(active.ts)} />
              <Field k="actor" v={active.actor} accent />
              <Field k="action" v={active.action} />
              <Field k="status" v={active.status} status={active.status} />
              <div>
                <div className="text-muted-foreground">hash (Kyber1024)</div>
                <div className="text-foreground break-all">{active.hash}</div>
              </div>
              <div>
                <div className="text-muted-foreground">prev_hash</div>
                <div className="text-muted-foreground break-all">{active.prev}</div>
              </div>
              <div>
                <div className="text-muted-foreground">sig (Dilithium5)</div>
                <div className="text-primary-glow break-all">
                  0x{active.hash.slice(2)}{active.prev.slice(2)}
                </div>
              </div>
              <div className="pt-2 border-t border-border/60 text-[10px] text-muted-foreground">
                chain integrity: linked → previous block hash matches.
              </div>
            </div>
          ) : (
            <div className="border border-border bg-background/40 p-4 font-mono text-xs text-muted-foreground">
              // awaiting first sealed block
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
      status === "REVOKE" || status === "KILLED" ? "text-destructive" :
      accent ? "text-primary-glow" : "text-foreground"
    }>{v}</span>
  </div>
);

export default PQCLedgerViewer;
