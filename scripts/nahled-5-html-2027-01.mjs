// Náhled várky 80 testových úloh pro 5. třídu v jednom souboru (i pro telefon). Nic nezapisuje do databáze.
// Spuštění: node scripts/nahled-5-html-2027-01.mjs → docs/obsah-2027-01/nahled-3-paty.html
import fs from "node:fs";
import { ulohy } from "./build-5-testove-2027-01.mjs";
import { napovedy } from "./varka-5-2027-01/spolecne.mjs";
const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (s) => h(s).replace(/\b(\d+)\/(\d+)\b/g, "<sup>$1</sup>⁄<sub>$2</sub>");
const P = "ABCDEF", styl = fs.readFileSync("docs/obsah-2027-01/nahled-2-slovni.html", "utf8").match(/<style>[\s\S]*?<\/style>/)[0].replace("</style>", ".rys{display:flex;flex-wrap:wrap;gap:10px}.rys figure{margin:0;flex:1 1 260px}.rys svg{width:100%;height:auto;background:#fff;border-radius:10px}figcaption{font-size:.85rem;color:var(--m)}</style>");
const odpovedi = (e) => e.podulohy ? `<ol>${e.podulohy.map((p) => `<li>${t(p.otazka)} <b class="ok">${t(p.odpoved)}${p.jednotka ? " " + p.jednotka : ""}</b></li>`).join("")}</ol>`
  : e.tvrzeni ? `<ol>${e.tvrzeni.map((p) => `<li>${t(p.text)} <b class="ok">${p.pravda ? "ANO" : "NE"}</b></li>`).join("")}</ol>`
  : e.prirazeni ? `<p class="n">${e.prirazeni.nabidka.map((x, i) => `${P[i]}) ${t(x)}`).join(" · ")}</p><ol>${e.prirazeni.polozky.map((p) => `<li>${t(p.text)} <b class="ok">${P[p.spravna]}) ${t(e.prirazeni.nabidka[p.spravna])}</b></li>`).join("")}</ol>`
  : e.moznosti ? `<ul class="m">${e.moznosti.map((x, i) => `<li${i === e.spravna ? ' class="ok"' : ""}>${P[i]}) ${t(x)}${i === e.spravna ? " (správně)" : ""}</li>`).join("")}</ul>` : `<p>Odpověď: <b class="ok">${t(e.odpoved)}</b></p>`;
const FORMA = (e) => e.podulohy ? (e.podulohy.length === 2 ? "dvě otázky" : "tři otázky") : e.tvrzeni ? "ANO / NE" : e.prirazeni ? "přiřazování A–F" : e.moznosti ? "výběr A–E" : e.konstrukce_scena ? "rýsování" : "psaná odpověď";
// ── rýsování ──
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
const uloha = (e, i) => { const n = napovedy[e.id]; return `<article id="u${i}"><h3>${i}. úloha <small>${FORMA(e)}</small></h3>${ZMENY[e.id] ? `<p class="n"><b>${ZMENY[e.id]}</b></p>` : ""}${e.image ? `<div class="obr">${fs.readFileSync("public" + e.image.url, "utf8")}</div>` : ""}<p>${t(e.zadani)}</p>${e.konstrukce_scena ? `<div class="rys"><figure>${scena(e.konstrukce_scena)}<figcaption>Zadání</figcaption></figure><figure>${scena(e.konstrukce_scena, true)}<figcaption>Řešení</figcaption></figure></div>` : odpovedi(e)}<details><summary>Postup${n ? " a nápověda" : ""}</summary><ol>${e.reseni_kroky.map((k) => `<li>${t(k.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>${n ? `<p class="n"><b>Kam se dívat:</b> ${t(n.kam)}</p><p class="n"><b>Zkus sám:</b> ${t(n.otazka)} (${t(n.spravne)})</p>` : ""}</details></article>`; };
const OKR = [["p5_slovni", "Slovní úlohy", "Tempo, hmotnost, pořadí ve frontě, výměny."], ["p5_pocitani", "Počítání s čísly", "Pořadí operací, závorky, chybějící čísla."], ["p5_jednotky", "Čas, peníze, jednotky", "Odjezdy, délka tréninku, ceny, mince."], ["p5_zlomky", "Zlomky a části celku", "O čtvrtinu víc, část ze zbytku, zlomek z obrázku."], ["p5_obsah", "Obvod a obsah", "Skládání, stříhání, čtvercová síť."], ["p5_telesa", "Tělesa a souměrnost", "Patra staveb, skryté kostky, souměrnost."], ["p5_grafy", "Grafy, tabulky a řady", "Chybějící údaje a rostoucí obrazce."], ["p5_rysovani", "Rýsování", "Trojúhelník a obdélník. Řešení je oranžově."]];
// Úlohy změněné 30. 12. po porovnání s požadavky CERMATu 2026/2027 a se skutečnými testy; v náhledu jsou první i s důvodem.
const ZMENY = {
  P5_SLT_05: "Nová úloha místo auta s pískem.", P5_JET_10: "Opraveno: místo decimetrů metry a centimetry.", P5_ZLT_07: "Opraveno: už se neptá na zlomek v základním tvaru.", P5_ZLT_08: "Opraveno: už se neptá na zlomek v základním tvaru.",
  P5_OBT_07: "Opraveno: místo obsahu obvod.", P5_OBT_09: "Opraveno: papír je ve čtvercové síti.", P5_GRT_06: "Opraveno: sloupcový graf místo obrázkového.",
  P5_JET_03: "Nová úloha místo dvou autobusů.", P5_RYT_01: "Nová úloha místo průměru kružnice.", P5_SLT_06: "Nová úloha místo setkání na cestě.", P5_SLT_11: "Nová úloha místo věku babičky.", P5_SLT_12: "Nová úloha místo věku sourozenců.",
  P5_POT_10: "Nová úloha místo dlouhého součtu.", P5_ZLT_10: "Nová úloha místo cesty se třemi zastávkami.", P5_RYT_02: "Nová úloha místo středů kružnice.", P5_TET_03: "Nová úloha místo plánku s čísly.",
  P5_ZLT_02: "Nová úloha místo bonbonů, ty byly moc podobné skutečné úloze.", P5_ZLT_04: "Nová úloha místo rybiček, ty byly moc podobné skutečné úloze.", P5_RYT_04: "Nová úloha, původní byla moc podobná skutečné.", P5_RYT_05: "Nová úloha, původní byla moc podobná skutečné.", P5_RYT_06: "Nová úloha, původní byla moc podobná skutečné.", P5_RYT_08: "Nová úloha, původní byla moc podobná skutečné.",
  P5_SLT_02: "Nová úloha místo kapesného, původní byla moc podobná skutečné.", P5_SLT_15: "Nová úloha místo samolepek, původní byla moc podobná skutečné.", P5_SLT_17: "Nová úloha místo lístků v herně, původní byla moc podobná skutečné.",
  P5_SLT_18: "Nová úloha místo výměny mincí, původní byla moc podobná skutečné.", P5_POT_08: "Nová úloha místo čísel domů, původní byla moc podobná skutečné.", P5_JET_02: "Nová úloha místo tréninku, původní byla moc podobná skutečné.",
  P5_JET_05: "Nová úloha místo sýra, původní byla moc podobná skutečné.", P5_JET_06: "Nová úloha místo tisku fotek, původní byla moc podobná skutečné.", P5_JET_08: "Nová úloha místo kasičky, původní byla moc podobná skutečné.",
  P5_OBT_08: "Nová úloha místo špejlí, původní byla moc podobná skutečné.", P5_GRT_01: "Nová úloha místo palačinek, původní byla moc podobná skutečné.",
};
const zmenene = ulohy.filter((e) => ZMENY[e.id]); if (zmenene.length !== Object.keys(ZMENY).length) throw new Error("změněná úloha chybí");
let i = 0; const nove = zmenene.map((e) => uloha(e, ++i)); const casti = OKR.map(([k, n, p]) => { const u = ulohy.filter((e) => e.tema === k && !ZMENY[e.id]); return `<h2 id="${k}">${n} <small>${u.length} beze změny</small></h2><p>${p}</p>${u.map((e) => uloha(e, ++i)).join("")}`; });
if (i !== ulohy.length) throw new Error("nějaký okruh chybí");
fs.writeFileSync("docs/obsah-2027-01/nahled-3-paty.html", `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MateMax: 80 úloh pro 5. třídu</title>${styl}</head><body><main><h1>80 testových úloh pro 5. třídu</h1><p>Opravená várka. Prvních ${zmenene.length} úloh je nových nebo upravených, u každé je důvod. Pod nimi je zbylých ${ulohy.length - zmenene.length} beze změny.</p><p>Rozsah odpovídá požadavkům CERMATu na rok 2027 pro osmiletá gymnázia.</p><p><a href="#zmeny">Nové a upravené</a> · ${OKR.map(([k, n]) => `<a href="#${k}">${n}</a>`).join(" · ")}</p><h2 id="zmeny">Nové a upravené <small>${zmenene.length} úloh</small></h2>${nove.join("")}${casti.join("")}</main></body></html>`);
console.log("náhled", i, "úloh");
