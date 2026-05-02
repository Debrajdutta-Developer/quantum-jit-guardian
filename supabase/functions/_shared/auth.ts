// Shared auth + error helpers for Sentinel edge functions.
// - Validates Authorization header shape with helpful errors
// - Returns structured JSON error payloads ({ error: { code, message, hint? } })
// - Resolves caller identity once and exposes admin role lookup
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export type ErrCode =
  | "MISSING_AUTH"
  | "MALFORMED_AUTH"
  | "EMPTY_BEARER"
  | "INVALID_TOKEN"
  | "USER_NOT_FOUND"
  | "FORBIDDEN"
  | "BAD_REQUEST"
  | "INTERNAL";

export const jsonError = (status: number, code: ErrCode, message: string, hint?: string) =>
  new Response(JSON.stringify({ error: { code, message, hint } }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

export const jsonOk = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/** Validate the Authorization header. Returns the raw bearer token or a Response error. */
export function extractBearer(req: Request): string | Response {
  const raw = req.headers.get("Authorization") ?? req.headers.get("authorization");
  if (!raw) {
    return jsonError(401, "MISSING_AUTH", "Authorization header is required.",
      "Send 'Authorization: Bearer <jwt>' from an authenticated client (supabase.auth.getSession()).");
  }
  const trimmed = raw.trim();
  // Must be exactly two whitespace-separated parts, scheme = Bearer (case-insensitive).
  const m = /^([A-Za-z]+)\s+(.+)$/.exec(trimmed);
  if (!m) {
    return jsonError(401, "MALFORMED_AUTH", "Authorization header is malformed.",
      "Expected format: 'Bearer <jwt>'. Got an unparseable value.");
  }
  const [, scheme, token] = m;
  if (scheme.toLowerCase() !== "bearer") {
    return jsonError(401, "MALFORMED_AUTH", `Unsupported auth scheme '${scheme}'.`,
      "Only the 'Bearer' scheme is accepted.");
  }
  const tok = token.trim();
  if (!tok) {
    return jsonError(401, "EMPTY_BEARER", "Bearer token is empty.",
      "Provide a non-empty JWT after 'Bearer '.");
  }
  // Cheap structural sanity check — JWT has 3 dot-separated base64url parts.
  if (tok.split(".").length !== 3) {
    return jsonError(401, "MALFORMED_AUTH", "Bearer token is not a JWT.",
      "Expected a 3-part base64url JWT (header.payload.signature).");
  }
  return tok;
}

export type Caller = {
  id: string;
  email: string | null;
  isAdmin: boolean;
  token: string;
  ip: string | null;
  ua: string | null;
};

/** Full auth pipeline: header → user → role. Returns Caller or a structured error Response. */
export async function authenticate(req: Request, supabaseUrl: string, anonKey: string, serviceKey: string): Promise<Caller | Response> {
  const tokenOrErr = extractBearer(req);
  if (tokenOrErr instanceof Response) return tokenOrErr;
  const token = tokenOrErr;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error) {
    return jsonError(401, "INVALID_TOKEN", "Token could not be verified.", error.message);
  }
  if (!data?.user) {
    return jsonError(401, "USER_NOT_FOUND", "No user is associated with this token.");
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", data.user.id);
  const isAdmin = (roles ?? []).some((r: { role: string }) => r.role === "admin");

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    isAdmin,
    token,
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    ua: req.headers.get("user-agent") ?? null,
  };
}

export function requireAdmin(c: Caller): Response | null {
  if (!c.isAdmin) {
    return jsonError(403, "FORBIDDEN", "Admin clearance required.",
      "Your account exists but lacks the 'admin' role. Ask an existing admin to promote you.");
  }
  return null;
}

/** Best-effort fire-and-forget audit log via sign-ledger-entry. Never throws. */
export async function auditLog(
  admin: SupabaseClient,
  serviceKey: string,
  entry: { actor: string; action: string; status: "OK" | "DENY" | "ERROR" | "REVOKE"; payload?: Record<string, unknown>; related_user_id?: string | null },
) {
  try {
    await admin.functions.invoke("sign-ledger-entry", {
      body: {
        actor: entry.actor,
        action: entry.action,
        status: entry.status,
        related_user_id: entry.related_user_id ?? null,
        payload: entry.payload ?? {},
      },
      headers: { Authorization: `Bearer ${serviceKey}` },
    });
  } catch (e) {
    console.error("auditLog failed", entry.action, e);
  }
}
