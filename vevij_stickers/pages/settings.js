import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { onAuthStateChanged } from "firebase/auth";
import { auth, logout } from "../lib/firebase";
import {
  FIELD_DEFS, SAMPLE_ROW, createDefaultTemplate, sanitizeTemplate, validateTemplate,
  ownedClone, isEditableBy, uid,
} from "../lib/templates";
import { fetchAndMigrateTemplates, subscribeTemplates, saveTemplates, getLocalActiveId, setLocalActiveId } from "../lib/templateStore";
import { resolveFormat } from "../lib/sticker";
import { Copy, Eye, EyeOff, Plus, Save, Trash2, Upload, Lock } from "lucide-react";
import AppShell from "../components/AppShell";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [templates, setTemplates] = useState([]);
  const [source, setSource] = useState("local");
  const [working, setWorking] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [stageW, setStageW] = useState(800);
  const stageRef = useRef(null);
  const importRef = useRef(null);

  useEffect(() => {
    if (!auth) return;
    let unsub;
    const authUnsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) { router.push("/login"); return; }
      const { templates: list, source: src } = await fetchAndMigrateTemplates(u);
      setTemplates(list);
      setSource(src);
      const localActive = getLocalActiveId();
      const act = list.find((t) => t.id === localActive) || list.find((t) => t.isDefault) || list[0];
      if (act) {
        setWorking(JSON.parse(JSON.stringify(act)));
        setSelectedId(act.elements?.[0]?.id || null);
      }
      unsub = subscribeTemplates((updated) => setTemplates(updated));
    });
    return () => { authUnsub(); if (unsub) unsub(); };
  }, [router]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth || 800));
    ro.observe(el);
    setStageW(el.clientWidth || 800);
    return () => ro.disconnect();
  }, [working]);

  const selected = useMemo(() => working?.elements?.find((e) => e.id === selectedId) || null, [working, selectedId]);
  const scale = stageW / ((working?.label.widthMm || 100) * 8);
  const canEditWorking = isEditableBy(working, user);

  const updateWorking = (fn) => setWorking((prev) => { const c = JSON.parse(JSON.stringify(prev)); fn(c); return c; });
  const updateElement = (id, patch) => updateWorking((t) => { const e = t.elements.find((x) => x.id === id); if (e) Object.assign(e, patch); });

  async function persistList(list) {
    setSaving(true);
    try {
      const where = await saveTemplates(list);
      setTemplates(list);
      setSource(where);
      return where;
    } finally { setSaving(false); }
  }

  const handleSave = async () => {
    setMsg(""); setErr("");
    const errs = validateTemplate(working);
    if (errs.length) { setErr(errs.join(" ")); return; }
    try {
      if (canEditWorking) {
        const clean = sanitizeTemplate(working);
        const list = templates.some((t) => t.id === clean.id) ? templates.map((t) => (t.id === clean.id ? clean : t)) : [...templates, clean];
        await persistList(list);
        setWorking(clean);
        setMsg(`Saved "${clean.name}".`);
      } else {
        // Default (or someone else's) template: edits fork into a NEW template owned by the saver. Original never changes.
        const sourceTpl = templates.find((t) => t.id === working.id);
        let name = (working.name || "").trim();
        if (!name) { setErr("Template name is required."); return; }
        if (sourceTpl && name === sourceTpl.name) name = `${name} copy`;
        const fork = ownedClone(working, user, name);
        await persistList([...templates, fork]);
        setWorking(fork);
        setLocalActiveId(fork.id);
        setMsg(`Saved as new template "${fork.name}" — owned by you. The original stays unchanged.`);
      }
    } catch (e) {
      console.error(e);
      setErr("Could not save templates to Firestore. Check your connection / Firebase config, then try again.");
    }
  };

  const switchTemplate = (id) => {
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    setWorking(JSON.parse(JSON.stringify(t)));
    setSelectedId(t.elements?.[0]?.id || null);
    setLocalActiveId(id);
    setMsg(""); setErr("");
  };

  const handleNew = () => {
    const t = ownedClone(createDefaultTemplate(), user, "New Template");
    setWorking(t);
    setSelectedId(t.elements[0]?.id || null);
    setMsg("Editing a new template — Save to store it (owned by you).");
    setErr("");
  };

  const handleDuplicate = async () => {
    if (!working) return;
    setErr(""); setMsg("");
    try {
      const c = ownedClone(working, user);
      await persistList([...templates, c]);
      setWorking(c);
      setLocalActiveId(c.id);
      setSelectedId(c.elements[0]?.id || null);
      setMsg(`Duplicated as "${c.name}" (owned by you).`);
    } catch { setErr("Could not save the duplicate to Firestore. Please try again."); }
  };

  const handleDelete = async () => {
    if (!canEditWorking) { setErr("Only the creator of a template can delete it. The built-in default cannot be deleted."); return; }
    if (templates.length <= 1) { setErr("Keep at least one template."); return; }
    setErr(""); setMsg("");
    try {
      const list = templates.filter((t) => t.id !== working.id);
      await persistList(list);
      setWorking(JSON.parse(JSON.stringify(list[0])));
      setSelectedId(list[0].elements?.[0]?.id || null);
      setLocalActiveId(list[0].id);
      setMsg("Template deleted.");
    } catch { setErr("Could not delete the template in Firestore. Please try again."); }
  };

  const handleResetDefault = () => {
    const d = createDefaultTemplate();
    setWorking(d);
    setSelectedId(d.elements[0]?.id || null);
    setMsg("Showing the built-in Default Template. Saving your edits will create a new template — the default itself never changes.");
    setErr("");
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(working, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${working.name.replace(/\s+/g, "-").toLowerCase()}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const raw = parsed.template || parsed;
      const t = sanitizeTemplate(raw);
      if (!t) throw new Error("bad file");
      t.id = uid("tpl"); t.isDefault = false; t.ownerId = user.uid; t.ownerEmail = user.email || null;
      await persistList([...templates, t]);
      setWorking(t); setSelectedId(t.elements[0]?.id || null); setLocalActiveId(t.id);
      setMsg(`Imported "${t.name}" as your template.`);
    } catch { setErr("Could not import that file. Choose a template JSON exported from Settings."); }
  };

  const mmFromEvent = (clientX, clientY) => {
    const r = stageRef.current.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * working.label.widthMm,
      y: ((clientY - r.top) / r.height) * working.label.heightMm,
    };
  };

  const startMove = (ev, el) => {
    ev.preventDefault();
    ev.stopPropagation(); // stop stage deselect handler from clearing this selection
    setSelectedId(el.id);
    const sx = ev.clientX, sy = ev.clientY, ox = el.x, oy = el.y;
    const target = ev.currentTarget;
    target.setPointerCapture?.(ev.pointerId);
    const move = (m) => {
      const r = stageRef.current.getBoundingClientRect();
      const nx = ox + ((m.clientX - sx) / r.width) * working.label.widthMm;
      const ny = oy + ((m.clientY - sy) / r.height) * working.label.heightMm;
      updateElement(el.id, {
        x: Math.round(Math.min(Math.max(nx, 0), Math.max(0, working.label.widthMm - el.w)) * 10) / 10,
        y: Math.round(Math.min(Math.max(ny, 0), Math.max(0, working.label.heightMm - el.h)) * 10) / 10,
      });
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const startResize = (ev, el) => {
    ev.stopPropagation(); ev.preventDefault();
    const sx = ev.clientX, sy = ev.clientY, ow = el.w, oh = el.h;
    const move = (m) => {
      const r = stageRef.current.getBoundingClientRect();
      updateElement(el.id, {
        w: Math.round(Math.min(Math.max(ow + ((m.clientX - sx) / r.width) * working.label.widthMm, 5), working.label.widthMm - el.x) * 10) / 10,
        h: Math.round(Math.min(Math.max(oh + ((m.clientY - sy) / r.height) * working.label.heightMm, 2), working.label.heightMm - el.y) * 10) / 10,
      });
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const addFieldElement = (field, atMm) => {
    const w = field === "description" || field === "projectName" ? 70 : field === "qty" ? 25 : 40;
    const el = {
      id: uid("el"), type: "field", field, format: `{${field}}`,
      x: Math.round(Math.min(Math.max((atMm?.x ?? working.label.widthMm / 2) - w / 2, 0), working.label.widthMm - w) * 10) / 10,
      y: Math.round(Math.min(Math.max((atMm?.y ?? 5) - 4, 0), working.label.heightMm - 8) * 10) / 10,
      w, h: 8, fontFamily: "Arial", fontSize: 36, bold: true, italic: false,
      align: "center", autoFit: true, visible: true,
    };
    updateWorking((t) => t.elements.push(el));
    setSelectedId(el.id);
  };

  const onDrop = (ev) => {
    ev.preventDefault();
    const field = ev.dataTransfer.getData("text/plain");
    if (!field) return;
    addFieldElement(field, mmFromEvent(ev.clientX, ev.clientY));
  };

  const duplicateSelected = () => {
    if (!selected) return;
    const c = { ...selected, id: uid("el"), x: Math.min(selected.x + 3, working.label.widthMm - selected.w), y: Math.min(selected.y + 3, working.label.heightMm - selected.h) };
    updateWorking((t) => t.elements.push(c));
    setSelectedId(c.id);
  };
  const deleteSelected = () => {
    if (!selected) return;
    updateWorking((t) => { t.elements = t.elements.filter((e) => e.id !== selected.id); });
    setSelectedId(null);
  };
  const moveLayer = (dir) => {
    if (!selected) return;
    updateWorking((t) => {
      const i = t.elements.findIndex((e) => e.id === selected.id);
      const j = dir > 0 ? Math.min(i + 1, t.elements.length - 1) : Math.max(i - 1, 0);
      [t.elements[i], t.elements[j]] = [t.elements[j], t.elements[i]];
    });
  };

  if (authLoading || !working) {
    return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}><div className="loading"><div className="spinner"></div><p style={{ color: "#fff" }}>Loading...</p></div></div>;
  }
  if (!user) return null;

  const L = working.label;
  const selFieldLabel = selected?.field ? FIELD_DEFS.find((d) => d.field === selected.field)?.label || selected.field : null;
  const templateOptionLabel = (t) => t.isDefault ? `${t.name} (built-in default)` : t.ownerId === user.uid ? `${t.name} (yours)` : `${t.name} (${t.ownerEmail || "shared"} — use only)`;

  return (
    <AppShell user={user} onLogout={async () => { await logout().catch(() => {}); router.push("/login"); }}>
    <div style={{ maxWidth: 1380 }}>
      <header className="animate-in" style={{ marginBottom: 14 }}>
        <h1 style={{ color: "#f8fafc", fontSize: "1.55rem", fontWeight: 800 }}>Template <span className="gradient-text">Settings</span></h1>
        <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 3 }}>
          Shared via Firebase (<code>settings/templates</code>) · Source: <strong style={{ color: "#e2e8f0" }}>{source === "firestore" ? "Firestore" : "this browser (Firebase not configured)"}</strong> ·
          Anyone signed-in can select/use any template; only its creator can edit/delete it. The built-in default never changes — edits save as a new template.
        </p>
      </header>

      {msg && <div className="success-message" style={{ marginBottom: 12 }}>{msg}</div>}
      {err && <div className="error-message" style={{ marginBottom: 12 }}>{err}</div>}
      {!canEditWorking && (
        <div className="notice-warn" style={{ marginBottom: 12 }}>
          <Lock size={16} /> <span>{working.isDefault ? "This is the built-in Default Template — it cannot be changed or deleted." : `This is ${working.ownerEmail || "someone else"}'s template — you can use it to generate, but only they can edit/delete it.`} Editing below is fine: <strong>Save will store your changes as a new template owned by you.</strong></span>
        </div>
      )}

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "2 1 540px", minWidth: 300 }}>
          <div className="card animate-in">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Template</label>
              <select aria-label="Active template" value={working.id} onChange={(e) => switchTemplate(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(148,163,184,.35)" }}>
                {templates.map((t) => <option key={t.id} value={t.id}>{templateOptionLabel(t)}</option>)}
                {!templates.some((t) => t.id === working.id) && <option value={working.id}>{working.name} (unsaved)</option>}
              </select>
              <input aria-label="Template name" value={working.name} onChange={(e) => updateWorking((t) => { t.name = e.target.value; })} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(148,163,184,.35)", flex: "1 1 150px" }} />
              <button className="btn-primary btn-small" onClick={handleSave} disabled={saving}><Save size={15} /> {saving ? "Saving..." : canEditWorking ? "Save" : "Save as new template"}</button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <button className="btn-secondary btn-small" onClick={handleNew}><Plus size={15} /> New</button>
              <button className="btn-secondary btn-small" onClick={handleDuplicate}><Copy size={15} /> Duplicate (mine)</button>
              <button className="btn-secondary btn-small" onClick={handleResetDefault}>Reset to Default view</button>
              <button className="btn-danger" onClick={handleDelete} disabled={!canEditWorking} title={canEditWorking ? "Delete this template" : "Only the creator can delete a template"} style={{ opacity: canEditWorking ? 1 : 0.5 }}><Trash2 size={15} /> Delete</button>
              <button className="btn-secondary btn-small" onClick={exportJSON}>Export JSON</button>
              <button className="btn-secondary btn-small" onClick={() => importRef.current?.click()}><Upload size={15} /> Import JSON</button>
              <input ref={importRef} type="file" accept="application/json,.json" onChange={importJSON} style={{ display: "none" }} />
            </div>

            <p style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>
              Drag a column from the right sidebar onto the sticker to add it. Drag elements to move, corner handle to resize, click to select and edit on the right. Preview uses sample data.
            </p>
            <div
              ref={stageRef}
              className="sticker-stage"
              style={{ "--stage-ratio": `${L.widthMm} / ${L.heightMm}`, background: "#fff" }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onPointerDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
            >
              {working.elements.filter((e) => e.visible !== false).map((el) => (
                <div
                  key={el.id}
                  className={`sticker-el${el.id === selectedId ? " selected" : ""}`}
                  style={{
                    left: `${(el.x / L.widthMm) * 100}%`, top: `${(el.y / L.heightMm) * 100}%`,
                    width: `${(el.w / L.widthMm) * 100}%`, height: `${(el.h / L.heightMm) * 100}%`,
                    justifyContent: el.align === "left" ? "flex-start" : el.align === "right" ? "flex-end" : "center",
                    fontFamily: el.fontFamily, fontWeight: el.bold ? 700 : 400, fontStyle: el.italic ? "italic" : "normal",
                    fontSize: Math.max(6, el.fontSize * scale), color: "#000", whiteSpace: "nowrap", zIndex: selectedId === el.id ? 10 : 1,
                  }}
                  onPointerDown={(ev) => startMove(ev, el)}
                  title={el.format}
                >
                  {el.id === selectedId && <span className="el-tag">{el.field ? (FIELD_DEFS.find((d) => d.field === el.field)?.label || el.field) : "Text"} · {el.fontSize}px</span>}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{resolveFormat(el.format, SAMPLE_ROW)}</span>
                  {el.id === selectedId && <span className="resize-handle" onPointerDown={(ev) => startResize(ev, el)} />}
                </div>
              ))}
              {working.elements.length === 0 && <p style={{ padding: 20, color: "#94a3b8" }}>No elements — drag a column here to add the first one.</p>}
            </div>
            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 8 }}>Sticker size: {L.widthMm}×{L.heightMm}mm · {selected ? `Selected: ${selected.format}` : "Nothing selected"}</p>
          </div>

          <div className="card animate-in" style={{ marginTop: 16 }}>
            <h3 style={{ marginBottom: 10 }}>Excel Column Mapping</h3>
            <p style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10 }}>Header text expected in the Excel file for each field. Matching ignores case/spaces/punctuation; aliases like HEIGHT are also accepted.</p>
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead><tr><th>Field</th><th>Excel header</th><th>Required</th><th>Type</th></tr></thead>
                <tbody>
                  {FIELD_DEFS.map((d) => (
                    <tr key={d.field}>
                      <td><strong>{d.label}</strong> <span style={{ color: "#94a3b8" }}>({d.field})</span></td>
                      <td><input aria-label={`${d.label} header`} className="form-input" style={{ padding: "6px 10px" }} value={working.mapping[d.field]?.header ?? ""} onChange={(e) => updateWorking((t) => { t.mapping[d.field].header = e.target.value; })} /></td>
                      <td><input type="checkbox" checked={Boolean(working.mapping[d.field]?.required)} onChange={(e) => updateWorking((t) => { t.mapping[d.field].required = e.target.checked; })} /></td>
                      <td>
                        <select aria-label={`${d.label} type`} value={working.mapping[d.field]?.type || d.type} onChange={(e) => updateWorking((t) => { t.mapping[d.field].type = e.target.value; })} style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid rgba(148,163,184,.35)" }}>
                          <option value="string">text</option><option value="number">number</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="sticky-side" style={{ flex: "1 1 340px", minWidth: 300, display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card animate-in">
            <h3 style={{ marginBottom: 8 }}>Columns — drag onto sticker</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {FIELD_DEFS.map((d) => (
                <div key={d.field} className="chip" draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", d.field); e.dataTransfer.effectAllowed = "copy"; }}>
                  <span><strong>{d.label}</strong> <span style={{ color: "#94a3b8" }}>· {working.mapping[d.field]?.header}</span><br /><span style={{ color: "#94a3b8" }}>“{String(SAMPLE_ROW[d.field] ?? "")}”</span></span>
                  <button type="button" className="btn-secondary btn-small" onPointerDown={(e) => e.stopPropagation()} onClick={() => addFieldElement(d.field)}>Add</button>
                </div>
              ))}
            </div>
          </div>

          <div className="card animate-in">
            <h3 style={{ marginBottom: 10 }}>Selected Element</h3>
            {!selected ? <p style={{ color: "#94a3b8", fontSize: 14 }}>Click an element on the sticker to edit it here.</p> : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={{ fontSize: 13, color: "#94a3b8" }}>Type: {selected.type}{selFieldLabel ? ` · Field: ${selFieldLabel}` : ""} · Use {"{field}"} placeholders, e.g. <code>{"{woNo}"}</code></p>
                <label className="form-label" style={{ marginBottom: 0 }}>Text / format<textarea className="form-input" rows={2} value={selected.format} onChange={(e) => updateElement(selected.id, { format: e.target.value })} /></label>
                <label className="form-label" style={{ marginBottom: 0 }}>Font
                  <select className="form-input" value={selected.fontFamily} onChange={(e) => updateElement(selected.id, { fontFamily: e.target.value })}>
                    {["Arial", "Verdana", "Georgia", "Tahoma", "Courier New"].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
                <label className="form-label" style={{ marginBottom: 0 }}>Font size: {selected.fontSize}px
                  <input type="range" min={10} max={100} value={selected.fontSize} onChange={(e) => updateElement(selected.id, { fontSize: Number(e.target.value) })} style={{ width: "100%" }} />
                </label>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 14 }}>
                  <label><input type="checkbox" checked={selected.bold} onChange={(e) => updateElement(selected.id, { bold: e.target.checked })} /> Bold</label>
                  <label><input type="checkbox" checked={selected.italic} onChange={(e) => updateElement(selected.id, { italic: e.target.checked })} /> Italic</label>
                  <label><input type="checkbox" checked={selected.autoFit} onChange={(e) => updateElement(selected.id, { autoFit: e.target.checked })} /> Auto-fit width</label>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>Align:</span>
                  {["left", "center", "right"].map((a) => (
                    <button key={a} type="button" className={selected.align === a ? "btn-primary btn-small" : "btn-secondary btn-small"} onClick={() => updateElement(selected.id, { align: a })}>{a}</button>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 }}>
                  {["x", "y", "w", "h"].map((k) => (
                    <label key={k} style={{ fontSize: 12, fontWeight: 600 }}>{k.toUpperCase()} (mm)<input type="number" step="0.5" min={k === "w" || k === "h" ? 1 : 0} className="form-input" style={{ padding: "6px 8px" }} value={selected[k]} onChange={(e) => updateElement(selected.id, { [k]: Number(e.target.value) || 0 })} /></label>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button type="button" className="btn-secondary btn-small" onClick={duplicateSelected}><Copy size={14} /> Duplicate</button>
                  <button type="button" className="btn-secondary btn-small" onClick={() => moveLayer(1)}>Bring front</button>
                  <button type="button" className="btn-secondary btn-small" onClick={() => moveLayer(-1)}>Send back</button>
                  <button type="button" className="btn-danger" onClick={deleteSelected}><Trash2 size={14} /> Delete</button>
                </div>
              </div>
            )}
          </div>

          <div className="card animate-in">
            <h3 style={{ marginBottom: 8 }}>Layers</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {[...working.elements].reverse().map((el) => (
                <div key={el.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 8, background: el.id === selectedId ? "rgba(99,102,241,.22)" : "rgba(2,6,23,.4)", border: "1px solid rgba(148,163,184,.25)", color: "#e2e8f0" }}>
                  <button type="button" onClick={() => setSelectedId(el.id)} style={{ flex: 1, textAlign: "left", background: "none", border: "none", cursor: "pointer", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{resolveFormat(el.format, SAMPLE_ROW) || el.format}</button>
                  <button type="button" aria-label="Toggle visibility" onClick={() => updateElement(el.id, { visible: el.visible === false })} style={{ background: "none", border: "none", cursor: "pointer", color: "#818cf8" }}>{el.visible === false ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
              ))}
              {working.elements.length === 0 && <p style={{ color: "#94a3b8", fontSize: 13 }}>No elements yet.</p>}
            </div>
          </div>

          <div className="card animate-in">
            <h3 style={{ marginBottom: 10 }}>Sticker Size</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Width (mm)<input type="number" min={20} max={300} className="form-input" style={{ padding: "6px 8px" }} value={L.widthMm} onChange={(e) => updateWorking((t) => { t.label.widthMm = Number(e.target.value) || 100; })} /></label>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Height (mm)<input type="number" min={10} max={200} className="form-input" style={{ padding: "6px 8px" }} value={L.heightMm} onChange={(e) => updateWorking((t) => { t.label.heightMm = Number(e.target.value) || 40; })} /></label>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Margin (mm)<input type="number" min={0} max={10} step="0.5" className="form-input" style={{ padding: "6px 8px" }} value={L.marginMm} onChange={(e) => updateWorking((t) => { t.label.marginMm = Number(e.target.value) || 0; })} /></label>
            </div>
            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 8 }}>Default 100×40mm for the TSC roll. Changes resize the canvas and print page together — re-test on the printer.</p>
          </div>
        </div>
      </div>
    </div>
    </AppShell>
  );
}
