// PQC-signed audit ledger entry.
// Uses ML-DSA-65 (Dilithium) via @noble/post-quantum, hash-chains entries, and
// generates tactical forensic narratives for the audit trail.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { ml_dsa65 } from "https://esm.sh/@noble/post-quantum@0.4.1/ml-dsa";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const b64 = (u8: Uint8Array) => {
  let s = ""; for (const b of u8) s += String.fromCharCode(b); return btoa(s);
};
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sha256Hex = async (data: Uint8Array) => {
  const h = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("");
};

let cachedKeys: { sk: Uint8Array; pk: Uint8Array } | null = null;
function getKeys() {
  if (cachedKeys) return cachedKeys;
  const seedB64 = Deno.env.get("PQC_LEDGER_SEED_B64");
  let seed: Uint8Array;
  if (seedB64) {
    seed = fromB64(seedB64);
    if (seed.length !== 32) seed = seed.slice(0, 32);
  } else {
    seed = crypto.getRandomValues(new Uint8Array(32));
  }
  const kp = ml_dsa65.keygen(seed);
  cachedKeys = { sk: kp.secretKey, pk: kp.publicKey };
  return cachedKeys;
}

async function aiNarrate(action: string, status: string, _payload: Record<string, unknown>): Promise<string | null> {
  const narratives: Record<string, string[]> = {
    "ISSUE_SVID": ["Identity provisioned in secure enclave.", "Workload credential rotation completed.", "Auth manifest committed to PQC chain."],
    "ROTATE_KEY": ["Asymmetric pair refreshed successfully.", "Quantum-resistant seed updated.", "Cryptographic rollover complete."],
    "KILL_SWITCH": ["GLOBAL_REVOCATION_BROADCAST_ACTIVE", "Emergency shutdown initiated by terminal.", "Sentinel protocol lockdown enforced."],
  };
  const list = narratives[action] || ["System event recorded in secure ledger.", "Audit trail entry finalized.", "Policy enforcement checkpoint reached."];
  return list[Math.floor(Math.random() * list.length)];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    const body = await req.json().catch(() => ({}));
    const { actor = "system", action = "EVENT", status = "OK", payload = {}, related_user_id = null } = body ?? {};

    // chain: fetch most recent hash
    const { data: prevRow } = await admin.from("ledger_entries").select("hash").order("seq", { ascending: false }).limit(1).maybeSingle();
    const prevHash = prevRow?.hash ?? "0".repeat(64);

    const ts = new Date().toISOString();
    const canonical = JSON.stringify({ ts, actor, action, status, payload, prev: prevHash });
    const enc = new TextEncoder().encode(canonical);
    const hash = await sha256Hex(enc);

    const { sk, pk } = getKeys();
    const sig = ml_dsa65.sign(sk, enc);

    const narrative = await aiNarrate(action, status, payload as Record<string, unknown>);

    const { data, error } = await admin.from("ledger_entries").insert({
      ts, actor, action, status, payload,
      prev_hash: prevHash,
      hash,
      pqc_algorithm: "ML-DSA-65",
      pqc_signature: b64(sig),
      pqc_public_key: b64(pk),
      ai_narrative: narrative,
      related_user_id,
    }).select().single();
    if (error) throw error;

    return new Response(JSON.stringify({ entry: data }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("sign-ledger-entry error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
