import { useEffect, useMemo, useState } from "react";
import { useSentinel } from "./SentinelState";
import { Activity, Radio, ShieldCheck, Zap } from "lucide-react";

const MissionControlHUD = () => {
  const { access, ledger, drifts, operators, globalKilled, killCount } = useSentinel();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  const stats = useMemo(() => {
    const recentReqs = access.filter((a) => now - a.ts < 30_000).length;
    const openDrifts = drifts.filter((d) => !d.resolved).length;
    const liveOps = operators.filter((o) => !o.killed).length;
    const avgScore = operators.length
      ? operators.reduce((s, o) => s + (o.baseline[o.baseline.length - 1]?.v ?? 0), 0) / operators.length
      : 0;
    const status = globalKilled ? "LOCKDOWN" : openDrifts > 2 ? "ELEVATED" : avgScore < 0.7 ? "WATCH" : "NOMINAL";
    return { recentReqs, openDrifts, liveOps, avgScore, status, blocks: ledger[0]?.block ?? 0 };
  }, [access, ledger, drifts, operators, globalKilled, now]);

  const statusColor =
    stats.status === "LOCKDOWN" ? "text-destructive border-destructive/60 bg-destructive/10 shadow-glow-destructive" :
    stats.status === "ELEVATED" ? "text-accent border-accent/60 bg-accent/10" :
    stats.status === "WATCH"    ? "text-warning border-warning/60 bg-warning/10" :
                                  "text-success border-success/60 bg-success/10";

  return (
    <section className="border-t border-b border-border/60 bg-background/80 backdrop-blur-sm sticky top-0 z-30">
      <div className="container py-2.5">
        <div className="flex items-center gap-3 flex-wrap font-mono text-[10px]">
          <div className={`flex items-center gap-2 px-3 py-1.5 border ${statusColor} tracking-widest`}>
            <Radio className={`h-3 w-3 ${globalKilled ? "animate-pulse" : ""}`} />
            MISSION_STATE · {stats.status}
          </div>

          <Cell icon={<Activity className="h-3 w-3" />} label="REQ/30s" value={stats.recentReqs} />
          <Cell icon={<ShieldCheck className="h-3 w-3" />} label="OPS_LIVE" value={`${stats.liveOps}/${operators.length}`} />
          <Cell label="TRUST_AVG" value={`${(stats.avgScore * 100).toFixed(0)}%`}
            tone={stats.avgScore < 0.55 ? "bad" : stats.avgScore < 0.75 ? "warn" : "ok"} />
          <Cell label="DRIFTS_OPEN" value={stats.openDrifts}
            tone={stats.openDrifts > 2 ? "bad" : stats.openDrifts > 0 ? "warn" : "ok"} />
          <Cell label="LEDGER_BLK" value={`#${stats.blocks}`} accent />
          <Cell icon={<Zap className="h-3 w-3" />} label="KILLS" value={killCount}
            tone={killCount > 0 ? "warn" : undefined} />

          <div className="ml-auto flex items-center gap-2 text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-dot" />
            <span className="tracking-widest">UPLINK · {new Date(now).toISOString().slice(11, 19)}Z</span>
          </div>
        </div>
      </div>
    </section>
  );
};

const Cell = ({ icon, label, value, tone, accent }: {
  icon?: React.ReactNode; label: string; value: string | number;
  tone?: "ok" | "warn" | "bad"; accent?: boolean;
}) => {
  const valueColor =
    tone === "bad"  ? "text-destructive" :
    tone === "warn" ? "text-warning" :
    tone === "ok"   ? "text-success" :
    accent          ? "text-primary text-glow" :
                      "text-foreground";
  return (
    <div className="flex items-center gap-2 px-2.5 py-1.5 border border-border/60 bg-surface/40">
      {icon && <span className="text-muted-foreground">{icon}</span>}
      <span className="text-muted-foreground tracking-widest">{label}</span>
      <span className={valueColor}>{value}</span>
    </div>
  );
};

export default MissionControlHUD;
