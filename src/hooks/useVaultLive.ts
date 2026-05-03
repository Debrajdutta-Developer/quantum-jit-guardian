import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type LiveLedgerRow = {
  seq: number;
  ts: string;
  actor: string;
  action: string;
  status: string;
  hash: string;
  prev_hash: string;
  pqc_algorithm: string;
  pqc_signature: string | null;
  pqc_public_key: string | null;
  ai_narrative: string | null;
  payload: Record<string, unknown>;
};

export type LiveSvidRow = {
  id: string;
  user_id: string;
  spiffe_id: string;
  audience: string;
  tier: string;
  issued_at: string;
  expires_at: string;
  revoked: boolean;
  revoked_at: string | null;
};

export type LiveRequestRow = {
  id: string;
  kind: string;
  tier: string | null;
  name: string;
  email: string;
  organization: string | null;
  status: string;
  created_at: string;
};

export function useLiveLedger(limit = 60) {
  const [rows, setRows] = useState<LiveLedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("ledger_entries")
        .select("seq,ts,actor,action,status,hash,prev_hash,pqc_algorithm,pqc_signature,pqc_public_key,ai_narrative,payload")
        .order("seq", { ascending: false })
        .limit(limit);
      if (active) {
        setRows((data ?? []) as LiveLedgerRow[]);
        setLoading(false);
      }
    })();
    const ch = supabase
      .channel(`ledger-live-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ledger_entries" }, (p) => {
        setRows((prev) => [p.new as LiveLedgerRow, ...prev].slice(0, limit));
      })
      .subscribe();
    return () => { active = false; supabase.removeChannel(ch); };
  }, [limit]);
  return { rows, loading };
}

export function useLiveSvids(limit = 80) {
  const [rows, setRows] = useState<LiveSvidRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("svid_tokens")
        .select("id,user_id,spiffe_id,audience,tier,issued_at,expires_at,revoked,revoked_at")
        .order("issued_at", { ascending: false })
        .limit(limit);
      if (active) { setRows((data ?? []) as LiveSvidRow[]); setLoading(false); }
    })();
    const ch = supabase
      .channel(`svid-live-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "svid_tokens" }, () => {
        supabase.from("svid_tokens").select("id,user_id,spiffe_id,audience,tier,issued_at,expires_at,revoked,revoked_at")
          .order("issued_at", { ascending: false }).limit(limit).then(({ data }) => {
            if (data) setRows(data as LiveSvidRow[]);
          });
      })
      .subscribe();
    return () => { active = false; supabase.removeChannel(ch); };
  }, [limit]);
  return { rows, loading };
}

export function useLiveRequests(limit = 60) {
  const [rows, setRows] = useState<LiveRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("clearance_requests")
        .select("id,kind,tier,name,email,organization,status,created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (active) { setRows((data ?? []) as LiveRequestRow[]); setLoading(false); }
    })();
    const ch = supabase
      .channel(`req-live-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "clearance_requests" }, () => {
        supabase.from("clearance_requests").select("id,kind,tier,name,email,organization,status,created_at")
          .order("created_at", { ascending: false }).limit(limit).then(({ data }) => {
            if (data) setRows(data as LiveRequestRow[]);
          });
      })
      .subscribe();
    return () => { active = false; supabase.removeChannel(ch); };
  }, [limit]);
  return { rows, loading };
}
