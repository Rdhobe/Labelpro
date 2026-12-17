// lib/templates.js — template model, defaults from owner attachments.
// Persistence: Firestore settings/templates doc (lib/templateStore.js); localStorage only as
// unconfigured-fallback + per-user active-template choice. Spec: brain/TEMPLATE_LOGIC.md (DEC-011/012/013).
// Units: label/element boxes in mm; fontSize in px at 203dpi canvas scale.

export const FIELD_DEFS = [
  { field: "woNo", label: "WO. NO", defaultHeader: "WO. NO", type: "string", required: true, aliases: ["WO.NO", "WO NO"] },
  { field: "description", label: "DESCRIPTION", defaultHeader: "DESCRIPTION", type: "string", required: true, aliases: [] },
  { field: "height", label: "HIGHT", defaultHeader: "HIGHT", type: "number", required: true, aliases: ["HEIGHT"] },
  { field: "width", label: "WIDTH", defaultHeader: "WIDTH", type: "number", required: true, aliases: [] },
  { field: "thickness", label: "THICKNESS", defaultHeader: "THICKNESS", type: "number", required: true, aliases: [] },
  { field: "projectName", label: "PROJECT NAME", defaultHeader: "PROJECT NAME", type: "string", required: true, aliases: [] },
  { field: "flatNo", label: "FLAT NO", defaultHeader: "FLAT NO", type: "string", required: false, aliases: ["FLAT NO."] },
  { field: "qty", label: "QTY", defaultHeader: "QTY", type: "number", required: true, aliases: [] },
];

export const SAMPLE_ROW = {
  woNo: "707.48",
  description: "MAIN DOOR FRAME",
  height: 2345,
  width: 1080,
  thickness: 223,
  projectName: "KUMAR PROPERTIES",
  flatNo: "",
  qty: 1,
};

let seq = 100;
export const uid = (p = "el") => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

// Custom sticker-size limits (mm). Default stays 100x40 for the TSC roll.
export const LABEL_LIMITS = {
  widthMm: { min: 20, max: 300, fallback: 100, label: "Sticker width" },
  heightMm: { min: 10, max: 200, fallback: 40, label: "Sticker height" },
  marginMm: { min: 0, max: 10, fallback: 2, label: "Sticker margin" },
};

// Safe label size for rendering while the user is mid-typing (raw values may be
// "", 0, or out of range). Falls back to the default, then clamps to limits.
export function getSafeLabel(label) {
  const safe = (key) => {
    const lim = LABEL_LIMITS[key];
    const n = Number(label?.[key]);
    if (!Number.isFinite(n)) return lim.fallback;
    if (key !== "marginMm" && n <= 0) return lim.fallback;
    return clamp(n, lim.min, lim.max);
  };
  return { widthMm: safe("widthMm"), heightMm: safe("heightMm"), marginMm: safe("marginMm") };
}

// Pull element boxes back inside a (possibly shrunken) label.
export function clampElementsToLabel(elements, widthMm, heightMm) {
  const W = Number(widthMm), H = Number(heightMm);
  if (!(W > 0) || !(H > 0)) return elements;
  const r1 = (n) => Math.round(n * 10) / 10;
  return (elements || []).map((e) => {
    const w = r1(Math.min(Math.max(Number(e.w) || 0, 1), W));
    const h = r1(Math.min(Math.max(Number(e.h) || 0, 1), H));
    return {
      ...e, w, h,
      x: r1(Math.min(Math.max(Number(e.x) || 0, 0), Math.max(0, W - w))),
      y: r1(Math.min(Math.max(Number(e.y) || 0, 0), Math.max(0, H - h))),
    };
  });
}

// Custom Excel columns: user-defined fields beyond the built-in FIELD_DEFS.
// Stored as template.customFields [{field:"custom_color", label:"COLOR"}]; the
// Excel header/required/type live in template.mapping[field] like built-ins.
export function makeCustomFieldKey(label, existingFields = []) {
  const seen = new Set(existingFields);
  let base = "custom_" + String(label || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (base === "custom_") base = "custom_field";
  let key = base, n = 2;
  while (seen.has(key)) key = `${base}_${n++}`;
  return key;
}

export function getAllFieldDefs(template) {
  const customs = (template?.customFields || []).map((c) => {
    const m = template?.mapping?.[c.field];
    return {
      field: c.field,
      label: c.label || c.field,
      defaultHeader: m?.header || c.label || c.field,
      aliases: [],
      required: Boolean(m?.required),
      type: m?.type === "number" || m?.type === "both" ? m.type : "string",
      custom: true,
    };
  });
  const builtins = FIELD_DEFS.map((d) => {
    const m = template?.mapping?.[d.field];
    return {
      ...d,
      required: typeof m?.required === "boolean" ? m.required : d.required,
      type: m?.type === "number" || m?.type === "string" || m?.type === "both" ? m.type : d.type,
    };
  });
  return [...builtins, ...customs];
}

// Proportional rescale when the label size changes: element boxes move/scale
// with the label (and fonts scale by the smaller axis ratio), then clamp inside.
// Prevents the overlap pile-up that plain clamping causes when shrinking height.
export function scaleElementsToLabel(elements, oldW, oldH, newW, newH) {
  const oW = Number(oldW), oH = Number(oldH), nW = Number(newW), nH = Number(newH);
  if (!(oW > 0) || !(oH > 0) || !(nW > 0) || !(nH > 0)) return clampElementsToLabel(elements, nW, nH);
  const r1 = (n) => Math.round(n * 10) / 10;
  const fontScale = Math.min(nW / oW, nH / oH);
  const scaled = (elements || []).map((e) => ({
    ...e,
    x: r1((Number(e.x) || 0) * nW / oW),
    w: r1(Math.max(1, (Number(e.w) || 0) * nW / oW)),
    y: r1((Number(e.y) || 0) * nH / oH),
    h: r1(Math.max(1, (Number(e.h) || 0) * nH / oH)),
    fontSize: clamp(Math.round((Number(e.fontSize) || 32) * fontScale), 8, 120),
  }));
  return clampElementsToLabel(scaled, nW, nH);
}

function el(field, format, x, y, w, h, fontSize, extra = {}) {
  return {
    id: uid(field || "text"),
    type: field ? "field" : "text",
    field: field || null,
    format,
    x, y, w, h,
    fontFamily: "Arial",
    fontSize,
    bold: true,
    italic: false,
    align: "center",
    autoFit: true,
    visible: true,
    ...extra,
  };
}

export function createDefaultTemplate() {
  return {
    id: "default",
    name: "Default Template",
    isDefault: true,
    ownerId: null,
    ownerEmail: null,
    label: { widthMm: 100, heightMm: 40, marginMm: 2 },
    mapping: Object.fromEntries(
      FIELD_DEFS.map((d) => [d.field, { header: d.defaultHeader, required: d.required, type: d.type }])
    ),
    customFields: [],
    elements: [
      el("woNo", "WO.NO- {woNo}", 5, 1.5, 90, 7.5, 42),
      el("description", "{description}", 5, 9.5, 90, 7.5, 42),
      el(null, "{width} X {height} X {thickness} MM", 5, 17.5, 90, 7.5, 42),
      el("projectName", "{projectName}", 5, 25.5, 90, 7.5, 42),
      el(null, "KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)", 5, 33.5, 90, 5, 19, { bold: false }),
    ],
  };
}

const STORAGE_KEY = "vevij-stickers-templates-v1";

export function loadTemplateState() {
  const fallback = { templates: [createDefaultTemplate()], activeId: "default" };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.templates) || !parsed.templates.length) return fallback;
    const templates = parsed.templates.map((t) => sanitizeTemplate(t)).filter(Boolean);
    if (!templates.length) return fallback;
    const activeId = templates.some((t) => t.id === parsed.activeId) ? parsed.activeId : templates[0].id;
    return { templates, activeId };
  } catch {
    return fallback;
  }
}

export function saveTemplateState(state) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save templates:", e);
  }
}

export function sanitizeTemplate(t) {
  if (!t || typeof t !== "object") return null;
  const dflt = createDefaultTemplate();
  const label = {
    widthMm: clamp(numOr(t.label?.widthMm, dflt.label.widthMm), LABEL_LIMITS.widthMm.min, LABEL_LIMITS.widthMm.max),
    heightMm: clamp(numOr(t.label?.heightMm, dflt.label.heightMm), LABEL_LIMITS.heightMm.min, LABEL_LIMITS.heightMm.max),
    marginMm: clamp(numOr(t.label?.marginMm, dflt.label.marginMm), LABEL_LIMITS.marginMm.min, LABEL_LIMITS.marginMm.max),
  };
  const mapping = {};
  for (const def of FIELD_DEFS) {
    const m = t.mapping?.[def.field] || {};
    mapping[def.field] = {
      header: String(m.header ?? def.defaultHeader),
      required: typeof m.required === "boolean" ? m.required : def.required,
      type: m.type === "number" || m.type === "string" || m.type === "both" ? m.type : def.type,
    };
  }
  const customFields = [];
  const seenFields = new Set(FIELD_DEFS.map((d) => d.field));
  for (const c of Array.isArray(t.customFields) ? t.customFields : []) {
    if (!c || typeof c !== "object") continue;
    const label = String(c.label || c.header || "").trim();
    if (!label) continue;
    let field = String(c.field || "").trim();
    if (!/^custom_[a-z0-9_]+$/.test(field) || seenFields.has(field)) field = makeCustomFieldKey(label, [...seenFields]);
    seenFields.add(field);
    customFields.push({ field, label });
    const m = t.mapping?.[field] || {};
    mapping[field] = {
      header: String(m.header ?? label),
      required: Boolean(m.required),
      type: m.type === "number" || m.type === "both" ? m.type : "string",
    };
  }
  const elements = Array.isArray(t.elements) ? t.elements.filter((e) => e && typeof e.format === "string").map((e, i) => ({
    id: e.id || uid("el"),
    type: ["field", "text", "logo", "shape", "image"].includes(e.type) ? e.type : "text",
    field: e.field || null,
    format: String(e.format),
    // Image elements carry a compressed data: URL (file-uploaded in Settings; no
    // Firebase Storage). Capped so templates/history docs stay well under Firestore limits.
    src: typeof e.src === "string" && e.src.startsWith("data:image/") && e.src.length <= 220000 ? e.src : "",
    shape: ["rect", "line", "circle"].includes(e.shape) ? e.shape : "rect",
    fill: Boolean(e.fill),
    stroke: clamp(numOr(e.stroke, 3), 1, 16),
    x: numOr(e.x, 5), y: numOr(e.y, 2 + i * 8), w: numOr(e.w, 90), h: numOr(e.h, 7),
    fontFamily: String(e.fontFamily || "Arial"),
    fontSize: clamp(numOr(e.fontSize, 32), 8, 120),
    bold: e.bold !== false,
    italic: Boolean(e.italic),
    align: ["left", "center", "right"].includes(e.align) ? e.align : "center",
    autoFit: e.autoFit !== false,
    visible: e.visible !== false,
  })) : [];
  return {
    id: t.id || uid("tpl"),
    name: String(t.name || "Template"),
    isDefault: Boolean(t.isDefault),
    ownerId: t.isDefault ? null : (t.ownerId || null),
    ownerEmail: t.isDefault ? null : (t.ownerEmail || null),
    label, mapping, customFields, elements,
  };
}

function numOr(v, fall) { const n = Number(v); return Number.isFinite(n) ? n : fall; }
function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

export function validateTemplate(t) {
  const errors = [];
  if (!t.name?.trim()) errors.push("Template name is required.");
  for (const key of ["widthMm", "heightMm", "marginMm"]) {
    const lim = LABEL_LIMITS[key];
    const n = Number(t.label?.[key]);
    if (!Number.isFinite(n) || n < lim.min || n > lim.max) {
      errors.push(`${lim.label} must be between ${lim.min} and ${lim.max} mm.`);
    }
  }
  for (const def of getAllFieldDefs(t)) {
    const m = t.mapping?.[def.field];
    if (m?.required && !m.header?.trim()) errors.push(`Header for ${def.label} is required.`);
  }
  for (const c of t.customFields || []) {
    if (!String(c.label || "").trim()) errors.push("Every custom column needs a name.");
  }
  if (!t.elements?.length) errors.push("Add at least one canvas element.");
  return errors;
}

export function cloneTemplate(t, newName) {
  const c = structuredClone ? structuredClone(t) : JSON.parse(JSON.stringify(t));
  c.id = uid("tpl");
  c.name = newName || `${t.name} copy`;
  c.isDefault = false;
  c.ownerId = null; // assigned to the saver by the store/settings layer
  c.ownerEmail = null;
  c.elements = c.elements.map((e) => ({ ...e, id: uid("el") }));
  return c;
}

export function isEditableBy(template, user) {
  return Boolean(template && user && !template.isDefault && template.ownerId && template.ownerId === user.uid);
}

export function ownedClone(template, user, name) {
  const c = cloneTemplate(template, name);
  c.ownerId = user?.uid || null;
  c.ownerEmail = user?.email || null;
  return c;
}
