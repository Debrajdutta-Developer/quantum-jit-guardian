import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Power, KeyRound, ShieldAlert } from "lucide-react";

const randHex = (n: number) =>
  Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

const fmt = (s: number) => {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `00:${m}:${ss}`;
};

const Console = () => {
  const [ttl, setTtl] = useState(0);
  const [active, setActive] = useState(false);
  const [svid, setSvid] = useState("—");
  const [behavior, setBehavior] = useState(0.97);
  const [killed, setKilled] = useState(false);

  useEffect(() => {
    if (!active || killed) return;
    const i = setInterval(() => {
      setTtl((t) => (t > 0 ? t - 1 : 0));
      setBehavior((b) => Math.max(0.4, Math.min(0.999, b + (Math.random() - 0.48) * 0.02)));
    }, 1000);
    return () => clearInterval(i);
  }, [active, killed]);

  useEffect(() => {
    if (ttl === 0 && active) {
      setActive(false);
      setSvid("—");
    }
  }, [ttl, active]);

  const provision = () => {
    setKilled(false);
    setSvid(`spiffe://vault.ghost/${randHex(6)}-${randHex(4)}-${randHex(8)}`);
    setTtl(15 * 60);
    setActive(true);
    setBehavior(0.97);
  };

  const kill = () => {
    setKilled(true);
    setActive(false);
    setTtl(0);
    setSvid("REVOKED");
  };

  const status = killed ? "KILL_SWITCH" : active ? "AUTHORIZED" : "DORMANT";
  const statusColor = killed ? "text-destructive" : active ? "text-success" : "text-muted-foreground";

  return (
    <section id="console" className="relative py-24">
      <div className="container">
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-3">// 03 — LIVE_CONSOLE</div>
            <h2 className="font-display text-4xl md:text-5xl font-light tracking-tight">
              JIT broker. <span className="text-primary text-glow">Simulated.</span>
            </h2>
          </div>
          <p className="max-w-sm font-mono text-xs text-muted-foreground">
            Provision an ephemeral identity. Watch it self-destruct. Or trigger the behavioral kill-switch.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-px bg-border/70 border border-border/70">
          {/* Identity panel */}
          <div className="lg:col-span-2 bg-surface/60 p-6 scanline">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">SVID_BROKER</span>
              <span className={`font-mono text-[11px] tracking-widest ${statusColor}`}>● {status}</span>
            </div>

            <div className="font-mono text-xs text-muted-foreground mb-1">workload_identity</div>
            <div className="font-mono text-sm md:text-base text-primary-glow break-all mb-6 min-h-[1.5rem]">
              {svid}
            </div>

            <div className="grid grid-cols-3 gap-3 mb-6">
              <Stat label="TTL_REMAIN" value={active ? fmt(ttl) : "00:00:00"} accent={active} />
              <Stat label="ALGO" value="Kyber1024" />
              <Stat label="SIG" value="Dilithium5" />
            </div>

            <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">
              BEHAVIORAL_CONFIDENCE
            </div>
            <div className="relative h-2 bg-muted overflow-hidden">
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-700 ${
                  behavior > 0.8 ? "bg-success" : behavior > 0.6 ? "bg-warning" : "bg-destructive"
                }`}
                style={{ width: `${behavior * 100}%` }}
              />
            </div>
            <div className="mt-1 font-mono text-[11px] text-muted-foreground">
              {(behavior * 100).toFixed(1)}% match · baseline_v3.fingerprint
            </div>

            <div className="flex flex-wrap gap-3 mt-7">
              <Button variant="hero" onClick={provision} disabled={active}>
                <KeyRound className="mr-1 h-4 w-4" /> PROVISION SVID
              </Button>
              <Button variant="alert" onClick={kill} disabled={!active}>
                <ShieldAlert className="mr-1 h-4 w-4" /> TRIGGER KILL-SWITCH
              </Button>
            </div>
          </div>

          {/* Side panel */}
          <div className="bg-surface/60 p-6">
            <div className="flex items-center gap-2 mb-5">
              <Power className="h-4 w-4 text-primary" />
              <span className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">SESSION_TELEMETRY</span>
            </div>
            <ul className="space-y-3 font-mono text-xs">
              {[
                ["geo_fence", "OK · zone_eu-central-1"],
                ["fido2_bind", "yk_5C-NFC · 0x7af2"],
                ["mesh_peers", "12 attested"],
                ["replay_window", "0 collisions"],
                ["ledger_seq", "#298,441,002"],
                ["pqc_overhead", "+2.1ms p99"],
              ].map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="text-foreground">{v}</span>
                </li>
              ))}
            </ul>
            {killed && (
              <div className="mt-5 border border-destructive/50 bg-destructive/10 p-3 font-mono text-[11px] text-destructive shadow-glow-destructive">
                ⚠ KILL_SWITCH engaged. All neighboring identities flagged for re-attestation.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

const Stat = ({ label, value, accent }: { label: string; value: string; accent?: boolean }) => (
  <div className="border border-border/70 bg-background/40 p-3">
    <div className="font-mono text-[9px] tracking-widest text-muted-foreground">{label}</div>
    <div className={`font-mono text-sm mt-1 ${accent ? "text-primary text-glow" : "text-foreground"}`}>{value}</div>
  </div>
);

export default Console;
