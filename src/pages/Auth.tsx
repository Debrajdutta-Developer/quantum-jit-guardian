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
import { Shield, ArrowLeft } from "lucide-react";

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
        const { error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (error) throw error;
        toast.success("Identity provisioned. Routing…");
        nav("/admin");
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
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/admin",
      },
    });
    if (error) { toast.error(error.message ?? "OAuth failed"); setBusy(false); }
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
                    {mode === "in" ? "AUTHENTICATE" : "PROVISION_IDENTITY"}
                  </Button>
                </TabsContent>
              ))}
            </Tabs>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="font-mono text-[10px] tracking-widest text-muted-foreground">OR</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <Button variant="ghostly" className="w-full" disabled={busy} onClick={google}>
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
