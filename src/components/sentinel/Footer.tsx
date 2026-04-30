const Footer = () => (
  <footer className="border-t border-border/60 bg-background/80">
    <div className="container py-10 grid md:grid-cols-3 gap-6 font-mono text-xs">
      <div>
        <div className="text-foreground tracking-[0.25em] mb-2">SENTINEL_VAULT</div>
        <div className="text-muted-foreground">Ghost Protocol v3.1.7 · build_a8f29c</div>
      </div>
      <div className="text-muted-foreground space-y-1">
        <div>// classified · clearance_tier_omega</div>
        <div>// distribution_restricted</div>
      </div>
      <div className="text-right text-muted-foreground">
        <div>© {new Date().getFullYear()} VAULT.CORE</div>
        <div>all_telemetry_lattice_signed</div>
      </div>
    </div>
  </footer>
);

export default Footer;
