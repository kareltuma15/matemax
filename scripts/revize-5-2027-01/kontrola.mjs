// Použije návrh na kopii databáze (nic nezapisuje), přepočítá výsledky a znovu pustí pravidla 2027 na celou 5. třídu.
import fs from "node:fs";
import { ZMENY, VYRADIT, SKUPINY } from "./zmeny.mjs";
import { spatneRovnosti } from "../lib/pocty-5.mjs";
const db = JSON.parse(fs.readFileSync("src/data/databaze-5.json", "utf8")).examples, mimo = fs.readFileSync("src/data/mimo-trenink.ts", "utf8");
export const puvodni = new Map(db.map((e) => [e.id, e]));
export const upravena = (c) => {
  const e = structuredClone(puvodni.get("P5_" + c.id)); if (!e) throw new Error("chybí " + c.id);
  if (c.z) e.zadani = c.z; if (c.o) e.odpoved = c.o; if (c.m) { e.moznosti = c.m; e.spravna = c.sp; }
  if (c.p) e.podulohy.forEach((p, i) => { p.odpoved = c.p[i]; if (c.q?.[i]) p.otazka = c.q[i]; if (i === 0 && c.j0) p.jednotka = c.j0; });
  if (c.pr) for (const [i, t] of Object.entries(c.pr)) e.prirazeni.polozky[i].text = t;
  if (c.tv) for (const [i, t] of Object.entries(c.tv)) e.tvrzeni[i].text = t;
  const stare = e.reseni_kroky; e.reseni_kroky = c.k.map((k) => typeof k === "number" ? stare[k] : k); return e;
};
if (process.argv[1].endsWith("kontrola.mjs")) {
  const chyby = [], vy = new Set(VYRADIT.map(([i]) => "P5_" + i)), zm = new Map(ZMENY.map((c) => ["P5_" + c.id, upravena(c)]));
  if (zm.size !== ZMENY.length) chyby.push("zdvojená úprava");
  for (const i of vy) { if (!puvodni.has(i)) chyby.push("vyřadit neznámé " + i); if (zm.has(i)) chyby.push("upravit i vyřadit " + i); }
  for (const c of ZMENY) {
    const e = zm.get("P5_" + c.id), s = puvodni.get(e.id);
    if (!SKUPINY[c.s]) chyby.push(c.id + " skupina");
    if (c.v) { const n = (x) => String(x).replace(/[\s\u00a0]/g, "").replace(/minut$/, ""); if (n(c.v()) !== n(e.odpoved)) chyby.push(`${c.id}: přepočet ${c.v()} ≠ ${e.odpoved}`); }
    else if (c.o && c.s !== "rysovani") chyby.push(c.id + ": nová odpověď bez přepočtu");
    if (e.moznosti && (e.moznosti[e.spravna] !== e.odpoved || new Set(e.moznosti).size !== e.moznosti.length)) chyby.push(c.id + ": možnosti");
    if (e.podulohy && e.podulohy.map((p) => p.odpoved).join(" ; ") !== e.odpoved) chyby.push(c.id + ": podúlohy");
    if (e.reseni_kroky.some((k) => !k)) chyby.push(c.id + ": krok");
    const r = spatneRovnosti(e.reseni_kroky.join(" \n ").replace(/\$/g, "").replace(/\\cdot/g, "·").replace(/\\square/g, "□")); if (r?.length) chyby.push(c.id + ": rovnost " + JSON.stringify(r));
    if (JSON.stringify(e) === JSON.stringify(s)) chyby.push(c.id + ": beze změny");
  }
  const po = db.filter((e) => !vy.has(e.id) && !new RegExp("\\b" + e.id + "\\b").test(mimo)).map((e) => zm.get(e.id) ?? e);
  const txt = (x) => [x.zadani, ...(x.moznosti || []), ...(x.tvrzeni || []).map((t) => t.text), ...(x.podulohy || []).map((p) => p.otazka + " " + (p.jednotka || "")), ...(x.prirazeni ? [...x.prirazeni.nabidka, ...x.prirazeni.polozky.map((p) => p.text)] : []), x.odpoved, ...x.reseni_kroky].join(" ").replace(/\$|\\/g, "").replace(/(\d)[ \u00a0](?=\d{3}\b)/g, "$1");
  const P = { "dělení dvojciferným": /\d [:] (?!10+\b)\d{2,}(?![\d:])/, decimetry: /(?<![a-zá-ž])dm[²³]?(?![a-zá-ž])|decimetr/i, mililitry: /\bml\b|mililitr/, ary: /\bar[ůy]\b/, "základní tvar, krácení": /základní\S* tvar|zkrát|zkrat|společn\S* (jmenovatel|dělitel)/i, "písmena v postupu": /\d[an]\b|(?<![a-zá-ž])n-t|· n\b|\bn ·|[=+] n\b/, "desetinná čísla": /\d,\d/, "názvy čtyřúhelníků, průměr": /kosočtver|rovnoběžník|lichoběžník|(?<![a-zá-ž])průměr/i, vykání: /(^|\s)(určete|vypočítejte|napište|doplňte|zjistěte|rozhodněte)/i, "zlomky s různým jmenovatelem": /\d\/(\d+) [+−] \d\/(?!\1\b)\d/ };
  console.log("v tréninku před", db.filter((e) => !new RegExp("\\b" + e.id + "\\b").test(mimo)).length, "po", po.length, "| úprav", ZMENY.length, Object.keys(SKUPINY).map((s) => s + " " + ZMENY.filter((c) => c.s === s).length).join(", "), "| s přepočtem", ZMENY.filter((c) => c.v).length);
  for (const [k, r] of Object.entries(P)) console.log("zbývá –", k + ":", po.filter((e) => r.test(txt(e))).map((e) => e.id.slice(3) + " „" + txt(e).match(r)[0] + "“").join(", ") || "nic");
  console.log(chyby.length ? "CHYBY\n" + chyby.join("\n") : "bez chyb"); if (chyby.length) process.exitCode = 1;
}
