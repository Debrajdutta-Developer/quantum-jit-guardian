import { ModuleHeader } from "./HotTokenForge";
import { useRealtimeDiagnostics } from "@/hooks/useRealtimeDiagnostics";
import { Activity } from "lucide-react";

const fmtAgo = (t: number | null) => {
  if (!t) return "—";
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
};

const statusColor = (s: string) => {
  if (s === "SUBSCRIBED") return "text-success";
  if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") return "text-destructive";
  if (s === "CLOSED") return "text-muted-foreground";
  return "text-warning";
};

const RealtimeDiagnostics = () => {
  const channels = useRealtimeDiagnostics();
  // re-render every second so "ago" stays fresh
  const tickHook = useTick();
  void tickHook;

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.07" title="REALTIME_DIAGNOSTICS" subtitle="Live channel registry · ordering & cleanup verification." />
      <div className="grid grid-cols-3 gap-px bg-border/70 border border-border/70 mb-4 font-mono text-[11px]">
        <div className="bg-background/40 p-3">
          <div className="text-muted-foreground tracking-widest text-[10px]">ACTIVE_SUBSCRIPTIONS</div>
          <div className="text-primary text-glow text-2xl font-light mt-1">{channels.length}</div>
        </div>
        <div className="bg-background/40 p-3">
          <div className="text-muted-foreground tracking-widest text-[10px]">SUBSCRIBED</div>
          <div className="text-success text-2xl font-light mt-1">
            {channels.filter((c) => c.status === "SUBSCRIBED").length}
          </div>
        </div>
        <div className="bg-background/40 p-3">
          <div className="text-muted-foreground tracking-widest text-[10px]">LAST_EVENT</div>
          <div className="text-primary-glow text-sm font-light mt-2">
            {fmtAgo(channels.reduce<number | null>((a, c) => (c.lastEventAt && (!a || c.lastEventAt > a) ? c.lastEventAt : a), null))}
          </div>
        </div>
      </div>
      <div className="border border-border bg-background/40 max-h-[260px] overflow-auto divide-y divide-border/40">
        {channels.length === 0 && (
          <div className="px-3 py-8 font-mono text-xs text-muted-foreground text-center flex flex-col items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <span>// no active realtime channels</span>
          </div>
        )}
        {channels.map((c) => (
          <div key={c.name} className="px-3 py-2 font-mono text-[11px] hover:bg-primary/5">
            <div className="flex justify-between gap-2">
              <span className="text-primary-glow truncate">{c.name}</span>
              <span className={`text-[10px] tracking-widest shrink-0 ${statusColor(c.status)}`}>{c.status}</span>
            </div>
            <div className="text-muted-foreground mt-0.5 flex justify-between">
              <span>tag: {c.tag} · up {fmtAgo(c.createdAt)}</span>
              <span>last evt: {fmtAgo(c.lastEventAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

import { useEffect, useState } from "react";
function useTick() {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
}

export default RealtimeDiagnostics;
