import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { onAuthStateChanged } from "firebase/auth";
import { auth, logout } from "../lib/firebase";
import {
  ROLE_ADMIN, ROLE_EMPLOYEE, isAdminProfile, setUserActive, subscribeAllUsers,
  subscribeUserProfile, updateUserRole,
} from "../lib/profile";
import { subscribeAllHistory, subscribeUserHistory } from "../lib/history";
import { subscribeTemplates } from "../lib/templateStore";
import { FIELD_DEFS } from "../lib/templates";
import AppShell from "../components/AppShell";
import { ChevronDown, ChevronUp, FileText, History as HistoryIcon, ShieldCheck, ShieldOff, Users as UsersIcon } from "lucide-react";

function fmtDate(v) {
  const d = v?.toDate ? v.toDate() : v ? new Date(v) : null;
  if (!d || isNaN(d)) return "—";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [profile, setProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [records, setRecords] = useState([]);
  const [histLoading, setHistLoading] = useState(true);
  const [histError, setHistError] = useState("");
  const [allHistory, setAllHistory] = useState([]);
  const [allHistLoading, setAllHistLoading] = useState(true);
  const [allHistError, setAllHistError] = useState("");
  const [expandedAll, setExpandedAll] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!auth) return;
    let unsubProfile = () => {};
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      unsubProfile();
      if (!u) { router.push("/login"); return; }
      unsubProfile = subscribeUserProfile(u.uid, (p) => {
        setProfile(p);
        if (p && !isAdminProfile(p)) router.replace("/stickers");
      }, () => setUsersError("Could not load your profile. Check that firestore.rules are deployed."));
    });
    return () => { unsubAuth(); unsubProfile(); };
  }, [router]);

  const admin = isAdminProfile(profile);

  useEffect(() => {
    if (!admin) return;
    const unsub = subscribeAllUsers((list) => { setUsers(list); setUsersLoading(false); setUsersError(""); },
      () => { setUsersLoading(false); setUsersError("Could not load users. Check Firestore + rules deployment."); });
    return unsub;
  }, [admin]);

  useEffect(() => {
    if (!admin) return;
    const unsub = subscribeAllHistory((list) => { setAllHistory(list); setAllHistLoading(false); setAllHistError(""); },
      () => { setAllHistLoading(false); setAllHistError("Could not load work history. Check Firestore + rules deployment."); });
    return unsub;
  }, [admin]);

  useEffect(() => {
    if (!admin) return;
    const unsub = subscribeTemplates((list) => setTemplates(list || []));
    return unsub;
  }, [admin]);

  useEffect(() => {
    if (!selectedId) return;
    const unsub = subscribeUserHistory(selectedId, (list) => { setRecords(list); setHistLoading(false); },
      () => { setHistLoading(false); setHistError("Could not load this user's history. Check rules deployment."); });
    return unsub;
  }, [selectedId]);

  const shownRecords = selectedId ? records : [];
  const shownHistLoading = selectedId ? histLoading : false;
  const shownHistError = selectedId ? histError : "";

  const selected = users.find((u) => u.id === selectedId) || null;
  const counts = {
    total: users.length,
    active: users.filter((u) => u.active === true).length,
    admins: users.filter((u) => u.role === ROLE_ADMIN).length,
  };

  const changeRole = async (u, role) => {
    if (u.id === user?.uid) return;
    setBusyId(u.id); setMsg(""); setErr("");
    try {
      await updateUserRole(u.id, role);
      setMsg(`${u.name || u.email || "User"} is now ${role}.`);
    } catch {
      setErr("Could not update the role. Make sure firestore.rules are deployed and you are an admin.");
    } finally { setBusyId(null); }
  };

  const toggleAccess = async (u) => {
    if (u.id === user?.uid) return;
    const next = u.active !== true;
    if (!next && !window.confirm(`Disable access for ${u.name || u.email || "this user"}? They will be blocked from the app.`)) return;
    setBusyId(u.id); setMsg(""); setErr("");
    try {
      await setUserActive(u.id, next);
      setMsg(`${u.name || u.email || "User"} access ${next ? "enabled" : "disabled"}.`);
    } catch {
      setErr("Could not update access. Make sure firestore.rules are deployed and you are an admin.");
    } finally { setBusyId(null); }
  };

  if (authLoading) {
    return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}><div className="loading"><div className="spinner"></div><p style={{ color: "#fff" }}>Loading...</p></div></div>;
  }
  if (!user) return null;

  return (
    <AppShell user={user} onLogout={async () => { await logout().catch(() => {}); router.push("/login"); }}>
      <div style={{ maxWidth: 1180 }}>
        <header className="animate-in">
          <h1 style={{ color: "#f8fafc", fontSize: "1.55rem", fontWeight: 800 }}>
            <UsersIcon size={24} style={{ verticalAlign: "-4px" }} /> <span className="gradient-text">Admin</span> · Users
          </h1>
          <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 3 }}>
            Manage who can use Labelpro and review each user&apos;s saved generation history.
          </p>
        </header>

        {!admin && <div className="card animate-in" style={{ marginTop: "1.4rem" }}>Checking admin access…</div>}

        {admin && (
          <>
            <div className="stat-strip animate-in" style={{ marginTop: "1.2rem" }}>
              <div className="stat-item"><strong>{counts.total}</strong><span>Users</span></div>
              <div className="stat-item"><strong>{counts.active}</strong><span>Active</span></div>
              <div className="stat-item"><strong>{counts.admins}</strong><span>Admins</span></div>
            </div>

            {msg && <p className="success-message">{msg}</p>}
            {err && <div className="error-message">{err}</div>}
            {usersError && <div className="error-message">{usersError}</div>}

            <div className="card animate-in" style={{ marginTop: "1.2rem" }}>
              {usersLoading && <div className="loading"><div className="spinner dark"></div><p>Loading users...</p></div>}
              {!usersLoading && users.length === 0 && <p style={{ color: "#94a3b8" }}>No user profiles yet. Each signup creates one automatically.</p>}
              {!usersLoading && users.length > 0 && (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Company</th>
                        <th>Role</th>
                        <th>Access</th>
                        <th>History</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const self = u.id === user?.uid;
                        const active = u.active === true;
                        return (
                          <tr key={u.id}>
                            <td>
                              <strong>{u.name || "—"}</strong>{self && <span className="badge" style={{ marginLeft: 6 }}>you</span>}
                              <div style={{ color: "#94a3b8", fontSize: 12.5, marginTop: 2 }}>{u.email || u.id}</div>
                            </td>
                            <td>{u.company || "—"}</td>
                            <td>
                              {self ? (
                                <span className="badge">{u.role === ROLE_ADMIN ? "Admin (you)" : "Employee (you)"}</span>
                              ) : (
                                <select
                                  className="form-input"
                                  value={u.role === ROLE_ADMIN ? ROLE_ADMIN : ROLE_EMPLOYEE}
                                  disabled={busyId === u.id}
                                  onChange={(e) => changeRole(u, e.target.value)}
                                  aria-label={`Role for ${u.email || u.id}`}
                                  style={{ minWidth: 140 }}
                                >
                                  <option value={ROLE_EMPLOYEE}>Employee</option>
                                  <option value={ROLE_ADMIN}>Admin</option>
                                </select>
                              )}
                            </td>
                            <td>
                              <button
                                type="button"
                                className={active ? "btn-secondary btn-small" : "btn-danger"}
                                disabled={self || busyId === u.id}
                                onClick={() => toggleAccess(u)}
                                title={self ? "You cannot change your own access" : undefined}
                              >
                                {active ? <><ShieldCheck size={15} /> Enabled</> : <><ShieldOff size={15} /> Disabled</>}
                              </button>
                            </td>
                            <td>
                              <button type="button" className="btn-secondary btn-small" onClick={() => {
                                if (selectedId === u.id) { setSelectedId(null); return; }
                                setRecords([]); setHistError(""); setHistLoading(true); setExpanded(null); setSelectedId(u.id);
                              }}>
                                <HistoryIcon size={15} /> {selectedId === u.id ? "Hide" : "View"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {selected && (
              <section className="card animate-in" style={{ marginTop: "1.2rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h2 style={{ fontSize: "1.1rem" }}><HistoryIcon size={18} style={{ verticalAlign: "-3px" }} /> {selected.name || selected.email || "User"} ? History</h2>
                  <button type="button" className="btn-secondary btn-small" onClick={() => setSelectedId(null)}>Close</button>
                </div>
                {shownHistError && <div className="error-message">{shownHistError}</div>}
                {shownHistLoading && <div className="loading"><div className="spinner dark"></div><p>Loading history...</p></div>}
                {!shownHistLoading && !shownHistError && shownRecords.length === 0 && (
                  <p style={{ color: "#94a3b8", marginTop: 10 }}>No saved batches for this user yet.</p>
                )}
                <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                  {shownRecords.map((rec) => {
                    const open = expanded === rec.id;
                    return (
                      <div key={rec.id} className="card" style={{ background: "rgba(255,255,255,.03)", zIndex: 1001 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                          <div>
                            <h3 style={{ fontSize: "1rem" }}>{fmtDate(rec.createdAt)}</h3>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 7 }}>
                              <span className="badge">{rec.templateName || "Template"}</span>
                              <span className="badge">{rec.rowCount ?? rec.rows?.length ?? 0} rows</span>
                              <span className="badge">{rec.stickerCount ?? 0} stickers</span>
                            </div>
                          </div>
                          <button type="button" className="btn-secondary btn-small" onClick={() => setExpanded(open ? null : rec.id)}>
                            {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />} {open ? "Hide rows" : "View rows"}
                          </button>
                        </div>
                        {open && (
                          <div className="table-wrap" style={{ marginTop: 12, zIndex: 1001 }}>
                            <table className="data-table">
                              <thead><tr>{FIELD_DEFS.map((d) => <th key={d.field}>{d.label}</th>)}</tr></thead>
                              <tbody>{(rec.rows || []).map((r, i) => <tr key={i}>{FIELD_DEFS.map((d) => <td key={d.field}>{String(r?.[d.field] ?? "")}</td>)}</tr>)}</tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="card animate-in" style={{ marginTop: "1.2rem" }}>
              <h2 style={{ fontSize: "1.1rem", marginBottom: 10 }}><HistoryIcon size={18} style={{ verticalAlign: "-3px" }} /> All work history</h2>
              <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Every generation batch saved by any user.</p>
              {allHistError && <div className="error-message">{allHistError}</div>}
              {allHistLoading && <div className="loading"><div className="spinner dark"></div><p>Loading history...</p></div>}
              {!allHistLoading && !allHistError && allHistory.length === 0 && <p style={{ color: "#94a3b8" }}>No work history yet.</p>}
              <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 10 }}>
                {allHistory.map((rec) => {
                  const owner = users.find((u) => u.id === rec.userId);
                  const ownerLabel = rec.userName || owner?.name || rec.userEmail || owner?.email || rec.userId || "Unknown user";
                  const open = expandedAll === rec.id;
                  return (
                    <div key={rec.id} className="card" style={{ background: "rgba(255,255,255,.03)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                        <div>
                          <h3 style={{ fontSize: "1rem" }}>{ownerLabel}</h3>
                          <p style={{ color: "#94a3b8", fontSize: 12.5, marginTop: 2 }}>{fmtDate(rec.createdAt)} ? {rec.userEmail || owner?.email || ""}</p>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 7 }}>
                            <span className="badge">{rec.templateName || "Template"}</span>
                            <span className="badge">{rec.rowCount ?? rec.rows?.length ?? 0} rows</span>
                            <span className="badge">{rec.stickerCount ?? 0} stickers</span>
                          </div>
                        </div>
                        <button type="button" className="btn-secondary btn-small" onClick={() => setExpandedAll(open ? null : rec.id)}>
                          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />} {open ? "Hide rows" : "View rows"}
                        </button>
                      </div>
                      {open && (
                        <div className="table-wrap" style={{ marginTop: 12 }}>
                          <table className="data-table">
                            <thead><tr>{FIELD_DEFS.map((d) => <th key={d.field}>{d.label}</th>)}</tr></thead>
                            <tbody>{(rec.rows || []).map((r, i) => <tr key={i}>{FIELD_DEFS.map((d) => <td key={d.field}>{String(r?.[d.field] ?? "")}</td>)}</tr>)}</tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card animate-in" style={{ marginTop: "1.2rem" }}>
              <h2 style={{ fontSize: "1.1rem", marginBottom: 10 }}><FileText size={18} style={{ verticalAlign: "-3px" }} /> Templates</h2>
              <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>All templates created/saved in the system.</p>
              {templates.length === 0 ? <p style={{ color: "#94a3b8" }}>No templates found.</p> : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Name</th><th>Owner</th><th>Size</th><th>Default</th></tr></thead>
                    <tbody>
                      {templates.map((t) => {
                        const owner = users.find((u) => u.id === t.ownerId);
                        return (
                          <tr key={t.id}>
                            <td><strong>{t.name || "Untitled"}</strong></td>
                            <td>{t.isDefault ? "System" : (t.ownerEmail || owner?.email || owner?.name || t.ownerId || "?")}</td>
                            <td>{t.label?.widthMm || 100}?{t.label?.heightMm || 40} mm</td>
                            <td>{t.isDefault ? <span className="badge">Default</span> : "?"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
