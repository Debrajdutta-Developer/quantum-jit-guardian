import { Shield, Activity, Menu, X, LogIn, LogOut, Crown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/auth/AuthProvider";

const NAV = [
  { href: "#architecture", label: "ARCHITECTURE" },
  { href: "#features", label: "CAPABILITIES" },
  { href: "#ops", label: "OPS_DECK" },
  { href: "#intel", label: "INTEL_DECK" },
  { href: "#console", label: "CONSOLE" },
  { href: "#ledger", label: "LEDGER" },
];

const TopBar = () => {
  const [open, setOpen] = useState(false);
  const { session, isAdmin, signOut } = useAuth();
  const time = new Date().toISOString().replace("T", " ").slice(0, 19) + "Z";

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between gap-2 font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <Shield className="h-5 w-5 text-primary" />
            <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-primary animate-pulse-dot" />
          </div>
          <span className="font-display text-xs sm:text-sm font-semibold tracking-[0.2em] text-foreground truncate">
            SENTINEL <span className="text-primary text-glow">VAULT</span>
          </span>
          <span className="hidden xl:inline text-muted-foreground truncate">// GHOST_PROTOCOL_v3.1.7</span>
        </div>

        <nav className="hidden lg:flex items-center gap-5 text-muted-foreground">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-primary transition-colors">{n.label}</a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Activity className="h-3.5 w-3.5 text-success" />
          <span className="text-success">LIVE</span>
          <span className="hidden xl:inline text-muted-foreground">{time}</span>
          {session ? (
            <>
              {isAdmin && (
                <Link to="/admin" className="hidden sm:inline-flex items-center gap-1 px-2 py-1 border border-primary/40 text-primary hover:bg-primary/10 transition-colors">
                  <Crown className="h-3 w-3" /> ADMIN
                </Link>
              )}
              <button onClick={signOut} className="hidden sm:inline-flex items-center gap-1 px-2 py-1 border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors" aria-label="Sign out">
                <LogOut className="h-3 w-3" /> EXIT
              </button>
            </>
          ) : (
            <Link to="/auth" className="hidden sm:inline-flex items-center gap-1 px-2 py-1 border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
              <LogIn className="h-3 w-3" /> UPLINK
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden ml-1 p-1.5 border border-border/60 hover:border-primary/60 hover:text-primary text-muted-foreground transition-colors"
            aria-label="Toggle navigation"
            aria-expanded={open}
          >
            {open ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border/60 bg-background/95 backdrop-blur-md">
          <nav className="container py-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="px-3 py-2 border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors tracking-widest"
              >
                {n.label}
              </a>
            ))}
            {session ? (
              <>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setOpen(false)} className="px-3 py-2 border border-primary/40 text-primary tracking-widest inline-flex items-center gap-1">
                    <Crown className="h-3 w-3" /> ADMIN
                  </Link>
                )}
                <button onClick={() => { setOpen(false); signOut(); }} className="px-3 py-2 border border-border/60 text-muted-foreground tracking-widest text-left inline-flex items-center gap-1">
                  <LogOut className="h-3 w-3" /> EXIT
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setOpen(false)} className="px-3 py-2 border border-border/60 text-muted-foreground tracking-widest inline-flex items-center gap-1">
                <LogIn className="h-3 w-3" /> UPLINK
              </Link>
            )}
          </nav>
        </div>
      )}
      <div className="divider-line" />
    </header>
  );
};

export default TopBar;
