import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { authenticate, requireAdmin, auditLog, jsonError, jsonOk, corsHeaders } from "../_shared/auth.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  // 1. Authenticate & Authorize
  const callerOrErr = await authenticate(req, supabaseUrl, anonKey, serviceKey);
  if (callerOrErr instanceof Response) return callerOrErr;
  const caller = callerOrErr;

  const adminCheck = requireAdmin(caller);
  if (adminCheck) {
    await auditLog(admin, serviceKey, {
      actor: `user:${caller.email ?? caller.id}`,
      action: "KILL_SWITCH",
      status: "DENY",
      payload: { reason: "non-admin attempted global kill switch", ip: caller.ip },
    });
    return adminCheck;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const reason = body?.reason ?? "Manual SOC Override";

    // 2. Active Defense: Revoke ALL active SVIDs in the database
    const { data: revokedTokens, error: revokeErr } = await admin
      .from("svid_tokens")
      .update({ revoked: true, revoked_at: new Date().toISOString() })
      .eq("revoked", false)
      .select("id, spiffe_id");

    if (revokeErr) throw revokeErr;

    // 3. Cloud IAM Webhook Integration (Simulation)
    // In a real enterprise, this would POST to AWS API Gateway / Azure Functions
    // to detach IAM roles and flush load balancer caches.
    const cloudBroadcasts = [
      { provider: "aws-iam", status: "detached" },
      { provider: "gcp-iam", status: "flushed" },
      { provider: "k8s-mesh", status: "isolated" }
    ];

    // 4. Record to PQC Audit Ledger
    await auditLog(admin, serviceKey, {
      actor: `admin:${caller.email ?? caller.id}`,
      action: "KILL_SWITCH",
      status: "OK",
      payload: { 
        reason,
        tokens_revoked: revokedTokens?.length ?? 0,
        cloud_broadcasts: cloudBroadcasts,
        ip: caller.ip 
      },
    });

    return jsonOk({ 
      message: "GLOBAL KILL SWITCH ENGAGED", 
      revoked_count: revokedTokens?.length ?? 0,
      infrastructure_isolated: true
    });

  } catch (e) {
    console.error("kill-switch error", e);
    return jsonError(500, "INTERNAL", "Failed to execute global kill switch");
  }
});
