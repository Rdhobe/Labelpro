// lib/excel.js — Excel (.xlsx/.xls) parsing with template-driven column mapping.
// Spec: brain/EXCEL_LOGIC.md. Mechanism adapted from reference vevij_qr upload.
import * as XLSX from "xlsx";
import { getAllFieldDefs } from "./templates";

export function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ");
}

function expectedHeaders(def, mappingEntry) {
  const set = new Set();
  if (mappingEntry?.header) set.add(normalizeHeader(mappingEntry.header));
  set.add(normalizeHeader(def.defaultHeader));
  (def.aliases || []).forEach((a) => set.add(normalizeHeader(a)));
  return set;
}

// Returns { rows } or throws Error with a user-facing message.
export async function parseExcelFile(file, template) {
  const buf = await file.arrayBuffer().catch(() => {
    throw new Error("Error reading file. Please try again.");
  });
  const workbook = XLSX.read(new Uint8Array(buf), { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("Excel file is empty or contains no valid data");
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
  if (!jsonData || jsonData.length === 0) {
    throw new Error("Excel file is empty or contains no valid data");
  }

  const actualHeaders = Object.keys(jsonData[0]);
  const lookup = new Map(actualHeaders.map((h) => [normalizeHeader(h), h]));

  const allDefs = getAllFieldDefs(template);
  const columnMap = {}; // field -> actual header key
  const missing = [];
  for (const def of allDefs) {
    const m = template.mapping[def.field];
    let found = null;
    for (const want of expectedHeaders(def, m)) {
      if (lookup.has(want)) { found = lookup.get(want); break; }
    }
    columnMap[def.field] = found;
    if (!found && (m?.required ?? def.required)) missing.push(def.label);
  }
  if (missing.length) {
    throw new Error(`Missing required columns for template fields: ${missing.join(", ")}. Map them in Settings or fix the Excel headers.`);
  }

  const rows = jsonData.map((row, idx) => {
    const excelRow = idx + 2;
    const out = {};
    for (const def of allDefs) {
      const key = columnMap[def.field];
      const raw = key ? row[key] : "";
      const type = template.mapping[def.field]?.type || def.type;
      if (type === "number") {
        const s = typeof raw === "string" ? raw.trim() : raw;
        const n = s === "" || s == null ? NaN : Number(s);
        const required = template.mapping[def.field]?.required ?? def.required;
        if (required && !Number.isFinite(n)) {
          throw new Error(`Invalid data at row ${excelRow}: ${def.label} must be a number.`);
        }
        out[def.field] = Number.isFinite(n) ? n : "";
      } else {
        out[def.field] = (raw ?? "").toString().trim();
      }
    }
    const qty = Number(out.qty);
    if (template.mapping.qty?.required || qty !== "") {
      if (!Number.isInteger(qty) || qty <= 0) {
        throw new Error(`Invalid data at row ${excelRow}: QTY must be a positive whole number.`);
      }
      out.qty = qty;
    }
    return out;
  });

  return { rows };
}
