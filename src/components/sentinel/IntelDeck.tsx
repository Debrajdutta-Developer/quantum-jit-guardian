import AccessRequestLog from "./AccessRequestLog";
import PQCLedgerViewer from "./PQCLedgerViewer";
import TrustDriftTimeline from "./TrustDriftTimeline";
import OperatorBaseline from "./OperatorBaseline";
import ThreatIntelFeed from "./ThreatIntelFeed";
import QuantumKeyRotation from "./QuantumKeyRotation";
import { LiveSvidPanel, LiveRequestsPanel } from "./LiveBackendPanels";
import RealtimeDiagnostics from "./RealtimeDiagnostics";
import { useSentinel } from "./SentinelState";
import { Button } from "@/components/ui/button";
import { AlertOctagon } from "lucide-react";

const IntelDeck = () => {
  const { globalKilled, resetKillSwitch } = useSentinel();
  return (
    <section id="intel" className="relative py-24 border-t border-border/60 bg-surface/30">
      <div className="container">
        <div className="flex items-end justify-between mb-12 flex-wrap gap-4">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-3">// INTEL_DECK — TELEMETRY</div>
            <h2 className="font-display text-4xl md:text-5xl font-light tracking-tight">
              Forensic <span className="text-primary text-glow">surface.</span>
            </h2>
          </div>
          <p className="max-w-sm font-mono text-xs text-muted-foreground">
            All modules wired to the same bus. Pull the kill-switch in Ops Deck and watch every panel react.
          </p>
        </div>

        {globalKilled && (
          <div className="mb-6 border border-destructive bg-destructive/10 shadow-glow-destructive p-4 flex items-center justify-between gap-4 font-mono text-xs">
            <div className="flex items-center gap-3 text-destructive">
              <AlertOctagon className="h-5 w-5 animate-pulse" />
              <div>
                <div className="text-sm tracking-widest">GLOBAL_KILL_SWITCH · ENGAGED</div>
                <div className="text-destructive/80 mt-0.5">All SVIDs revoked · access log shows KILLED entries · ledger logging breach.</div>
              </div>
            </div>
            <Button variant="hero" onClick={resetKillSwitch}>RESET PROTOCOL</Button>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-px bg-border/70 border border-border/70">
          <AccessRequestLog />
          <PQCLedgerViewer />
          <TrustDriftTimeline />
          <OperatorBaseline />
          <ThreatIntelFeed />
          <QuantumKeyRotation />
          <LiveSvidPanel />
          <LiveRequestsPanel />
          <RealtimeDiagnostics />
        </div>
      </div>
    </section>
  );
};

export default IntelDeck;
