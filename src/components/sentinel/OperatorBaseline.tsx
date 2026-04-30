import { useMemo, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useSentinel } from "./SentinelState";
import { Button } from "@/components/ui/button";

const W = 480;
const H = 120;
const THRESHOLD = 0.55;

const OperatorBaseline = () => {
  const { operators, killOperator, restoreOperator } = useSentinel();
  const [selectedId, setSelectedId] = useState<string>(operators[0]?.id ?? "");
  const op = operators.find((o) => o.id === selectedId) ?? operators[0];

  const path = useMemo(() => {
    if (!op) return "";
    const pts = op.baseline;
    return pts.map((p, i) => {
      const x = (i / (pts.length - 1)) * W;
      const y = H - p.v * H;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  }, [op]);

  const fillPath = path ? `${path} L${W},${H} L0,${H} Z` : "";

  const last = op?.baseline[op.baseline.length - 1]?.v ?? 0;
  const min = op ? Math.min(...op.baseline.map((p) => p.v)) : 0;
  const max = op ? Math.max(...op.baseline.map((p) => p.v)) : 0;
  const stroke = last < THRESHOLD ? "hsl(0 90% 60%)" : last < 0.75 ? "hsl(38 100% 58%)" : "hsl(178 100% 52%)";

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.04" title="OPERATOR_BEHAVIORAL_BASELINE" subtitle="Per-operator behavioral fingerprint vs. learned baseline." />

      <div className="grid lg:grid-cols-3 gap-4">
        {/* roster */}
        <div className="lg:col-span-1">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">OPERATORS</div>
          <div className="border border-border bg-background/40 divide-y divide-border/40 max-h-[300px] overflow-y-auto">
            {operators.map((o) => {
              const v = o.baseline[o.baseline.length - 1]?.v ?? 0;
              const active = selectedId === o.id;
              return (
                <button
                  key={o.id}
                  onClick={() => setSelectedId(o.id)}
                  className={`w-full px-3 py-2 text-left font-mono text-xs ${
                    active ? "bg-primary/10" : "hover:bg-primary/5"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full ${o.killed ? "bg-destructive" : "bg-success animate-pulse-dot"}`} />
                      <span className={active ? "text-primary text-glow" : "text-foreground"}>{o.alias}</span>
                    </span>
                    <span className={
                      o.killed ? "text-destructive text-[10px]" :
                      v < THRESHOLD ? "text-destructive" :
                      v < 0.75 ? "text-warning" : "text-success"
                    }>
                      {o.killed ? "REVOKED" : `${(v * 100).toFixed(0)}%`}
                    </span>
                  </div>
                  <div className="mt-1 h-0.5 bg-muted overflow-hidden">
                    <div className={`h-full ${
                      o.killed ? "bg-destructive" :
                      v < THRESHOLD ? "bg-destructive" :
                      v < 0.75 ? "bg-warning" : "bg-success"
                    }`} style={{ width: `${v * 100}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* chart */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <div className="font-mono text-[10px] tracking-widest text-muted-foreground">FINGERPRINT_TRACE · {op?.alias}</div>
            <div className="font-mono text-[10px] text-muted-foreground">last 60s</div>
          </div>
          <div className="border border-border bg-background/40 overflow-hidden">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block grid-bg">
              <defs>
                <linearGradient id="bGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity="0.5" />
                  <stop offset="100%" stopColor={stroke} stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* threshold */}
              <line x1="0" y1={H - THRESHOLD * H} x2={W} y2={H - THRESHOLD * H}
                stroke="hsl(0 90% 60%)" strokeOpacity="0.5" strokeDasharray="3 3" />
              <text x={W - 4} y={H - THRESHOLD * H - 3} textAnchor="end"
                fontFamily="JetBrains Mono" fontSize="7" fill="hsl(0 90% 60%)">
                kill_threshold {THRESHOLD * 100}%
              </text>

              {fillPath && <path d={fillPath} fill="url(#bGrad)" />}
              {path && <path d={path} fill="none" stroke={stroke} strokeWidth="1.5"
                style={{ filter: `drop-shadow(0 0 4px ${stroke})` }} />}
            </svg>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-3 font-mono text-[10px]">
            <Stat label="CURRENT" value={`${(last * 100).toFixed(1)}%`} accent />
            <Stat label="MIN_60s" value={`${(min * 100).toFixed(1)}%`} />
            <Stat label="MAX_60s" value={`${(max * 100).toFixed(1)}%`} />
            <Stat label="STATE" value={op?.killed ? "REVOKED" : last < THRESHOLD ? "BREACH" : "NOMINAL"}
              alert={op?.killed || last < THRESHOLD} />
          </div>

          {op && (
            <div className="flex gap-2 mt-3">
              {!op.killed ? (
                <Button variant="alert" className="flex-1" onClick={() => killOperator(op.id)}>
                  REVOKE OPERATOR
                </Button>
              ) : (
                <Button variant="hero" className="flex-1" onClick={() => restoreOperator(op.id)}>
                  RE-ATTEST OPERATOR
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const Stat = ({ label, value, accent, alert }: { label: string; value: string; accent?: boolean; alert?: boolean }) => (
  <div className="border border-border bg-background/40 p-2 font-mono">
    <div className="text-muted-foreground tracking-widest">{label}</div>
    <div className={`text-sm mt-0.5 ${
      alert ? "text-destructive" : accent ? "text-primary text-glow" : "text-foreground"
    }`}>{value}</div>
  </div>
);

export default OperatorBaseline;
