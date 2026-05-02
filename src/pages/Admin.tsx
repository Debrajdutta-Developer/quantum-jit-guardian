import { useEffect, useMemo, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import HackerBackdrop from "@/components/sentinel/HackerBackdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Shield, KeyRound, FileSignature, Users as UsersIcon, Loader2, Crown, LogOut, Search, Building2, X } from "lucide-react";
import { toast } from "sonner";

type Req = {
  id: string; user_id: string | null; kind: string; tier: string | null;
  name: string; email: string; organization: string | null; message: string | null;
  status: string; admin_notes: string | null; created_at: string;
};
type Token = { id: string; user_id: string; spiffe_id: string; tier: string; expires_at: string; revoked: boolean; issued_at: string; jwt: string };
type Ledger = { seq: number; ts: string; actor: string; action: string; status: string; hash: string; prev_hash: string; pqc_algorithm: string; pqc_signature: string; ai_narrative: string | null; payload: Record<string, unknown> };
type Profile = { id: string; email: string; display_name: string | null; organization: string | null };
type Role = { user_id: string; role: string };

const Admin = () => {
  const { session, isAdmin, loading, signOut, user } = useAuth();
  const [requests, setRequests] = useState<Req[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [ledger, setLedger] = useState<Ledger[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  // Filters for the requests view
  const [fStatus, setFStatus] = useState<string>("all");
  const [fKind, setFKind] = useState<string>("all");
  const [fTier, setFTier] = useState<string>("all");
  const [fTenant, setFTenant] = useState<string>("all");
  const [fQuery, setFQuery] = useState<string>("");
  const [groupByTenant, setGroupByTenant] = useState<boolean>(true);

  const tenants = useMemo(() => {
    const set = new Set<string>();
    for (const r of requests) set.add((r.organization?.trim() || "Unaffiliated"));
    return Array.from(set).sort();
  }, [requests]);

  const filtered = useMemo(() => {
    const q = fQuery.trim().toLowerCase();
    return requests.filter(r => {
      if (fStatus !== "all" && r.status !== fStatus) return false;
      if (fKind !== "all" && r.kind !== fKind) return false;
      if (fTier !== "all" && (r.tier ?? "") !== fTier) return false;
      const tenant = r.organization?.trim() || "Unaffiliated";
      if (fTenant !== "all" && tenant !== fTenant) return false;
      if (q && !(`${r.name} ${r.email} ${r.organization ?? ""} ${r.message ?? ""}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [requests, fStatus, fKind, fTier, fTenant, fQuery]);

  const groupedFiltered = useMemo(() => {
    const map = new Map<string, Req[]>();
    for (const r of filtered) {
      const key = r.organization?.trim() || "Unaffiliated";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const clearFilters = () => { setFStatus("all"); setFKind("all"); setFTier("all"); setFTenant("all"); setFQuery(""); };
  const hasFilters = fStatus !== "all" || fKind !== "all" || fTier !== "all" || fTenant !== "all" || fQuery.length > 0;

  const refetchAll = async () => {
    const [r, t, l, p, ro] = await Promise.all([
      supabase.from("clearance_requests").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("svid_tokens").select("*").order("issued_at", { ascending: false }).limit(100),
      supabase.from("ledger_entries").select("*").order("seq", { ascending: false }).limit(80),
      supabase.from("profiles").select("id,email,display_name,organization"),
      supabase.from("user_roles").select("user_id,role"),
    ]);
    if (r.data) setRequests(r.data as Req[]);
    if (t.data) setTokens(t.data as Token[]);
    if (l.data) setLedger(l.data as Ledger[]);
    if (p.data) setProfiles(p.data as Profile[]);
    if (ro.data) setRoles(ro.data as Role[]);
  };

  useEffect(() => {
    if (!isAdmin) return;
    refetchAll();
    const ch = supabase
      .channel("admin-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "clearance_requests" }, refetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "ledger_entries" }, refetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "svid_tokens" }, refetchAll)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [isAdmin]);

  if (loading) return null;
  if (!session) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <NotAdmin onSignOut={signOut} email={user?.email} />;

  const setStatus = async (id: string, status: string) => {
    setBusy(id);
    const { error } = await supabase.from("clearance_requests").update({ status: status as Req["status"] as never }).eq("id", id);
    setBusy(null);
    if (error) toast.error(error.message); else toast.success(`Status → ${status.toUpperCase()}`);
  };

  const issueSvid = async (target_user_id: string | null, tier: string) => {
    if (!target_user_id) { toast.error("This request has no linked user. Promote/link the user first."); return; }
    setBusy(target_user_id);
    const { data, error } = await supabase.functions.invoke("issue-svid", {
      body: { target_user_id, tier: (tier ?? "alpha").toLowerCase() },
    });
    setBusy(null);
    if (error) toast.error(error.message);
    else toast.success(`SVID issued · ${data?.spiffe_id ?? ""}`);
  };

  const revokeSvid = async (id: string) => {
    setBusy(id);
    const { error } = await supabase.from("svid_tokens").update({ revoked: true, revoked_at: new Date().toISOString() }).eq("id", id);
    if (!error) {
      await supabase.functions.invoke("sign-ledger-entry", {
        body: { actor: `admin:${user?.email}`, action: "REVOKE_SVID", status: "REVOKE", payload: { token_id: id } },
      });
      toast.success("SVID revoked");
    } else toast.error(error.message);
    setBusy(null);
  };

  const promote = async (target: string, role: "admin" | "viewer") => {
    setBusy(target);
    const { error } = await supabase.from("user_roles").insert({ user_id: target, role });
    setBusy(null);
    if (error) toast.error(error.message); else toast.success(`Granted ${role.toUpperCase()}`);
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <HackerBackdrop />
      <div className="relative z-10">
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
          <div className="container flex h-14 items-center justify-between font-mono text-xs">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <span className="font-display tracking-[0.2em]">SENTINEL <span className="text-primary text-glow">// ADMIN</span></span>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" className="hidden sm:inline-flex items-center gap-1 px-2 py-1 border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
                <ArrowLeft className="h-3 w-3" /> VAULT
              </Link>
              <span className="hidden md:inline text-muted-foreground">{user?.email}</span>
              <button onClick={signOut} className="inline-flex items-center gap-1 px-2 py-1 border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
                <LogOut className="h-3 w-3" /> EXIT
              </button>
            </div>
          </div>
        </header>

        <main className="container py-10">
          <div className="mb-8">
            <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-2">// ADMIN_DECK</div>
            <h1 className="font-display text-3xl md:text-4xl font-light">Clearance <span className="text-primary text-glow">command</span>.</h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">Approve requests, issue real SPIFFE JWT-SVIDs, revoke access, and inspect the PQC-signed audit ledger with AI narration.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border/70 border border-border/70 mb-8 font-mono text-xs">
            <Stat label="REQUESTS" value={requests.length} />
            <Stat label="ACTIVE_SVIDs" value={tokens.filter(t => !t.revoked && new Date(t.expires_at) > new Date()).length} />
            <Stat label="LEDGER_SEQ" value={ledger[0]?.seq ?? 0} />
            <Stat label="OPERATORS" value={profiles.length} />
          </div>

          <Tabs defaultValue="requests">
            <TabsList className="grid grid-cols-4 w-full max-w-xl">
              <TabsTrigger value="requests">REQUESTS</TabsTrigger>
              <TabsTrigger value="svids">SVIDs</TabsTrigger>
              <TabsTrigger value="ledger">LEDGER</TabsTrigger>
              <TabsTrigger value="users">USERS</TabsTrigger>
            </TabsList>

            <TabsContent value="requests" className="mt-6 space-y-4">
              {/* Filter bar */}
              <div className="panel corner-frame p-3 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="corner-tl" /><span className="corner-br" />
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                  <Input value={fQuery} onChange={(e) => setFQuery(e.target.value)} placeholder="Search name, email, org, message…" className="h-8 pl-7 text-[11px]" />
                </div>
                <FilterSelect value={fStatus} onChange={setFStatus} label="STATUS" options={["all","pending","reviewing","approved","denied","revoked"]} />
                <FilterSelect value={fKind} onChange={setFKind} label="KIND" options={["all","clearance","initiate","contact","whitepaper"]} />
                <FilterSelect value={fTier} onChange={setFTier} label="TIER" options={["all","alpha","sigma","omega"]} />
                <Select value={fTenant} onValueChange={setFTenant}>
                  <SelectTrigger className="h-8 w-44 text-[11px] uppercase"><Building2 className="h-3 w-3 mr-1 text-primary" /><SelectValue placeholder="TENANT" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-[11px] uppercase">All tenants</SelectItem>
                    {tenants.map(t => <SelectItem key={t} value={t} className="text-[11px]">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
                <button
                  onClick={() => setGroupByTenant(g => !g)}
                  className={`h-8 px-2 border tracking-widest transition-colors ${groupByTenant ? "border-primary text-primary" : "border-border/60 text-muted-foreground hover:text-primary"}`}
                >
                  {groupByTenant ? "GROUPED" : "FLAT"}
                </button>
                {hasFilters && (
                  <button onClick={clearFilters} className="h-8 px-2 border border-border/60 text-muted-foreground hover:text-destructive flex items-center gap-1">
                    <X className="h-3 w-3" /> CLEAR
                  </button>
                )}
                <span className="ml-auto text-muted-foreground">
                  <span className="text-primary">{filtered.length}</span> / {requests.length}
                </span>
              </div>

              <div className="panel corner-frame overflow-hidden">
                <span className="corner-tl" /><span className="corner-br" />
                <div className="overflow-x-auto">
                  {filtered.length === 0 ? (
                    <div className="px-3 py-10 text-center text-xs text-muted-foreground font-mono">
                      {requests.length === 0 ? "No requests yet." : "No requests match the current filters."}
                    </div>
                  ) : groupByTenant ? (
                    groupedFiltered.map(([tenant, rows]) => (
                      <RequestTable key={tenant} title={tenant} rows={rows} busy={busy} setStatus={setStatus} issueSvid={issueSvid} />
                    ))
                  ) : (
                    <RequestTable rows={filtered} busy={busy} setStatus={setStatus} issueSvid={issueSvid} />
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="svids" className="mt-6">
              <div className="panel corner-frame overflow-hidden">
                <span className="corner-tl" /><span className="corner-br" />
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead className="text-[10px] tracking-widest text-muted-foreground border-b border-border/60">
                      <tr>{["SPIFFE_ID","TIER","EXPIRES","STATE","JWT","ACTION"].map(h => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {tokens.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No SVIDs issued yet.</td></tr>}
                      {tokens.map(t => {
                        const expired = new Date(t.expires_at) < new Date();
                        const dead = t.revoked || expired;
                        return (
                          <tr key={t.id} className="border-b border-border/40 hover:bg-surface/40">
                            <td className="px-3 py-2 text-primary truncate max-w-[260px]">{t.spiffe_id}</td>
                            <td className="px-3 py-2 uppercase">{t.tier}</td>
                            <td className="px-3 py-2 text-muted-foreground">{new Date(t.expires_at).toISOString().slice(11,19)}Z</td>
                            <td className={`px-3 py-2 ${dead ? "text-destructive" : "text-success"}`}>{t.revoked ? "REVOKED" : expired ? "EXPIRED" : "ACTIVE"}</td>
                            <td className="px-3 py-2">
                              <button onClick={() => { navigator.clipboard.writeText(t.jwt); toast.success("JWT copied"); }} className="text-muted-foreground hover:text-primary text-[10px] tracking-widest">COPY_JWT</button>
                            </td>
                            <td className="px-3 py-2">
                              {!dead && <Button size="sm" variant="ghostly" disabled={busy === t.id} onClick={() => revokeSvid(t.id)}>REVOKE</Button>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ledger" className="mt-6">
              <div className="panel corner-frame p-0 overflow-hidden">
                <span className="corner-tl" /><span className="corner-br" />
                <div className="divide-y divide-border/40 max-h-[640px] overflow-y-auto">
                  {ledger.length === 0 && <div className="px-4 py-8 text-center text-xs text-muted-foreground font-mono">Ledger is empty.</div>}
                  {ledger.map(e => (
                    <div key={e.seq} className="px-4 py-3 font-mono text-[11px] hover:bg-surface/40">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-primary">#{e.seq.toString().padStart(6,"0")}</span>
                        <span className="text-muted-foreground">{new Date(e.ts).toISOString().slice(11,19)}Z</span>
                        <span className="text-foreground tracking-widest">{e.action}</span>
                        <span className={e.status === "OK" ? "text-success" : "text-destructive"}>· {e.status}</span>
                        <span className="text-muted-foreground truncate">actor={e.actor}</span>
                      </div>
                      {e.ai_narrative && (
                        <div className="mt-1 text-foreground/90 italic">↳ {e.ai_narrative}</div>
                      )}
                      <div className="mt-1 text-muted-foreground flex flex-wrap gap-x-4 gap-y-0.5">
                        <span>hash <span className="text-foreground/70">{e.hash.slice(0,12)}…</span></span>
                        <span>prev <span className="text-foreground/70">{e.prev_hash.slice(0,12)}…</span></span>
                        <span className="text-primary inline-flex items-center gap-1"><FileSignature className="h-3 w-3" />{e.pqc_algorithm}</span>
                        <span title={e.pqc_signature}>sig <span className="text-foreground/70">{e.pqc_signature.slice(0,16)}…</span></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="users" className="mt-6">
              <div className="panel corner-frame overflow-hidden">
                <span className="corner-tl" /><span className="corner-br" />
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead className="text-[10px] tracking-widest text-muted-foreground border-b border-border/60">
                      <tr>{["EMAIL","NAME","ORG","ROLES","ACTIONS"].map(h => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {profiles.map(p => {
                        const myRoles = roles.filter(r => r.user_id === p.id).map(r => r.role);
                        return (
                          <tr key={p.id} className="border-b border-border/40 hover:bg-surface/40">
                            <td className="px-3 py-2 text-foreground">{p.email}</td>
                            <td className="px-3 py-2 text-muted-foreground">{p.display_name ?? "—"}</td>
                            <td className="px-3 py-2 text-muted-foreground">{p.organization ?? "—"}</td>
                            <td className="px-3 py-2">
                              {myRoles.map(r => (
                                <span key={r} className={`mr-1 px-1.5 py-0.5 border text-[10px] uppercase ${r === "admin" ? "border-primary text-primary" : "border-border/60 text-muted-foreground"}`}>{r}</span>
                              ))}
                            </td>
                            <td className="px-3 py-2 flex gap-2">
                              {!myRoles.includes("admin") && (
                                <Button size="sm" variant="hero" disabled={busy === p.id} onClick={() => promote(p.id, "admin")}>
                                  <Crown className="h-3 w-3 mr-1" /> PROMOTE
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
};

const FilterSelect = ({ value, onChange, label, options }: { value: string; onChange: (v: string) => void; label: string; options: string[] }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="h-8 w-36 text-[11px] uppercase"><SelectValue placeholder={label} /></SelectTrigger>
    <SelectContent>
      {options.map(o => (
        <SelectItem key={o} value={o} className="text-[11px] uppercase">{o === "all" ? `All ${label.toLowerCase()}` : o}</SelectItem>
      ))}
    </SelectContent>
  </Select>
);

type Req2 = {
  id: string; user_id: string | null; kind: string; tier: string | null;
  name: string; email: string; organization: string | null; message: string | null;
  status: string; admin_notes: string | null; created_at: string;
};

const RequestTable = ({
  title, rows, busy, setStatus, issueSvid,
}: {
  title?: string; rows: Req2[]; busy: string | null;
  setStatus: (id: string, status: string) => void;
  issueSvid: (target_user_id: string | null, tier: string) => void;
}) => (
  <div className="border-b border-border/40 last:border-b-0">
    {title && (
      <div className="flex items-center justify-between px-3 py-2 bg-surface/40 border-b border-border/40 font-mono text-[10px] tracking-[0.2em]">
        <span className="text-primary inline-flex items-center gap-1"><Building2 className="h-3 w-3" />{title}</span>
        <span className="text-muted-foreground">{rows.length} REQ{rows.length === 1 ? "" : "S"}</span>
      </div>
    )}
    <table className="w-full text-xs font-mono">
      <thead className="text-[10px] tracking-widest text-muted-foreground border-b border-border/60">
        <tr>{["KIND","TIER","NAME","EMAIL","ORG","STATUS","ACTIONS"].map(h => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.id} className="border-b border-border/40 hover:bg-surface/40">
            <td className="px-3 py-2 text-primary uppercase">{r.kind}</td>
            <td className="px-3 py-2 uppercase">{r.tier ?? "—"}</td>
            <td className="px-3 py-2 text-foreground">{r.name}</td>
            <td className="px-3 py-2 text-muted-foreground truncate max-w-[180px]">{r.email}</td>
            <td className="px-3 py-2 text-muted-foreground truncate max-w-[140px]">{r.organization ?? "—"}</td>
            <td className="px-3 py-2">
              <Select value={r.status} onValueChange={(v) => setStatus(r.id, v)}>
                <SelectTrigger className="h-7 w-32 text-[10px] uppercase"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["pending","reviewing","approved","denied","revoked"].map(s => <SelectItem key={s} value={s} className="text-[10px] uppercase">{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </td>
            <td className="px-3 py-2">
              <Button size="sm" variant="hero" disabled={busy === (r.user_id ?? r.id)} onClick={() => issueSvid(r.user_id, r.tier ?? "alpha")}>
                {busy === r.user_id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><KeyRound className="h-3 w-3 mr-1" />ISSUE SVID</>}
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Stat = ({ label, value }: { label: string; value: number | string }) => (
  <div className="bg-background/40 backdrop-blur-sm p-4">
    <div className="text-[10px] tracking-[0.2em] text-muted-foreground">{label}</div>
    <div className="mt-1 text-2xl text-foreground text-glow">{value}</div>
  </div>
);

const NotAdmin = ({ onSignOut, email }: { onSignOut: () => void; email?: string }) => (
  <div className="relative min-h-screen bg-background text-foreground grid place-items-center p-6">
    <HackerBackdrop />
    <div className="relative z-10 panel corner-frame max-w-md p-8 text-center">
      <span className="corner-tl" /><span className="corner-br" />
      <UsersIcon className="h-8 w-8 text-primary mx-auto mb-3" />
      <div className="font-mono text-[10px] tracking-[0.3em] text-primary mb-2">// ACCESS_DENIED</div>
      <h2 className="font-display text-2xl font-light">Viewer scope only.</h2>
      <p className="mt-3 text-sm text-muted-foreground">Signed in as <span className="text-foreground">{email}</span>. Ask a TIER · OMEGA admin to elevate your clearance.</p>
      <div className="mt-6 flex gap-2 justify-center">
        <Link to="/"><Button variant="ghostly"><ArrowLeft className="h-3 w-3 mr-1" />VAULT</Button></Link>
        <Button variant="hero" onClick={onSignOut}><LogOut className="h-3 w-3 mr-1" />SIGN OUT</Button>
      </div>
    </div>
  </div>
);

export default Admin;
