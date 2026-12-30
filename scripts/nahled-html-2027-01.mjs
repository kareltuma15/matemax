// Jeden HTML soubor ke schválení: první várka úloh, návrh úprav odpovědí a přehled mezer. Čte uložené úlohy z databáze, nic do ní nezapisuje.
// Spuštění: node scripts/nahled-html-2027-01.mjs   → docs/obsah-2027-01/nahled.html
import fs from "node:fs";
import katex from "katex";
import { navrh, nova, puvodni } from "./uprav-odpovedi-2027-01.mjs";
const cti = (f) => JSON.parse(fs.readFileSync(`src/data/${f}`, "utf8")).examples;
const davka = [...cti("databaze.json").filter((e) => e.id.startsWith("ROG_")), ...cti("nahled-batch.json")]; // geometrie je od 30. 12. v databázi
const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (s) => String(s).split(/(\$[^$]+\$)/).map((x) => (/^\$.+\$$/.test(x) ? katex.renderToString(x.slice(1, -1), { output: "mathml", throwOnError: true }) : h(x))).join("");
const P = "ABCDEF";
const odpovedi = (e) => e.podulohy ? `<ol>${e.podulohy.map((p) => `<li>${t(p.otazka)} <b class="ok">${t(p.odpoved)}${p.jednotka ? (p.jednotka === "°" ? "" : " ") + p.jednotka : ""}</b></li>`).join("")}</ol>`
  : e.tvrzeni ? `<ol>${e.tvrzeni.map((p) => `<li>${t(p.text)} <b class="ok">${p.pravda ? "ANO" : "NE"}</b></li>`).join("")}</ol>`
  : e.prirazeni ? `<p class="n">${e.prirazeni.nabidka.map((x, i) => `${P[i]}) ${t(x)}`).join(" · ")}</p><ol>${e.prirazeni.polozky.map((p) => `<li>${t(p.text)} <b class="ok">${P[p.spravna]}) ${t(e.prirazeni.nabidka[p.spravna])}</b></li>`).join("")}</ol>`
  : e.moznosti ? `<ul class="m">${e.moznosti.map((x, i) => `<li${i === e.spravna ? ' class="ok"' : ""}>${P[i]}) ${t(x)}${i === e.spravna ? " (správně)" : ""}</li>`).join("")}</ul>` : `<p>Odpověď: <b class="ok">${t(e.odpoved)}</b></p>`;
const FORMA = (e) => e.podulohy ? (e.podulohy.length === 2 ? "dvě podotázky" : "tři podotázky") : e.tvrzeni ? "ANO / NE" : e.prirazeni ? "přiřazování A–F" : e.moznosti ? "výběr A–E" : "psaná odpověď";
const uloha = (e, i) => `<article id="u${i + 1}"><h3>${i + 1}. úloha <small>${FORMA(e)} · ${e.obtiznost === 3 ? "těžká" : "střední"}</small></h3>${e.image ? `<div class="obr">${fs.readFileSync("public" + e.image.url, "utf8")}</div>` : ""}<p>${t(e.zadani)}</p>${odpovedi(e)}<details><summary>Postup</summary><ol>${e.reseni_kroky.map((k) => `<li>${t(k)}</li>`).join("")}</ol></details></article>`;
const DILY = [["Pythagorova věta", 0, 10], ["Kruh a kružnice", 10, 20], ["Obvod a obsah", 20, 30]];
const TYPY = [["policka", "Každý údaj dostane vlastní políčko", "Dnes má žák napsat dva nebo tři údaje do jednoho políčka. Appka pak neuzná „3 a 2“ místo „x = 3, y = 2“, u některých úloh naopak uzná jen půlku odpovědi."],
  ["nabidka", "Výběr z možností", "Slovní závěr žák vybere z nabídky, která obsahuje typické chyby. Výrazy zůstávají psané, jejich čtení se opravuje přímo v appce."],
  ["cislo", "Otázka přímo na jedno číslo", "Odpovědi typu „za 3 roky“ nebo „V 9:30“ dnes neuznají prosté 3 nebo 9:30."],
  ["anone", "ANO / NE", "Místo psaní slov Ano a Ne rozhodne žák o třech trojúhelnících."]];
const skup = (typ) => [...navrh].filter(([, n]) => n.typ === typ).map(([id]) => id);
const zmena = (id) => { const s = puvodni(id), n = nova(id); return `<article><p class="pred"><span>Teď</span> ${t(s.zadani)}<br>Odpověď v jednom políčku: ${t(s.odpoved)}</p><div class="po"><span>Nově</span> ${t(n.zadani)}${odpovedi(n)}</div></article>`; };
const tab = (hl, r) => `<div class="tab"><table><tr>${hl.map((x) => `<th>${x}</th>`).join("")}</tr>${r.map((q) => `<tr>${q.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</table></div>`;
const html = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MateMax: obsah ke schválení, leden 2027</title><style>
:root{--p:#0D1B3E;--m:#5a6782;--l:#dbe3f0;--b:#f6f8fc;--k:#fff;--ok:#14753A;--a:#2E6DA4}
@media(prefers-color-scheme:dark){:root{--p:#e8edf7;--m:#a4b0c8;--l:#2c3a57;--b:#0f172a;--k:#18233b;--ok:#6ee7a0;--a:#8dc1ee}}
*{box-sizing:border-box}body{margin:0;background:var(--b);color:var(--p);font:17px/1.5 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:20px 16px 60px}h1{font-size:1.6rem;line-height:1.2}h2{margin-top:2.5rem;padding-top:1rem;border-top:2px solid var(--l)}h3{margin:0 0 .5rem}small,.n{color:var(--m);font-weight:400}article{background:var(--k);border:1px solid var(--l);border-radius:14px;padding:16px;margin:14px 0}p{margin:.5rem 0}ol{padding-left:1.4rem;margin:.5rem 0}.m{list-style:none;padding:0}.ok{color:var(--ok);font-weight:700}.obr{background:#fff;border:1px solid var(--l);border-radius:10px;display:flex;justify-content:center;margin:8px 0;padding:4px}.obr svg{max-width:100%;height:auto}a{color:var(--a)}summary{cursor:pointer;color:var(--a);font-weight:600;padding:6px 0}.pred{color:var(--m)}.pred>span:first-child,.po>span:first-child{display:inline-block;font-size:.8rem;font-weight:700;border:1px solid currentColor;border-radius:6px;padding:0 6px;margin-right:4px}.po{border-top:1px dashed var(--l);padding-top:10px}.tab{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:.95rem}td,th{text-align:left;padding:7px 8px;border-bottom:1px solid var(--l);vertical-align:top}
</style></head><body><main><h1>MateMax: obsah ke schválení</h1><p>Tři věci: nová várka 30 úloh, úprava úloh s nejednoznačnou odpovědí a pořadí dalších várek. V ostré appce ani v databázi úloh se zatím nic nezměnilo.</p><p><a href="#varka">1. Nová várka</a> · <a href="#odpovedi">2. Úpravy odpovědí</a> · <a href="#mezery">3. Kde úlohy chybí</a></p>
<h2 id="varka">1. Nová várka: rovinná geometrie, 9. třída</h2><p>30 testových úloh do oblasti, kde jich máme na podíl bodů ve skutečných testech nejméně. Zadání jsou vlastní.</p>
${DILY.map(([n, a, b]) => `<h3>${n}</h3>${davka.slice(a, b).map((e, i) => uloha(e, a + i)).join("")}`).join("")}
<h2 id="odpovedi">2. Úlohy s odpovědí slovy nebo se dvěma údaji</h2><p>V tréninku 9. třídy jich je ${navrh.size}, v 5. třídě žádná. Upravit navrhuji ${navrh.size - skup("mimo").length - skup("beze").length}, vyřadit z tréninku ${skup("mimo").length} a ${skup("beze").length} nechat beze změny.</p>
${TYPY.map(([k, n, proc]) => `<h3>${n}: ${skup(k).length}</h3><p>${proc}</p><details><summary>Ukázat všechny</summary>${skup(k).map(zmena).join("")}</details>`).join("")}
<h3>Vyřadit z tréninku: ${skup("mimo").length}</h3><p>V databázi zůstanou, aby seděla historie žáků.</p><ul>${skup("mimo").map((id) => `<li>${t(puvodni(id).zadani)} <small>(${h(navrh.get(id).duvod)})</small></li>`).join("")}</ul>
<h3>Nechat beze změny: ${skup("beze").length}</h3><ul>${skup("beze").map((id) => `<li>${t(puvodni(id).zadani)} <small>(${h(navrh.get(id).duvod)})</small></li>`).join("")}</ul>
<h2 id="mezery">3. Kde je nejméně testových úloh</h2><p>Počty jsou z databáze před přidáním nové várky. Podíl bodů vychází z rozboru skutečných testů z prosince.</p><h3>9. třída</h3>${tab(["Oblast", "Testových úloh", "Podíl bodů"], [["Obvod, obsah, kruh, Pythagorova věta", "12", "8 %"], ["Výraz s proměnnou, slovní úlohy na rovnice a na část celku", "14", "9 %"], ["Obrázkové řady", "16", "9 %"], ["Procenta", "27", "15 %"], ["Tělesa", "17", "8 %"], ["Zlomky", "18", "8 %"], ["Konstrukce", "23", "10 %"]])}<h3>5. třída</h3>${tab(["Oblast", "Testových úloh", "Podíl bodů"], [["Pořadí počítání", "5", "7 %"], ["Slovní úlohy", "27", "16 %"], ["Obvod a obsah", "32", "18 %"], ["Vzory a řady", "15", "8 %"], ["Rýsování", "24", "12 %"], ["Logika", "14", "7 %"]])}
<h3>Navržené pořadí dalších várek</h3><ol><li>9. třída: výraz s proměnnou, slovní úlohy na rovnice a na část celku</li><li>5. třída: slovní úlohy (tempo, věk, hmotnost) a pořadí počítání</li><li>9. třída: zlomky a konstrukce</li><li>5. třída: rýsování, hlavně kružnice</li></ol></main></body></html>`;
fs.writeFileSync("docs/obsah-2027-01/nahled.html", html); console.log("náhled", Math.round(html.length / 1024), "kB");

// Druhá várka: slovní úlohy (úlohy 31 až 60 v dávce) do vlastního souboru.
const styl = html.match(/<style>[\s\S]*?<\/style>/)[0], druha = davka.slice(30, 60);
if (druha.length === 30) {
  const DILY2 = [["Výraz s proměnnou", 0, 10], ["Slovní úlohy na rovnice", 10, 20], ["Část celku", 20, 30]];
  const tezkych = druha.filter((e) => e.obtiznost === 3).length, obrazku = druha.filter((e) => e.image).length;
  const html2 = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MateMax: druhá várka, slovní úlohy</title>${styl}</head><body><main><h1>Druhá várka: slovní úlohy, 9. třída</h1><p>30 testových úloh do druhé nejslabší oblasti: výraz s proměnnou, slovní úlohy na rovnice a část celku. Těžkých je ${tezkych}, středních ${druha.length - tezkych}, vlastní obrázek má ${obrazku}. V ostré appce ani v databázi úloh zatím nejsou.</p><p>${DILY2.map(([n], i) => `<a href="#d${i}">${n}</a>`).join(" · ")}</p>${DILY2.map(([n, a, b], i) => `<h2 id="d${i}">${n}</h2>${druha.slice(a, b).map((e, j) => uloha(e, a + j)).join("")}`).join("")}</main></body></html>`;
  fs.writeFileSync("docs/obsah-2027-01/nahled-2-slovni.html", html2); console.log("druhá várka", Math.round(html2.length / 1024), "kB");
}
