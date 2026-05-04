import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { diag } from "./useRealtimeDiagnostics";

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

type LiveResult<T> = {
  rows: T[];
  loading: boolean;
  error: string | null;
};

/**
 * Generic live-table hook with:
 *  - Ref guard against React StrictMode double-mount creating duplicate channels.
 *  - Unique channel name per mount so .on() never runs after a stale .subscribe().
 *  - Verbose logging around on/subscribe/unsubscribe.
 *  - Graceful error surface (CHANNEL_ERROR / TIMED_OUT / CLOSED) without crashing UI.
 *  - Hard cleanup on unmount and dependency change.
 */
function useLiveTable<T>(opts: {
  tag: string;
  table: string;
  selectCols: string;
  orderCol: string;
  limit: number;
  /** Fast-path for INSERT-only streams (e.g. ledger). If false we re-fetch on any change. */
  insertOnly?: boolean;
}): LiveResult<T> {
  const { tag, table, selectCols, orderCol, limit, insertOnly } = opts;
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const guardRef = useRef(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (guardRef.current) {
      console.warn(`[useVaultLive:${tag}] guard hit — subscription already active, skipping`);
      return;
    }
    guardRef.current = true;
    let active = true;

    const initialFetch = async () => {
      const { data, error: fetchErr } = await supabase
        .from(table as never)
        .select(selectCols)
        .order(orderCol, { ascending: false })
        .limit(limit);
      if (!active) return;
      if (fetchErr) {
        console.error(`[useVaultLive:${tag}] initial fetch failed`, fetchErr);
        setError(fetchErr.message);
      } else {
        setRows((data ?? []) as T[]);
      }
      setLoading(false);
    };

    const refetch = async () => {
      const { data, error: fetchErr } = await supabase
        .from(table as never)
        .select(selectCols)
        .order(orderCol, { ascending: false })
        .limit(limit);
      if (!active) return;
      if (fetchErr) {
        console.error(`[useVaultLive:${tag}] refetch failed`, fetchErr);
        return;
      }
      setRows((data ?? []) as T[]);
    };

    void initialFetch();

    const channelName = `${tag}-${Math.random().toString(36).slice(2, 10)}`;
    console.log(`[useVaultLive:${tag}] creating channel`, channelName);
    diag.register(tag, channelName);

    // IMPORTANT: all .on() calls must be registered before .subscribe()
    const channel = supabase.channel(channelName);

    if (insertOnly) {
      channel.on(
        "postgres_changes" as never,
        { event: "INSERT", schema: "public", table } as never,
        (payload: { new: T }) => {
          console.log(`[useVaultLive:${tag}] INSERT`, payload);
          diag.markEvent(channelName);
          setRows((prev) => [payload.new, ...prev].slice(0, limit));
        },
      );
    } else {
      channel.on(
        "postgres_changes" as never,
        { event: "*", schema: "public", table } as never,
        (payload: unknown) => {
          console.log(`[useVaultLive:${tag}] change`, payload);
          diag.markEvent(channelName);
          void refetch();
        },
      );
    }

    channel.subscribe((status, err) => {
      console.log(`[useVaultLive:${tag}] status:`, status, err ?? "");
      diag.setStatus(channelName, status);
      if (!active) return;
      if (status === "SUBSCRIBED") {
        setError(null);
      } else if (status === "CHANNEL_ERROR") {
        setError("Realtime channel error — live updates paused. Refresh to retry.");
      } else if (status === "TIMED_OUT") {
        setError("Realtime connection timed out — live updates paused.");
      } else if (status === "CLOSED") {
        console.log(`[useVaultLive:${tag}] channel closed`);
      }
    });

    channelRef.current = channel;

    return () => {
      active = false;
      console.log(`[useVaultLive:${tag}] cleanup — removing channel`, channelName);
      const ch = channelRef.current;
      channelRef.current = null;
      guardRef.current = false;
      diag.remove(channelName);
      if (ch) {
        try {
          supabase.removeChannel(ch);
        } catch (e) {
          console.warn(`[useVaultLive:${tag}] removeChannel threw`, e);
        }
      }
    };
  }, [tag, table, selectCols, orderCol, limit, insertOnly]);

  return { rows, loading, error };
}

export function useLiveLedger(limit = 60) {
  return useLiveTable<LiveLedgerRow>({
    tag: "ledger-live",
    table: "ledger_entries",
    selectCols:
      "seq,ts,actor,action,status,hash,prev_hash,pqc_algorithm,pqc_signature,pqc_public_key,ai_narrative,payload",
    orderCol: "seq",
    limit,
    insertOnly: true,
  });
}

export function useLiveSvids(limit = 80) {
  return useLiveTable<LiveSvidRow>({
    tag: "svid-live",
    table: "svid_tokens",
    selectCols: "id,user_id,spiffe_id,audience,tier,issued_at,expires_at,revoked,revoked_at",
    orderCol: "issued_at",
    limit,
  });
}

export function useLiveRequests(limit = 60) {
  return useLiveTable<LiveRequestRow>({
    tag: "req-live",
    table: "clearance_requests",
    selectCols: "id,kind,tier,name,email,organization,status,created_at",
    orderCol: "created_at",
    limit,
  });
}
