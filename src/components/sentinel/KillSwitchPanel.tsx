import { useEffect, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { Button } from "@/components/ui/button";
import { ShieldOff, ShieldCheck } from "lucide-react";

type Session = { id: string; actor: string; trust: number; killed: boolean };

const ACTORS = ["op.k.malik", "op.r.chen", "svc.payments", "svc.ml-trainer", "op.n.alvarez", "svc.api-gw"];

const KillSwitchPanel = () => {
  const [sessions, setSessions] = useState<Session[]>(() =>
    ACTORS.map((a, i) => ({
      id: `sess_${i.toString().padStart(3, "0")}`,
      actor: a,
      trust: 0.85 + Math.random() * 0.14,
      killed: false,
    })),
  );
  const [armed, setArmed] = useState(false);
  const [autoKills, setAutoKills] = useState(0);

  useEffect(() => {
    const i = setInterval(() => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.killed) return s;
          const drift = (Math.random() - 0.5) * 0.08;
          const trust = Math.max(0.2, Math.min(0.999, s.trust + drift));
          if (armed && trust < 0.55) {
            setAutoKills((k) => k + 1);
            return { ...s, trust, killed: true };
          }
          return { ...s, trust };
        }),
      );
    }, 1400);
    return () => clearInterval(i);
  }, [armed]);

  const killAll = () => setSessions((prev) => prev.map((s) => ({ ...s, killed: true })));
  const restore = () =>
    setSessions((prev) => prev.map((s) => ({ ...s, killed: false, trust: 0.85 + Math.random() * 0.14 })));

  const activeCount = sessions.filter((s) => !s.killed).length;

  return (
    <div className="bg-surface/60 p-6">
      <ModuleHeader code="M.03" title="KILL_SWITCH_PANEL" subtitle="Behavioral threshold enforcement · sub-120ms revocation." />

      <div className="grid grid-cols-3 gap-2 mb-4 font-mono text-[10px]">
        <KStat label="ACTIVE" value={activeCount.toString()} accent />
        <KStat label="AUTO_KILLS" value={autoKills.toString()} alert={autoKills > 0} />
        <KStat label="ARM_STATE" value={armed ? "ARMED" : "SAFE"} alert={armed} />
      </div>

      <div className="border border-border bg-background/40 divide-y divide-border/50 mb-4 max-h-[260px] overflow-y-auto">
        {sessions.map((s) => (
          <div key={s.id} className="px-3 py-2.5 font-mono text-xs">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className={`h-1.5 w-1.5 rounded-full ${s.killed ? "bg-destructive" : "bg-success animate-pulse-dot"}`} />
                <span className="text-foreground">{s.actor}</span>
                <span className="text-muted-foreground text-[10px]">{s.id}</span>
              </div>
              {s.killed ? (
                <span className="text-destructive text-[10px] tracking-widest">⊘ REVOKED</span>
              ) : (
                <Button
                  variant="alert"
                  size="sm"
                  className="h-6 px-2 text-[10px]"
                  onClick={() => setSessions((p) => p.map((x) => (x.id === s.id ? { ...x, killed: true } : x)))}
                >
                  KILL
                </Button>
              )}
            </div>
            <div className="h-1 bg-muted overflow-hidden">
              <div
                className={`h-full transition-all duration-700 ${
                  s.killed ? "bg-destructive" : s.trust > 0.75 ? "bg-success" : s.trust > 0.55 ? "bg-warning" : "bg-destructive"
                }`}
                style={{ width: `${s.trust * 100}%` }}
              />
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              behavioral_score: {(s.trust * 100).toFixed(1)}%
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button
          variant={armed ? "alert" : "ghostly"}
          onClick={() => setArmed((a) => !a)}
          className="col-span-1"
        >
          {armed ? <ShieldOff className="mr-1 h-4 w-4" /> : <ShieldCheck className="mr-1 h-4 w-4" />}
          {armed ? "DISARM" : "ARM"}
        </Button>
        <Button variant="alert" onClick={killAll} className="col-span-1">
          KILL ALL
        </Button>
        <Button variant="hero" onClick={restore} className="col-span-1">
          RESTORE
        </Button>
      </div>
    </div>
  );
};

const KStat = ({ label, value, accent, alert }: { label: string; value: string; accent?: boolean; alert?: boolean }) => (
  <div className="border border-border bg-background/40 p-2">
    <div className="text-muted-foreground tracking-widest">{label}</div>
    <div
      className={`text-base mt-0.5 ${
        alert ? "text-destructive" : accent ? "text-primary text-glow" : "text-foreground"
      }`}
    >
      {value}
    </div>
  </div>
);

export default KillSwitchPanel;
