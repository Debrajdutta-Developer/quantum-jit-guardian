import { Mail, Phone, User, Copy, Check, ArrowUpRight, Download, FileText, ShieldCheck, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMemo, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const ARCHITECT = {
  name: "Debraj Dutta",
  email: "debrajdutta200de@gmail.com",
  phone: "+918536943389",
  role: "Lead Architect · Ghost Protocol",
};

type Intent = "clearance" | "contact" | "initiate" | "whitepaper";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  intent?: Intent;
};

const INTENT_META: Record<Intent, { code: string; title: string; sub: string }> = {
  clearance:  { code: "REQ.CLEARANCE",  title: "Request Clearance",      sub: "Tier-Omega briefing dispatch · architect notified on submit." },
  contact:    { code: "REQ.CONTACT",    title: "Contact Architect",      sub: "Direct uplink to the protocol architect." },
  initiate:   { code: "REQ.INITIATE",   title: "Initiate Protocol",      sub: "Provision an evaluation perimeter for your organization." },
  whitepaper: { code: "REQ.WHITEPAPER", title: "Whitepaper Access",      sub: "Lattice-signed PDF — preview the architect, then download." },
};

const TIERS = [
  { id: "alpha",   label: "TIER · ALPHA",   note: "Read-only briefing" },
  { id: "sigma",   label: "TIER · SIGMA",   note: "Evaluation perimeter" },
  { id: "omega",   label: "TIER · OMEGA",   note: "Full doctrine access" },
] as const;

type TierId = typeof TIERS[number]["id"];

const requestSchema = z.object({
  name: z.string().trim().min(2, "Name too short").max(100, "Name too long"),
  email: z.string().trim().email("Invalid email").max(255),
  org: z.string().trim().max(120).optional(),
  tier: z.enum(["alpha", "sigma", "omega"]),
  message: z.string().trim().max(1000).optional(),
});

const ArchitectContact = ({ open, onOpenChange, intent = "contact" }: Props) => {
  const meta = INTENT_META[intent];
  const isForm = intent === "clearance" || intent === "initiate";
  const isWhitepaper = intent === "whitepaper";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg border-primary/40 bg-background/95 backdrop-blur-md p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="relative panel corner-frame scanline p-5">
          <span className="corner-tl" /><span className="corner-br" />
          <DialogHeader className="space-y-2 text-left pr-8">
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary">// {meta.code}</div>
            <DialogTitle className="font-display text-2xl font-light">
              {meta.title.split(" ").slice(0, -1).join(" ")}{" "}
              <span className="text-primary text-glow">{meta.title.split(" ").slice(-1)}</span>
            </DialogTitle>
            <DialogDescription className="font-mono text-[11px] text-muted-foreground">
              {meta.sub}
            </DialogDescription>
          </DialogHeader>

          {isWhitepaper ? (
            <WhitepaperBody />
          ) : isForm ? (
            <RequestForm intent={intent as "clearance" | "initiate"} onDone={() => onOpenChange(false)} />
          ) : (
            <ContactBody intent={intent} />
          )}

          <div className="mt-4 border border-border/60 bg-background/40 p-2.5 font-mono text-[10px] text-muted-foreground">
            <span className="text-success">✓</span> channel pqc-wrapped · <span className="text-primary">dilithium5</span> signed · audit_seq pending
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ---------- Contact body (default + clearance fallback uplink) ---------- */
const ContactBody = ({ intent }: { intent: Intent }) => {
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
    <div className="mt-5 space-y-2 font-mono text-xs">
      <Row icon={<User className="h-3.5 w-3.5" />} label="ARCHITECT" value={ARCHITECT.name}
           onCopy={() => copy("Name", ARCHITECT.name)} copied={copied === "Name"} />
      <Row icon={<Mail className="h-3.5 w-3.5" />} label="EMAIL" value={ARCHITECT.email}
           href={`mailto:${ARCHITECT.email}?subject=${subject}&body=${body}`}
           onCopy={() => copy("Email", ARCHITECT.email)} copied={copied === "Email"} />
      <Row icon={<Phone className="h-3.5 w-3.5" />} label="UPLINK" value={ARCHITECT.phone}
           href={`tel:${ARCHITECT.phone}`}
           onCopy={() => copy("Phone", ARCHITECT.phone)} copied={copied === "Phone"} />

      <div className="grid grid-cols-2 gap-2 pt-3">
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
    </div>
  );
};

/* ---------- Whitepaper preview + PDF download ---------- */
const WhitepaperBody = () => {
  const pdfUrl = useMemo(() => buildWhitepaperPdfUrl(), []);
  const filename = "ghost-protocol-whitepaper.pdf";

  return (
    <div className="mt-5 space-y-4">
      <div className="border border-border/60 bg-background/40 p-3 font-mono text-[11px] space-y-1.5">
        <div className="flex items-center gap-2 text-primary">
          <FileText className="h-3.5 w-3.5" />
          <span className="tracking-[0.25em] text-[10px]">// DOC.PREVIEW</span>
        </div>
        <div className="text-foreground text-[13px] font-display">Ghost Protocol — Architecture Brief</div>
        <div className="text-muted-foreground">v1.0 · 12 pages · lattice-signed</div>
      </div>

      <div className="border border-border/60 bg-background/40 p-3 space-y-2 font-mono text-xs">
        <div className="flex items-center gap-2 text-[10px] tracking-[0.25em] text-muted-foreground">
          <User className="h-3.5 w-3.5 text-primary" /> // ARCHITECT.PREVIEW
        </div>
        <div className="text-foreground text-sm">{ARCHITECT.name}</div>
        <div className="text-muted-foreground text-[11px]">{ARCHITECT.role}</div>
        <a href={`mailto:${ARCHITECT.email}`}
           className="inline-flex items-center gap-1 text-primary hover:text-primary/80 break-all">
          <Mail className="h-3 w-3" /> {ARCHITECT.email}
        </a>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button asChild variant="hero" size="sm">
          <a href={pdfUrl} download={filename}>
            <Download className="mr-1 h-3.5 w-3.5" /> DOWNLOAD PDF
          </a>
        </Button>
        <Button asChild variant="ghostly" size="sm">
          <a href={pdfUrl} target="_blank" rel="noreferrer">
            <ArrowUpRight className="mr-1 h-3.5 w-3.5" /> OPEN PREVIEW
          </a>
        </Button>
      </div>
    </div>
  );
};

/* ---------- Request form (Clearance + Initiate) ---------- */
const RequestForm = ({ intent, onDone }: { intent: "clearance" | "initiate"; onDone: () => void }) => {
  const meta = INTENT_META[intent];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState("");
  const [tier, setTier] = useState<TierId>(intent === "clearance" ? "omega" : "sigma");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = requestSchema.safeParse({ name, email, org: org || undefined, tier, message: message || undefined });
    if (!parsed.success) {
      toast({ title: "Invalid submission", description: parsed.error.issues[0].message });
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("submit-clearance-request", {
        body: {
          kind: intent,
          tier: parsed.data.tier,
          name: parsed.data.name,
          email: parsed.data.email,
          organization: parsed.data.org ?? null,
          message: parsed.data.message ?? null,
        },
      });
      if (error) throw error;
      toast({
        title: "Request sealed in vault",
        description: `${meta.title} stored · audit_seq #${data?.request?.id?.slice(0, 8) ?? "—"} · architect notified.`,
      });
      onDone();
    } catch (err) {
      toast({
        title: "Dispatch failed",
        description: err instanceof Error ? err.message : "Vault unreachable. Try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      <Field label="OPERATOR NAME">
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required
               className="bg-background/40 border-border/60 font-mono text-xs h-9" placeholder="Jane Doe" />
      </Field>
      <Field label="SECURE EMAIL">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} required
               className="bg-background/40 border-border/60 font-mono text-xs h-9" placeholder="operator@org.tld" />
      </Field>
      <Field label="ORGANIZATION (OPTIONAL)">
        <Input value={org} onChange={(e) => setOrg(e.target.value)} maxLength={120}
               className="bg-background/40 border-border/60 font-mono text-xs h-9" placeholder="Acme Defense Systems" />
      </Field>

      <div>
        <div className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground mb-1.5">CLEARANCE TIER</div>
        <div className="grid grid-cols-3 gap-2">
          {TIERS.map((t) => {
            const active = tier === t.id;
            return (
              <button type="button" key={t.id} onClick={() => setTier(t.id)}
                className={`border px-2 py-2 text-left font-mono text-[10px] transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground hover:border-border"
                }`}>
                <div className="flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> {t.label}
                </div>
                <div className="mt-1 text-[9px] opacity-80">{t.note}</div>
              </button>
            );
          })}
        </div>
      </div>

      <Field label="BRIEF (OPTIONAL)">
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} rows={3}
                  className="bg-background/40 border-border/60 font-mono text-xs"
                  placeholder="Use case, threat model, timeline…" />
      </Field>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button type="submit" variant="hero" size="sm" disabled={submitting}>
          <Send className="mr-1 h-3.5 w-3.5" /> {submitting ? "DISPATCHING…" : "DISPATCH"}
        </Button>
        <Button type="button" variant="ghostly" size="sm" onClick={onDone}>CANCEL</Button>
      </div>
    </form>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-1">
    <Label className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">{label}</Label>
    {children}
  </div>
);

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
    <button type="button" onClick={onCopy} className="text-muted-foreground hover:text-primary shrink-0" aria-label={`Copy ${label}`}>
      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  </div>
);

/* ---------- Whitepaper PDF (generated client-side, no deps) ---------- */
function buildWhitepaperPdfUrl(): string {
  const lines = [
    "GHOST PROTOCOL — ARCHITECTURE BRIEF",
    "v1.0  ·  Sentinel Vault  ·  CLASSIFIED // TIER_OMEGA",
    "",
    "ARCHITECT",
    `  ${ARCHITECT.name}`,
    `  ${ARCHITECT.role}`,
    `  ${ARCHITECT.email}`,
    `  ${ARCHITECT.phone}`,
    "",
    "DOCTRINE",
    "  - Identity is ephemeral. SVIDs expire within minutes.",
    "  - Encryption is post-quantum (Kyber + Dilithium, NIST PQC).",
    "  - Trust evaporates on task completion. Zero permanent access.",
    "",
    "PILLARS",
    "  1. SPIFFE/SPIRE-native identity issuance",
    "  2. Quantum-key rotation (lattice-signed audit ledger)",
    "  3. Geo-fenced just-in-time clearance",
    "  4. Kill-switch protocols and trust-drift telemetry",
    "",
    "ACCESS",
    "  Request a clearance briefing via the Sentinel Vault console.",
    "  All transmissions PQC-wrapped, dilithium5-signed.",
    "",
    "(c) Ghost Protocol. Lattice-signed preview build.",
  ];

  // Minimal PDF generator. Uses Helvetica, single page.
  const pdfLines = lines.map(l => l.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"));
  let stream = "BT\n/F1 11 Tf\n14 TL\n72 760 Td\n";
  pdfLines.forEach((l, i) => {
    stream += i === 0 ? `(${l}) Tj\n` : `T*\n(${l}) Tj\n`;
  });
  stream += "ET";

  const objects: string[] = [];
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>");
  objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach(o => { pdf += `${String(o).padStart(10, "0")} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  return URL.createObjectURL(blob);
}

export default ArchitectContact;
