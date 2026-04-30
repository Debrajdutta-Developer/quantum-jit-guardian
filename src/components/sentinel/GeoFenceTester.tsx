import { useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { Button } from "@/components/ui/button";
import { MapPin, ShieldCheck, ShieldX } from "lucide-react";

type Region = { id: string; name: string; cx: number; cy: number; r: number; allowed: boolean };

const project = (lat: number, lon: number) => ({
  x: ((lon + 180) / 360) * 600,
  y: ((90 - lat) / 180) * 300,
});

const REGIONS: Region[] = [
  { id: "eu-central", name: "EU_CENTRAL_1", ...project(50, 10),  r: 38, allowed: true },
  { id: "us-east",    name: "US_EAST_1",    ...project(38, -77), r: 42, allowed: true },
  { id: "ap-south",   name: "AP_SOUTH_1",   ...project(20, 78),  r: 38, allowed: true },
  { id: "sa-east",    name: "SA_EAST_1",    ...project(-15, -55),r: 36, allowed: false },
  { id: "af-north",   name: "AF_NORTH_1",   ...project(15, 20),  r: 36, allowed: false },
] as any;

const PROBES = [
  { id: "berlin",    label: "Berlin · DE",    lat: 52.5,  lon: 13.4 },
  { id: "ny",        label: "New York · US",  lat: 40.7,  lon: -74.0 },
  { id: "mumbai",    label: "Mumbai · IN",    lat: 19.0,  lon: 72.8 },
  { id: "saopaulo",  label: "São Paulo · BR", lat: -23.5, lon: -46.6 },
  { id: "lagos",     label: "Lagos · NG",     lat: 6.5,   lon: 3.4 },
  { id: "tokyo",     label: "Tokyo · JP",     lat: 35.7,  lon: 139.7 },
];

const GeoFenceTester = () => {
  const [probe, setProbe] = useState<typeof PROBES[number] | null>(null);
  const [verdict, setVerdict] = useState<null | { allowed: boolean; region?: Region }>(null);

  const test = (p: typeof PROBES[number]) => {
    setProbe(p);
    const pp = project(p.lat, p.lon);
    let inside: Region | undefined;
    for (const r of REGIONS) {
      const d = Math.hypot(r.cx - pp.x, r.cy - pp.y);
      if (d <= r.r) { inside = r; break; }
    }
    setVerdict({ allowed: !!inside?.allowed, region: inside });
  };

  return (
    <div className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="M.05" title="GEOFENCE_TESTER" subtitle="Verify token activation against secure perimeters." />

      <div className="relative border border-border bg-background/40 mb-4 overflow-hidden">
        <svg viewBox="0 0 600 300" className="w-full h-auto block">
          <defs>
            <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.7" fill="hsl(178 100% 52% / 0.25)" />
            </pattern>
          </defs>
          <rect width="600" height="300" fill="hsl(220 50% 5%)" />
          <rect width="600" height="300" fill="url(#dots)" />

          {REGIONS.map((r) => (
            <g key={r.id}>
              <circle cx={r.cx} cy={r.cy} r={r.r}
                fill={r.allowed ? "hsl(142 80% 48% / 0.1)" : "hsl(0 90% 60% / 0.08)"}
                stroke={r.allowed ? "hsl(142 80% 48%)" : "hsl(0 90% 60%)"}
                strokeWidth="1" strokeDasharray="3 3" />
              <text x={r.cx} y={r.cy - r.r - 4} textAnchor="middle"
                fontFamily="JetBrains Mono" fontSize="8"
                fill={r.allowed ? "hsl(142 80% 48%)" : "hsl(0 90% 60%)"}
                letterSpacing="1.5">
                {r.name} · {r.allowed ? "ALLOW" : "DENY"}
              </text>
            </g>
          ))}

          {probe && (() => {
            const p = project(probe.lat, probe.lon);
            const color = verdict?.allowed ? "hsl(142 80% 48%)" : "hsl(0 90% 60%)";
            return (
              <g>
                <circle cx={p.x} cy={p.y} r="14" fill="none" stroke={color} strokeOpacity="0.4">
                  <animate attributeName="r" from="6" to="22" dur="1.4s" repeatCount="indefinite" />
                  <animate attributeName="stroke-opacity" from="0.7" to="0" dur="1.4s" repeatCount="indefinite" />
                </circle>
                <circle cx={p.x} cy={p.y} r="4" fill={color}
                  style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
                <text x={p.x + 8} y={p.y - 6} fontFamily="JetBrains Mono" fontSize="9" fill="hsl(180 40% 92%)">
                  {probe.label}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">REQUEST_ORIGIN</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {PROBES.map((p) => (
              <button
                key={p.id}
                onClick={() => test(p)}
                className={`font-mono text-[11px] py-2 px-2 border transition-all text-left ${
                  probe?.id === p.id
                    ? "border-primary text-primary bg-primary/10"
                    : "border-border text-muted-foreground hover:border-primary/50 hover:text-primary"
                }`}
              >
                <MapPin className="inline h-3 w-3 mr-1" />
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="font-mono text-[10px] tracking-widest text-muted-foreground mb-2">VERDICT</div>
          {verdict ? (
            <div
              className={`p-3 border font-mono text-xs space-y-1 ${
                verdict.allowed
                  ? "border-success/60 bg-success/5 text-success shadow-[0_0_18px_hsl(142_80%_48%/0.35)]"
                  : "border-destructive/60 bg-destructive/5 text-destructive shadow-glow-destructive"
              }`}
            >
              <div className="flex items-center gap-2 text-sm">
                {verdict.allowed ? <ShieldCheck className="h-4 w-4" /> : <ShieldX className="h-4 w-4" />}
                {verdict.allowed ? "TOKEN_ACTIVATED" : "ACTIVATION_DENIED"}
              </div>
              <div className="text-muted-foreground">zone: <span className="text-foreground">{verdict.region?.name ?? "OUT_OF_PERIMETER"}</span></div>
              <div className="text-muted-foreground">policy: <span className="text-foreground">{verdict.allowed ? "geo_allow" : "geo_deny"}</span></div>
              <div className="text-muted-foreground">action: <span className="text-foreground">{verdict.allowed ? "issue_svid" : "silent_revoke + alert"}</span></div>
            </div>
          ) : (
            <div className="p-3 border border-border bg-background/40 font-mono text-xs text-muted-foreground">
              // select a probe to test perimeter
            </div>
          )}
          <Button
            variant="ghostly"
            className="w-full mt-2"
            onClick={() => { setProbe(null); setVerdict(null); }}
            disabled={!probe}
          >
            CLEAR
          </Button>
        </div>
      </div>
    </div>
  );
};

export default GeoFenceTester;
