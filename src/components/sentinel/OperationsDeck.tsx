import HotTokenForge from "./HotTokenForge";
import TrustBoundaryMap from "./TrustBoundaryMap";
import KillSwitchPanel from "./KillSwitchPanel";
import BiometricBinding from "./BiometricBinding";
import GeoFenceTester from "./GeoFenceTester";

const OperationsDeck = () => {
  return (
    <section id="ops" className="relative py-24 border-t border-border/60">
      <div className="container">
        <div className="flex items-end justify-between mb-12 flex-wrap gap-4">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-3">// OPS_DECK — INTERACTIVE</div>
            <h2 className="font-display text-4xl md:text-5xl font-light tracking-tight">
              Operate the <span className="text-primary text-glow">protocol.</span>
            </h2>
          </div>
          <p className="max-w-sm font-mono text-xs text-muted-foreground">
            Five live modules. Forge tokens, watch the mesh, pull the kill-switch, bind biometrics, test perimeters.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-px bg-border/70 border border-border/70">
          <HotTokenForge />
          <TrustBoundaryMap />
          <KillSwitchPanel />
          <BiometricBinding />
          <GeoFenceTester />
        </div>
      </div>
    </section>
  );
};

export default OperationsDeck;
