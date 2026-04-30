import { Fingerprint, ShieldCheck, Radar, EyeOff, Brain, ScrollText, Network, MapPin } from "lucide-react";

const features = [
  {
    icon: Fingerprint,
    code: "F.01",
    title: "Ephemeral Identity Supply Chain",
    body: "Every workload receives a cryptographically attested SVID with a sub-hour TTL. Sessions self-destruct. No residue. No replay surface.",
  },
  {
    icon: ShieldCheck,
    code: "F.02",
    title: "Quantum-Hardened Tunnels",
    body: "All transit wrapped in CRYSTALS-Kyber + Dilithium. Defeats Harvest-Now-Decrypt-Later harvesting in adversarial supply chains.",
  },
  {
    icon: Radar,
    code: "F.03",
    title: "Trust Boundary Recon",
    body: "Continuous lateral-movement detection. Boundary drift triggers automated re-attestation across the affected mesh segment.",
  },
  {
    icon: EyeOff,
    code: "F.04",
    title: "Invisible Sidecar",
    body: "Transparent injection at the pod layer. Wire-speed mTLS with zero application changes and negligible p99 overhead.",
  },
  {
    icon: Brain,
    code: "F.05",
    title: "Behavioral Normalization AI",
    body: "Per-operator behavioral baselines. Token + biometric valid is not enough — deviation triggers the kill-switch in <120ms.",
  },
  {
    icon: ScrollText,
    code: "F.06",
    title: "Post-Quantum Ledger",
    body: "Immutable, lattice-signed audit trail. Tamper-evident against adversaries with future cryptographically relevant quantum hardware.",
  },
  {
    icon: Network,
    code: "F.07",
    title: "Self-Healing Trust Mesh",
    body: "Compromised node? Traffic re-routes, neighbors re-attest, blast radius collapses. Automatic. Sub-second.",
  },
  {
    icon: MapPin,
    code: "F.08",
    title: "Geofenced Activation",
    body: "JIT tokens bound to verified geographic perimeters. Out-of-zone presentation results in silent revocation and alert escalation.",
  },
];

const Features = () => {
  return (
    <section id="features" className="relative py-24">
      <div className="container">
        <div className="flex items-end justify-between mb-12 flex-wrap gap-4">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-3">// 02 — CAPABILITIES</div>
            <h2 className="font-display text-4xl md:text-5xl font-light tracking-tight">
              Eight pillars. <span className="text-primary text-glow">Zero exceptions.</span>
            </h2>
          </div>
          <p className="max-w-sm font-mono text-xs text-muted-foreground">
            The protocol is monolithic by intent. Disabling any pillar invalidates the trust contract for all others.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-border/70 border border-border/70">
          {features.map((f) => (
            <article key={f.code} className="group relative bg-surface/60 p-6 hover:bg-surface-elevated/80 transition-colors duration-500">
              <div className="absolute top-0 left-0 h-px w-0 group-hover:w-full bg-primary transition-all duration-700" />
              <div className="flex items-start justify-between mb-5">
                <div className="p-2 border border-primary/30 bg-primary/5 group-hover:shadow-glow-primary transition-shadow">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <span className="font-mono text-[10px] text-muted-foreground tracking-wider">{f.code}</span>
              </div>
              <h3 className="font-display text-lg font-medium leading-tight mb-3 group-hover:text-primary-glow transition-colors">
                {f.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
