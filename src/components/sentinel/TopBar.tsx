import { Shield, Activity } from "lucide-react";

const TopBar = () => {
  const time = new Date().toISOString().replace("T", " ").slice(0, 19) + "Z";
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Shield className="h-5 w-5 text-primary" />
            <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-primary animate-pulse-dot" />
          </div>
          <span className="font-display text-sm font-semibold tracking-[0.25em] text-foreground">
            SENTINEL <span className="text-primary text-glow">VAULT</span>
          </span>
          <span className="hidden md:inline text-muted-foreground">// GHOST_PROTOCOL_v3.1.7</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-muted-foreground">
          <a href="#architecture" className="hover:text-primary transition-colors">ARCHITECTURE</a>
          <a href="#features" className="hover:text-primary transition-colors">CAPABILITIES</a>
          <a href="#console" className="hover:text-primary transition-colors">CONSOLE</a>
          <a href="#ledger" className="hover:text-primary transition-colors">LEDGER</a>
        </nav>

        <div className="flex items-center gap-3">
          <Activity className="h-3.5 w-3.5 text-success" />
          <span className="text-success">OPERATIONAL</span>
          <span className="hidden lg:inline text-muted-foreground">{time}</span>
        </div>
      </div>
      <div className="divider-line" />
    </header>
  );
};

export default TopBar;
