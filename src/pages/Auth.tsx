import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import HackerBackdrop from "@/components/sentinel/HackerBackdrop";
import { Shield, ArrowLeft, Loader2 } from "lucide-react";

const credSchema = z.object({
  email: z.string().trim().email("Invalid email").max(320),
  password: z.string().min(8, "Min 8 chars").max(128),
});

const Auth = () => {
  const { session, loading } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (loading) return null;
  if (session) return <Navigate to="/admin" replace />;

  const submit = async (mode: "in" | "up") => {
    const parsed = credSchema.safeParse({ email, password });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setBusy(true);
    try {
      if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (error) throw error;
        
        if (data.session) {
          toast.success("Identity provisioned. Routing…");
          nav("/admin");
        } else {
          toast.success("Registration successful! Check your email for a confirmation link.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        nav("/admin");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Auth failed");
    } finally { setBusy(false); }
  };

  const google = async () => {
    try {
      setBusy(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/admin`,
          queryParams: { access_type: "offline", prompt: "consent" },
        },
      });
      if (error) throw error;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Google auth failed");
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <HackerBackdrop />
      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="container py-6">
          <button onClick={() => nav("/")} className="font-mono text-[11px] tracking-widest text-muted-foreground hover:text-primary inline-flex items-center gap-2">
            <ArrowLeft className="h-3 w-3" /> RETURN_TO_VAULT
          </button>
        </header>
        <main className="flex-1 grid place-items-center p-6">
          <div className="panel corner-frame w-full max-w-md p-8 scanline">
            <span className="corner-tl" /><span className="corner-br" />
            <div className="flex items-center gap-3 mb-6">
              <Shield className="h-6 w-6 text-primary" />
              <div>
                <div className="font-mono text-[10px] tracking-[0.3em] text-primary">// SENTINEL_AUTH</div>
                <h1 className="font-display text-2xl font-light">Operator Uplink</h1>
              </div>
            </div>

            <Tabs defaultValue="in">
              <TabsList className="grid grid-cols-2 w-full mb-6">
                <TabsTrigger value="in">SIGN_IN</TabsTrigger>
                <TabsTrigger value="up">REGISTER</TabsTrigger>
              </TabsList>

              {(["in", "up"] as const).map((mode) => (
                <TabsContent key={mode} value={mode} className="space-y-4">
                  <div className="space-y-2">
                    <Label className="font-mono text-[10px] tracking-widest text-muted-foreground">EMAIL</Label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="operator@vault.core" />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono text-[10px] tracking-widest text-muted-foreground">PASSPHRASE</Label>
                    <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="•••••••••" />
                  </div>
                  <Button variant="hero" className="w-full" disabled={busy} onClick={() => submit(mode)}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (mode === "in" ? "AUTHENTICATE" : "PROVISION_IDENTITY")}
                  </Button>
                </TabsContent>
              ))}
            </Tabs>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="font-mono text-[10px] tracking-widest text-muted-foreground">OR</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <Button variant="ghostly" className="w-full gap-3 font-mono text-[11px] tracking-widest" disabled={busy} onClick={google}>
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              CONTINUE_WITH_GOOGLE
            </Button>

            <p className="mt-6 font-mono text-[10px] text-muted-foreground leading-relaxed">
              First operator to register receives <span className="text-primary">TIER · OMEGA</span> admin doctrine.
              Subsequent uplinks default to viewer scope.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Auth;
