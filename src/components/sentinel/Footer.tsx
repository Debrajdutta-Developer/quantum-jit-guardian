import { Mail, Phone, User } from "lucide-react";
import { ARCHITECT } from "./ArchitectContact";

const Footer = () => (
  <footer className="border-t border-border/60 bg-background/80">
    <div className="container py-10 grid md:grid-cols-3 gap-8 font-mono text-xs">
      <div>
        <div className="text-foreground tracking-[0.25em] mb-2">SENTINEL_VAULT</div>
        <div className="text-muted-foreground">Ghost Protocol v3.1.7 · build_a8f29c</div>
        <div className="text-muted-foreground mt-1">// classified · clearance_tier_omega</div>
      </div>

      <div className="space-y-2">
        <div className="text-primary tracking-[0.25em] text-[10px]">// ARCHITECT</div>
        <div className="flex items-center gap-2 text-foreground">
          <User className="h-3 w-3 text-primary shrink-0" />
          <span className="truncate">{ARCHITECT.name}</span>
        </div>
        <a href={`mailto:${ARCHITECT.email}`} className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
          <Mail className="h-3 w-3 text-primary shrink-0" />
          <span className="truncate">{ARCHITECT.email}</span>
        </a>
        <a href={`tel:${ARCHITECT.phone}`} className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
          <Phone className="h-3 w-3 text-primary shrink-0" />
          <span>{ARCHITECT.phone}</span>
        </a>
      </div>

      <div className="md:text-right text-muted-foreground space-y-1">
        <div>© {new Date().getFullYear()} VAULT.CORE</div>
        <div>all_telemetry_lattice_signed</div>
        <div className="text-[10px]">// distribution_restricted</div>
      </div>
    </div>
  </footer>
);

export default Footer;
