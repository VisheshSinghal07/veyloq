// Puts the card reader's files on our own site, so scanning never calls another service.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";

mkdirSync("public/ocr/core", { recursive: true });
copyFileSync("node_modules/tesseract.js/dist/worker.min.js", "public/ocr/worker.min.js");
copyFileSync("node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "public/ocr/eng.traineddata.gz");
for (const file of readdirSync("node_modules/tesseract.js-core")) {
  if (file.includes("lstm")) copyFileSync(`node_modules/tesseract.js-core/${file}`, `public/ocr/core/${file}`);
}
