// Složí klikací návrh: šablona + snímky dnešního stavu (demo data)
import fs from "fs"; const d = new URL("./", import.meta.url);
const h = fs.readFileSync(new URL("mockup.sablona.html", d), "utf8"), t = fs.readFileSync(new URL("ted.json", d), "utf8");
fs.writeFileSync(new URL("mockup-admin-mobil.html", d), h.replace("/*TED*/{}", () => t));
