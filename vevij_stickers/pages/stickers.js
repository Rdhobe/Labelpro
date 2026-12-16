import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { onAuthStateChanged } from "firebase/auth";
import { auth, logout } from "../lib/firebase";
import { getAllFieldDefs } from "../lib/templates";
import { fetchAndMigrateTemplates, subscribeTemplates, getLocalActiveId, setLocalActiveId } from "../lib/templateStore";
import { parseExcelFile } from "../lib/excel";
import { generateStickers, printStickers } from "../lib/sticker";
import { saveGenerationRecord } from "../lib/history";
import { Upload, Printer, FileDown, Layers } from "lucide-react";
import AppShell from "../components/AppShell";

export default function StickersPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [template, setTemplate] = useState(null);
  const [allTemplates, setAllTemplates] = useState([]);
  const [rows, setRows] = useState([]);
  const [uploadError, setUploadError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [genError, setGenError] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [stickers, setStickers] = useState([]);

  useEffect(() => {
    if (!auth) return;
    let unsubTemplates;
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) { router.push("/login"); return; }
      const { templates: list } = await fetchAndMigrateTemplates(u);
      setAllTemplates(list);
      const localActive = getLocalActiveId();
      setTemplate(list.find((t) => t.id === localActive) || list.find((t) => t.isDefault) || list[0]);
      unsubTemplates = subscribeTemplates((updated) => {
        setAllTemplates(updated);
        setTemplate((prev) => updated.find((t) => t.id === prev?.id) || prev);
      });
    });
    return () => { unsub(); if (unsubTemplates) unsubTemplates(); };
  }, [router]);

  const selectTemplate = (id) => {
    const t = allTemplates.find((x) => x.id === id);
    if (!t) return;
    setTemplate(t);
    setLocalActiveId(id);
    setStickers([]);
  };

  const [dragOver, setDragOver] = useState(false);
  const processFile = async (file) => {
    if (!file || !template) return;
    setUploadError(""); setRows([]); setStickers([]); setGenError(""); setUploadProgress(10);
    try {
      const { rows: parsed } = await parseExcelFile(file, template);
      setRows(parsed);
      setUploadProgress(100);
    } catch (err) {
      setUploadError(err.message || "Could not read that Excel file.");
      setUploadProgress(0);
    }
  };
  const handleFile = (e) => { processFile(e.target.files?.[0]); e.target.value = ""; };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const handleGenerate = async () => {
    if (!rows.length || !template) return;
    setIsGenerating(true); setGenError(""); setSaveMsg(""); setStickers([]); setProgress({ done: 0, total: 0 });
    try {
      const { stickers: out, failures } = await generateStickers(rows, template, (done, total) => setProgress({ done, total }));
      setStickers(out);
      if (out.length) {
        // Save this user's history batch (rows + template snapshot) to the flat `history` collection.
        try {
          const hid = await saveGenerationRecord(user, { rows, template, stickers: out, failures });
          setSaveMsg(hid ? "Saved to your history — reopen or re-print it anytime from History." : "Stickers ready. History saving is unavailable until Firebase is configured.");
        } catch (e) {
          console.error("History save failed:", e);
          setSaveMsg("Stickers are ready, but saving to your history failed (batch may be too large, or Firestore/rules are not deployed yet).");
        }
      }
      if (!out.length) setGenError("Failed to generate any stickers. Please verify your data and template, then try again.");
      else if (failures) setGenError(`${failures} sticker(s) failed to generate. The rest are ready.`);
    } catch (err) {
      setGenError(err.message || "Unexpected error while generating stickers.");
    } finally { setIsGenerating(false); }
  };

  const handleLogout = async () => { await logout().catch(() => {}); router.push("/login"); };

  if (authLoading || !template) {
    return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}><div className="loading"><div className="spinner"></div><p style={{ color: "#fff" }}>Loading...</p></div></div>;
  }
  if (!user) return null;

  const totalStickers = rows.reduce((s, r) => s + (parseInt(r.qty, 10) || 0), 0);
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <AppShell user={user} onLogout={handleLogout}>
    <div style={{ maxWidth: 1180 }}>
      <header className="animate-in" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ color: "#f8fafc", fontSize: "1.55rem", fontWeight: 800, letterSpacing: "-.01em" }}>Sticker <span className="gradient-text">Generator</span></h1>
          <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 3 }}>Upload Excel, generate, print. Batches save to your history.</p>
        </div>
        <a className="btn-secondary btn-small" href="/example.xlsx" download style={{ textDecoration: "none" }}><FileDown size={15} /> Example Excel</a>
      </header>

      {/* Template picker — always visible */}
      <div className="glass-bar animate-in" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginTop: "1rem", animationDelay: ".08s" }}>
        <label style={{ color: "#fff", fontSize: 14, fontWeight: 600, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          Use template:
          <select aria-label="Template to use" value={template.id} onChange={(e) => selectTemplate(e.target.value)} style={{ padding: "9px 14px", fontWeight: 600, minWidth: 240, cursor: "pointer" }}>
            {allTemplates.length === 0 && <option value={template.id}>{template.name}</option>}
            {allTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.isDefault ? " (built-in default)" : t.ownerId === user.uid ? " (yours)" : ` (${t.ownerEmail || "shared"})`}</option>)}
          </select>
        </label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span className="badge">{template.label.widthMm}×{template.label.heightMm} mm</span>
          <span className="badge">{template.elements.filter((e) => e.visible !== false).length} elements</span>
          <span className="badge">{template.isDefault ? "Built-in default" : template.ownerId === user.uid ? "Your template" : `By ${template.ownerEmail || "shared"}`}</span>
        </div>
      </div>
      {template.label.widthMm < template.label.heightMm && (
        <div className="notice-warn" style={{ marginTop: 10 }}>
          <span><strong>Warning:</strong> this template is portrait ({template.label.widthMm}×{template.label.heightMm}mm). On a landscape 100×40 roll it will print rotated — swap Width/Height in Template Settings, or set the printer paper to match this portrait size.</span>
        </div>
      )}

      <div className="card animate-in" style={{ marginTop: "1.2rem", animationDelay: ".14s" }}>
        <h2 style={{ marginBottom: ".75rem", display: "flex", gap: 8, alignItems: "center" }}><Upload size={22} style={{ color: "#6FB1FF" }} /> Upload Excel</h2>
        <p style={{ color: "#94a3b8", fontSize: 14, marginBottom: "1rem" }}>
          Default columns: WO. NO · DESCRIPTION · HIGHT · WIDTH · THICKNESS · PROJECT NAME · FLAT NO · QTY.
          Headers/order can be remapped in Template Settings. <a href="/example.xlsx" download style={{ color: "#6FB1FF", fontWeight: 600 }}>Download the example file</a> to see the format.
        </p>
        <div
          className={`dropzone${dragOver ? " drag-over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <p style={{ fontWeight: 600, color: "#e2e8f0", marginBottom: 4 }}>{dragOver ? "Drop it — we'll read it right away" : "Drag & drop your Excel file here"}</p>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 14 }}>or</p>
          <label htmlFor="excel-file" className="btn-primary" style={{ cursor: "pointer" }}><Upload size={17} /> Choose Excel File</label>
          <input id="excel-file" type="file" accept=".xlsx,.xls" onChange={handleFile} style={{ display: "none" }} />
        </div>
        {uploadProgress > 0 && uploadProgress < 100 && <div className="progress-bar" style={{ marginTop: "1rem" }}><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /></div>}
        {uploadError && <div className="error-message">{uploadError}</div>}
        {rows.length > 0 && (
          <>
            <p style={{ marginTop: "1rem", color: "#e2e8f0" }}><strong>{rows.length}</strong> row(s) · <strong>{totalStickers}</strong> sticker(s) to generate</p>
            <div className="table-wrap" style={{ marginTop: ".75rem" }}>
              <table className="data-table">
                <thead><tr>{getAllFieldDefs(template).map((d) => <th key={d.field}>{d.label}</th>)}</tr></thead>
                <tbody>{rows.map((r, i) => <tr key={i}>{getAllFieldDefs(template).map((d) => <td key={d.field}>{String(r[d.field] ?? "")}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: "1rem", flexWrap: "wrap" }}>
              <button className="btn-primary" onClick={handleGenerate} disabled={isGenerating}><Layers size={18} /> {isGenerating ? "Generating..." : "Generate Stickers"}</button>
              <button className="btn-secondary" onClick={() => { setRows([]); setStickers([]); setUploadProgress(0); }}>Clear</button>
            </div>
            {isGenerating && (
              <div style={{ marginTop: "1rem" }}>
                <div className="progress-bar"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>{progress.done} / {progress.total} stickers ({pct}%)</p>
              </div>
            )}
          </>
        )}
      </div>

      {genError && <div className="error-message" style={{ marginBottom: "1.5rem" }}>{genError}</div>}
      {saveMsg && <div className="success-message" style={{ marginBottom: "1.5rem" }}>{saveMsg} <button type="button" onClick={() => router.push("/history")} style={{ background: "none", border: "none", color: "#86efac", fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>View history</button></div>}

      {stickers.length > 0 && (
        <div className="card animate-pop" style={{ marginTop: "1.2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: "1rem" }}>
            <h2 style={{ display: "flex", gap: 8, alignItems: "center" }}><Printer size={22} style={{ color: "#6FB1FF" }} /> Stickers ({stickers.length})</h2>
            <button className="btn-primary" onClick={() => printStickers(stickers, template)}>Print Stickers</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))", gap: 16 }}>
            {stickers.map((s, i) => (
              <figure key={i} className="sticker-figure animate-pop" style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.dataURL} alt={s.filename} />
                <figcaption style={{ fontSize: 12, color: "#94a3b8", marginTop: 8, wordBreak: "break-all" }}>{s.filename}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </div>
    </AppShell>
  );
}
