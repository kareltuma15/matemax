// Složí mockup.html ze šablony (obrázky uvnitř souboru) a vyfotí ho. Použití: node docs/vyzvy-2027-01/sestav.mjs
import fs from "node:fs"; import path from "node:path"; import sharp from "sharp"; import { chromium } from "@playwright/test";
const D = path.resolve("docs/vyzvy-2027-01"), d = (f, t) => `data:image/${t};base64,${fs.readFileSync(f).toString("base64")}`;
const hex = (stav) => `<svg viewBox="0 0 36 40"><path d="M18 2 34 11v18L18 38 2 29V11Z" fill="${{ ano: "#5B55D6", ted: "#FFF3DC", ne: "#F1F3FA" }[stav]}" stroke="${{ ano: "#5B55D6", ted: "#F5A623", ne: "#CBD3E6" }[stav]}" stroke-width="2.5"/>${stav === "ano" ? '<path d="m11 20 5 5 9-10" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' : ""}</svg>`;
// z náhledu truhly jen samotná truhla (bez tlačítek), malá i velká
const T = "public/uvod/truhla-3d.webp", m = await sharp(T).metadata(), vyrez = async (x, y, w, h) => "data:image/png;base64," + (await sharp(T).extract({ left: Math.round(x * m.width), top: Math.round(y * m.height), width: Math.round(w * m.width), height: Math.round(h * m.height) }).png().toBuffer()).toString("base64");
const truhla = await vyrez(0.2, 0.1, 0.6, 0.35), mala = await vyrez(0.44, 0.19, 0.32, 0.23);
const tyden = (s) => `<div class="tyden">${["Po", "Út", "St", "Čt", "Pá", "So", "Ne"].map((x, i) => `<div>${hex(s[i])}${x}</div>`).join("")}<img src="${mala}" alt=""></div>`;
const V = {
  vyzva: d(`${D}/vyzva-dnes.png`, "png"), zima: d(`${D}/zima-telefon.png`, "png"), truhla,
  ninja: d("public/uvod/h-ninja.webp", "webp"), malina: d("public/uvod/h-malina.webp", "webp"), klasik: d("public/uvod/h-klasik.webp", "webp"),
  tyden4: tyden(["ano", "ano", "ano", "ano", "ted", "ne", "ne"]), tyden5: tyden(["ano", "ano", "ano", "ano", "ano", "ne", "ne"]),
  pochod: [12, 9, 6, 3, 0].map((n, i) => `<div>${i + 1}. den</div><span><u style="width:120px"></u>${n ? `<u style="width:${n * 8}px">${n}</u>` : ""}</span>`).join(""),
};
fs.writeFileSync(`${D}/mockup.html`, fs.readFileSync(`${D}/sablona.html`, "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => V[k]));
const b = await chromium.launch();
for (const [jm, w] of [["navrh", 1260], ["navrh-telefon", 375]]) { const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: w > 500 ? 1.5 : 1 }); await p.goto("file:///" + `${D}/mockup.html`.replace(/\\/g, "/")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  console.log(jm, await p.evaluate(() => [document.documentElement.scrollWidth, ...[...document.querySelectorAll(".tel .obsah")].map((e) => Math.round(e.scrollHeight + (e.previousElementSibling?.offsetHeight ?? 0)))])); await p.screenshot({ path: `${D}/${jm}.png`, fullPage: true }); }
await b.close();
