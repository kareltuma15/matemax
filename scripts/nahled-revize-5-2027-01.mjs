// Náhled revize starších úloh 5. třídy (před / po) v jednom souboru pro telefon. Nic nezapisuje do databáze.
// Spuštění: node scripts/nahled-revize-5-2027-01.mjs → docs/obsah-2027-01/nahled-5-revize.html
import fs from "node:fs";
import { SKUPINY, VYRADIT, PRESUNOUT, ZMENY } from "./revize-5-2027-01/zmeny.mjs";
import { puvodni, upravena } from "./revize-5-2027-01/kontrola.mjs";
const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const zl = (a, b) => `<span class="zl"><sup>${a}</sup>⁄<sub>${b}</sub></span>`;
const t = (s) => h(s).replace(/\$([^$]*)\$/g, (_, m) => m.replace(/\\cdot/g, "·").replace(/\\square/g, "□").replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1/$2").replace(/ - /g, " − ")).replace(/(\d) - (\d)/g, "$1 − $2").replace(/\b(\d+)\/(\d+)\b/g, (_, a, b) => zl(a, b));
const P = "ABCDEF", TEMA = { p5_pocitani: "Počítání", p5_jednotky: "Jednotky", p5_slovni: "Slovní úlohy", p5_zlomky: "Zlomky", p5_obsah: "Obsah a obvod", p5_telesa: "Tělesa", p5_rysovani: "Rýsování", p5_grafy: "Grafy a tabulky" };
const zneni = (e) => `<p>${t(e.zadani)}</p>` + (e.podulohy ? `<ol>${e.podulohy.map((p) => `<li>${t(p.otazka)} <b>${t(p.odpoved)}</b></li>`).join("")}</ol>` : e.tvrzeni ? `<ol>${e.tvrzeni.map((p) => `<li>${t(p.text)} <b>${p.pravda ? "ANO" : "NE"}</b></li>`).join("")}</ol>`
  : e.prirazeni ? `<ol>${e.prirazeni.polozky.map((p) => `<li>${t(p.text)} → <b>${t(e.prirazeni.nabidka[p.spravna])}</b></li>`).join("")}</ol>` : (e.moznosti ? `<p class="mz">${e.moznosti.map((x, i) => `${P[i]}) ${t(x)}`).join(" · ")}</p>` : "") + (e.konstrukce_scena ? "" : `<p>Výsledek: <b>${t(e.odpoved)}</b></p>`));
const kroky = (e) => `<ol>${e.reseni_kroky.map((k) => `<li>${t(k.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`;
const obr = (e) => e.image?.url ? `<div class="obr">${fs.readFileSync("public" + e.image.url, "utf8").replace(/<\?xml[^>]*>/, "")}</div>` : "";
const jen = (e) => { const { reseni_kroky, ...r } = e; void reseni_kroky; return JSON.stringify(r); };
let n = 0;
const karta = (c) => {
  const a = puvodni.get("P5_" + c.id), b = upravena(c), stejne = jen(a) === jen(b), i = ++n;
  return `<article><h3>${i}. ${TEMA[a.tema]}</h3>${c.proc ? `<p class="proc">${h(c.proc)}</p>` : ""}${obr(a)}` + (stejne
    ? `${zneni(a)}<div class="bylo"><small>Postup teď</small>${kroky(a)}</div><div class="nove"><small>Postup nově</small>${kroky(b)}</div>`
    : `<div class="bylo"><small>Teď</small>${zneni(a)}</div><div class="nove"><small>Nově</small>${zneni(b)}</div><details><summary>Nový postup</summary>${kroky(b)}</details>`) + `</article>`;
};
const kratka = ([id, proc]) => { const e = puvodni.get("P5_" + id); return `<article><h3>${TEMA[e.tema]}</h3><p>${t(e.zadani)}</p><p class="proc">${h(proc)}</p></article>`; };
const NECHAT = [
  ["Bod stejně daleko od dvou bodů", "V testech z roku 2025 je, i když se tomu tak v požadavcích neříká."],
  ["Nejmenší krychle z dílků stavebnice", "Stejná úloha byla v testu v roce 2023."],
  ["Čtverec zadaný úhlopříčkou", "Čtverec v požadavcích je. Že jsou jeho úhlopříčky stejné a kolmé, tam přímo napsané není, úlohy ale nechávám jako těžší."],
  ["Kolik os souměrnosti má útvar", "Je to rozeznávání, ne rýsování. V testech takové úlohy byly."],
  ["Grafy z obrázků", "V testech nebyly, ale učí stejné čtení dat jako sloupcový graf."],
  ["Úlohy s litry bez převádění", "Litr je tu jen jako počet, nic se nepřevádí."],
];
const CHYBI = ["záporná čísla: přečíst a najít na číselné ose, třeba teplota", "desetinná čísla: přečíst a najít na číselné ose", "sčítání a odčítání zlomků se stejným jmenovatelem", "kilometr čtvereční", "lomená a křivá čára"];
const skup = Object.entries(SKUPINY).map(([k, [nazev, proc]]) => { const z = ZMENY.filter((c) => c.s === k); return { k, nazev, proc, z }; });
const styl = `<style>*{box-sizing:border-box}body{margin:0;background:#F5F8FC;color:#0D1B3E;font:17px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:720px;margin:0 auto;padding:20px 16px 60px}h1{font-size:26px;line-height:1.2;margin:0 0 10px}h2{font-size:21px;line-height:1.25;margin:38px 0 6px}h3{font-size:14px;margin:0 0 8px;color:#4A5A7A;font-weight:600}p{margin:0 0 8px}article{background:#fff;border:1px solid #DCE5F1;border-radius:14px;padding:14px;margin:12px 0}ol,ul{margin:0 0 8px;padding-left:22px}small{display:block;font-size:13px;font-weight:700;margin-bottom:3px}.bylo,.nove{border-radius:10px;padding:10px 12px;margin:8px 0}.bylo{background:#F1F3F7;color:#4A5568}.nove{background:#E5F5EC}.nove small{color:#17663B}.bylo :last-child,.nove :last-child{margin-bottom:0}.proc{color:#7A4A00}.mz{font-size:16px}.obr{text-align:center;margin:4px 0 10px}.obr svg{max-width:100%;height:auto;max-height:220px}.zl{white-space:nowrap}sup,sub{line-height:0;font-size:.75em}table{border-collapse:collapse;width:100%;background:#fff;border-radius:12px;overflow:hidden}td{padding:9px 12px;border-bottom:1px solid #E6EDF6}td:last-child{text-align:right;font-weight:700;white-space:nowrap}summary{cursor:pointer;color:#1F5FA8;font-weight:600;padding:6px 0}a{color:#1F5FA8}</style>`;
const starsich = 727, dotcene = ZMENY.length - 1 + VYRADIT.length + PRESUNOUT.length;
const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>5. třída: kontrola starších úloh</title>${styl}</head><body><main><h1>5. třída: kontrola starších úloh</h1>
<p>Prošel jsem všech ${starsich} starších úloh a porovnal je s oficiálními požadavky CERMATu pro rok 2027 a s texty skutečných testů. <b>${starsich - dotcene} úloh zůstává beze změny.</b> Tohle je návrh, v appce se zatím nic nezměnilo.</p>
<table>${skup.map((s) => `<tr><td><a href="#${s.k}">${h(s.nazev)}</a></td><td>upravit ${s.z.length}</td></tr>`).join("")}<tr><td><a href="#vyradit">Vyřadit z tréninku</a></td><td>${VYRADIT.length}</td></tr><tr><td><a href="#presunout">Přesunout jinam</a></td><td>${PRESUNOUT.length}</td></tr></table>
<h2 id="vyradit">Vyřadit z tréninku (${VYRADIT.length})</h2><p>Úlohy zůstanou uložené, jen se přestanou dětem nabízet.</p>${VYRADIT.map(kratka).join("")}
${skup.map((s) => `<h2 id="${s.k}">${h(s.nazev)} (${s.z.length})</h2><p>${h(s.proc)}</p>${s.z.map(karta).join("")}`).join("")}
<h2 id="presunout">Přesunout jinam (${PRESUNOUT.length})</h2>${PRESUNOUT.map(kratka).join("")}
<h2 id="nechat">Nechávám, i když jsem váhal</h2><ul>${NECHAT.map(([a, b]) => `<li><b>${h(a)}.</b> ${h(b)}</li>`).join("")}</ul>
<h2 id="chybi">Co v appce chybí</h2><p>Tohle požadavky pro rok 2027 uvádějí a v tréninku na to teď nic není, nebo skoro nic:</p><ul>${CHYBI.map((x) => `<li>${h(x)}</li>`).join("")}</ul></main></body></html>`;
fs.writeFileSync("docs/obsah-2027-01/nahled-5-revize.html", html);
console.log("úprav", ZMENY.length, "beze změny", starsich - dotcene, "kB", Math.round(html.length / 1024), "id v textu:", (html.replace(/<svg[\s\S]*?<\/svg>/g, "").match(/P5_|[A-Z]{3}_\d\d|\$|\\[a-z]+/g) || []).length);
