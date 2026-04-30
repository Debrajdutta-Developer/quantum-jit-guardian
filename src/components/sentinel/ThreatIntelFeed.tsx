import { useEffect, useMemo, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useSentinel } from "./SentinelState";
import { Radar, ShieldAlert, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

type Severity = "low" | "med" | "high" | "critical";
type Threat = {
  id: string;
  ts: number;
  ttp: string;       // MITRE ATT&CK ID
  name: string;
  actor: string;     // adversary group
  severity: Severity;
  vector: string;
  contained: boolean;
};

const TTPS: Omit<Threat, "id" | "ts" | "contained">[] = [
  { ttp: "T1078.004", name: "Valid Cloud Accounts",        actor: "APT-29 / COZY_BEAR",  severity: "high",     vector: "stolen SVID replay" },
  { ttp: "T1556.006", name: "MFA Request Generation",      actor: "LAPSUS$",             severity: "med",      vector: "biometric bypass attempt" },
  { ttp: "T1606.001", name: "Forge Web Credentials",       actor: "FIN7",                severity: "critical", vector: "lattice-sig forgery" },
  { ttp: "T1098.001", name: "Cloud Account Manipulation",  actor: "MIDNIGHT_BLIZZARD",   severity: "high",     vector: "scope-elevation probe" },
  { ttp: "T1190",     name: "Exploit Public-Facing App",   actor: "VOLT_TYPHOON",        severity: "med",      vector: "edge node enumeration" },
  { ttp: "T1110.003", name: "Password Spraying",           actor: "SCATTERED_SPIDER",    severity: "low",      vector: "geo-anomalous burst" },
  { ttp: "T1027.013", name: "Encrypted/Encoded Payload",   actor: "UNKNOWN_QUANTUM",     severity: "critical", vector: "harvest-now-decrypt-later" },
  { ttp: "T1486",     name: "Data Encrypted for Impact",   actor: "BLACKCAT",            severity: "high",     vector: "ransomware staging" },
];

const SEV: Record<Severity, { dot: string; text: string; border: string; bg: string }> = {
  low:      { dot: "bg-primary",     text: "text-primary",     border: "border-primary/40",     bg: "bg-primary/5" },
  med:      { dot: "bg-warning",     text: "text-warning",     border: "border-warning/40",     bg: "bg-warning/5" },
  high:     { dot: "bg-accent",      text: "text-accent",      border: "border-accent/50",      bg: "bg-accent/5" },
  critical: { dot: "bg-destructive", text: "text-destructive", border: "border-destructive/60", bg: "bg-destructive/10" },
};

const fmt = (t: number) => new Date(t).toISOString().slice(11, 19) + "Z";
const rid = () => Math.random().toString(36).slice(2, 10);

const ThreatIntelFeed = () => {
  const { globalKilled, triggerDrift } = useSentinel();
  const [threats, setThreats] = useState<Threat[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const seed = TTPS.slice(0, 3).map((t, i) => ({
      ...t,
      id: rid(),
      ts: Date.now() - (3 - i) * 8000,
      contained: i === 0,
    }));
    setThreats(seed);
    const interval = setInterval(() => {
      if (Math.random() < (globalKilled ? 0.85 : 0.45)) {
        const base = TTPS[Math.floor(Math.random() * TTPS.length)];
        const t: Threat = { ...base, id: rid(), ts: Date.now(), contained: false };
        setThreats((p) => [t, ...p].slice(0, 18));
      }
    }, 4200);
    return () => clearInterval(interval);
  }, [globalKilled]);

  const counts = useMemo(() => ({
    total: threats.length,
    open: threats.filter((t) => !t.contained).length,
    crit: threats.filter((t) => t.severity === "critical" && !t.contained).length,
  }), [threats]);

  const active = threats.find((t) => t.id === selected) ?? threats[0];

  const contain = (id: string) => {
    setThreats((p) => p.map((t) => t.id === id ? { ...t, contained: true } : t));
    triggerDrift("med");
  };

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.05" title="THREAT_INTEL_FEED" subtitle="Live MITRE ATT&CK adversary telemetry · upstream signal." />

      <div className="grid grid-cols-3 gap-2 mb-4 font-mono text-[10px]">
        <Stat label="TRACKED" value={counts.total.toString()} />
        <Stat label="ACTIVE"  value={counts.open.toString()} alert={counts.open > 0} />
        <Stat label="CRIT"    value={counts.crit.toString()} alert={counts.crit > 0} />
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 border border-border bg-background/40 max-h-[340px] overflow-y-auto divide-y divide-border/40">
          {threats.length === 0 && (
            <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center">// scanning upstream sensors…</div>
          )}
          {threats.map((t) => {
            const s = SEV[t.severity];
            const isActive = (active?.id === t.id);
            return (
              <button key={t.id} onClick={() => setSelected(t.id)}
                className={`w-full grid grid-cols-12 gap-2 px-3 py-2 font-mono text-[11px] text-left transition-colors ${
                  isActive ? "bg-primary/10" : "hover:bg-primary/5"
                }`}>
                <span className="col-span-2 text-muted-foreground">{fmt(t.ts)}</span>
                <span className="col-span-2 text-primary-glow">{t.ttp}</span>
                <span className="col-span-4 text-foreground truncate">{t.name}</span>
                <span className="col-span-2 text-muted-foreground truncate">{t.actor.split(" / ")[0]}</span>
                <span className={`col-span-2 flex items-center gap-1.5 ${s.text}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${!t.contained ? "animate-pulse-dot" : "opacity-40"}`} />
                  {t.contained ? "CONTAINED" : t.severity.toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">DOSSIER</div>
          {active ? (
            <div className={`border ${SEV[active.severity].border} ${SEV[active.severity].bg} p-4 space-y-2.5 font-mono text-xs`}>
              <div className={`flex items-center gap-2 text-sm ${SEV[active.severity].text}`}>
                <ShieldAlert className="h-4 w-4" /> {active.ttp} · {active.severity.toUpperCase()}
              </div>
              <Field k="ts" v={fmt(active.ts)} />
              <Field k="ttp" v={active.name} />
              <Field k="actor" v={active.actor} accent />
              <Field k="vector" v={active.vector} />
              <Field k="status" v={active.contained ? "CONTAINED" : "ACTIVE"} alert={!active.contained} />
              <div className="pt-2 border-t border-border/60 text-[10px] text-muted-foreground">
                signal correlated against PQC ledger · no chain divergence detected.
              </div>
              {!active.contained && (
                <Button variant="alert" className="w-full mt-2" onClick={() => contain(active.id)}>
                  <Zap className="h-3.5 w-3.5 mr-1" /> CONTAIN VECTOR
                </Button>
              )}
            </div>
          ) : (
            <div className="border border-border bg-background/40 p-4 font-mono text-xs text-muted-foreground flex items-center gap-2">
              <Radar className="h-4 w-4 animate-pulse" /> // awaiting first signal
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const Stat = ({ label, value, alert }: { label: string; value: string; alert?: boolean }) => (
  <div className="border border-border bg-background/40 p-2 font-mono">
    <div className="text-muted-foreground tracking-widest">{label}</div>
    <div className={`text-base mt-0.5 ${alert ? "text-destructive" : "text-foreground"}`}>{value}</div>
  </div>
);

const Field = ({ k, v, accent, alert }: { k: string; v: string; accent?: boolean; alert?: boolean }) => (
  <div className="flex justify-between gap-3 border-b border-border/50 pb-1.5">
    <span className="text-muted-foreground">{k}</span>
    <span className={alert ? "text-destructive" : accent ? "text-primary-glow" : "text-foreground"}>{v}</span>
  </div>
);

export default ThreatIntelFeed;
