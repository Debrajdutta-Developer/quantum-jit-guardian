import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import ArchitectContact from "./ArchitectContact";

const CallToAction = () => {
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState<"clearance" | "contact">("clearance");
  const fire = (i: "clearance" | "contact") => { setIntent(i); setOpen(true); };

  return (
    <section className="relative py-28 overflow-hidden">
      <ArchitectContact open={open} onOpenChange={setOpen} intent={intent} />
      <div className="absolute inset-0 bg-gradient-quantum opacity-50" />
      <div className="container relative">
        <div className="panel corner-frame max-w-3xl mx-auto text-center p-10 md:p-16 scanline">
          <span className="corner-tl" /><span className="corner-br" />
          <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-5">
            // FINAL_DIRECTIVE
          </div>
          <h2 className="font-display text-3xl md:text-5xl font-light leading-tight">
            Zero permanent access.<br />
            Zero legacy encryption.<br />
            <span className="text-primary text-glow">Total strategic restraint.</span>
          </h2>
          <p className="mt-6 max-w-lg mx-auto text-muted-foreground">
            The Ghost Protocol is not a product. It is a doctrine — codified into infrastructure.
            Request a clearance briefing for your organization.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Button variant="hero" size="lg" onClick={() => fire("clearance")}>
              REQUEST CLEARANCE <ArrowUpRight className="ml-1 h-4 w-4" />
            </Button>
            <Button variant="ghostly" size="lg" onClick={() => fire("contact")}>CONTACT ARCHITECT</Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CallToAction;
