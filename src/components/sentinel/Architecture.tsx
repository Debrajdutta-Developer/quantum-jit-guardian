import { ArrowRight } from "lucide-react";

const layers = [
  { id: "L7", name: "OPERATOR / WORKLOAD", desc: "Human + machine principals request attestation", color: "primary" },
  { id: "L6", name: "BEHAVIORAL_AI", desc: "Baseline check + biometric binding (FIDO2)", color: "secondary" },
  { id: "L5", name: "JIT_BROKER", desc: "Issues short-lived SVID — TTL ≤ 60min", color: "primary" },
  { id: "L4", name: "SPIFFE / SPIRE", desc: "Workload attestation + identity registry", color: "primary" },
  { id: "L3", name: "PQC_ENGINE", desc: "Kyber-1024 KEM · Dilithium-5 signatures", color: "secondary" },
  { id: "L2", name: "MTLS_FABRIC", desc: "gRPC service mesh — wire-speed encrypted", color: "primary" },
  { id: "L1", name: "PQ_LEDGER", desc: "Append-only lattice-signed audit substrate", color: "secondary" },
];

const Architecture = () => {
  return (
    <section id="architecture" className="relative py-24 border-y border-border/60 bg-surface/30">
      <div className="container">
        <div className="grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-5">
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary">// 01 — ARCHITECTURE</div>
            <h2 className="font-display text-4xl md:text-5xl font-light tracking-tight">
              Seven layers.<br />
              One <span className="text-primary text-glow">contract.</span>
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Every request traverses the full stack. Every layer can revoke. The contract is unanimous —
              break trust at any tier and the session is terminated, ledgered, and forensically sealed.
            </p>
            <div className="panel corner-frame p-4 font-mono text-[11px] text-muted-foreground space-y-1">
              <span className="corner-tl" /><span className="corner-br" />
              <div><span className="text-primary">$</span> sentinel attest --workload api-gateway</div>
              <div className="text-success">✓ SPIRE attestation OK [selectors=k8s:sa,node]</div>
              <div className="text-success">✓ PQC handshake [Kyber1024 · Dilithium5]</div>
              <div className="text-success">✓ Behavioral baseline match [conf=0.987]</div>
              <div className="text-primary-glow">→ SVID issued · TTL=00:42:00 · self_destruct=on</div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <ol className="relative">
              {layers.map((l, i) => (
                <li key={l.id} className="relative flex items-stretch gap-4 group">
                  <div className="flex flex-col items-center">
                    <div className={`relative z-10 h-10 w-10 flex items-center justify-center border bg-background font-mono text-[11px] ${
                      l.color === "primary" ? "border-primary/60 text-primary" : "border-secondary/60 text-secondary"
                    } group-hover:shadow-glow-primary transition-shadow`}>
                      {l.id}
                    </div>
                    {i < layers.length - 1 && (
                      <div className={`w-px flex-1 ${l.color === "primary" ? "bg-primary/30" : "bg-secondary/30"}`} />
                    )}
                  </div>
                  <div className="flex-1 pb-8 pt-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg font-medium tracking-wide">{l.name}</h3>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <span className="font-mono text-[10px] text-muted-foreground">VERIFY · LOG · GATE</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{l.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Architecture;
