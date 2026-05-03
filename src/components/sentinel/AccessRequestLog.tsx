import { useMemo, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { useSentinel } from "./SentinelState";
import { useLiveLedger } from "@/hooks/useVaultLive";
import { Search, Database } from "lucide-react";

const STATUS_STYLE: Record<string, string> = {
  OK: "text-success",
  ALLOW: "text-success",
  DENY: "text-warning",
  REVOKE: "text-destructive",
  ERROR: "text-destructive",
  KILLED: "text-destructive",
};

const fmtTs = (t: string) => new Date(t).toISOString().slice(11, 23) + "Z";

const AccessRequestLog = () => {
  const { globalKilled } = useSentinel();
  const { rows, loading, error } = useLiveLedger(80);
  const [filter, setFilter] = useState<string>("ALL");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (filter !== "ALL" && r.status !== filter) return false;
      if (!q) return true;
      const hay = `${r.actor} ${r.action} ${JSON.stringify(r.payload)}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
  }, [rows, filter, q]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { OK: 0, DENY: 0, REVOKE: 0, ERROR: 0 };
    rows.forEach((r) => { c[r.status] = (c[r.status] ?? 0) + 1; });
    return c;
  }, [rows]);

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.01" title="ACCESS_REQUEST_LOG" subtitle="Live audit stream · ledger_entries · Postgres realtime." />
      {error && (
        <div className="mb-3 border border-warning/60 bg-warning/10 p-2.5 font-mono text-[11px] text-warning">
          ⚠ {error}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4 font-mono text-[10px]">
        {(["ALL", "OK", "DENY", "REVOKE", "ERROR"] as const).map((s) => {
          const n = s === "ALL" ? rows.length : (counts[s] ?? 0);
          const active = filter === s;
          return (
            <button key={s} onClick={() => setFilter(s)}
              className={`p-2 border text-left transition-all ${active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
              <div className="tracking-widest">{s}</div>
              <div className={`text-base mt-0.5 ${active ? "text-primary text-glow" : "text-foreground"}`}>{n}</div>
            </button>
          );
        })}
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="filter actor / action / payload…"
          className="w-full bg-background border border-border pl-9 pr-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none" />
      </div>

      <div className="border border-border bg-background/40 overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border/60 font-mono text-[10px] tracking-widest text-muted-foreground bg-background/40">
            <div className="col-span-1">SEQ</div>
            <div className="col-span-2">TIME</div>
            <div className="col-span-3">ACTOR</div>
            <div className="col-span-2">ACTION</div>
            <div className="col-span-1">STATE</div>
            <div className="col-span-3">HASH</div>
          </div>
          <div className="max-h-[360px] overflow-y-auto divide-y divide-border/40">
            {loading && (
              <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center">// loading ledger…</div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="px-3 py-6 font-mono text-xs text-muted-foreground text-center flex flex-col items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <span>// empty audit chain — submit a clearance request or issue an SVID to populate</span>
              </div>
            )}
            {filtered.map((r) => (
              <div key={r.seq} className="grid grid-cols-12 gap-2 px-3 py-2 font-mono text-[11px] hover:bg-primary/5">
                <div className="col-span-1 text-muted-foreground">#{String(r.seq).slice(-5)}</div>
                <div className="col-span-2 text-foreground">{fmtTs(r.ts)}</div>
                <div className="col-span-3 text-primary-glow truncate">{r.actor}</div>
                <div className="col-span-2 text-foreground truncate">{r.action}</div>
                <div className={`col-span-1 ${STATUS_STYLE[r.status] ?? "text-foreground"}`}>{r.status}</div>
                <div className="col-span-3 text-muted-foreground truncate">{r.hash.slice(0, 16)}…</div>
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
