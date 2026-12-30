// Návrh nedokončených plateb: styl a ikony ze schváleného návrhu adminu + vlastní obrazovky
import fs from "node:fs"; const d = new URL("./", import.meta.url);
const s = fs.readFileSync(new URL("../admin-2-kolo-2027-01/mockup.sablona.html", d), "utf8");
const css = s.slice(s.indexOf("<style>"), s.indexOf("</style>") + 8), ik = s.match(/const IK = .*\n/)[0];
fs.writeFileSync(new URL("mockup.html", d), fs.readFileSync(new URL("obsah.html", d), "utf8").replace("<!--STYL-->", () => css).replace("/*IKONY*/", () => ik));
