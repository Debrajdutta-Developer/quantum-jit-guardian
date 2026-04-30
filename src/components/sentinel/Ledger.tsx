import { useEffect, useState } from "react";

type Entry = {
  seq: number;
  ts: string;
  actor: string;
  action: string;
  status: "OK" | "DENY" | "REVOKE";
  hash: string;
};

const actors = ["svc.api-gateway", "svc.payments", "op.k.malik", "op.r.chen", "svc.ml-trainer", "op.n.alvarez", "svc.kafka-broker"];
const actions = ["ATTEST", "RENEW_SVID", "ROTATE_KEY", "CROSS_BOUNDARY", "SIGN_PAYLOAD", "REQUEST_SECRET", "EGRESS_PROXY"];
const statuses: Entry["status"][] = ["OK", "OK", "OK", "OK", "OK", "DENY", "REVOKE"];

const hex = (n: number) =>
  Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

const make = (seq: number): Entry => ({
  seq,
  ts: new Date().toISOString().slice(11, 23) + "Z",
  actor: actors[Math.floor(Math.random() * actors.length)],
  action: actions[Math.floor(Math.random() * actions.length)],
  status: statuses[Math.floor(Math.random() * statuses.length)],
  hash: `0x${hex(16)}`,
});

const Ledger = () => {
  const [entries, setEntries] = useState<Entry[]>(() =>
    Array.from({ length: 8 }, (_, i) => make(298441000 - i))
  );

  useEffect(() => {
    const i = setInterval(() => {
      setEntries((prev) => [make(prev[0].seq + 1), ...prev].slice(0, 12));
    }, 1800);
    return () => clearInterval(i);
  }, []);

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
            Live append-only feed. Every entry is Dilithium-signed. Block height advances every ~1.8s.
          </p>
        </div>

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
                <div className="col-span-3">LATTICE_SIG</div>
              </div>
              <div className="divide-y divide-border/40 max-h-[480px] overflow-hidden">
                {entries.map((e, i) => (
                  <div
                    key={e.seq}
                    className="grid grid-cols-12 gap-2 px-4 py-2.5 font-mono text-xs items-center hover:bg-primary/5 transition-colors"
                    style={{ opacity: i === 0 ? 1 : Math.max(0.45, 1 - i * 0.06) }}
                  >
                    <div className="col-span-1 text-muted-foreground">#{e.seq.toString().slice(-6)}</div>
                    <div className="col-span-2 text-foreground">{e.ts}</div>
                    <div className="col-span-3 text-primary-glow truncate">{e.actor}</div>
                    <div className="col-span-2 text-foreground">{e.action}</div>
                    <div className="col-span-1">
                      <span className={
                        e.status === "OK" ? "text-success" :
                        e.status === "DENY" ? "text-warning" : "text-destructive"
                      }>
                        {e.status === "OK" ? "✓" : e.status === "DENY" ? "✕" : "⊘"} {e.status}
                      </span>
                    </div>
                    <div className="col-span-3 text-muted-foreground truncate">{e.hash}</div>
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
