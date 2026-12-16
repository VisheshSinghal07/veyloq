// Writes small one-page sample PDFs so every download button has a real file.
import { mkdirSync, writeFileSync } from "node:fs";

const docs = [
  ["aurelia-estates-brochure", "Aurelia Estates", "Brochure"],
  ["aurelia-estates-profile", "Aurelia Estates", "Company profile"],
  ["meridian-freight-profile", "Meridian Freight", "Company profile"],
  ["solstice-foods-catalogue", "Solstice Foods", "Product catalogue"],
  ["kairo-textiles-catalogue", "Kairo Textiles", "Collection catalogue"],
  ["nexora-digital-brochure", "Nexora Digital", "Services brochure"],
];

function pdf(title, kind) {
  const content = [
    "BT /F1 28 Tf 72 740 Td (" + title + ") Tj ET",
    "BT /F1 16 Tf 72 708 Td (" + kind + ") Tj ET",
    "BT /F1 11 Tf 72 660 Td (Sample document. Replace with the real file before sharing.) Tj ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
}

mkdirSync("public/documents", { recursive: true });
for (const [file, title, kind] of docs) writeFileSync(`public/documents/${file}.pdf`, pdf(title, kind), "latin1");
console.log(`Wrote ${docs.length} sample PDFs`);
