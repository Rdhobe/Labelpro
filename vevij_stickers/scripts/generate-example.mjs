// Generates public/example.xlsx — static sample (like reference vevij_qr).
// Default columns + one real prefilled row from the owner's canvas sample. Run: node scripts/generate-example.mjs
import XLSX from "xlsx";
import { fileURLToPath } from "url";
import path from "path";

const headers = ["WO. NO", "DESCRIPTION", "HIGHT", "WIDTH", "THICKNESS", "PROJECT NAME", "FLAT NO", "QTY"];
const sampleRow = ["707.48", "MAIN DOOR FRAME", 2345, 1080, 223, "KUMAR PROPERTIES", "", 1];

const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
ws["!cols"] = headers.map(() => ({ wch: 18 }));
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "example.xlsx");
XLSX.writeFile(wb, out);
console.log("Wrote", out);
