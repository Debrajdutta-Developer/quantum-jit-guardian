// Public-facing function: validates and stores a clearance/initiate/contact/whitepaper request,
// then emits a PQC-signed ledger entry. Auth is OPTIONAL — but if the Authorization
// header is present it MUST be well-formed (helpful failure otherwise).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, jsonError, jsonOk, extractBearer, auditLog } from "../_shared/auth.ts";

const Schema = z.object({
  kind: z.enum(["clearance", "initiate", "contact", "whitepaper"]),
  tier: z.enum(["alpha", "sigma", "omega"]).optional(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  organization: z.string().trim().max(200).optional().nullable(),
  message: z.string().trim().max(4000).optional().nullable(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const ua = req.headers.get("user-agent") ?? null;

  try {
    let json: unknown;
    try { json = await req.json(); } catch {
      return jsonError(400, "BAD_REQUEST", "Request body must be valid JSON.");
    }
    const parsed = Schema.safeParse(json);
    if (!parsed.success) {
      return jsonError(400, "BAD_REQUEST", "Invalid request payload.", JSON.stringify(parsed.error.flatten().fieldErrors));
    }

    // OPTIONAL auth — validate format strictly only if the header exists.
    let userId: string | null = null;
    let callerEmail: string | null = null;
    const hasAuthHeader = !!(req.headers.get("Authorization") ?? req.headers.get("authorization"));
    if (hasAuthHeader) {
      const tokenOrErr = extractBearer(req);
      if (tokenOrErr instanceof Response) return tokenOrErr; // structured 401
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: `Bearer ${tokenOrErr}` } },
      });
      const { data, error } = await userClient.auth.getUser();
      if (error) return jsonError(401, "INVALID_TOKEN", "Token could not be verified.", error.message);
      userId = data?.user?.id ?? null;
      callerEmail = data?.user?.email ?? null;
    }

    const { data, error } = await admin.from("clearance_requests").insert({
      ...parsed.data, user_id: userId,
    }).select().single();
    if (error) throw error;

    await auditLog(admin, serviceKey, {
      actor: callerEmail ? `user:${callerEmail}` : `anon:${parsed.data.email}`,
      action: `SUBMIT_${parsed.data.kind.toUpperCase()}`,
      status: "OK",
      related_user_id: userId,
      payload: {
        request_id: data.id,
        inputs: {
          kind: parsed.data.kind,
          tier: parsed.data.tier ?? null,
          name: parsed.data.name,
          email: parsed.data.email,
          organization: parsed.data.organization ?? null,
          message_len: parsed.data.message?.length ?? 0,
        },
        caller: { id: userId, email: callerEmail, ip, ua },
      },
    });

    return jsonOk({ request: data });
  } catch (e) {
    console.error("submit-clearance-request error", e);
    await auditLog(admin, serviceKey, {
      actor: "system",
      action: "SUBMIT_REQUEST",
      status: "ERROR",
      payload: { error: e instanceof Error ? e.message : String(e), ip, ua },
    });
    return jsonError(500, "INTERNAL", e instanceof Error ? e.message : "Unknown error");
  }
});
