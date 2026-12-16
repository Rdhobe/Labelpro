// lib/sticker.js — text sticker rendering on canvas from positioned template elements + thermal print.
// Spec: brain/CANVAS_LOGIC.md. Size comes from template.label (customizable, default
// 100x40mm) at 203dpi = 8px per mm, so print page and canvas always match the template.
import { getSafeLabel } from "./templates";

export function resolveFormat(format, row) {
  return String(format ?? "").replace(/\{(\w+)\}/g, (_, f) => {
    const v = row?.[f];
    return v === undefined || v === null ? "" : String(v);
  });
}

function fontString(el, size) {
  return `${el.italic ? "italic " : ""}${el.bold ? "bold " : ""}${size}px ${el.fontFamily || "Arial"}`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

// Renders one sticker for a row. imageCache: Map<src, HTMLImageElement> preloaded by generateStickers.
export function renderSticker(row, template, imageCache) {
  const { widthMm: Wmm, heightMm: Hmm } = getSafeLabel(template?.label);
  const PX = 8;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(Wmm * PX);
  canvas.height = Math.round(Hmm * PX);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  ctx.textBaseline = "middle";

  const marginPx = getSafeLabel(template?.label).marginMm * PX;

  for (const el of template.elements || []) {
    if (el.visible === false || el.type === "logo") continue; // logo element: reserved, drawn when image supply lands
    const bx = clamp(el.x * PX, 0, canvas.width);
    const by = clamp(el.y * PX, 0, canvas.height);
    const bw = Math.max(8, Math.min(el.w * PX, canvas.width - bx));
    const bh = Math.max(8, Math.min(el.h * PX, canvas.height - by));
    if (el.type === "shape") {
      ctx.save();
      ctx.fillStyle = "#000000";
      ctx.strokeStyle = "#000000";
      if (el.shape === "line") {
        ctx.fillRect(bx, by, bw, bh);
      } else if (el.shape === "circle") {
        ctx.beginPath();
        ctx.ellipse(bx + bw / 2, by + bh / 2, Math.max(1, bw / 2), Math.max(1, bh / 2), 0, 0, Math.PI * 2);
        if (el.fill) ctx.fill();
        else { ctx.lineWidth = clamp(Number(el.stroke) || 3, 1, 16); ctx.stroke(); }
      } else if (el.fill) {
        ctx.fillRect(bx, by, bw, bh);
      } else {
        const lw = clamp(Number(el.stroke) || 3, 1, 16);
        ctx.lineWidth = lw;
        ctx.strokeRect(bx + lw / 2, by + lw / 2, Math.max(1, bw - lw), Math.max(1, bh - lw));
      }
      ctx.restore();
      continue;
    }
    if (el.type === "image") {
      const im = imageCache?.get(el.src);
      if (im) {
        const iw = im.naturalWidth || bw, ih = im.naturalHeight || bh;
        const s = Math.min(bw / iw, bh / ih);
        const dw = iw * s, dh = ih * s;
        ctx.drawImage(im, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
      }
      continue;
    }
    const text = resolveFormat(el.format, row);
    if (!text.trim()) continue;
    let size = Math.max(8, Number(el.fontSize) || 32);
    ctx.font = fontString(el, size);
    if (el.autoFit !== false) {
      const maxW = Math.max(20, bw - 4);
      while (size > 10 && ctx.measureText(text).width > maxW) {
        size -= 1;
        ctx.font = fontString(el, size);
      }
    }
    const align = el.align || "center";
    ctx.textAlign = align;
    let tx = bx + bw / 2;
    if (align === "left") tx = bx + 2;
    if (align === "right") tx = bx + bw - 2;
    // Keep inside safe margin when the box itself is within the label (boxes are user-controlled)
    ctx.fillText(text, tx, by + bh / 2);
    void marginPx;
  }
  return { canvas, dataURL: canvas.toDataURL("image/png", 1.0) };
}

function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

function safeName(s) {
  return String(s ?? "").trim().replace(/\s+/g, "-").replace(/[^A-Za-z0-9._-]/g, "") || "sticker";
}

// Generates stickers for all rows (row x qty). onProgress(done,total) optional.
export async function generateStickers(rows, template, onProgress) {
  const total = rows.reduce((s, r) => s + (parseInt(r.qty, 10) || 0), 0);
  const out = [];
  let done = 0;
  let failures = 0;
  // Preload image elements once (data: URLs from file upload — no CORS taint).
  const imageCache = new Map();
  for (const src of [...new Set((template.elements || []).filter((e) => e.type === "image" && e.src).map((e) => e.src))]) {
    try { imageCache.set(src, await loadImage(src)); }
    catch (e) { failures++; console.error("Sticker image failed to load:", e); }
  }
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const qty = parseInt(row.qty, 10) || 1;
    for (let j = 0; j < qty; j++) {
      try {
        const { dataURL } = renderSticker(row, template, imageCache);
        out.push({
          dataURL,
          filename: `${safeName(row.woNo)}_${safeName(row.description)}_${safeName(row.width)}x${safeName(row.height)}x${safeName(row.thickness)}.png`,
          row,
          copy: j + 1,
        });
      } catch (e) {
        failures++;
        console.error("Sticker render failed:", e);
      } finally {
        done++;
        if (onProgress) onProgress(done, total);
        if (done % 5 === 0) await new Promise((r) => setTimeout(r, 0));
      }
    }
  }
  return { stickers: out, failures, total };
}

export function printStickers(stickers, template) {
  if (!stickers?.length) { alert("No stickers to print. Generate stickers first."); return; }
  const win = window.open("", "_blank");
  if (!win) { alert("Unable to open print window. Please allow popups and try again."); return; }
  const { widthMm: W, heightMm: H } = getSafeLabel(template?.label);
  const orientation = W >= H ? "landscape" : "portrait";
  const containers = stickers.map((s, i) =>
    `<div class="label-container"><img class="label-img" src="${s.dataURL}" alt="Sticker ${i + 1}" /></div>`).join("");
  const html = `<!doctype html><html><head><title>Stickers Print - ${stickers.length} labels</title><style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html,body { margin:0; padding:0; background:#fff; font-family: Arial, sans-serif; }
    body { display:flex; flex-direction:column; align-items:center; padding:4px 0; }
    .label-container { margin:0 auto 2px auto; padding:0; overflow:hidden; background:#fff;
      page-break-after:always; break-after:page; display:flex; align-items:center; justify-content:center; }
    .label-container:last-child { margin-bottom:0; }
    .label-img { display:block; object-fit:contain; }
    .toolbar { position:fixed; top:12px; right:12px; display:flex; gap:8px; z-index:1000; }
    .print-button { padding:10px 20px; background:#111827; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:14px; }
    .rotate-button { padding:10px 14px; background:#fff; color:#111827; border:1.5px solid #111827; border-radius:6px; cursor:pointer; font-size:14px; }
    .label-count { position:fixed; top:12px; left:12px; padding:8px 16px; background:rgba(0,0,0,.8); color:#fff; border-radius:6px; font-size:13px; z-index:1000; }
    .print-hint { position:fixed; top:12px; left:50%; transform:translateX(-50%); z-index:1000; background:#fef3c7; color:#92400e; border:1px solid #f59e0b; border-radius:8px; padding:6px 12px; font-size:12px; text-align:center; max-width:44vw; }
    @media print { html,body { margin:0!important; padding:0!important; width:100%; height:auto; }
      .label-container { margin:0!important; padding:0!important; page-break-after:always; break-after:page; }
      .no-print { display:none!important; } }
  </style>
  <style id="dynpage">
    @page { size: ${W}mm ${H}mm; margin: 0mm; }
    @page { size: ${W}mm ${H}mm ${orientation}; margin: 0mm; }
    .label-container { width:${W}mm; height:${H}mm; }
    .label-img { width:${W}mm; height:${H}mm; }
  </style></head><body>
    <div class="label-count no-print">${stickers.length} stickers</div>
    <div class="print-hint no-print">Printer settings: Paper <strong>${W}×${H}mm</strong> · Orientation <strong>${orientation}</strong> · Scale <strong>100%</strong> · Margins <strong>None</strong>. If text still prints sideways, set the TSC driver Orientation to ${orientation} — or click Rotate 90° here.${W < H ? " ⚠ Template size is portrait — on a landscape roll this prints rotated. Swap Width/Height in Settings if needed." : ""}</div>
    <div class="toolbar no-print">
      <button type="button" class="rotate-button" id="rotateBtn">Rotate 90°</button>
      <button type="button" class="print-button" onclick="window.print()">Print Now</button>
    </div>
    ${containers}
    <script>
      document.addEventListener('DOMContentLoaded', function() {
        var NORMAL_CSS = "@page { size: ${W}mm ${H}mm; margin: 0mm; } @page { size: ${W}mm ${H}mm ${orientation}; margin: 0mm; } .label-container { width: ${W}mm; height: ${H}mm; } .label-img { width: ${W}mm; height: ${H}mm; position: static; transform: none; }";
        var ROTATED_CSS = "@page { size: ${H}mm ${W}mm; margin: 0mm; } @page { size: ${H}mm ${W}mm ${W >= H ? "portrait" : "landscape"}; margin: 0mm; } .label-container { width: ${H}mm; height: ${W}mm; position: relative; } .label-img { width: ${W}mm; height: ${H}mm; position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%) rotate(90deg); }";
        var rotated = false;
        var rotateBtn = document.getElementById("rotateBtn");
        rotateBtn.addEventListener("click", function() {
          rotated = !rotated;
          document.getElementById("dynpage").textContent = rotated ? ROTATED_CSS : NORMAL_CSS;
          rotateBtn.textContent = rotated ? "Rotate: ON 90°" : "Rotate 90°";
          setTimeout(function(){ window.print(); }, 200);
        });
        var imgs = Array.from(document.images); var remaining = imgs.length;
        function trigger(){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ setTimeout(function(){ window.focus(); window.print(); }, 500); }); }); }
        if (!remaining) { trigger(); return; }
        function done(){ if (--remaining <= 0) setTimeout(trigger, 300); }
        imgs.forEach(function(img){ if (img.complete && img.naturalWidth > 0) done(); else { img.addEventListener('load', done); img.addEventListener('error', done); } });
        window.onafterprint = function(){ setTimeout(function(){ window.close(); }, 500); };
      });
    <\/script></body></html>`;
  win.document.write(html);
  win.document.close();
}
