import { Mail, Phone, User, Copy, Check, ArrowUpRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

export const ARCHITECT = {
  name: "Debraj Dutta",
  email: "debrajdutta200de@gmail.com",
  phone: "+918536943389",
  role: "Lead Architect · Ghost Protocol",
};

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  intent?: "clearance" | "contact" | "initiate" | "whitepaper";
};

const INTENT_META: Record<NonNullable<Props["intent"]>, { code: string; title: string; sub: string }> = {
  clearance:  { code: "REQ.CLEARANCE",  title: "Request Clearance",      sub: "Tier-Omega briefing dispatch · architect notified on submit." },
  contact:    { code: "REQ.CONTACT",    title: "Contact Architect",      sub: "Direct uplink to the protocol architect." },
  initiate:   { code: "REQ.INITIATE",   title: "Initiate Protocol",      sub: "Provision an evaluation perimeter for your organization." },
  whitepaper: { code: "REQ.WHITEPAPER", title: "Whitepaper Access",      sub: "Lattice-signed PDF dispatched on architect approval." },
};

const ArchitectContact = ({ open, onOpenChange, intent = "contact" }: Props) => {
  const meta = INTENT_META[intent];
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (k: string, v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(k);
      toast({ title: "Copied", description: `${k} copied to clipboard.` });
      setTimeout(() => setCopied(null), 1600);
    } catch {
      toast({ title: "Copy failed", description: v });
    }
  };

  const subject = encodeURIComponent(`[${meta.code}] ${meta.title} — Sentinel Vault`);
  const body = encodeURIComponent(
    `// ${meta.code}\n// origin: sentinel-vault.web\n\nHello ${ARCHITECT.name},\n\nI'd like to ${meta.title.toLowerCase()}.\n\n— `,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-primary/40 bg-background/95 backdrop-blur-md p-0 overflow-hidden">
        <div className="relative panel corner-frame scanline p-5">
          <span className="corner-tl" /><span className="corner-br" />
          <DialogHeader className="space-y-2 text-left">
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary">// {meta.code}</div>
            <DialogTitle className="font-display text-2xl font-light">
              {meta.title.split(" ").slice(0, -1).join(" ")}{" "}
              <span className="text-primary text-glow">{meta.title.split(" ").slice(-1)}</span>
            </DialogTitle>
            <DialogDescription className="font-mono text-[11px] text-muted-foreground">
              {meta.sub}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 space-y-2 font-mono text-xs">
            <Row icon={<User className="h-3.5 w-3.5" />} label="ARCHITECT" value={ARCHITECT.name}
                 onCopy={() => copy("Name", ARCHITECT.name)} copied={copied === "Name"} />
            <Row icon={<Mail className="h-3.5 w-3.5" />} label="EMAIL" value={ARCHITECT.email}
                 href={`mailto:${ARCHITECT.email}?subject=${subject}&body=${body}`}
                 onCopy={() => copy("Email", ARCHITECT.email)} copied={copied === "Email"} />
            <Row icon={<Phone className="h-3.5 w-3.5" />} label="UPLINK" value={ARCHITECT.phone}
                 href={`tel:${ARCHITECT.phone}`}
                 onCopy={() => copy("Phone", ARCHITECT.phone)} copied={copied === "Phone"} />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button asChild variant="hero" size="sm">
              <a href={`mailto:${ARCHITECT.email}?subject=${subject}&body=${body}`}>
                <Mail className="mr-1 h-3.5 w-3.5" /> EMAIL
              </a>
            </Button>
            <Button asChild variant="ghostly" size="sm">
              <a href={`tel:${ARCHITECT.phone}`}>
                <Phone className="mr-1 h-3.5 w-3.5" /> CALL
              </a>
            </Button>
          </div>

          <div className="mt-4 border border-border/60 bg-background/40 p-2.5 font-mono text-[10px] text-muted-foreground">
            <span className="text-success">✓</span> channel pqc-wrapped · <span className="text-primary">dilithium5</span> signed · audit_seq pending
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Row = ({
  icon, label, value, href, onCopy, copied,
}: {
  icon: React.ReactNode; label: string; value: string;
  href?: string; onCopy: () => void; copied: boolean;
}) => (
  <div className="flex items-center gap-2 border border-border/60 bg-background/40 px-2.5 py-2">
    <span className="text-primary shrink-0">{icon}</span>
    <span className="text-muted-foreground tracking-widest text-[10px] w-16 shrink-0">{label}</span>
    {href ? (
      <a href={href} className="text-foreground hover:text-primary truncate flex-1 inline-flex items-center gap-1">
        <span className="truncate">{value}</span>
        <ArrowUpRight className="h-3 w-3 shrink-0 opacity-60" />
      </a>
    ) : (
      <span className="text-foreground truncate flex-1">{value}</span>
    )}
    <button onClick={onCopy} className="text-muted-foreground hover:text-primary shrink-0" aria-label={`Copy ${label}`}>
      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  </div>
);

export default ArchitectContact;
