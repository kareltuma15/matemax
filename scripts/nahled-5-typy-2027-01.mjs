// Náhled várky na typy úloh, které se ve skutečných testech opakují a v appce skoro nebyly, v jednom souboru (i pro telefon). Nic nezapisuje do databáze.
// Spuštění: node scripts/nahled-5-typy-2027-01.mjs → docs/obsah-2027-01/nahled-7-typy.html
import fs from "node:fs";
import { ulohy } from "./build-5-typy-2027-01.mjs";
import { napovedy } from "./varka-5-2027-01/spolecne.mjs";
const pasy = {};
const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (s) => h(s).replace(/\b(\d+)\/(\d+)\b/g, "<sup>$1</sup>⁄<sub>$2</sub>");
const P = "ABCDEF", styl = fs.readFileSync("docs/obsah-2027-01/nahled-2-slovni.html", "utf8").match(/<style>[\s\S]*?<\/style>/)[0].replace("</style>", ".rys{display:flex;flex-wrap:wrap;gap:10px}.rys figure{margin:0;flex:1 1 260px}.rys svg{width:100%;height:auto;background:#fff;border-radius:10px}figcaption{font-size:.85rem;color:var(--m)}</style>");
const odpovedi = (e) => e.podulohy ? `<ol>${e.podulohy.map((p) => `<li>${t(p.otazka)} <b class="ok">${t(p.odpoved)}${p.jednotka ? " " + p.jednotka : ""}</b></li>`).join("")}</ol>`
  : e.tvrzeni ? `<ol>${e.tvrzeni.map((p) => `<li>${t(p.text)} <b class="ok">${p.pravda ? "ANO" : "NE"}</b></li>`).join("")}</ol>`
  : e.prirazeni ? `<p class="n">${e.prirazeni.nabidka.map((x, i) => `${P[i]}) ${t(x)}`).join(" · ")}</p><ol>${e.prirazeni.polozky.map((p) => `<li>${t(p.text)} <b class="ok">${P[p.spravna]}) ${t(e.prirazeni.nabidka[p.spravna])}</b></li>`).join("")}</ol>`
  : e.moznosti ? `<ul class="m">${e.moznosti.map((x, i) => `<li${i === e.spravna ? ' class="ok"' : ""}>${P[i]}) ${t(x)}${i === e.spravna ? " (správně)" : ""}</li>`).join("")}</ul>` : `<p>Odpověď: <b class="ok">${t(e.odpoved)}</b></p>`;
const FORMA = (e) => e.podulohy ? (e.podulohy.length === 2 ? "dvě otázky" : "tři otázky") : e.tvrzeni ? "ANO / NE" : e.prirazeni ? "přiřazování A–F" : e.moznosti ? "výběr A–E" : e.konstrukce_scena ? "rýsování" : "psaná odpověď";
const UROVEN = { 1: "lehká", 2: "střední", 3: "těžká" };
// ── dílky: řádky pod sebou, stejně dlouhé dílky, kousek navíc žlutě ──
const dilky = ({ znam, r }) => {
  const max = Math.max(...r.map(([, n, k]) => n + (k ? 0.7 : 0))), L = 96, w = Math.min(44, (300 - L - 8) / max), v = 24, m = 8;
  const radky = r.map(([jmeno, n, k], i) => { const y = m + i * (v + 8); return `<text x="${L - 8}" y="${y + 16}" font-size="12" text-anchor="end" fill="#0D1B3E">${h(jmeno)}</text>` + Array.from({ length: n }, (_, j) => `<rect x="${L + j * w}" y="${y}" width="${w}" height="${v}" fill="#C9DDF0" stroke="#0D1B3E" stroke-width="1.5"/>`).join("") + (k ? `<rect x="${L + n * w}" y="${y}" width="${0.7 * w}" height="${v}" fill="#F2C14E" stroke="#0D1B3E" stroke-width="1.5"/><text x="${L + (n + 0.35) * w}" y="${y + 16}" font-size="12" font-weight="700" text-anchor="middle" fill="#0D1B3E">${k}</text>` : ""); }).join("");
  const H = m + r.length * (v + 8) + 18;
  return `<div class="obr"><svg viewBox="0 0 300 ${H}" role="img" aria-label="Dílky: ${h(znam)}">${radky}<text x="${L}" y="${H - 6}" font-size="13" font-weight="700" fill="#2B6CB0">${h(znam)}</text></svg></div>`;
};
const uloha = (e, i) => { const n = napovedy[e.id]; return `<article id="u${i}"><h3>${i}. úloha <small>${UROVEN[e.obtiznost]}${e.dovednost === "testove" ? ", jako v testu" : ""} · ${FORMA(e)}</small></h3>${e.image ? `<div class="obr">${fs.readFileSync("public" + e.image.url, "utf8")}</div>` : ""}<p>${t(e.zadani)}</p>${odpovedi(e)}<details><summary>Postup a nápověda</summary>${pasy[e.id] ? dilky(pasy[e.id]) : ""}<ol>${e.reseni_kroky.map((k) => `<li>${t(k)}</li>`).join("")}</ol><p class="n"><b>Kam se dívat:</b> ${t(n.kam)}</p><p class="n"><b>Zkus sám:</b> ${t(n.otazka)} (${t(n.spravne)})</p></details></article>`; };
const SKUP = [
  ["DIA", "Diagramy se stejnými písmeny", "Ve skutečných testech 2022, 2023, 2025 a 2026. V appce je jen 7 jednoduchých řetězců šipek."],
  ["ZAV", "Doplň závorky", "Ve skutečném testu 2025: kolik různých výsledků dá jeden příklad."],
  ["TAB", "Tabulky s čísly, číslice a mince", "Ve skutečných testech 2025 a 2026: tabulka násobení, stejné součty v řádcích i sloupcích, kolikrát se napíše číslice, jaké částky jdou složit."],
  ["VYM", "Výměny a balení", "Ve skutečném testu 2026 dvakrát: desky za prkna a tyče, žetony za jízdy."],
  ["ROS", "Rozestupy a proužky", "Ve skutečných testech 2025 a 2026: rostliny kolem záhonu, proužky na stuze. V appce nebyla žádná úloha s rozestupy."],
  ["HRY", "Hry a soutěže o body", "Ve skutečných testech 2022, 2025 a 2026: hra s žetony, body družstva."],
  ["DNY", "Co se děje den po dni", "Ve skutečných testech 2022 až 2026: peníze z kasičky, slepice, které nesou každý druhý den, kouzlo, které zdvojnásobuje."],
  ["SKU", "Dvojice a skupiny", "Ve skutečných testech 2023: kolik je dvojic, kdo chodí na víc kroužků, jak se předává rozkaz."],
  ["VAZ", "Váhy, směsi a nákupy", "Ve skutečných testech 2022, 2023 a 2025: cena směsi, nákup, na který chybějí peníze, zdražení."],
  ["GRP", "Grafy, ve kterých nestačí číst", "Ve skutečných testech 2024, 2025 a 2026: vložené a vybrané peníze, zaokrouhlené údaje, chybějící měření."],
  ["KOS", "Tečky na slepených kostkách", "Ve skutečných testech 2025 a 2026: kolik teček zůstane na povrchu."]];
let i = 0; const casti = SKUP.map(([z, nazev, popis]) => { const u = ulohy.filter((e) => e.id.startsWith("P5_" + z)); return { z, nazev, n: u.length, html: `<h2 id="${z}">${nazev}</h2><p>${popis}</p>${u.map((e) => uloha(e, ++i)).join("")}` }; });
if (i !== ulohy.length) throw Error("v náhledu chybí úlohy");
const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>5. třída: typy úloh ze skutečných testů</title>${styl}</head><body><main><h1>5. třída: typy úloh ze skutečných testů</h1><p>${ulohy.length} nových úloh ke schválení, všechny na učivo, které je ve skutečných testech CERMAT. V databázi zatím nejsou.</p><p>${casti.map((c) => `<a href="#${c.z}">${c.nazev} (${c.n})</a>`).join(" · ")}</p>${casti.map((c) => c.html).join("")}</main></body></html>`;
fs.writeFileSync("docs/obsah-2027-01/nahled-7-typy.html", html); console.log("náhled", ulohy.length, "úloh");
