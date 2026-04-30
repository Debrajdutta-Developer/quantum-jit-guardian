import { ModuleHeader } from "./HotTokenForge";
import { Button } from "@/components/ui/button";
import { ShieldOff, ShieldCheck, Power } from "lucide-react";
import { useSentinel } from "./SentinelState";

const KillSwitchPanel = () => {
  const { operators, killOperator, restoreOperator, triggerKillSwitch, resetKillSwitch, globalKilled, killCount } = useSentinel();

  const activeCount = operators.filter((o) => !o.killed).length;

  return (
    <div className="bg-surface/60 p-6">
      <ModuleHeader code="M.03" title="KILL_SWITCH_PANEL" subtitle="Global broadcast · sub-120ms revocation across mesh." />

      <div className="grid grid-cols-3 gap-2 mb-4 font-mono text-[10px]">
        <KStat label="ACTIVE_OPS" value={activeCount.toString()} accent />
        <KStat label="KILL_COUNT" value={killCount.toString()} alert={killCount > 0} />
        <KStat label="GLOBAL" value={globalKilled ? "ENGAGED" : "STANDBY"} alert={globalKilled} />
      </div>

      <div className="border border-border bg-background/40 divide-y divide-border/50 mb-4 max-h-[220px] overflow-y-auto">
        {operators.map((o) => {
          const v = o.baseline[o.baseline.length - 1]?.v ?? 0;
          return (
            <div key={o.id} className="px-3 py-2 font-mono text-xs">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${o.killed ? "bg-destructive" : "bg-success animate-pulse-dot"}`} />
                  <span className="text-foreground">{o.alias}</span>
                </div>
                {o.killed ? (
                  <Button variant="hero" size="sm" className="h-6 px-2 text-[10px]" onClick={() => restoreOperator(o.id)}>
                    RESTORE
                  </Button>
                ) : (
                  <Button variant="alert" size="sm" className="h-6 px-2 text-[10px]" onClick={() => killOperator(o.id)}>
                    KILL
                  </Button>
                )}
              </div>
              <div className="h-1 bg-muted overflow-hidden">
                <div
                  className={`h-full transition-all duration-700 ${
                    o.killed ? "bg-destructive" : v > 0.75 ? "bg-success" : v > 0.55 ? "bg-warning" : "bg-destructive"
                  }`}
                  style={{ width: `${v * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {globalKilled ? (
          <Button variant="hero" onClick={resetKillSwitch} className="col-span-2">
            <ShieldCheck className="mr-1 h-4 w-4" /> RESET PROTOCOL · RE-ATTEST ALL
          </Button>
        ) : (
          <Button variant="alert" onClick={() => triggerKillSwitch()} className="col-span-2">
            <Power className="mr-1 h-4 w-4" /> ENGAGE GLOBAL KILL-SWITCH
          </Button>
        )}
      </div>

      {globalKilled && (
        <div className="mt-3 border border-destructive/60 bg-destructive/10 p-2.5 font-mono text-[10px] text-destructive shadow-glow-destructive flex items-start gap-2">
          <ShieldOff className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>BROADCAST: all SVIDs revoked · access log streaming KILLED · ledger sealing breach event · operator baselines collapsed.</span>
        </div>
      )}
    </div>
  );
};

const KStat = ({ label, value, accent, alert }: { label: string; value: string; accent?: boolean; alert?: boolean }) => (
  <div className="border border-border bg-background/40 p-2 font-mono">
    <div className="text-muted-foreground tracking-widest">{label}</div>
    <div className={`text-base mt-0.5 ${alert ? "text-destructive" : accent ? "text-primary text-glow" : "text-foreground"}`}>
      {value}
    </div>
  </div>
);

export default KillSwitchPanel;
