// Náhled várky: rýsování, tělesa, obvody, grafy, vzory a slovní úlohy na typy ze skutečných testů, v jednom souboru (i pro telefon). Nic nezapisuje do databáze.
// Spuštění: node scripts/nahled-5-dalsi-2027-01.mjs → docs/obsah-2027-01/nahled-8-rysovani.html
import fs from "node:fs";
import { ulohy } from "./build-5-dalsi-2027-01.mjs";
import { napovedy } from "./varka-5-2027-01/spolecne.mjs";
const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (s) => h(s).replace(/\b(\d+)\/(\d+)\b/g, "<sup>$1</sup>⁄<sub>$2</sub>");
const P = "ABCDEF", styl = fs.readFileSync("docs/obsah-2027-01/nahled-2-slovni.html", "utf8").match(/<style>[\s\S]*?<\/style>/)[0].replace("</style>", ".rys{display:flex;flex-wrap:wrap;gap:10px}.rys figure{margin:0;flex:1 1 260px}.rys svg{width:100%;height:auto;background:#fff;border-radius:10px}figcaption{font-size:.85rem;color:var(--m)}</style>");
const odpovedi = (e) => e.podulohy ? `<ol>${e.podulohy.map((p) => `<li>${t(p.otazka)} <b class="ok">${t(p.odpoved)}${p.jednotka ? " " + p.jednotka : ""}</b></li>`).join("")}</ol>`
  : e.tvrzeni ? `<ol>${e.tvrzeni.map((p) => `<li>${t(p.text)} <b class="ok">${p.pravda ? "ANO" : "NE"}</b></li>`).join("")}</ol>`
  : e.prirazeni ? `<p class="n">${e.prirazeni.nabidka.map((x, i) => `${P[i]}) ${t(x)}`).join(" · ")}</p><ol>${e.prirazeni.polozky.map((p) => `<li>${t(p.text)} <b class="ok">${P[p.spravna]}) ${t(e.prirazeni.nabidka[p.spravna])}</b></li>`).join("")}</ol>`
  : e.moznosti ? `<ul class="m">${e.moznosti.map((x, i) => `<li${i === e.spravna ? ' class="ok"' : ""}>${P[i]}) ${t(x)}${i === e.spravna ? " (správně)" : ""}</li>`).join("")}</ul>` : `<p>Odpověď: <b class="ok">${t(e.odpoved)}</b></p>`;
const FORMA = (e) => e.podulohy ? (e.podulohy.length === 2 ? "dvě otázky" : "tři otázky") : e.tvrzeni ? "ANO / NE" : e.prirazeni ? "přiřazování A–F" : e.moznosti ? "výběr A–E" : e.konstrukce_scena ? "rýsování" : "psaná odpověď";
const UROVEN = { 1: "lehká", 2: "střední", 3: "těžká" };
const prvek = (s, b, w) => (g) => {
  const c = `stroke="${b}" stroke-width="${w}" fill="none"`, dal = (x1, y1, x2, y2, k0, k1) => `<line x1="${x1 + (x2 - x1) * k0}" y1="${y1 + (y2 - y1) * k0}" x2="${x1 + (x2 - x1) * k1}" y2="${y1 + (y2 - y1) * k1}" ${c}/>`;
  if (g.t === "segment") return dal(g.x1, g.y1, g.x2, g.y2, 0, 1);
  if (g.t === "ray") return dal(g.x1, g.y1, g.x2, g.y2, 0, 9);
  if (g.t === "line") return dal(g.x1, g.y1, g.x2, g.y2, -9, 9);
  if (g.t === "polygon") return `<polygon points="${g.pts.map((q) => q.join()).join(" ")}" ${c}/>`;
  if (g.t === "circle") return `<circle cx="${g.cx}" cy="${g.cy}" r="${g.r}" ${c}/>`;
  if (g.t === "arc") { const B = (a) => `${g.cx + g.r * Math.cos((a * Math.PI) / 180)} ${g.cy + g.r * Math.sin((a * Math.PI) / 180)}`; return `<path d="M${B(g.a1)}A${g.r} ${g.r} 0 ${g.a2 - g.a1 > 180 ? 1 : 0} 1 ${B(g.a2)}" ${c}/>`; }
  if (g.t === "text") return `<text x="${g.x}" y="${g.y}" font-size="15" font-style="italic" fill="${b}">${g.text}</text>`;
  if (g.t === "right") { const r = 11; return `<path d="M${g.x + g.ux * r} ${g.y + g.uy * r}L${g.x + (g.ux + g.vx) * r} ${g.y + (g.uy + g.vy) * r}L${g.x + g.vx * r} ${g.y + g.vy * r}" ${c}/>`; }
  return `<circle cx="${g.x}" cy="${g.y}" r="3.4" fill="${b}"/>${g.label ? `<text x="${g.x + (g.dx ?? 7)}" y="${g.y + (g.dy ?? -7)}" font-size="15" font-weight="700" fill="${b}">${g.label}</text>` : ""}`;
};
const scena = (s, reseni) => `<svg viewBox="0 0 ${s.width} ${s.height}" role="img" aria-label="${reseni ? "řešení" : "zadání"}">${reseni ? s.steps.flatMap((k) => k.draw).map(prvek(s, "#C2410C", 1.4)).join("") : ""}${s.given.map(prvek(s, "#0D1B3E", 2)).join("")}</svg>`;
const uloha = (e, i) => { const n = napovedy[e.id]; return `<article id="u${i}"><h3>${i}. úloha <small>${UROVEN[e.obtiznost]}${e.dovednost === "testove" ? ", jako v testu" : ""} · ${FORMA(e)}</small></h3>${e.image ? `<div class="obr">${fs.readFileSync("public" + e.image.url, "utf8")}</div>` : ""}<p>${t(e.zadani)}</p>${e.konstrukce_scena ? `<div class="rys"><figure>${scena(e.konstrukce_scena)}<figcaption>Zadání</figcaption></figure><figure>${scena(e.konstrukce_scena, true)}<figcaption>Řešení</figcaption></figure></div>` : odpovedi(e)}<details><summary>Postup${n ? " a nápověda" : ""}</summary><ol>${e.reseni_kroky.map((k) => `<li>${t(k.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>${n ? `<p class="n"><b>Kam se dívat:</b> ${t(n.kam)}</p><p class="n"><b>Zkus sám:</b> ${t(n.otazka)} (${t(n.spravne)})</p>` : ""}</details></article>`; };
const SKUP = [
  ["RYD", "Rýsování", "V každém skutečném testu jsou dvě konstrukce. Tyhle mají vlastní zadání, ale cvičí totéž: kolmice a rovnoběžky, vrchol na přímce, úhlopříčky, osa souměrnosti, více řešení. V appce se rýsuje pravítkem a kružítkem."],
  ["PHL", "Krychle, kvádry a stavby", "Prostorová představivost je v každém skutečném testu. Tady patra krychle shora, natřené schůdky, skládání do krabičky a cesta po hranách."],
  ["OSK", "Obvody složených obrazců", "Ve skutečných testech 2022, 2023, 2025 a 2026 se ptají, co z obvodu zmizí a co přibude. Tady odstřižené rohy, rozkrojený čtverec, bonbon a dlaždice."],
  ["GTV", "Grafy s tvrzeními", "Úloha s grafem je v každém skutečném testu. Tady nestačí číst, je potřeba porovnávat části a dopočítat, co chybí."],
  ["VZR", "Obrazce, které rostou", "Poslední úloha každého skutečného testu: řada obrazců podle pravidla."],
  ["DVD", "Slovní úlohy: dva druhy, kola a skupiny", "Ve skutečných testech 2022 až 2026: dva druhy věcí dohromady, skupiny, přelévání a přesuny. Tady knihy, židle, pohlednice, věnce, lodě, čaj a vlaštovky."],
  ["ZLP", "O polovinu, o třetinu, o čtvrtinu", "Ve skutečných testech 2023 a 2026: z čeho se ta část počítá. Zlomky se nesčítají ani neporovnávají."],
  ["JDM", "Převody a čas", "Ve skutečných testech 2022 až 2026: různé jednotky v jedné úloze, kolikrát se něco vejde, počítání s časem."]];
let i = 0; const casti = SKUP.map(([z, nazev, popis]) => { const u = ulohy.filter((e) => e.id.startsWith("P5_" + z)); return { z, nazev, n: u.length, html: `<h2 id="${z}">${nazev}</h2><p>${popis}</p>${u.map((e) => uloha(e, ++i)).join("")}` }; });
if (i !== ulohy.length) throw Error("v náhledu chybí úlohy");
const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>5. třída: rýsování a další typy ze skutečných testů</title>${styl}</head><body><main><h1>5. třída: rýsování a další typy ze skutečných testů</h1><p>${ulohy.length} nových úloh ke schválení, všechny na učivo, které je ve skutečných testech CERMAT. V databázi zatím nejsou.</p><p>${casti.map((c) => `<a href="#${c.z}">${c.nazev} (${c.n})</a>`).join(" · ")}</p>${casti.map((c) => c.html).join("")}</main></body></html>`;
fs.writeFileSync("docs/obsah-2027-01/nahled-8-rysovani.html", html); console.log("náhled", ulohy.length, "úloh");
