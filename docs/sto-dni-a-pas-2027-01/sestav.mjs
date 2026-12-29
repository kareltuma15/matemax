import { chromium } from "@playwright/test"; import sharp from "sharp"; import fs from "node:fs"; import path from "node:path";
const D = "docs/sto-dni-a-pas-2027-01/", b = await chromium.launch(); let h = fs.readFileSync(D + "sablona.html", "utf8");
await Promise.all(["dite", "bez", "rodic"].map(async (k) => {
  const p = await b.newPage({ viewport: { width: 400, height: 700 }, deviceScaleFactor: 2 });
  await p.goto("file:///" + path.resolve(`.shots/e-${k}.html`).replaceAll("\\", "/"), { waitUntil: "networkidle" });
  const s = await sharp(await p.screenshot({ fullPage: true })).webp({ quality: 82 }).toBuffer();
  h = h.replace(`{{${k}}}`, `<img alt="Náhled e-mailu" src="data:image/webp;base64,${s.toString("base64")}">`);
}));
fs.writeFileSync(D + "navrh.html", h);
for (const [n, w] of [["m", 375], ["d", 1280]]) { const p = await b.newPage({ viewport: { width: w, height: 900 } }); await p.goto("file:///" + path.resolve(D + "navrh.html").replaceAll("\\", "/")); await p.waitForTimeout(900); console.log(w, await p.evaluate(() => document.documentElement.scrollWidth)); await p.screenshot({ path: `.shots/sto-${n}.png`, fullPage: true }); }
await b.close();
