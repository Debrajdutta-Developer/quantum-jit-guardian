// SPIFFE/SPIRE-style edge function — issues real RS256 JWT-SVIDs.
// Persists token to public.svid_tokens, writes a PQC-signed ledger entry, returns JWT.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { authenticate, requireAdmin, auditLog, jsonError, jsonOk, corsHeaders } from "../_shared/auth.ts";

const TIER_TTL_SEC: Record<string, number> = { alpha: 900, sigma: 1800, omega: 3600 };

const b64url = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function getOrCreateRsaKey() {
  const stored = Deno.env.get("SVID_SIGNING_KEY_JWK");
  if (stored) {
    const jwk = JSON.parse(stored);
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, true, ["sign"]);
    return { key, kid: jwk.kid ?? "svid-key-1" };
  }
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true, ["sign", "verify"],
  );
  return { key: pair.privateKey, kid: "svid-ephemeral" };
}

async function signJwt(payload: Record<string, unknown>, signingKey: CryptoKey, kid: string) {
  const header = { alg: "RS256", typ: "JWT", kid };
  const enc = new TextEncoder();
  const headerB64 = b64url(enc.encode(JSON.stringify(header)));
  const payloadB64 = b64url(enc.encode(JSON.stringify(payload)));
  const data = enc.encode(`${headerB64}.${payloadB64}`);
  const sig = await crypto.subtle.sign({ name: "RSASSA-PKCS1-v1_5" }, signingKey, data);
  return `${headerB64}.${payloadB64}.${b64url(sig)}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  const callerOrErr = await authenticate(req, supabaseUrl, anonKey, serviceKey);
  if (callerOrErr instanceof Response) return callerOrErr;
  const caller = callerOrErr;

  const adminCheck = requireAdmin(caller);
  if (adminCheck) {
    await auditLog(admin, serviceKey, {
      actor: `user:${caller.email ?? caller.id}`,
      action: "ISSUE_SVID",
      status: "DENY",
      payload: { reason: "non-admin caller", caller_id: caller.id, ip: caller.ip, ua: caller.ua },
    });
    return adminCheck;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { target_user_id, tier = "alpha", audience = "vault.core", workload = "operator" } = body ?? {};
    if (!target_user_id || typeof target_user_id !== "string") {
      return jsonError(400, "BAD_REQUEST", "target_user_id is required.", "Pass the auth user UUID of the operator to provision.");
    }
    if (!TIER_TTL_SEC[tier]) {
      return jsonError(400, "BAD_REQUEST", `Unknown tier '${tier}'.`, "Allowed: alpha | sigma | omega.");
    }

    const ttl = TIER_TTL_SEC[tier];
    const now = Math.floor(Date.now() / 1000);
    const exp = now + ttl;
    const spiffeId = `spiffe://sentinel.vault/${tier}/${workload}/${target_user_id}`;
    const payload = {
      iss: "spiffe://sentinel.vault",
      sub: spiffeId,
      aud: audience,
      iat: now,
      exp,
      tier,
      issued_by: caller.id,
    };

    const { key, kid } = await getOrCreateRsaKey();
    const jwt = await signJwt(payload, key, kid);

    const { data: tokenRow, error: tokenErr } = await admin.from("svid_tokens").insert({
      user_id: target_user_id,
      spiffe_id: spiffeId,
      jwt,
      audience,
      tier,
      expires_at: new Date(exp * 1000).toISOString(),
    }).select().single();
    if (tokenErr) throw tokenErr;

    await auditLog(admin, serviceKey, {
      actor: `admin:${caller.email ?? caller.id}`,
      action: "ISSUE_SVID",
      status: "OK",
      related_user_id: target_user_id,
      payload: {
        token_id: tokenRow.id, spiffe_id: spiffeId, tier, ttl, audience, kid,
        caller: { id: caller.id, email: caller.email, ip: caller.ip, ua: caller.ua },
        inputs: { target_user_id, workload },
      },
    });

    return jsonOk({ token: tokenRow, jwt, spiffe_id: spiffeId, expires_at: tokenRow.expires_at });
  } catch (e) {
    console.error("issue-svid error", e);
    await auditLog(admin, serviceKey, {
      actor: `admin:${caller.email ?? caller.id}`,
      action: "ISSUE_SVID",
      status: "ERROR",
      payload: { error: e instanceof Error ? e.message : String(e), ip: caller.ip },
    });
    return jsonError(500, "INTERNAL", e instanceof Error ? e.message : "Unknown error");
  }
});
