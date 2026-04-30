import { ArrowUpRight, Cpu, Lock, Radar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import ArchitectContact from "./ArchitectContact";

const stats = [
  { label: "ACTIVE_SVIDs", value: "1,284", trend: "+12" },
  { label: "MEAN_TTL", value: "00:23:11", trend: "−4s" },
  { label: "PQC_HANDSHAKES/s", value: "8,492", trend: "+318" },
  { label: "ANOMALIES_24H", value: "03", trend: "ISOLATED" },
];

const Hero = () => {
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState<"initiate" | "whitepaper">("initiate");
  const fire = (i: "initiate" | "whitepaper") => { setIntent(i); setOpen(true); };
  return (
    <section className="relative overflow-hidden">
      <ArchitectContact open={open} onOpenChange={setOpen} intent={intent} />
      <div className="absolute inset-0 bg-gradient-quantum opacity-60 pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />

      <div className="container relative py-20 md:py-28">
        <div className="grid lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 border border-primary/30 bg-primary/5 px-3 py-1 font-mono text-[10px] tracking-[0.3em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-dot" />
              CLASSIFIED // CLEARANCE_TIER_OMEGA
            </div>

            <h1 className="font-display text-5xl md:text-7xl font-light leading-[0.95] tracking-tight">
              The <span className="text-primary text-glow font-semibold">Ghost</span><br />
              Protocol.
            </h1>

            <p className="max-w-xl text-base md:text-lg text-muted-foreground leading-relaxed">
              A unified zero-trust mesh where identity is <span className="text-foreground">ephemeral</span>,
              encryption is <span className="text-foreground">post-quantum</span>, and trust evaporates
              the moment your task completes. No permanent access. No legacy ciphers. Total strategic restraint.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button variant="hero" size="lg" onClick={() => fire("initiate")}>
                INITIATE PROTOCOL <ArrowUpRight className="ml-1 h-4 w-4" />
              </Button>
              <Button variant="ghostly" size="lg" onClick={() => fire("whitepaper")}>VIEW WHITEPAPER</Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 font-mono text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><Lock className="h-3 w-3 text-primary" /> NIST_PQC_FINALIST</span>
              <span className="flex items-center gap-1.5"><Cpu className="h-3 w-3 text-primary" /> SPIFFE_SPIRE_NATIVE</span>
              <span className="flex items-center gap-1.5"><Radar className="h-3 w-3 text-primary" /> FIPS_140-3_READY</span>
            </div>
          </div>

          {/* Tactical sigil */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-square max-w-md ml-auto panel corner-frame scanline">
              <span className="corner-tl" /><span className="corner-br" />
              <div className="absolute inset-4 grid-bg rounded-sm" />
              <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full">
                <defs>
                  <radialGradient id="orb" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="hsl(178 100% 65%)" stopOpacity="0.7" />
                    <stop offset="60%" stopColor="hsl(178 100% 52%)" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="hsl(178 100% 52%)" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="200" cy="200" r="160" fill="url(#orb)" />
                {[60, 100, 140, 180].map((r, i) => (
                  <circle key={r} cx="200" cy="200" r={r}
                    fill="none" stroke="hsl(178 100% 52%)" strokeOpacity={0.25 + i * 0.08}
                    strokeDasharray={i % 2 ? "2 6" : "1 0"} />
                ))}
                <polygon points="200,40 340,140 286,300 114,300 60,140"
                  fill="none" stroke="hsl(178 100% 52%)" strokeOpacity="0.6" />
                <polygon points="200,90 300,160 264,272 136,272 100,160"
                  fill="none" stroke="hsl(268 80% 60%)" strokeOpacity="0.6" />
                {[0, 60, 120, 180, 240, 300].map((a) => {
                  const rad = (a * Math.PI) / 180;
                  return (
                    <circle key={a} cx={200 + 180 * Math.cos(rad)} cy={200 + 180 * Math.sin(rad)}
                      r="3" fill="hsl(178 100% 65%)" />
                  );
                })}
                <text x="200" y="206" textAnchor="middle" fontFamily="JetBrains Mono"
                  fontSize="11" fill="hsl(178 100% 65%)" letterSpacing="4">VAULT.CORE</text>
                <text x="200" y="222" textAnchor="middle" fontFamily="JetBrains Mono"
                  fontSize="8" fill="hsl(200 15% 55%)" letterSpacing="3">ATTESTING…</text>
              </svg>
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent animate-scan-y" />
            </div>
          </div>
        </div>

        {/* stat strip */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 border border-border/70 bg-surface/40 backdrop-blur-sm divide-x divide-y md:divide-y-0 divide-border/70">
          {stats.map((s) => (
            <div key={s.label} className="p-5">
              <div className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground">{s.label}</div>
              <div className="mt-2 font-mono text-2xl text-foreground text-glow">{s.value}</div>
              <div className="mt-1 font-mono text-[11px] text-success">▲ {s.trend}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
