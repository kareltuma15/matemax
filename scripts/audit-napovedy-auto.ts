// Kontrola automatického 1. stupně nápovědy (src/lib/napovedy-auto.ts) na všech úlohách obou tříd:
// pokrytí pojmů po tématech, které úlohy zůstaly jen s obecnou větou, a ukázky ke kontrole očima.
// Spuštění: npx tsx scripts/audit-napovedy-auto.ts [téma] [--ukazky 5]
import { examples, examples5 } from "../src/data/examples";
import { kamAutomaticky } from "../src/lib/napovedy-auto";

const tema = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : null;
const ui = process.argv.indexOf("--ukazky");
const ukazek = ui > 0 ? Number(process.argv[ui + 1]) : 0;
const vse = [...examples, ...examples5].filter((e) => !tema || e.tema === tema);
const poTematu = new Map<string, { n: number; obecne: number; klice: Map<string, number> }>();
const ukazky = new Map<string, string[]>();
for (const e of vse) {
  const k = kamAutomaticky(e);
  const t = poTematu.get(e.tema) ?? { n: 0, obecne: 0, klice: new Map() };
  t.n++; if (k.klic === "obecne") t.obecne++;
  t.klice.set(k.klic, (t.klice.get(k.klic) ?? 0) + 1);
  poTematu.set(e.tema, t);
  const u = ukazky.get(k.klic) ?? [];
  if (u.length < ukazek) u.push(`${e.id}: ${e.zadani.slice(0, 110)}\n      → ${k.text.slice(0, 150)}${k.svit.length ? `\n      svit: ${k.svit.join(" | ")}` : ""}`);
  ukazky.set(k.klic, u);
}
for (const [t, x] of [...poTematu].sort((a, b) => b[1].n - a[1].n)) {
  console.log(`${t.padEnd(16)} ${String(x.n).padStart(4)} úloh · pojem poznán ${Math.round(((x.n - x.obecne) / x.n) * 100)} % · ${[...x.klice].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}`);
}
if (ukazek) for (const [k, u] of ukazky) { console.log(`\n== ${k}`); u.forEach((x) => console.log("  " + x)); }
