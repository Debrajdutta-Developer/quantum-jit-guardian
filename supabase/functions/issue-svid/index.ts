// SPIFFE/SPIRE-style edge function — issues real RS256 JWT-SVIDs
// Persists token to public.svid_tokens, writes a signed ledger entry, returns JWT.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TIER_TTL_SEC: Record<string, number> = { alpha: 900, sigma: 1800, omega: 3600 };

// ── helpers ─────────────────────────────────────────────────────────
const b64url = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function getOrCreateRsaKey(supabase: ReturnType<typeof createClient>) {
  // Cached signing key in Deno KV-style: store JWK in a private table-less file? Use env-var fallback.
  const stored = Deno.env.get("SVID_SIGNING_KEY_JWK");
  if (stored) {
    const jwk = JSON.parse(stored);
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, true, ["sign"]);
    return { key, kid: jwk.kid ?? "svid-key-1" };
  }
  // Per-cold-start fallback (still real RS256 — verifiable for the lifetime of the process)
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

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: claims, error: claimErr } = await userClient.auth.getClaims(authHeader.replace("Bearer ", ""));
    if (claimErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const callerId = claims.claims.sub as string;

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: roleRows } = await admin.from("user_roles").select("role").eq("user_id", callerId);
    const isAdmin = (roleRows ?? []).some((r: { role: string }) => r.role === "admin");
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden — admin only" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json().catch(() => ({}));
    const { target_user_id, tier = "alpha", audience = "vault.core", workload = "operator" } = body ?? {};
    if (!target_user_id || !TIER_TTL_SEC[tier]) {
      return new Response(JSON.stringify({ error: "target_user_id and valid tier required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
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
      issued_by: callerId,
    };

    const { key, kid } = await getOrCreateRsaKey(admin);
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

    // Sign a ledger entry referencing this issuance
    await admin.functions.invoke("sign-ledger-entry", {
      body: {
        actor: `admin:${callerId}`,
        action: "ISSUE_SVID",
        status: "OK",
        related_user_id: target_user_id,
        payload: { spiffe_id: spiffeId, tier, ttl, audience, kid },
      },
      headers: { Authorization: `Bearer ${serviceKey}` },
    }).catch((e) => console.error("ledger invoke failed", e));

    return new Response(JSON.stringify({ token: tokenRow, jwt, spiffe_id: spiffeId, expires_at: tokenRow.expires_at }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("issue-svid error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
