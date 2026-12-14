import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { onAuthStateChanged } from "firebase/auth";
import { auth, logout } from "../lib/firebase";
import { subscribeHistory, deleteHistoryRecord } from "../lib/history";
import { generateStickers, printStickers } from "../lib/sticker";
import { FIELD_DEFS } from "../lib/templates";
import { ChevronDown, ChevronUp, History as HistoryIcon, Printer, RefreshCw, Trash2 } from "lucide-react";
import AppShell from "../components/AppShell";

function fmtDate(v) {
  const d = v?.toDate ? v.toDate() : v ? new Date(v) : null;
  if (!d || isNaN(d)) return "—";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function HistoryPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [regen, setRegen] = useState({}); // id -> {stickers, error, busy}

  useEffect(() => {
    if (!auth) return;
    let unsubHistory;
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) { router.push("/login"); return; }
      setLoading(true);
      unsubHistory = subscribeHistory(u, (list) => { setRecords(list); setLoading(false); setLoadError(""); },
        () => { setLoading(false); setLoadError("Could not load your history. Check Firestore is enabled and firestore.rules are deployed, then refresh."); });
    });
    return () => { unsub(); if (unsubHistory) unsubHistory(); };
  }, [router]);

  const handleRegenerate = async (rec) => {
    setRegen((p) => ({ ...p, [rec.id]: { busy: true } }));
    try {
      const tpl = rec.templateSnapshot;
      const { stickers, failures } = await generateStickers(rec.rows || [], tpl);
      setRegen((p) => ({ ...p, [rec.id]: { stickers, failures } }));
    } catch (e) {
      setRegen((p) => ({ ...p, [rec.id]: { error: e.message || "Regeneration failed." } }));
    }
  };

  const handleDelete = async (rec) => {
    if (!window.confirm("Delete this history record? This only deletes your saved batch.")) return;
    try { await deleteHistoryRecord(user, rec.id); }
    catch { alert("Could not delete this record. Please try again."); }
  };

  if (authLoading) {
    return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}><div className="loading"><div className="spinner"></div><p style={{ color: "#fff" }}>Loading...</p></div></div>;
  }
  if (!user) return null;

  return (
    <AppShell user={user} onLogout={async () => { await logout().catch(() => {}); router.push("/login"); }}>
    <div style={{ maxWidth: 1180 }}>
      <header className="animate-in">
        <h1 style={{ color: "#f8fafc", fontSize: "1.55rem", fontWeight: 800 }}><HistoryIcon size={24} style={{ verticalAlign: "-4px" }} /> Your <span className="gradient-text">History</span></h1>
        <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 3 }}>Only you and admins can see these records. Batches re-render from saved rows + the template used at generation time.</p>
      </header>

      <div style={{ marginTop: "1.4rem", display: "flex", flexDirection: "column", gap: 14 }}>
        {loading && <div className="card animate-in"><div className="loading"><div className="spinner dark"></div><p>Loading your history...</p></div></div>}
        {loadError && <div className="error-message">{loadError}</div>}
        {!loading && !loadError && records.length === 0 && (
          <div className="card animate-in" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
            <HistoryIcon size={44} style={{ color: "#6FB1FF", marginBottom: 12 }} />
            <h2 style={{ marginBottom: 8 }}>No history yet</h2>
            <p style={{ color: "#94a3b8", marginBottom: 18 }}>Generate stickers from an Excel upload and the batch will appear here — visible only to you and admins.</p>
            <button className="btn-primary" onClick={() => router.push("/stickers")}>Go to Generator</button>
          </div>
        )}

        {records.map((rec, idx) => {
          const first = rec.rows?.[0] || {};
          const rg = regen[rec.id] || {};
          const open = expanded === rec.id;
          return (
            <article key={rec.id} className="card animate-in" style={{ animationDelay: `${Math.min(idx * 60, 300)}ms` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: "1.05rem" }}>{fmtDate(rec.createdAt)}</h3>
                  <p style={{ color: "#94a3b8", fontSize: 13.5, marginTop: 4 }}>
                    {[first.woNo && `WO ${first.woNo}`, first.description, first.projectName].filter(Boolean).join(" · ") || "—"}
                  </p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                    <span className="badge">{rec.templateName || "Template"}</span>
                    <span className="badge">{rec.rowCount ?? rec.rows?.length ?? 0} rows</span>
                    <span className="badge">{rec.stickerCount ?? 0} stickers</span>
                    {rec.failures > 0 && <span className="badge" style={{ background: "#fef2f2", color: "#b91c1c", borderColor: "#fecaca" }}>{rec.failures} failed</span>}
                    <span className="badge">Private · admins can view</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn-secondary btn-small" onClick={() => setExpanded(open ? null : rec.id)}>{open ? <ChevronUp size={15} /> : <ChevronDown size={15} />} {open ? "Hide rows" : "View rows"}</button>
                  <button className="btn-primary btn-small" onClick={() => handleRegenerate(rec)} disabled={rg.busy}><RefreshCw size={15} /> {rg.busy ? "Re-rendering..." : "Re-generate"}</button>
                  {rg.stickers?.length > 0 && <button className="btn-primary btn-small" onClick={() => printStickers(rg.stickers, rec.templateSnapshot)}><Printer size={15} /> Print</button>}
                  <button className="btn-danger" onClick={() => handleDelete(rec)}><Trash2 size={15} /> Delete</button>
                </div>
              </div>

              {rg.error && <div className="error-message">{rg.error}</div>}
              {rg.stickers?.length > 0 && <p className="success-message">Re-rendered {rg.stickers.length} sticker(s) from the saved batch{rg.failures ? ` (${rg.failures} failed)` : ""}. Use Print to print them again.</p>}

              {open && (
                <div className="table-wrap" style={{ marginTop: 14 }}>
                  <table className="data-table">
                    <thead><tr>{FIELD_DEFS.map((d) => <th key={d.field}>{d.label}</th>)}</tr></thead>
                    <tbody>{(rec.rows || []).map((r, i) => <tr key={i}>{FIELD_DEFS.map((d) => <td key={d.field}>{String(r?.[d.field] ?? "")}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
    </AppShell>
  );
}
