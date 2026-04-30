import { useMemo, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useSentinel, type AccessStatus } from "./SentinelState";
import { Search } from "lucide-react";

const STATUS_STYLE: Record<AccessStatus, string> = {
  ALLOW: "text-success",
  DENY: "text-warning",
  REVOKE: "text-destructive",
  KILLED: "text-destructive",
};

const STATUS_GLYPH: Record<AccessStatus, string> = {
  ALLOW: "✓",
  DENY: "✕",
  REVOKE: "⊘",
  KILLED: "☠",
};

const fmtTs = (t: number) => new Date(t).toISOString().slice(11, 23) + "Z";

const AccessRequestLog = () => {
  const { access, globalKilled } = useSentinel();
  const [filter, setFilter] = useState<"ALL" | AccessStatus>("ALL");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    return access.filter((r) => {
      if (filter !== "ALL" && r.status !== filter) return false;
      if (!q) return true;
      const hay = `${r.actor} ${r.resource} ${r.origin} ${r.method}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
  }, [access, filter, q]);

  const counts = useMemo(() => {
    return access.reduce(
      (acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }),
      { ALLOW: 0, DENY: 0, REVOKE: 0, KILLED: 0 } as Record<AccessStatus, number>,
    );
  }, [access]);

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.01" title="ACCESS_REQUEST_LOG" subtitle="Streaming request audit · live mesh interception." />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4 font-mono text-[10px]">
        {(["ALL", "ALLOW", "DENY", "REVOKE", "KILLED"] as const).map((s) => {
          const n = s === "ALL" ? access.length : counts[s as AccessStatus];
          const active = filter === s;
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`p-2 border text-left transition-all ${
                active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
              }`}
            >
              <div className="tracking-widest">{s}</div>
              <div className={`text-base mt-0.5 ${active ? "text-primary text-glow" : "text-foreground"}`}>{n}</div>
            </button>
          );
        })}
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="filter actor / resource / origin…"
          className="w-full bg-background border border-border pl-9 pr-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
        />
      </div>

      <div className="border border-border bg-background/40 overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border/60 font-mono text-[10px] tracking-widest text-muted-foreground bg-background/40">
            <div className="col-span-2">TIME</div>
            <div className="col-span-2">ACTOR</div>
            <div className="col-span-1">METH</div>
            <div className="col-span-3">RESOURCE</div>
            <div className="col-span-2">ORIGIN</div>
            <div className="col-span-1">LAT</div>
            <div className="col-span-1">STATE</div>
          </div>
          <div className="max-h-[360px] overflow-y-auto divide-y divide-border/40">
            {rows.length === 0 && (
              <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center">// no requests match filter</div>
            )}
            {rows.map((r, i) => (
              <div key={r.id} className="grid grid-cols-12 gap-2 px-3 py-2 font-mono text-[11px] hover:bg-primary/5"
                style={{ opacity: i === 0 ? 1 : Math.max(0.55, 1 - i * 0.015) }}>
                <div className="col-span-2 text-foreground">{fmtTs(r.ts)}</div>
                <div className="col-span-2 text-primary-glow truncate">{r.actor}</div>
                <div className="col-span-1 text-muted-foreground">{r.method}</div>
                <div className="col-span-3 text-foreground truncate">{r.resource}</div>
                <div className="col-span-2 text-muted-foreground truncate">{r.origin}</div>
                <div className="col-span-1 text-muted-foreground">{r.latencyMs}ms</div>
                <div className={`col-span-1 ${STATUS_STYLE[r.status]}`}>
                  {STATUS_GLYPH[r.status]} {r.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {globalKilled && (
        <div className="mt-3 border border-destructive/60 bg-destructive/10 p-2.5 font-mono text-[11px] text-destructive shadow-glow-destructive">
          ⚠ GLOBAL_KILL_SWITCH active · all sessions auto-revoked at the broker
        </div>
      )}
    </section>
  );
};

export default AccessRequestLog;
