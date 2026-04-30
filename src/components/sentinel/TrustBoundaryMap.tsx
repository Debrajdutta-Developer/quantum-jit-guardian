import { useEffect, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { Button } from "@/components/ui/button";
import { Radar, AlertTriangle } from "lucide-react";

type Node = { id: string; x: number; y: number; zone: string; trust: number };

const NODES: Node[] = [
  { id: "api-gw",     x: 120, y: 80,  zone: "edge",    trust: 0.98 },
  { id: "auth-svc",   x: 240, y: 140, zone: "core",    trust: 0.99 },
  { id: "payments",   x: 360, y: 90,  zone: "core",    trust: 0.96 },
  { id: "ml-trainer", x: 200, y: 240, zone: "compute", trust: 0.91 },
  { id: "kafka",      x: 340, y: 220, zone: "compute", trust: 0.95 },
  { id: "vault-core", x: 480, y: 160, zone: "secure",  trust: 1.0  },
  { id: "egress",     x: 80,  y: 200, zone: "edge",    trust: 0.93 },
];

const EDGES: [string, string][] = [
  ["api-gw", "auth-svc"],
  ["auth-svc", "payments"],
  ["auth-svc", "vault-core"],
  ["payments", "vault-core"],
  ["api-gw", "ml-trainer"],
  ["ml-trainer", "kafka"],
  ["kafka", "vault-core"],
  ["egress", "api-gw"],
];

const ZONE_COLOR: Record<string, string> = {
  edge: "hsl(178 100% 52%)",
  core: "hsl(178 100% 65%)",
  compute: "hsl(268 80% 60%)",
  secure: "hsl(38 100% 58%)",
};

const TrustBoundaryMap = () => {
  const [drift, setDrift] = useState<{ from: string; to: string } | null>(null);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const i = setInterval(() => setPulse((p) => p + 1), 1600);
    return () => clearInterval(i);
  }, []);

  const triggerDrift = () => {
    const a = NODES[Math.floor(Math.random() * NODES.length)];
    let b = NODES[Math.floor(Math.random() * NODES.length)];
    while (b.id === a.id) b = NODES[Math.floor(Math.random() * NODES.length)];
    setDrift({ from: a.id, to: b.id });
    setTimeout(() => setDrift(null), 4000);
  };

  const get = (id: string) => NODES.find((n) => n.id === id)!;

  return (
    <div className="bg-surface/60 p-6">
      <ModuleHeader code="M.02" title="TRUST_BOUNDARY_MAP" subtitle="Live mesh topology · drift detection." />

      <div className="relative border border-border bg-background/40 mb-4 overflow-hidden">
        <svg viewBox="0 0 560 320" className="w-full h-auto block grid-bg">
          {/* zones bg */}
          <rect x="20" y="20" width="180" height="280" fill="hsl(178 100% 52% / 0.04)" stroke="hsl(178 100% 52% / 0.2)" strokeDasharray="2 4" />
          <rect x="220" y="20" width="180" height="280" fill="hsl(178 100% 65% / 0.04)" stroke="hsl(178 100% 65% / 0.2)" strokeDasharray="2 4" />
          <rect x="420" y="20" width="120" height="280" fill="hsl(38 100% 58% / 0.05)" stroke="hsl(38 100% 58% / 0.3)" strokeDasharray="2 4" />
          <text x="30" y="38" fontFamily="JetBrains Mono" fontSize="8" fill="hsl(200 15% 55%)" letterSpacing="2">EDGE_ZONE</text>
          <text x="230" y="38" fontFamily="JetBrains Mono" fontSize="8" fill="hsl(200 15% 55%)" letterSpacing="2">CORE_ZONE</text>
          <text x="430" y="38" fontFamily="JetBrains Mono" fontSize="8" fill="hsl(200 15% 55%)" letterSpacing="2">SECURE_ZONE</text>

          {/* edges */}
          {EDGES.map(([a, b], i) => {
            const A = get(a), B = get(b);
            return (
              <line key={i} x1={A.x} y1={A.y} x2={B.x} y2={B.y}
                stroke="hsl(178 100% 52%)" strokeOpacity="0.35" strokeWidth="1" />
            );
          })}

          {/* drift line */}
          {drift && (
            <line
              x1={get(drift.from).x} y1={get(drift.from).y}
              x2={get(drift.to).x}   y2={get(drift.to).y}
              stroke="hsl(0 90% 60%)" strokeWidth="2" strokeDasharray="6 4"
              style={{ filter: "drop-shadow(0 0 6px hsl(0 90% 60%))" }}
            />
          )}

          {/* nodes */}
          {NODES.map((n) => {
            const isDrift = drift && (drift.from === n.id || drift.to === n.id);
            const color = isDrift ? "hsl(0 90% 60%)" : ZONE_COLOR[n.zone];
            return (
              <g key={n.id}>
                <circle cx={n.x} cy={n.y} r={isDrift ? 14 + (pulse % 2) * 4 : 10}
                  fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.2" />
                <circle cx={n.x} cy={n.y} r="3" fill={color} />
                <text x={n.x + 14} y={n.y + 4} fontFamily="JetBrains Mono"
                  fontSize="9" fill="hsl(180 40% 92%)">{n.id}</text>
                <text x={n.x + 14} y={n.y + 14} fontFamily="JetBrains Mono"
                  fontSize="7" fill="hsl(200 15% 55%)">trust={n.trust.toFixed(2)}</text>
              </g>
            );
          })}
        </svg>

        {drift && (
          <div className="absolute top-2 right-2 border border-destructive/60 bg-destructive/10 px-3 py-1.5 font-mono text-[10px] text-destructive shadow-glow-destructive flex items-center gap-2">
            <AlertTriangle className="h-3 w-3" />
            DRIFT: {drift.from} → {drift.to}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4 font-mono text-[10px]">
        <Stat label="NODES" value={NODES.length.toString()} />
        <Stat label="EDGES" value={EDGES.length.toString()} />
        <Stat label="DRIFT_24H" value={drift ? "01" : "00"} alert={!!drift} />
      </div>

      <Button variant="alert" onClick={triggerDrift} className="w-full" disabled={!!drift}>
        <Radar className="mr-1 h-4 w-4" /> SIMULATE BOUNDARY DRIFT
      </Button>
    </div>
  );
};

const Stat = ({ label, value, alert }: { label: string; value: string; alert?: boolean }) => (
  <div className="border border-border bg-background/40 p-2">
    <div className="text-muted-foreground tracking-widest">{label}</div>
    <div className={`text-base mt-0.5 ${alert ? "text-destructive" : "text-foreground"}`}>{value}</div>
  </div>
);

export default TrustBoundaryMap;
