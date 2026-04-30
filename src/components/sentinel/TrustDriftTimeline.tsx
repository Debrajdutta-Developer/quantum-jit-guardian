import { useMemo } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useSentinel } from "./SentinelState";
import { Button } from "@/components/ui/button";
import { Activity, AlertTriangle } from "lucide-react";

const SEV_COLOR = {
  low: "hsl(178 100% 52%)",
  med: "hsl(38 100% 58%)",
  high: "hsl(0 90% 60%)",
} as const;

const SEV_TEXT = {
  low: "text-primary",
  med: "text-warning",
  high: "text-destructive",
} as const;

const fmt = (t: number) => new Date(t).toISOString().slice(11, 19) + "Z";

const TrustDriftTimeline = () => {
  const { drifts, triggerDrift } = useSentinel();
  const W = 600;
  const H = 80;

  const span = useMemo(() => {
    if (drifts.length === 0) return { min: Date.now() - 60_000, max: Date.now() };
    const ts = drifts.map((d) => d.ts);
    const min = Math.min(...ts);
    const max = Math.max(...ts);
    const pad = Math.max(15_000, (max - min) * 0.1);
    return { min: min - pad, max: max + pad };
  }, [drifts]);

  const x = (t: number) => ((t - span.min) / (span.max - span.min)) * W;

  const counts = useMemo(() => ({
    total: drifts.length,
    high: drifts.filter((d) => d.severity === "high").length,
    open: drifts.filter((d) => !d.resolved).length,
  }), [drifts]);

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.03" title="TRUST_BOUNDARY_DRIFT_TIMELINE" subtitle="Chronological drift events across the mesh." />

      <div className="grid grid-cols-3 gap-2 mb-4 font-mono text-[10px]">
        <Stat label="EVENTS" value={counts.total.toString()} />
        <Stat label="OPEN" value={counts.open.toString()} alert={counts.open > 0} />
        <Stat label="HIGH_SEV" value={counts.high.toString()} alert={counts.high > 0} />
      </div>

      <div className="relative border border-border bg-background/40 mb-4 overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block grid-bg">
          {/* baseline */}
          <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="hsl(200 50% 18%)" strokeWidth="1" />
          {/* tick marks */}
          {Array.from({ length: 6 }, (_, i) => {
            const fx = (i / 5) * W;
            const t = span.min + (span.max - span.min) * (i / 5);
            return (
              <g key={i}>
                <line x1={fx} y1={H / 2 - 4} x2={fx} y2={H / 2 + 4} stroke="hsl(200 50% 30%)" />
                <text x={fx} y={H - 4} fontFamily="JetBrains Mono" fontSize="7" fill="hsl(200 15% 55%)" textAnchor="middle">
                  {fmt(t)}
                </text>
              </g>
            );
          })}
          {/* events */}
          {drifts.map((d) => {
            const fx = x(d.ts);
            const c = SEV_COLOR[d.severity];
            const r = d.severity === "high" ? 6 : d.severity === "med" ? 4.5 : 3;
            return (
              <g key={d.id}>
                <line x1={fx} y1={H / 2} x2={fx} y2={10} stroke={c} strokeOpacity={d.resolved ? 0.25 : 0.7} />
                <circle cx={fx} cy={10} r={r} fill={c} fillOpacity={d.resolved ? 0.3 : 0.9}
                  stroke={c} strokeWidth="1"
                  style={{ filter: d.resolved ? "none" : `drop-shadow(0 0 6px ${c})` }} />
                {!d.resolved && (
                  <circle cx={fx} cy={10} r={r + 4} fill="none" stroke={c} strokeOpacity="0.6">
                    <animate attributeName="r" from={r} to={r + 10} dur="1.4s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" from="0.6" to="0" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 border border-border bg-background/40 max-h-[180px] overflow-auto divide-y divide-border/40">
          <div className="min-w-[500px]">
          {drifts.length === 0 && (
            <div className="px-3 py-4 font-mono text-xs text-muted-foreground text-center">// no drift events recorded</div>
          )}
          {drifts.map((d) => (
            <div key={d.id} className="px-3 py-2 grid grid-cols-12 gap-2 font-mono text-[11px] items-center">
              <span className="col-span-3 text-foreground">{fmt(d.ts)}</span>
              <span className="col-span-5 truncate">
                <span className="text-primary-glow">{d.from}</span>
                <span className="text-muted-foreground"> → </span>
                <span className="text-primary-glow">{d.to}</span>
              </span>
              <span className={`col-span-2 ${SEV_TEXT[d.severity]}`}>{d.severity.toUpperCase()}</span>
              <span className="col-span-2 text-right">
                {d.resolved ? <span className="text-success">RESOLVED</span> : <span className="text-destructive flex items-center justify-end gap-1"><AlertTriangle className="h-3 w-3" /> OPEN</span>}
              </span>
            </div>
          ))}
          </div>
        </div>

        <div className="space-y-2">
          <Button variant="ghostly" className="w-full" onClick={() => triggerDrift("low")}>
            <Activity className="mr-1 h-4 w-4" /> SIM LOW
          </Button>
          <Button variant="ghostly" className="w-full" onClick={() => triggerDrift("med")}>
            <Activity className="mr-1 h-4 w-4 text-warning" /> SIM MED
          </Button>
          <Button variant="alert" className="w-full" onClick={() => triggerDrift("high")}>
            <AlertTriangle className="mr-1 h-4 w-4" /> SIM HIGH
          </Button>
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

export default TrustDriftTimeline;
