/**
 * Seznam „Úloh dne“ pro obě třídy (Karel schválil návrh 1. 1. 2027): na každý den jedna testová úloha, pevně daná předem,
 * aby se dnešní úloha nezměnila, když do databáze přibude obsah. Použití: npx tsx scripts/uloha-dne/sestav.mts
 * (spouštět jen když je potřeba seznam prodloužit: už proběhlé dny se nechávají, jak byly).
 */
import fs from "node:fs";
import { examples } from "../../src/data/ulohy-9";
import { examples5 } from "../../src/data/ulohy-5";
import { DIAG5_IDS } from "../../src/data/diagnostika-5";
import { jeMimoTrenink } from "../../src/data/mimo-trenink";
import { scenarUlohy } from "../../src/lib/platno";
import { TEMATA_ORDER, TEMATA_ORDER_5, type DBExample, type Trida } from "../../src/types";

const DNI = 140; // 1. 1. až 20. 5. 2027
const diag = new Set(JSON.stringify(DIAG5_IDS).match(/[A-Za-z0-9_]+/g));
/** Stejné pořadí při každém spuštění: „náhoda“ je otisk id. */
const otisk = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); return (h ^ (h >>> 13)) >>> 0; };

/** Začátek zadání na kartu na Domově: čistý text bez vzorců, nejvýš asi 110 znaků, konec na celém slově. */
function uryvek(e: DBExample): string | null {
  const t = e.zadani.replace(/\s+/g, " ").trim();
  if (/[$\\]/.test(t) || t.length < 40 || t.startsWith("Doplň místo")) return null;
  if (t.length <= 120) return t;
  return t.slice(0, 110).replace(/\s+\S*$/, "").replace(/[,;:.(]+$/, "") + "…";
}

function seznam(trida: Trida, ulohy: DBExample[], poradi: readonly string[]) {
  const vhodne = ulohy.filter((e) => e.dovednost === "testove" && e.obtiznost >= 2 && !jeMimoTrenink(e.id) && !diag.has(e.id)
    // jen dvě možnosti (Ano/Ne) by šlo uhodnout
    && !(e.moznosti?.length === 2) && !e.konstrukce_scena && !e.porovnani && !e.kroky_volby?.length);
  // V každém tématu napřed úlohy s obrázkovou nápovědou, jinak promíchané
  const fronty = new Map(poradi.map((t) => [t, vhodne.filter((e) => e.tema === t)
    .sort((a, b) => Number(!!scenarUlohy(b)) - Number(!!scenarUlohy(a)) || otisk(a.id) - otisk(b.id))]));
  const celkem = new Map([...fronty].map(([t, f]) => [t, f.length]));
  const out: { id: string; tema: string; u: string | null }[] = [];
  let minule = "";
  while (out.length < DNI) {
    // Témata se střídají podle toho, kolik z nich už padlo (víc úloh = častěji), nikdy dvakrát po sobě stejné
    const t = [...fronty].filter(([k, f]) => f.length && k !== minule)
      .sort(([a], [b]) => (out.filter((o) => o.tema === a).length + 1) / Math.sqrt(celkem.get(a)!) - (out.filter((o) => o.tema === b).length + 1) / Math.sqrt(celkem.get(b)!) || otisk(a + out.length) - otisk(b + out.length))[0];
    if (!t) throw new Error("došly úlohy");
    const e = t[1].shift()!;
    out.push({ id: e.id, tema: e.tema, u: uryvek(e) });
    minule = e.tema;
  }
  const soubor = `src/data/uloha-dne/${trida}.json`;
  // Dny, které už proběhly, se nemění
  if (fs.existsSync(soubor)) {
    const stare = JSON.parse(fs.readFileSync(soubor, "utf8")) as typeof out;
    const uz = Math.floor((Date.now() - Date.UTC(2027, 0, 1)) / 86400000) + 1;
    const nechat = stare.slice(0, Math.max(0, uz)), maji = new Set(nechat.map((o) => o.id));
    out.splice(0, out.length, ...nechat, ...out.filter((o) => !maji.has(o.id)));
    out.length = Math.min(out.length, DNI);
  }
  fs.writeFileSync(soubor, "[\n" + out.map((o) => "  " + JSON.stringify(o)).join(",\n") + "\n]\n");
  const podle = Object.fromEntries(poradi.map((t) => [t, out.filter((o) => o.tema === t).length]));
  console.log(trida, out.length, JSON.stringify(podle), "bez úryvku", out.filter((o) => !o.u).length);
}
seznam(5, examples5, TEMATA_ORDER_5);
seznam(9, examples, TEMATA_ORDER);
