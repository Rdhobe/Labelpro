import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { onAuthStateChanged } from "firebase/auth";
import { auth, logout } from "../lib/firebase";
import {
  SAMPLE_ROW, createDefaultTemplate, sanitizeTemplate, validateTemplate,
  ownedClone, isEditableBy, uid, LABEL_LIMITS, getSafeLabel, clampElementsToLabel,
  getAllFieldDefs, makeCustomFieldKey,
} from "../lib/templates";
import { fetchAndMigrateTemplates, subscribeTemplates, saveTemplates, getLocalActiveId, setLocalActiveId } from "../lib/templateStore";
import { resolveFormat } from "../lib/sticker";
import { Copy, Eye, EyeOff, Plus, Save, Trash2, Upload, Lock, Info, RotateCcw, Download, Square, Minus, Circle, Image as ImageIcon } from "lucide-react";
import AppShell from "../components/AppShell";

// Small (i) icon: keeps long explanations in a tooltip instead of eating layout space.
function InfoTip({ label = "More info", alignRight = false, children }) {
  return (
    <span className={`info-tip${alignRight ? " info-tip-right" : ""}`}>
      <button type="button" className="info-tip-btn" aria-label={label} title={label}><Info size={13} /></button>
      <span className="info-tip-panel" role="tooltip">{children}</span>
    </span>
  );
}

// Compress an uploaded photo/logo for thermal stickers: max 720px, grayscale JPEG.
// Stored as a data: URL inside the template element (no Firebase Storage needed).
// Throws Error("too big") if still larger than the template budget.
async function fileToSmallDataURL(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = url;
    });
    const MAX = 720;
    const scale = Math.min(1, MAX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = g; d[i + 1] = g; d[i + 2] = g;
    }
    ctx.putImageData(id, 0, 0);
    const dataUrl = c.toDataURL("image/jpeg", 0.78);
    if (dataUrl.length > 150000) throw new Error("too big");
    return { dataUrl, w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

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
  const [sideTab, setSideTab] = useState("design");
  const [newColName, setNewColName] = useState("");
  const [newColType, setNewColType] = useState("string");
  const [newColError, setNewColError] = useState("");
  const stageRef = useRef(null);
  const importRef = useRef(null);
  const imageInputRef = useRef(null);
  const replaceImageForId = useRef(null);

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
  // Safe (clamped/fallback) size for editor geometry while raw size inputs may be mid-typing.
  const safeL = getSafeLabel(working?.label);
  const scale = stageW / (safeL.widthMm * 8);
  const canEditWorking = isEditableBy(working, user);
  const allDefs = getAllFieldDefs(working);
  const sampleRow = useMemo(() => {
    const r = { ...SAMPLE_ROW };
    for (const c of working?.customFields || []) r[c.field] = c.label;
    return r;
  }, [working]);

  const updateWorking = (fn) => setWorking((prev) => { const c = JSON.parse(JSON.stringify(prev)); fn(c); return c; });
  const updateElement = (id, patch) => updateWorking((t) => { const e = t.elements.find((x) => x.id === id); if (e) Object.assign(e, patch); });

  // Sticker-size inputs: keep the raw typed value ("" allowed while typing); validation
  // on Save enforces LABEL_LIMITS. When both dimensions are in range, pull elements
  // back inside the new label so shrinking the sticker never orphans them off-canvas.
  const onLabelChange = (key, raw) => updateWorking((t) => {
    const v = raw === "" || raw == null ? "" : Number(raw);
    t.label[key] = Number.isFinite(v) ? v : "";
    const inRange = (k) => { const lim = LABEL_LIMITS[k]; const n = Number(t.label[k]); return Number.isFinite(n) && n >= lim.min && n <= lim.max; };
    if (inRange("widthMm") && inRange("heightMm")) {
      t.elements = clampElementsToLabel(t.elements, t.label.widthMm, t.label.heightMm);
    }
  });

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
      x: ((clientX - r.left) / r.width) * safeL.widthMm,
      y: ((clientY - r.top) / r.height) * safeL.heightMm,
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
      const nx = ox + ((m.clientX - sx) / r.width) * safeL.widthMm;
      const ny = oy + ((m.clientY - sy) / r.height) * safeL.heightMm;
      updateElement(el.id, {
        x: Math.round(Math.min(Math.max(nx, 0), Math.max(0, safeL.widthMm - el.w)) * 10) / 10,
        y: Math.round(Math.min(Math.max(ny, 0), Math.max(0, safeL.heightMm - el.h)) * 10) / 10,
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
        w: Math.round(Math.min(Math.max(ow + ((m.clientX - sx) / r.width) * safeL.widthMm, 5), Math.max(5, safeL.widthMm - el.x)) * 10) / 10,
        h: Math.round(Math.min(Math.max(oh + ((m.clientY - sy) / r.height) * safeL.heightMm, 2), Math.max(2, safeL.heightMm - el.y)) * 10) / 10,
      });
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const addFieldElement = (field, atMm) => {
    const w = Math.min(field === "description" || field === "projectName" ? 70 : field === "qty" ? 25 : 40, safeL.widthMm);
    const h = Math.min(8, safeL.heightMm);
    const el = {
      id: uid("el"), type: "field", field, format: `{${field}}`,
      x: Math.round(Math.min(Math.max((atMm?.x ?? safeL.widthMm / 2) - w / 2, 0), Math.max(0, safeL.widthMm - w)) * 10) / 10,
      y: Math.round(Math.min(Math.max((atMm?.y ?? 5) - 4, 0), Math.max(0, safeL.heightMm - h)) * 10) / 10,
      w, h, fontFamily: "Arial", fontSize: 36, bold: true, italic: false,
      align: "center", autoFit: true, visible: true,
    };
    updateWorking((t) => t.elements.push(el));
    setSelectedId(el.id);
    setSideTab("design");
  };

  const addShapeElement = (shape) => {
    const w = Math.min(shape === "line" ? 60 : 30, safeL.widthMm);
    const h = shape === "line" ? Math.min(1.5, safeL.heightMm) : Math.min(14, safeL.heightMm);
    const el = {
      id: uid("shape"), type: "shape", shape, field: null, format: "", fill: false, stroke: 3,
      x: Math.round(Math.max(0, (safeL.widthMm - w) / 2) * 10) / 10,
      y: Math.round(Math.min(shape === "line" ? Math.max(0, (safeL.heightMm - h) / 2) : 3, Math.max(0, safeL.heightMm - h)) * 10) / 10,
      w, h, fontFamily: "Arial", fontSize: 32, bold: true, italic: false,
      align: "center", autoFit: true, visible: true,
    };
    updateWorking((t) => t.elements.push(el));
    setSelectedId(el.id);
  };

  const handleImageFile = async (ev) => {
    const f = ev.target.files?.[0];
    ev.target.value = "";
    const replaceId = replaceImageForId.current;
    replaceImageForId.current = null;
    if (!f) return;
    if (!f.type.startsWith("image/")) { setErr("Please choose an image file (photo or logo)."); return; }
    setErr("");
    try {
      const { dataUrl, w: iw, h: ih } = await fileToSmallDataURL(f);
      if (replaceId) {
        updateElement(replaceId, { src: dataUrl });
        setSelectedId(replaceId);
        return;
      }
      const aspect = ih / iw;
      let wMm = Math.min(35, safeL.widthMm * 0.5);
      let hMm = wMm * aspect;
      if (hMm > safeL.heightMm * 0.9) { hMm = safeL.heightMm * 0.9; wMm = hMm / aspect; }
      wMm = Math.round(wMm * 10) / 10;
      hMm = Math.round(Math.max(1, hMm) * 10) / 10;
      const el = {
        id: uid("img"), type: "image", field: null, format: "", src: dataUrl,
        x: Math.round(Math.max(0, (safeL.widthMm - wMm) / 2) * 10) / 10,
        y: Math.round(Math.max(0, (safeL.heightMm - hMm) / 2) * 10) / 10,
        w: wMm, h: hMm, fontFamily: "Arial", fontSize: 32, bold: true, italic: false,
        align: "center", autoFit: true, visible: true,
      };
      updateWorking((t) => t.elements.push(el));
      setSelectedId(el.id);
      setSideTab("design");
    } catch (err) {
      console.error(err);
      setErr(err?.message === "too big"
        ? "That image is too large to store in the template (even after compression). Try a smaller or cropped image."
        : "Could not read that image. Try a JPG/PNG photo instead.");
    }
  };

  const normCol = (s) => String(s || "").trim().toLowerCase().replace(/[._-]+/g, " ").replace(/\s+/g, " ");
  const addCustomColumn = () => {
    const label = newColName.trim();
    if (!label) { setNewColError("Enter the Excel column name first."); return; }
    if (allDefs.some((d) => normCol(d.label) === normCol(label) || normCol(d.defaultHeader) === normCol(label))) {
      setNewColError(`Column "${label}" already exists.`); return;
    }
    const field = makeCustomFieldKey(label, allDefs.map((d) => d.field));
    updateWorking((t) => {
      t.customFields = [...(t.customFields || []), { field, label }];
      t.mapping[field] = { header: label, required: false, type: newColType };
    });
    setNewColName("");
    setMsg(`Added column "${label}" — drag it onto the sticker like other columns, then Save the template.`);
  };
  const removeCustomColumn = (field) => {
    updateWorking((t) => {
      t.customFields = (t.customFields || []).filter((c) => c.field !== field);
      delete t.mapping[field];
      t.elements = t.elements.filter((e) => e.field !== field);
    });
    if (selected?.field === field) setSelectedId(null);
    setMsg("Column removed. Save the template to keep this change.");
  };

  const onDrop = (ev) => {
    ev.preventDefault();
    const field = ev.dataTransfer.getData("text/plain");
    if (!field) return;
    addFieldElement(field, mmFromEvent(ev.clientX, ev.clientY));
  };

  const duplicateSelected = () => {
    if (!selected) return;
    const c = { ...selected, id: uid("el"), x: Math.max(0, Math.min(selected.x + 3, safeL.widthMm - selected.w)), y: Math.max(0, Math.min(selected.y + 3, safeL.heightMm - selected.h)) };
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
  const selFieldLabel = selected?.field ? allDefs.find((d) => d.field === selected.field)?.label || selected.field : null;
  const templateOptionLabel = (t) => t.isDefault ? `${t.name} (built-in default)` : t.ownerId === user.uid ? `${t.name} (yours)` : `${t.name} (${t.ownerEmail || "shared"} — use only)`;

  return (
    <AppShell user={user} onLogout={async () => { await logout().catch(() => {}); router.push("/login"); }} compactRail>
    <div>
      <header className="editor-topbar animate-in" role="region" aria-label="Template toolbar">
        <h1 className="sr-only">Template Settings</h1>
        <select aria-label="Active template" value={working.id} onChange={(e) => switchTemplate(e.target.value)}>
          {templates.map((t) => <option key={t.id} value={t.id}>{templateOptionLabel(t)}</option>)}
          {!templates.some((t) => t.id === working.id) && <option value={working.id}>{working.name} (unsaved)</option>}
        </select>
        <input aria-label="Template name" className="topbar-input" value={working.name} onChange={(e) => updateWorking((t) => { t.name = e.target.value; })} placeholder="Template name" />
        <button type="button" className="btn-primary icon-btn" onClick={handleSave} disabled={saving} aria-label={saving ? "Saving" : canEditWorking ? "Save" : "Save as new template"}>
          <Save size={16} /><span className="tip">{saving ? "Saving..." : canEditWorking ? "Save" : "Save as new template"}</span>
        </button>
        <span className="topbar-sep" aria-hidden="true" />
        <button type="button" className="btn-secondary icon-btn" onClick={handleNew} aria-label="New template"><Plus size={16} /><span className="tip">New template</span></button>
        <button type="button" className="btn-secondary icon-btn" onClick={handleDuplicate} aria-label="Duplicate (mine)"><Copy size={16} /><span className="tip">Duplicate (mine)</span></button>
        <button type="button" className="btn-secondary icon-btn" onClick={handleResetDefault} aria-label="Reset to Default view"><RotateCcw size={16} /><span className="tip">Reset to Default view</span></button>
        <button type="button" className="btn-danger icon-btn" onClick={handleDelete} disabled={!canEditWorking} style={{ opacity: canEditWorking ? 1 : 0.5 }} aria-label={canEditWorking ? "Delete this template" : "Only the creator can delete a template"}><Trash2 size={16} /><span className="tip">{canEditWorking ? "Delete template" : "Only the creator can delete"}</span></button>
        <button type="button" className="btn-secondary icon-btn" onClick={exportJSON} aria-label="Export JSON"><Download size={16} /><span className="tip">Export JSON</span></button>
        <button type="button" className="btn-secondary icon-btn" onClick={() => importRef.current?.click()} aria-label="Import JSON"><Upload size={16} /><span className="tip">Import JSON</span></button>
        <input ref={importRef} type="file" accept="application/json,.json" onChange={importJSON} style={{ display: "none" }} />
        <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageFile} style={{ display: "none" }} />
        <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8, color: "#94a3b8", fontSize: 11.5, flex: "none" }}>
          <span>Source: <strong style={{ color: "#e2e8f0" }}>{source === "firestore" ? "Firestore" : "this browser"}</strong></span>
          <InfoTip label="About templates" alignRight>
            Shared via Firebase (<code>settings/templates</code>) · Source: <strong style={{ color: "#e2e8f0" }}>{source === "firestore" ? "Firestore" : "this browser (Firebase not configured)"}</strong> · Anyone signed-in can select/use any template; only its creator can edit/delete it. The built-in default never changes — edits save as a new template.
          </InfoTip>
        </span>
      </header>

      {msg && <div className="success-message" style={{ marginBottom: 12 }}>{msg}</div>}
      {err && <div className="error-message" style={{ marginBottom: 12 }}>{err}</div>}
      {!canEditWorking && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, color: "#fde68a", fontSize: 12 }}>
          <Lock size={14} />
          <span>{working.isDefault ? "Built-in Default Template" : `${working.ownerEmail || "Someone else"}'s template (use only)`} — edits save as a new template.</span>
          <InfoTip label="About locked templates">
            {working.isDefault
              ? "This is the built-in Default Template — it cannot be changed or deleted."
              : `This is ${working.ownerEmail || "someone else"}'s template — you can use it to generate, but only they can edit/delete it.`}{" "}
            Editing below is fine: <strong style={{ color: "#e2e8f0" }}>Save will store your changes as a new template owned by you.</strong>
          </InfoTip>
        </div>
      )}

      <div className="editor-layout">
        <div className="editor-main">
          <div className="card animate-in editor-panel">
            <div
              ref={stageRef}
              className="sticker-stage"
              style={{ "--stage-ratio": `${safeL.widthMm} / ${safeL.heightMm}`, background: "#fff" }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onPointerDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
            >
              {working.elements.filter((e) => e.visible !== false).map((el) => (
                <div
                  key={el.id}
                  className={`sticker-el${el.id === selectedId ? " selected" : ""}`}
                  style={{
                    left: `${(el.x / safeL.widthMm) * 100}%`, top: `${(el.y / safeL.heightMm) * 100}%`,
                    width: `${(el.w / safeL.widthMm) * 100}%`, height: `${(el.h / safeL.heightMm) * 100}%`,
                    justifyContent: el.align === "left" ? "flex-start" : el.align === "right" ? "flex-end" : "center",
                    fontFamily: el.fontFamily, fontWeight: el.bold ? 700 : 400, fontStyle: el.italic ? "italic" : "normal",
                    fontSize: Math.max(6, el.fontSize * scale), color: "#000", whiteSpace: "nowrap", zIndex: selectedId === el.id ? 10 : 1,
                    ...(el.type === "shape" ? {
                      background: el.shape === "line" || el.fill ? "#000" : "transparent",
                      border: !el.fill && el.shape !== "line" ? `${Math.max(1.5, (el.stroke || 3) * scale)}px solid #000` : undefined,
                      borderRadius: el.shape === "circle" ? "50%" : 0,
                    } : {}),
                  }}
                  onPointerDown={(ev) => startMove(ev, el)}
                  title={el.format}
                >
                  {el.id === selectedId && <span className="el-tag">{el.type === "image" ? "Image" : el.type === "shape" ? `Shape · ${el.shape || "rect"}` : <>{el.field ? (allDefs.find((d) => d.field === el.field)?.label || el.field) : "Text"} · {el.fontSize}px</>}</span>}
                  {el.type === "image" ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={el.src} alt="Sticker" draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none" }} />
                    </>
                  ) : el.type !== "shape" && <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{resolveFormat(el.format, sampleRow)}</span>}
                  {el.id === selectedId && <span className="resize-handle" onPointerDown={(ev) => startResize(ev, el)} />}
                </div>
              ))}
              {working.elements.length === 0 && <p style={{ padding: 20, color: "#94a3b8" }}>No elements — drag a column here to add the first one.</p>}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }} title={`Width ${LABEL_LIMITS.widthMm.min}–${LABEL_LIMITS.widthMm.max} mm · Height ${LABEL_LIMITS.heightMm.min}–${LABEL_LIMITS.heightMm.max} mm · Margin ${LABEL_LIMITS.marginMm.min}–${LABEL_LIMITS.marginMm.max} mm. Default 100×40mm for the TSC roll — re-test on the printer after changes.`}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0" }}>Sticker size</span>
              <input aria-label="Sticker width (mm)" type="number" step="1" min={LABEL_LIMITS.widthMm.min} max={LABEL_LIMITS.widthMm.max} className="form-input" style={{ width: 64, height: 26, padding: "3px 8px", fontSize: 12.5 }} value={L.widthMm} onChange={(e) => onLabelChange("widthMm", e.target.value)} />
              <span style={{ color: "#94a3b8" }}>×</span>
              <input aria-label="Sticker height (mm)" type="number" step="1" min={LABEL_LIMITS.heightMm.min} max={LABEL_LIMITS.heightMm.max} className="form-input" style={{ width: 64, height: 26, padding: "3px 8px", fontSize: 12.5 }} value={L.heightMm} onChange={(e) => onLabelChange("heightMm", e.target.value)} />
              <span style={{ color: "#94a3b8" }}>×</span>
              <input aria-label="Sticker margin (mm)" type="number" step="0.5" min={LABEL_LIMITS.marginMm.min} max={LABEL_LIMITS.marginMm.max} className="form-input" style={{ width: 56, height: 26, padding: "3px 8px", fontSize: 12.5 }} value={L.marginMm} onChange={(e) => onLabelChange("marginMm", e.target.value)} />
              <span style={{ fontSize: 11.5, color: "#94a3b8" }}>mm (W×H×Margin)</span>
              <span style={{ marginLeft: "auto", fontSize: 11.5, color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "45%" }}>{safeL.widthMm}×{safeL.heightMm}mm · {selected ? `Selected: ${selected.format}` : "Nothing selected"}</span>
            </div>
          </div>

        </div>

        <div className="editor-side">
          <div className="editor-tabs" role="tablist" aria-label="Editor panels">
            <button type="button" role="tab" aria-selected={sideTab === "design"} className={sideTab === "design" ? "active" : ""} onClick={() => setSideTab("design")}>Design</button>
            <button type="button" role="tab" aria-selected={sideTab === "columns"} className={sideTab === "columns" ? "active" : ""} onClick={() => setSideTab("columns")}>Columns</button>
            <button type="button" role="tab" aria-selected={sideTab === "layers"} className={sideTab === "layers" ? "active" : ""} onClick={() => setSideTab("layers")}>Layers</button>
          </div>
          <div className="editor-tab-body">
          {sideTab === "columns" && (<>
          <div className="card animate-in editor-panel">
            <h3>Columns — drag onto sticker</h3>
            <p style={{ fontSize: 11.5, color: "#94a3b8", marginBottom: 8 }}>Drag onto the sticker, or click Add. Drag elements to move; corner handle resizes.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {allDefs.map((d) => (
                <div key={d.field} className="chip" draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", d.field); e.dataTransfer.effectAllowed = "copy"; }}>
                  <span><strong>{d.label}</strong> <span style={{ color: "#94a3b8" }}>· {working.mapping[d.field]?.header}</span><br /><span style={{ color: "#94a3b8", fontSize: 11.5 }}>“{String(sampleRow[d.field] ?? "")}”</span></span>
                  <button type="button" className="btn-secondary btn-small" onPointerDown={(e) => e.stopPropagation()} onClick={() => addFieldElement(d.field)}>Add</button>
                </div>
              ))}
            </div>
          </div>

          <div className="card animate-in editor-panel">
            <h3>Excel mapping</h3>
            <p style={{ fontSize: 11.5, color: "#94a3b8", marginBottom: 6 }}>Header expected in the Excel file per field (✓ = required). Matching ignores case/spaces/punctuation; HEIGHT alias accepted.</p>
            {allDefs.map((d) => (
              <div key={d.field} className="map-row">
                <span className="map-label" title={`${d.label} (${d.field})`}>{d.label}</span>
                <input aria-label={`${d.label} header`} className="form-input" value={working.mapping[d.field]?.header ?? ""} onChange={(e) => updateWorking((t) => { t.mapping[d.field].header = e.target.value; })} />
                <label className="map-req" title="Required"><input type="checkbox" checked={Boolean(working.mapping[d.field]?.required)} onChange={(e) => updateWorking((t) => { t.mapping[d.field].required = e.target.checked; })} aria-label={`${d.label} required`} /></label>
                <select aria-label={`${d.label} type`} className="map-type" value={working.mapping[d.field]?.type || d.type} onChange={(e) => updateWorking((t) => { t.mapping[d.field].type = e.target.value; })}>
                  <option value="string">text</option><option value="number">number</option>
                </select>
                {d.custom && <button type="button" className="map-del" title={`Remove column ${d.label}`} aria-label={`Remove column ${d.label}`} onClick={() => removeCustomColumn(d.field)}><Trash2 size={13} /></button>}
              </div>
            ))}
            {newColError && <p style={{ color: "#fca5a5", fontSize: 11.5, marginTop: 6 }}>{newColError}</p>}
            <div style={{ display: "flex", gap: 6, marginTop: 10, alignItems: "center" }}>
              <input aria-label="New Excel column name" className="form-input" style={{ flex: 1, minWidth: 0, height: 28, padding: "4px 8px", fontSize: 12.5 }} placeholder="New column e.g. COLOR" value={newColName} onChange={(e) => { setNewColName(e.target.value); setNewColError(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomColumn(); } }} />
              <select aria-label="New column type" className="map-type" style={{ width: 72, height: 28 }} value={newColType} onChange={(e) => setNewColType(e.target.value)}>
                <option value="string">text</option><option value="number">number</option>
              </select>
              <button type="button" className="btn-primary btn-small" onClick={addCustomColumn}><Plus size={14} /> Column</button>
            </div>
            <p style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 6 }}>Type a new Excel header name → Column. It appears above as a mapping row and a draggable chip — drag it onto the sticker, then Save the template.</p>
          </div>
          </>)}

          {sideTab === "design" && (<>
          <div className="card animate-in editor-panel">
            <h3>Add shape</h3>
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" className="btn-secondary btn-small" style={{ flex: 1 }} onClick={() => addShapeElement("rect")}><Square size={14} /> Rectangle</button>
              <button type="button" className="btn-secondary btn-small" style={{ flex: 1 }} onClick={() => addShapeElement("line")}><Minus size={14} /> Line</button>
              <button type="button" className="btn-secondary btn-small" style={{ flex: 1 }} onClick={() => addShapeElement("circle")}><Circle size={14} /> Circle</button>
            </div>
            <button type="button" className="btn-secondary btn-small" style={{ width: "100%", marginTop: 6 }} onClick={() => { replaceImageForId.current = null; imageInputRef.current?.click(); }}><ImageIcon size={14} /> Add image (photo / logo)</button>
            <p style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 6 }}>Shapes and images are added at the center — drag to move, corner to resize, edit on the right.</p>
          </div>

          <div className="card animate-in editor-panel">
            <h3>Selected Element</h3>
            {!selected ? <p style={{ color: "#94a3b8", fontSize: 12.5 }}>Click an element on the sticker to edit it here.</p> : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <p style={{ fontSize: 12, color: "#94a3b8" }}>{selected.type === "image" ? "Image — drag on canvas to move, corner to resize." : selected.type === "shape" ? `Shape: ${selected.shape || "rect"} — drag on canvas to move, corner to resize.` : <>Type: {selected.type}{selFieldLabel ? ` · Field: ${selFieldLabel}` : ""} · Use {"{field}"} placeholders, e.g. <code>{"{woNo}"}</code></>}</p>
                {selected.type === "shape" && (<>
                  <label className="form-label" style={{ marginBottom: 0 }}>Shape
                    <select className="form-input" value={selected.shape || "rect"} onChange={(e) => updateElement(selected.id, { shape: e.target.value })}>
                      <option value="rect">Rectangle</option><option value="line">Line</option><option value="circle">Circle</option>
                    </select>
                  </label>
                  {selected.shape !== "line" && (<>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><input type="checkbox" checked={Boolean(selected.fill)} onChange={(e) => updateElement(selected.id, { fill: e.target.checked })} /> Filled (solid black)</label>
                    {!selected.fill && (
                      <label className="form-label" style={{ marginBottom: 0 }}>Border width: {selected.stroke || 3}px
                        <input type="range" min={1} max={16} value={selected.stroke || 3} onChange={(e) => updateElement(selected.id, { stroke: Number(e.target.value) })} style={{ width: "100%" }} />
                      </label>
                    )}
                  </>)}
                </>)}
                {selected.type === "image" && (
                  <button type="button" className="btn-secondary btn-small" onClick={() => { replaceImageForId.current = selected.id; imageInputRef.current?.click(); }}><ImageIcon size={14} /> Replace image</button>
                )}
                {selected.type !== "shape" && selected.type !== "image" && (<>
                <label className="form-label" style={{ marginBottom: 0 }}>Text / format<textarea className="form-input" rows={2} value={selected.format} onChange={(e) => updateElement(selected.id, { format: e.target.value })} /></label>
                <label className="form-label" style={{ marginBottom: 0 }}>Font
                  <select className="form-input" value={selected.fontFamily} onChange={(e) => updateElement(selected.id, { fontFamily: e.target.value })}>
                    {["Arial", "Verdana", "Georgia", "Tahoma", "Courier New"].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
                <label className="form-label" style={{ marginBottom: 0 }}>Font size: {selected.fontSize}px
                  <input type="range" min={10} max={100} value={selected.fontSize} onChange={(e) => updateElement(selected.id, { fontSize: Number(e.target.value) })} style={{ width: "100%" }} />
                </label>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 12 }}>
                  <label><input type="checkbox" checked={selected.bold} onChange={(e) => updateElement(selected.id, { bold: e.target.checked })} /> Bold</label>
                  <label><input type="checkbox" checked={selected.italic} onChange={(e) => updateElement(selected.id, { italic: e.target.checked })} /> Italic</label>
                  <label><input type="checkbox" checked={selected.autoFit} onChange={(e) => updateElement(selected.id, { autoFit: e.target.checked })} /> Auto-fit width</label>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>Align:</span>
                  {["left", "center", "right"].map((a) => (
                    <button key={a} type="button" className={selected.align === a ? "btn-primary btn-small" : "btn-secondary btn-small"} onClick={() => updateElement(selected.id, { align: a })}>{a}</button>
                  ))}
                </div>
                </>)}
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
          </>)}

          {sideTab === "layers" && (
          <div className="card animate-in editor-panel">
            <h3>Layers</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {[...working.elements].reverse().map((el) => (
                <div key={el.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", borderRadius: 6, background: el.id === selectedId ? "rgba(8,102,232,.22)" : "rgba(2,6,23,.4)", border: "1px solid rgba(148,163,184,.25)", color: "#e2e8f0" }}>
                  <button type="button" onClick={() => setSelectedId(el.id)} style={{ flex: 1, textAlign: "left", background: "none", border: "none", cursor: "pointer", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{el.type === "image" ? "Image" : el.type === "shape" ? `Shape · ${el.shape || "rect"}` : resolveFormat(el.format, sampleRow) || el.format}</button>
                  <button type="button" aria-label="Toggle visibility" onClick={() => updateElement(el.id, { visible: el.visible === false })} style={{ background: "none", border: "none", cursor: "pointer", color: "#6FB1FF" }}>{el.visible === false ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
              ))}
              {working.elements.length === 0 && <p style={{ color: "#94a3b8", fontSize: 12 }}>No elements yet.</p>}
            </div>
          </div>
          )}
          </div>
        </div>
      </div>
    </div>
    </AppShell>
  );
}
