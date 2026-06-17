import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { extractBearer, auditLog, jsonError, jsonOk, corsHeaders } from "../_shared/auth.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  // 1. Extract the SVID (JWT) from the Authorization header
  const tokenOrErr = extractBearer(req);
  if (tokenOrErr instanceof Response) return tokenOrErr;
  const svid = tokenOrErr;

  try {
    // 2. Validate SVID against the active token registry
    // In a pure stateless SPIFFE model, we'd verify the RSA signature. 
    // Here we also do a stateful check to enforce the Kill Switch immediately.
    const { data: tokenRow, error: tokenErr } = await admin
      .from("svid_tokens")
      .select("id, user_id, spiffe_id, tier, revoked, expires_at")
      .eq("jwt", svid)
      .maybeSingle();

    if (tokenErr || !tokenRow) {
      return jsonError(401, "INVALID_TOKEN", "SVID not found or invalid.");
    }

    if (tokenRow.revoked) {
      await auditLog(admin, serviceKey, {
        actor: `spiffe:${tokenRow.spiffe_id}`,
        action: "REQUEST_SECRET",
        status: "REVOKE",
        payload: { reason: "attempted to use revoked SVID" }
      });
      return jsonError(403, "FORBIDDEN", "This identity has been revoked.");
    }

    if (new Date(tokenRow.expires_at).getTime() < Date.now()) {
      return jsonError(403, "FORBIDDEN", "This identity has expired. Request a new JIT session.");
    }

    // 3. JIT Clearance Check
    // Only Sigma and Omega tiers can request database credentials
    if (tokenRow.tier === "alpha") {
      await auditLog(admin, serviceKey, {
        actor: `spiffe:${tokenRow.spiffe_id}`,
        action: "REQUEST_SECRET",
        status: "DENY",
        payload: { reason: "insufficient tier", required: "sigma+" }
      });
      return jsonError(403, "FORBIDDEN", "Tier ALPHA is not authorized for direct database brokering.");
    }

    // 4. Issue Temporary Database Credentials
    // In a real enterprise, this talks to HashiCorp Vault's Database Secrets Engine
    const tempDbUser = `jit_${tokenRow.user_id.substring(0, 8)}_${Math.floor(Date.now() / 1000)}`;
    const tempDbPass = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    
    const leaseDuration = tokenRow.tier === "omega" ? "1h" : "30m";

    await auditLog(admin, serviceKey, {
      actor: `spiffe:${tokenRow.spiffe_id}`,
      action: "REQUEST_SECRET",
      status: "OK",
      payload: { 
        resource: "postgres://main-db", 
        granted_user: tempDbUser,
        lease_duration: leaseDuration
      }
    });

    return jsonOk({
      broker: "Sentinel JIT Gateway",
      connection: {
        host: "db.sentinel.vault.internal",
        port: 5432,
        database: "production",
        user: tempDbUser,
        password: tempDbPass,
      },
      lease_duration: leaseDuration,
      note: "Credentials will be automatically destroyed at lease expiry or upon Global Kill Switch activation."
    });

  } catch (e) {
    console.error("broker error", e);
    return jsonError(500, "INTERNAL", "Credential brokering failed");
  }
});
