const items = [
  "RUST · memory_safety",
  "GO · cloud_native_scale",
  "SPIFFE / SPIRE",
  "KUBERNETES · service_mesh",
  "HASHICORP_VAULT · pqc_plugin",
  "gRPC · mTLS",
  "CRYSTALS-Kyber · KEM",
  "CRYSTALS-Dilithium · SIG",
  "FIDO2 · biometric_bind",
  "FIPS_140-3",
  "NIST_PQC",
  "ZERO_TRUST · NIST_SP_800-207",
];

const Stack = () => {
  const loop = [...items, ...items];
  return (
    <section className="py-12 border-y border-border/60 bg-background/60 overflow-hidden">
      <div className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground container mb-4">
        // 05 — STACK_MANIFEST
      </div>
      <div className="relative">
        <div className="flex gap-10 animate-ticker w-max font-mono text-sm">
          {loop.map((t, i) => (
            <span key={i} className="flex items-center gap-3 text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="hover:text-primary transition-colors">{t}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Stack;
