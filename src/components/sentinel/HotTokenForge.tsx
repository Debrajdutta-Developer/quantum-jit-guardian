import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { KeyRound, RefreshCw, Copy, Check } from "lucide-react";

const hex = (n: number) => {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
};

const fmt = (s: number) => {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `00:${m}:${ss}`;
};

const HotTokenForge = () => {
  const [ttl, setTtl] = useState(15 * 60);
  const [scope, setScope] = useState("read:vault");
  const [token, setToken] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [copied, setCopied] = useState(false);

  const decoded = useMemo(() => {
    if (!token) return null;
    return {
      iss: "spiffe://vault.ghost",
      sub: `spiffe://vault.ghost/op/${token.split(".")[2] ?? "demo"}`,
      scope,
      ttl,
      sig: "NOT SIGNED (demo only)",
      kem: "NOT USED (demo only)",
      jti: token.slice(-12),
    };
  }, [token, scope, ttl]);

  useEffect(() => {
    if (!token) return;
    const i = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setToken(null);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(i);
  }, [token]);

  const forge = () => {
    setToken(`demo.svid.${hex(8)}.${hex(24)}`);
    setRemaining(ttl);
    setCopied(false);
  };

  const copy = () => {
    if (!token) return;
    navigator.clipboard?.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-surface/60 p-6 scanline">
      <ModuleHeader code="M.01" title="HOT_TOKEN_FORGE" subtitle="SIMULATION ONLY — displays a demo token; no SVID is issued or signed." />

      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        <div>
          <label className="font-mono text-[10px] tracking-widest text-muted-foreground">TTL_WINDOW</label>
          <div className="grid grid-cols-4 gap-1 mt-2">
            {[15, 30, 45, 60].map((m) => (
              <button
                key={m}
                onClick={() => setTtl(m * 60)}
                disabled={!!token}
                className={`font-mono text-xs py-2 border transition-all ${
                  ttl === m * 60
                    ? "border-primary text-primary bg-primary/10 shadow-glow-primary"
                    : "border-border text-muted-foreground hover:border-primary/50 hover:text-primary"
                } disabled:opacity-40`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="font-mono text-[10px] tracking-widest text-muted-foreground">ACCESS_SCOPE</label>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            disabled={!!token}
            className="mt-2 w-full bg-background border border-border font-mono text-xs px-3 py-2 text-foreground focus:border-primary focus:outline-none disabled:opacity-40"
          >
            <option>read:vault</option>
            <option>write:vault</option>
            <option>admin:mesh</option>
            <option>egress:proxy</option>
            <option>sign:payload</option>
          </select>
        </div>
      </div>

      <div className="border border-border bg-background/40 p-4 mb-4 min-h-[120px]">
        {token ? (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] tracking-widest text-warning">● SIMULATED</span>
              <span className="font-mono text-xs text-primary text-glow">{fmt(remaining)}</span>
            </div>
            <div className="font-mono text-xs text-primary-glow break-all mb-3">{token}</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
              {decoded && Object.entries(decoded).map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span>{k}:</span>
                  <span className="text-foreground truncate">{String(v)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 h-1 bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-1000"
                style={{ width: `${(remaining / ttl) * 100}%` }}
              />
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full font-mono text-xs text-muted-foreground">
            // no_token_forged · awaiting_directive
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="hero" onClick={forge} disabled={!!token} className="flex-1">
          <KeyRound className="mr-1 h-4 w-4" /> {token ? "FORGED" : "FORGE TOKEN"}
        </Button>
        <Button variant="ghostly" onClick={copy} disabled={!token} size="icon">
          {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
        </Button>
        <Button variant="alert" onClick={() => { setToken(null); setRemaining(0); }} disabled={!token} size="icon">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export const ModuleHeader = ({ code, title, subtitle }: { code: string; title: string; subtitle: string }) => (
  <div className="mb-5">
    <div className="flex items-center justify-between">
      <span className="font-mono text-[10px] tracking-[0.25em] text-primary">{title}</span>
      <span className="font-mono text-[10px] text-muted-foreground">{code}</span>
    </div>
    <p className="font-mono text-[11px] text-muted-foreground mt-1">// {subtitle}</p>
    <div className="divider-line mt-3" />
  </div>
);

export default HotTokenForge;
