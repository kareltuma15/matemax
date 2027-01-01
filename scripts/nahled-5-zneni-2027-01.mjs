// Náhled nového znění devíti starších úloh 5. třídy: původní znění, nové znění, řešení. Nic nezapisuje do databáze.
// Spuštění: node scripts/nahled-5-zneni-2027-01.mjs → docs/obsah-2027-01/nahled-9-zneni.html
import fs from "node:fs";
import { ulohy } from "./build-5-zneni-2027-01.mjs";
import { napovedy } from "./varka-5-2027-01/spolecne.mjs";
const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (s) => h(s).replace(/\b(\d+)\/(\d+)\b/g, "<sup>$1</sup>⁄<sub>$2</sub>");
const PUV = new Map(JSON.parse(fs.readFileSync("src/data/databaze-5.json", "utf8")).examples.map((e) => [e.id, e]));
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
const uloha = (e, i) => { const n = napovedy[e.id]; return `<article id="u${i}"><h3>${i}. úloha <small>${UROVEN[e.obtiznost]}${e.dovednost === "testove" ? ", jako v testu" : ""} · ${FORMA(e)}</small></h3><details><summary>Jak zněla dosud</summary><p>${t(PUV.get(e.id).zadani)}${(PUV.get(e.id).podulohy ?? []).map((p) => " " + t(p.otazka)).join("")}</p></details>${e.image ? `<div class="obr">${fs.readFileSync("public" + e.image.url, "utf8")}</div>` : ""}<p>${t(e.zadani)}</p>${e.konstrukce_scena ? `<div class="rys"><figure>${scena(e.konstrukce_scena)}<figcaption>Zadání</figcaption></figure><figure>${scena(e.konstrukce_scena, true)}<figcaption>Řešení</figcaption></figure></div>` : odpovedi(e)}<details><summary>Postup${n ? " a nápověda" : ""}</summary><ol>${e.reseni_kroky.map((k) => `<li>${t(k.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>${n ? `<p class="n"><b>Kam se dívat:</b> ${t(n.kam)}</p><p class="n"><b>Zkus sám:</b> ${t(n.otazka)} (${t(n.spravne)})</p>` : ""}</details></article>`; };
const SKUP = [
  ["Číselná osa a pravidelné dílky", ["P5_POC_59", "P5_POC_60", "P5_OSA_05"], "Pořád jde o to zjistit, kolik je jeden dílek. Nově to jsou patníky u cesty, odměrný válec a osa se třemi body."],
  ["Součin, když se čísla změní", ["P5_POC_41"], "Úvaha zůstává: co se stane, když se jedno číslo zmenší a druhé zvětší. Nově v řadách židlí."],
  ["Graf, ve kterém chybí údaj", ["P5_GRA_26"], "Nově sbírání hub a část „o třetinu méně“."],
  ["Slepené kostky a natřené stěny", ["P5_TEL_21", "P5_TEL_22"], "Místo písmen z krychliček je tu rámeček s otvorem a prostorová hvězda."],
  ["Rýsování", ["P5_RYS_19", "P5_RYS_26"], "Cvičí totéž: kružnice jako místo bodů stejně daleko od středu a rovnostranný trojúhelník s vrcholem na přímce."]];
let i = 0; const casti = SKUP.map(([nazev, idcka, popis], z) => { const u = idcka.map((q) => ulohy.find((e) => e.id === q)); return { z, nazev, n: u.length, html: `<h2 id="c${z}">${nazev}</h2><p>${popis}</p>${u.map((e) => uloha(e, ++i)).join("")}` }; });
if (i !== ulohy.length) throw Error("v náhledu chybí úlohy");
const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>5. třída: nové znění devíti úloh</title>${styl}</head><body><main><h1>5. třída: nové znění devíti úloh</h1><p>${ulohy.length} starších úloh s novým zadáním, čísly a obrázky. Dosavadní znění bylo moc blízko skutečným testům. U každé si můžeš rozbalit, jak zněla dosud. V appce je zatím původní znění.</p><p>${casti.map((c) => `<a href="#c${c.z}">${c.nazev} (${c.n})</a>`).join(" · ")}</p>${casti.map((c) => c.html).join("")}</main></body></html>`;
fs.writeFileSync("docs/obsah-2027-01/nahled-9-zneni.html", html); console.log("náhled", ulohy.length, "úloh");
