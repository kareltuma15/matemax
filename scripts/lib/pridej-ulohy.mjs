// Přidá (nebo podle id nahradí) úlohy na konec databáze. Zachová zápis souboru i konce řádků.
import fs from "node:fs";
export function pridej(soubor, nove) {
  const raw = fs.readFileSync(soubor, "utf8"), crlf = raw.includes("\r\n"), db = JSON.parse(raw);
  const podle = new Map(nove.map((e) => [e.id, e]));
  const nahrazeno = db.examples.filter((e) => podle.has(e.id)).length;
  db.examples = [...db.examples.map((e) => { const n = podle.get(e.id); podle.delete(e.id); return n ?? e; }), ...podle.values()];
  let out = JSON.stringify(db, null, 2) + (raw.endsWith("\n") ? "\n" : "");
  if (crlf) out = out.replace(/\n/g, "\r\n");
  fs.writeFileSync(soubor, out);
  console.log(`${soubor}: přidáno ${nove.length - nahrazeno}, nahrazeno ${nahrazeno}, celkem ${db.examples.length}`);
}
