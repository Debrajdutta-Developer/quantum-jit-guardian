import { useEffect, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { Button } from "@/components/ui/button";
import { KeyRound, RotateCw, ShieldCheck } from "lucide-react";

const hex = (n: number) =>
  Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

type Key = {
  id: string;
  alg: "Kyber1024" | "Dilithium5" | "FALCON-512";
  fingerprint: string;
  createdAt: number;
  ttlMs: number;
  scope: string;
};

const ALGS: Key["alg"][] = ["Kyber1024", "Dilithium5", "FALCON-512"];
const SCOPES = ["mesh.kek", "svid.sig", "ledger.seal", "egress.kem"];

const mkKey = (alg: Key["alg"], scope: string, ttlMs: number): Key => ({
  id: `key_${hex(6)}`,
  alg,
  fingerprint: `0x${hex(8)}:${hex(8)}`,
  createdAt: Date.now(),
  ttlMs,
  scope,
});

const QuantumKeyRotation = () => {
  const [keys, setKeys] = useState<Key[]>(() =>
    ALGS.map((a, i) => mkKey(a, SCOPES[i], 30_000 + i * 15_000)),
  );
  const [now, setNow] = useState(Date.now());
  const [autoRotate, setAutoRotate] = useState(true);
  const [rotations, setRotations] = useState(0);

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, []);

  // auto-rotate when key expires
  useEffect(() => {
    if (!autoRotate) return;
    setKeys((prev) =>
      prev.map((k) => {
        const remaining = k.ttlMs - (now - k.createdAt);
        if (remaining <= 0) {
          setRotations((r) => r + 1);
          return mkKey(k.alg, k.scope, k.ttlMs);
        }
        return k;
      }),
    );
  }, [now, autoRotate]);

  const rotateAll = () => {
    setKeys((prev) => prev.map((k) => mkKey(k.alg, k.scope, k.ttlMs)));
    setRotations((r) => r + keys.length);
  };

  const rotateOne = (id: string) => {
    setKeys((prev) => prev.map((k) => k.id === id ? mkKey(k.alg, k.scope, k.ttlMs) : k));
    setRotations((r) => r + 1);
  };

  return (
    <section className="bg-surface/60 p-6 lg:col-span-2">
      <ModuleHeader code="I.06" title="QUANTUM_KEY_ROTATION" subtitle="Lattice key lifecycle · auto-rotate before adversary harvest." />

      <div className="grid grid-cols-3 gap-2 mb-4 font-mono text-[10px]">
        <Stat label="ACTIVE_KEYS" value={keys.length.toString()} />
        <Stat label="ROTATIONS" value={rotations.toString()} accent />
        <Stat label="MODE" value={autoRotate ? "AUTO" : "MANUAL"} accent={autoRotate} />
      </div>

      <div className="space-y-2 mb-3">
        {keys.map((k) => {
          const elapsed = now - k.createdAt;
          const pct = Math.max(0, Math.min(1, 1 - elapsed / k.ttlMs));
          const remainingS = Math.max(0, Math.ceil((k.ttlMs - elapsed) / 1000));
          const danger = pct < 0.2;
          const warn = pct < 0.5;
          return (
            <div key={k.id} className="border border-border bg-background/40 p-3 font-mono text-[11px]">
              <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <KeyRound className={`h-3.5 w-3.5 shrink-0 ${danger ? "text-destructive" : warn ? "text-warning" : "text-primary"}`} />
                  <span className="text-primary-glow">{k.alg}</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-foreground truncate">{k.scope}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={danger ? "text-destructive" : warn ? "text-warning" : "text-success"}>
                    {remainingS}s
                  </span>
                  <Button variant="ghostly" size="sm" className="h-6 px-2 text-[10px]" onClick={() => rotateOne(k.id)}>
                    <RotateCw className="h-3 w-3 mr-1" /> ROTATE
                  </Button>
                </div>
              </div>
              <div className="text-muted-foreground text-[10px] truncate mb-1.5">fp: {k.fingerprint}</div>
              <div className="h-1 bg-muted overflow-hidden">
                <div className={`h-full transition-all duration-200 ${
                  danger ? "bg-destructive" : warn ? "bg-warning" : "bg-primary"
                }`} style={{ width: `${pct * 100}%`, boxShadow: danger ? "0 0 8px hsl(0 90% 60%)" : warn ? "0 0 6px hsl(38 100% 58%)" : "0 0 6px hsl(178 100% 52%)" }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2">
        <Button variant="ghostly" className="flex-1" onClick={() => setAutoRotate((v) => !v)}>
          <ShieldCheck className="h-3.5 w-3.5 mr-1" /> AUTO_ROTATE: {autoRotate ? "ON" : "OFF"}
        </Button>
        <Button variant="hero" className="flex-1" onClick={rotateAll}>
          <RotateCw className="h-3.5 w-3.5 mr-1" /> ROTATE ALL
        </Button>
      </div>
    </section>
  );
};

const Stat = ({ label, value, accent }: { label: string; value: string; accent?: boolean }) => (
  <div className="border border-border bg-background/40 p-2 font-mono">
    <div className="text-muted-foreground tracking-widest">{label}</div>
    <div className={`text-base mt-0.5 ${accent ? "text-primary text-glow" : "text-foreground"}`}>{value}</div>
  </div>
);

export default QuantumKeyRotation;
