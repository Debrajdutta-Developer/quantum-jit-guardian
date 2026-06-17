import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({ session: null, user: null, isAdmin: false, loading: true, signOut: async () => {} });

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        // 1. Get initial session
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        
        setSession(initialSession);
        if (initialSession?.user) {
          const { data } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", initialSession.user.id);
          
          if (mounted) {
            setIsAdmin((data ?? []).some((r) => r.role === "admin"));
          }
        }
      } catch (err) {
        console.error("Auth initialization failed:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initialize();

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!mounted) return;

      // Only update if the session actually changed to avoid unnecessary re-renders
      setSession(currentSession);
      
      if (currentSession?.user) {
        // Always check role on sign-in or refresh to ensure up-to-date permissions
        const { data } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", currentSession.user.id);
        
        if (mounted) {
          setIsAdmin((data ?? []).some((r) => r.role === "admin"));
          setLoading(false);
        }
      } else {
        if (mounted) {
          setIsAdmin(false);
          setLoading(false);
        }
      }

      if (event === "SIGNED_OUT") {
        if (mounted) {
          setIsAdmin(false);
          setSession(null);
          setLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <Ctx.Provider value={{ session, user: session?.user ?? null, isAdmin, loading, signOut }}>
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => useContext(Ctx);
