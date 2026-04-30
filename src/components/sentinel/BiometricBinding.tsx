import { useEffect, useState } from "react";
import { ModuleHeader } from "./HotTokenForge";
import { Button } from "@/components/ui/button";
import { Fingerprint, Usb, Check, X } from "lucide-react";

type Stage = "idle" | "scanning" | "matched" | "rejected";

const BiometricBinding = () => {
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [keyId] = useState("yk_5C-NFC · 0x7af2");
  const [bindings, setBindings] = useState(0);

  useEffect(() => {
    if (stage !== "scanning") return;
    setProgress(0);
    const i = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(i);
          const ok = Math.random() > 0.2;
          setStage(ok ? "matched" : "rejected");
          if (ok) setBindings((b) => b + 1);
          return 100;
        }
        return p + 4;
      });
    }, 60);
    return () => clearInterval(i);
  }, [stage]);

  const start = () => setStage("scanning");
  const reset = () => { setStage("idle"); setProgress(0); };

  const ringColor =
    stage === "matched" ? "hsl(142 80% 48%)"
    : stage === "rejected" ? "hsl(0 90% 60%)"
    : stage === "scanning" ? "hsl(178 100% 52%)"
    : "hsl(200 50% 18%)";

  return (
    <div className="bg-surface/60 p-6">
      <ModuleHeader code="M.04" title="BIOMETRIC_BINDING" subtitle="FIDO2 hardware key · operator hash → SVID lock." />

      <div className="grid sm:grid-cols-2 gap-5 items-center mb-5">
        <div className="relative aspect-square max-w-[200px] mx-auto w-full">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <circle cx="100" cy="100" r="90" fill="none" stroke="hsl(200 50% 18%)" strokeWidth="2" />
            <circle
              cx="100" cy="100" r="90"
              fill="none" stroke={ringColor} strokeWidth="2.5"
              strokeDasharray={2 * Math.PI * 90}
              strokeDashoffset={2 * Math.PI * 90 * (1 - progress / 100)}
              transform="rotate(-90 100 100)"
              style={{ transition: "stroke-dashoffset 60ms linear, stroke 300ms", filter: stage !== "idle" ? `drop-shadow(0 0 8px ${ringColor})` : "none" }}
            />
            <foreignObject x="50" y="50" width="100" height="100">
              <div className="w-full h-full flex items-center justify-center">
                {stage === "matched" ? (
                  <Check className="h-14 w-14 text-success" />
                ) : stage === "rejected" ? (
                  <X className="h-14 w-14 text-destructive" />
                ) : (
                  <Fingerprint className={`h-14 w-14 ${stage === "scanning" ? "text-primary animate-pulse" : "text-muted-foreground"}`} />
                )}
              </div>
            </foreignObject>
          </svg>
        </div>

        <div className="space-y-3 font-mono text-xs">
          <Row k="hardware_key" v={keyId} />
          <Row k="attestation" v="packed · ES256" />
          <Row k="biometric_hash" v={stage === "matched" ? `0x${"f3a9c1e4b2d8".repeat(1)}` : "—"} />
          <Row k="rp_id" v="vault.ghost" />
          <Row k="state" v={
            stage === "idle" ? "AWAITING_TOUCH"
            : stage === "scanning" ? "SCANNING…"
            : stage === "matched" ? "BOUND ✓"
            : "REJECTED ⊘"
          } accent={stage === "matched"} alert={stage === "rejected"} />
          <Row k="bindings_total" v={bindings.toString()} />
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="hero"
          className="flex-1"
          onClick={start}
          disabled={stage === "scanning"}
        >
          <Usb className="mr-1 h-4 w-4" />
          {stage === "scanning" ? "SCANNING…" : "TOUCH HARDWARE KEY"}
        </Button>
        <Button variant="ghostly" onClick={reset} disabled={stage === "idle" || stage === "scanning"}>
          RESET
        </Button>
      </div>
    </div>
  );
};

const Row = ({ k, v, accent, alert }: { k: string; v: string; accent?: boolean; alert?: boolean }) => (
  <div className="flex justify-between gap-3 border-b border-border/50 pb-1.5">
    <span className="text-muted-foreground">{k}</span>
    <span className={`truncate ${alert ? "text-destructive" : accent ? "text-success" : "text-foreground"}`}>
      {v}
    </span>
  </div>
);

export default BiometricBinding;
