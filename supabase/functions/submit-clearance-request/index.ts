// Public-facing function: validates and stores a clearance/initiate/contact request,
// then emits a PQC-signed ledger entry. Callable without auth.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
  try {
    const parsed = Schema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // optional: link to logged-in user if Authorization is present
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data } = await userClient.auth.getClaims(authHeader.replace("Bearer ", ""));
      userId = (data?.claims?.sub as string) ?? null;
    }

    const { data, error } = await admin.from("clearance_requests").insert({
      ...parsed.data, user_id: userId,
    }).select().single();
    if (error) throw error;

    await admin.functions.invoke("sign-ledger-entry", {
      body: {
        actor: parsed.data.email,
        action: `SUBMIT_${parsed.data.kind.toUpperCase()}`,
        status: "OK",
        related_user_id: userId,
        payload: { request_id: data.id, tier: parsed.data.tier ?? null, org: parsed.data.organization ?? null },
      },
      headers: { Authorization: `Bearer ${serviceKey}` },
    }).catch((e) => console.error("ledger invoke failed", e));

    return new Response(JSON.stringify({ request: data }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("submit-clearance-request error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
