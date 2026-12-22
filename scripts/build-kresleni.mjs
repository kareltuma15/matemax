// Kreslení nápovědy do obrázků úloh (lib/kresleni.ts, Karel schválil 7. 12. 2026).
// Pro každou úlohu s parametrickým obrázkem v úhlech a geometrii zapíše, co se kreslí v jednotlivých stupních:
//   1 údaje (zvýraznit + pojmenovat písmeny ze vzorce) → 2 vzorec → 3 dosazení → 4 výsledek.
// Karel: „vezme se vzoreček, dosadí se do něj a vypočte se to“ – žádné odvozování navíc.
//
// Spuštění: node scripts/build-kresleni.mjs        (zapíše src/data/napovedy/kresleni.json)
//           node scripts/build-kresleni.mjs --kontrola   (jen zkontroluje, nic nezapíše)
//
// Kontroly: každá úloha má zápis, všechny zmíněné části obrázku existují (lib/diagram-geometrie.ts),
// stupně 1–3 neprozradí výsledek (kromě čísel, která jsou v zadání – shodné úhly), stupeň 4 výsledek obsahuje,
// pruh se vejde na šířku obrázku.
import fs from "node:fs";
import { kostra } from "../src/lib/diagram-geometrie.ts";

const db = JSON.parse(fs.readFileSync("src/data/databaze.json", "utf8")).examples;
const TEMATA = ["uhly", "geometrie"];
const ulohy = db.filter((e) => TEMATA.includes(e.tema) && e.image?.kind === "parametric");
const podleId = Object.fromEntries(ulohy.map((e) => [e.id, e]));

const cis = (n) => String(Math.round(n * 1000) / 1000).replace(".", ",");
const num = (s) => parseFloat(String(s).match(/\d+(?:[.,]\d+)?/)[0].replace(",", "."));
const jedn = (s) => String(s).replace(/^.*?\d+(?:[.,]\d+)?\s*/, ""); // „5 cm“ → „cm“
const kotaBez = (s) => String(s).replace(/^[a-zA-Z]\s*=\s*/, ""); // „r = 5 cm“ → „5 cm“

// ── Buildery podle druhu obrázku ─────────────────────────────────────────────

function uhelPricka(e) {
  const d = e.image.diagram, v = d.danyUhel;
  const svit = ["p", "q", "dany", "hledany"];
  if (d.hledany === "stridavy") {
    // daný i hledaný úhel jsou VNĚJŠÍ střídavé – písmeno Z vede přes jejich vrcholové úhly (vnitřní)
    return {
      svit,
      pomocne: [
        { prvek: "vrchol_dany", od: 2, popis: `${v}°` },
        { prvek: "vrchol_hledany", od: 2, popis: { 2: "?", 3: `${v}°` } },
        { prvek: "z", od: 3, popis: "Z" },
      ],
      vzorec: "vrcholové úhly jsou stejně velké",
      dosazeni: "úhly v rozích Z jsou stejně velké",
      reseni: `? = ${v}°`, vysledek: `${v}°`, vysledekNa: ["hledany"],
    };
  }
  if (d.hledany === "souhlasny") {
    return {
      svit,
      pomocne: [{ prvek: "f", od: 2, popis: "F" }],
      vzorec: "souhlasné úhly (F) jsou stejně velké",
      dosazeni: `? je u q na stejném místě jako ${v}°`,
      reseni: `? = ${v}°`, vysledek: `${v}°`, vysledekNa: ["hledany"],
    };
  }
  if (d.hledany === "vedlejsi") {
    return {
      svit: ["p", "dany", "hledany"],
      pomocne: [{ prvek: "pulkruh", od: 2, popis: "180°" }],
      vzorec: `? + ${v}° = 180°`,
      dosazeni: `? = 180° − ${v}°`,
      reseni: `? = ${180 - v}°`, vysledek: `${180 - v}°`, vysledekNa: ["hledany"],
    };
  }
  return null;
}

/** Součet úhlů v trojúhelníku: dva úhly dané, třetí hledaný. */
function trojuhelnikSoucet(e) {
  const d = e.image.diagram;
  const jm = { alfa: "α", beta: "β", gama: "γ" };
  const hl = d.hledany;
  const dane = ["alfa", "beta", "gama"].filter((k) => k !== hl && typeof d[k] === "number");
  if (!hl || dane.length !== 2) return null;
  const vys = 180 - d[dane[0]] - d[dane[1]];
  return {
    svit: ["alfa", "beta", "gama"],
    vzorec: "α + β + γ = 180°",
    dosazeni: `${jm[hl]} = 180° − ${d[dane[0]]}° − ${d[dane[1]]}°`,
    reseni: `${jm[hl]} = ${vys}°`, vysledek: `${vys}°`, vysledekNa: [hl],
  };
}

function obdelnik(e) {
  const d = e.image.diagram, a = num(d.sirka), b = num(d.vyska), j = jedn(d.sirka);
  const ctverec = a === b;
  const z = e.zadani.toLowerCase();
  const pismena = ctverec ? { sirka: `a = ${d.sirka}` } : { sirka: `a = ${d.sirka}`, vyska: `b = ${d.vyska}` };
  if (z.includes("obvod")) {
    if (ctverec) return { svit: ["obvod"], pismena, vzorec: "o = 4 · a", dosazeni: `o = 4 · ${cis(a)}`, reseni: `o = ${cis(4 * a)} ${j}`, vysledek: `o = ${cis(4 * a)} ${j}`, vysledekNa: ["stred"] };
    return { svit: ["obvod"], pismena, vzorec: "o = 2 · (a + b)", dosazeni: `o = 2 · (${cis(a)} + ${cis(b)}) = 2 · ${cis(a + b)}`, reseni: `o = ${cis(2 * (a + b))} ${j}`, vysledek: `o = ${cis(2 * (a + b))} ${j}`, vysledekNa: ["stred"] };
  }
  if (z.includes("obsah")) {
    return { svit: ["plocha"], pismena, vzorec: "S = a · b", dosazeni: `S = ${cis(a)} · ${cis(b)}`, reseni: `S = ${cis(a * b)} ${j}²`, vysledek: `S = ${cis(a * b)} ${j}²`, vysledekNa: ["stred"] };
  }
  return null;
}

function lichobeznik(e) {
  const d = e.image.diagram;
  if (e.zadani.toLowerCase().includes("obvod")) {
    const [a, b, c, dd] = [d.a, d.b, d.c, d.d].map(num), j = jedn(d.a);
    return {
      svit: ["obvod"], pismena: { a: `a = ${d.a}`, b: `b = ${d.b}`, c: `c = ${d.c}`, d: `d = ${d.d}` },
      vzorec: "o = a + b + c + d", dosazeni: `o = ${cis(a)} + ${cis(b)} + ${cis(c)} + ${cis(dd)}`,
      reseni: `o = ${cis(a + b + c + dd)} ${j}`, vysledek: `o = ${cis(a + b + c + dd)} ${j}`, vysledekNa: ["stred"],
    };
  }
  const [a, c, v] = [d.a, d.c, d.vyska].map(num), j = jedn(d.a);
  return {
    svit: ["a", "c", "v"], pismena: { a: `a = ${d.a}`, c: `c = ${d.c}`, v: `v = ${d.vyska}` },
    vzorec: "S = (a + c) : 2 · v", dosazeni: `S = (${cis(a)} + ${cis(c)}) : 2 · ${cis(v)} = ${cis((a + c) / 2)} · ${cis(v)}`,
    reseni: `S = ${cis(((a + c) / 2) * v)} ${j}²`, vysledek: `S = ${cis(((a + c) / 2) * v)} ${j}²`, vysledekNa: ["stred"],
  };
}

function kruh(e) {
  const d = e.image.diagram, z = e.zadani.toLowerCase();
  if (d.prumer) {
    const dd = num(d.prumer), j = jedn(kotaBez(d.prumer));
    if (z.includes("poloměr")) return { svit: ["d"], vzorec: "r = d : 2", dosazeni: `r = ${cis(dd)} : 2`, reseni: `r = ${cis(dd / 2)} ${j}`, vysledek: `r = ${cis(dd / 2)} ${j}`, vysledekNa: ["stred"] };
    return { svit: ["obvod", "d"], vzorec: "o = π · d", dosazeni: `o = 3,14 · ${cis(dd)}`, reseni: `o = ${cis(3.14 * dd)} ${j}`, vysledek: `o = ${cis(3.14 * dd)} ${j}`, vysledekNa: ["stred"] };
  }
  const r = num(d.polomer), j = jedn(kotaBez(d.polomer));
  if (z.includes("obvod")) return { svit: ["obvod", "r"], vzorec: "o = 2 · π · r", dosazeni: `o = 2 · 3,14 · ${cis(r)}`, reseni: `o = ${cis(2 * 3.14 * r)} ${j}`, vysledek: `o = ${cis(2 * 3.14 * r)} ${j}`, vysledekNa: ["stred"] };
  if (z.includes("obsah")) return { svit: ["plocha", "r"], vzorec: "S = π · r²", dosazeni: `S = 3,14 · ${cis(r)}² = 3,14 · ${cis(r * r)}`, reseni: `S = ${cis(3.14 * r * r)} ${j}²`, vysledek: `S = ${cis(3.14 * r * r)} ${j}²`, vysledekNa: ["stred"] };
  return null;
}

function mnohouhelnik(e) {
  const u = e.image.diagram.uhly, n = u.length;
  const soucet = (n - 2) * 180;
  const dane = u.filter((x) => x !== null), chybi = u.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
  const zbyva = soucet - dane.reduce((a, b) => a + b, 0);
  const vzorec = n === 4 ? "součet úhlů čtyřúhelníku = 360°" : `součet úhlů = (${n} − 2) · 180° = ${soucet}°`;
  const minus = dane.map((x) => ` − ${x}°`).join("");
  const svit = u.map((_, i) => `u:${i}`);
  if (chybi.length === 1) return { svit, vzorec, dosazeni: `? = ${soucet}°${minus}`, reseni: `? = ${zbyva}°`, vysledek: `${zbyva}°`, vysledekNa: [`u:${chybi[0]}`] };
  return { svit, vzorec, dosazeni: `${chybi.length} · ? = ${soucet}°${minus} = ${zbyva}°`, reseni: `? = ${zbyva}° : ${chybi.length} = ${zbyva / chybi.length}°`, vysledek: `${zbyva / chybi.length}°`, vysledekNa: chybi.map((i) => `u:${i}`) };
}

function teleso(e) {
  const d = e.image.diagram, z = e.zadani.toLowerCase();
  if (d.tvar === "valec") {
    const r = num(d.r), v = num(d.v), j = jedn(kotaBez(d.r));
    if (z.includes("objem")) return { svit: ["podstava", "r", "v"], vzorec: "V = π · r² · v", dosazeni: `V = 3,14 · ${cis(r)}² · ${cis(v)} = 3,14 · ${cis(r * r)} · ${cis(v)}`, reseni: `V = ${cis(3.14 * r * r * v)} ${j}³`, vysledek: `V = ${cis(3.14 * r * r * v)} ${j}³`, vysledekNa: ["stred"] };
    return null;
  }
  const krychle = d.tvar === "krychle";
  const a = num(d.a), b = krychle ? a : num(d.b), c = krychle ? a : num(d.c), j = jedn(d.a);
  if (krychle) {
    const pismena = { a: `a = ${d.a}` };
    if (z.includes("objem")) return { svit: ["a", "b", "c"], pismena, vzorec: "V = a · a · a", dosazeni: `V = ${cis(a)} · ${cis(a)} · ${cis(a)}`, reseni: `V = ${cis(a ** 3)} ${j}³`, vysledek: `V = ${cis(a ** 3)} ${j}³`, vysledekNa: ["stred"] };
    if (z.includes("povrch")) return { svit: ["predni", "horni", "bocni", "a"], pismena, vzorec: "S = 6 · a²", dosazeni: `S = 6 · ${cis(a)}² = 6 · ${cis(a * a)}`, reseni: `S = ${cis(6 * a * a)} ${j}²`, vysledek: `S = ${cis(6 * a * a)} ${j}²`, vysledekNa: ["stred"] };
    return null;
  }
  const pismena = { a: `a = ${d.a}`, b: `b = ${d.b}`, c: `c = ${d.c}` };
  if (z.includes("objem")) return { svit: ["a", "b", "c"], pismena, vzorec: "V = a · b · c", dosazeni: `V = ${cis(a)} · ${cis(b)} · ${cis(c)}`, reseni: `V = ${cis(a * b * c)} ${j}³`, vysledek: `V = ${cis(a * b * c)} ${j}³`, vysledekNa: ["stred"] };
  return null;
}

// ── Úlohy, kde postup není jen „vzorec → dosazení“ podle druhu obrázku ─────────

const PAP_VEDLEJSI = () => ({
  svit: ["paprsek:0", "paprsek:1", "uhel:0", "uhel:1"],
  pomocne: [{ prvek: "oblouk", mezi: [0, 1], pres: 2, r: 62, od: 2, popis: "180°" }],
});

const ZVLASTNI = {
  // voda v nádobě: počítá se dno krát výška hladiny, ne celá výška nádoby
  TLS_06: { svit: ["a", "b", "c"], pismena: { a: "a = 50 cm", b: "b = 40 cm" }, vzorec: "V = dno · výška vody", dosazeni: "V = 50 · 40 · 20", reseni: "V = 40 000 cm³ = 40 l", vysledek: "40 l vody", vysledekNa: ["stred"] },
  // paprsky (přímky jedním bodem)
  UHL_L1_06: { ...PAP_VEDLEJSI(), vzorec: "α + 55° = 180°", dosazeni: "α = 180° − 55°", reseni: "α = 125°", vysledek: "125°", vysledekNa: ["uhel:1"] },
  PAP_1: { ...PAP_VEDLEJSI(), vzorec: "α + 126°30′ = 180°", dosazeni: "α = 179°60′ − 126°30′", reseni: "α = 53°30′", vysledek: "53°30′", vysledekNa: ["uhel:1"] },
  UHL_L2_04: { ...PAP_VEDLEJSI(), vzorec: "α + 4α = 180°", dosazeni: "5α = 180° → α = 36°", reseni: "4α = 4 · 36° = 144°", vysledek: "144°", vysledekNa: ["uhel:1"] },
  UHL_L2_05: { ...PAP_VEDLEJSI(), vzorec: "α + (α + 30°) = 180°", dosazeni: "2α = 150° → α = 75°", reseni: "75° + 30° = 105°", vysledek: "105°", vysledekNa: ["uhel:1"] },
  PAP_2: { svit: ["paprsek:0", "paprsek:1", "paprsek:2", "paprsek:3", "uhel:0", "uhel:1"], vzorec: "vrcholové úhly jsou stejně velké", dosazeni: "α leží naproti úhlu 47°30′", reseni: "α = 47°30′", vysledek: "47°30′", vysledekNa: ["uhel:1"] },
  UHL_L1_05: { svit: ["paprsek:0", "paprsek:1", "paprsek:2", "paprsek:3", "uhel:0", "uhel:1"], vzorec: "vrcholové úhly jsou stejně velké", dosazeni: "α leží naproti úhlu 75°", reseni: "α = 75°", vysledek: "75°", vysledekNa: ["uhel:1"] },
  PAP_3: {
    svit: ["paprsek:0", "paprsek:1", "uhel:0", "uhel:1", "uhel:2"],
    pomocne: [{ prvek: "oblouk", mezi: [0, 1], pres: 2, r: 80, od: 2, popis: "180°" }],
    vzorec: "90° + 34°30′ + α = 180°", dosazeni: "α = 89°60′ − 34°30′", reseni: "α = 55°30′", vysledek: "55°30′", vysledekNa: ["uhel:2"],
  },
  UHL_L3_08: {
    svit: ["paprsek:0", "paprsek:2", "uhel:0", "uhel:1"],
    pomocne: [{ prvek: "oblouk", mezi: [0, 2], pres: 4, r: 50, od: 2, popis: "90°" }],
    vzorec: "α + 36°30′ = 90°", dosazeni: "α = 89°60′ − 36°30′", reseni: "α = 53°30′", vysledek: "53°30′", vysledekNa: ["uhel:1"],
  },
  // trojúhelníky se zvláštním postupem
  UHL_L1_03: { svit: ["alfa", "beta", "gama"], vzorec: "3 stejné úhly: 3 · α = 180°", dosazeni: "α = 180° : 3", reseni: "α = 60°", vysledek: "60°", vysledekNa: ["alfa", "beta", "gama"] },
  UHL_L2_01: {
    svit: ["alfa", "beta"], pomocne: [{ prvek: "vnejsi:C", od: 1, popis: "120°" }],
    vzorec: "vnější úhel u C = α + β", dosazeni: "120° = 55° + β → β = 120° − 55°", reseni: "β = 65°", vysledek: "65°", vysledekNa: ["beta"],
  },
  UHL_L2_02: {
    svit: ["gama", "alfa", "beta"], pomocne: [{ prvek: "vnejsi:B", od: 3, popis: "?" }],
    vzorec: "úhel při základně = (180° − 40°) : 2", dosazeni: "= 70°; vnější úhel = 180° − 70°", reseni: "vnější úhel = 110°", vysledek: "110°", vysledekNa: ["pomocne:0"],
  },
  UHL_L2_03: {
    svit: ["gama", "alfa", "beta"], pomocne: [{ prvek: "vnejsi:C", od: 1, popis: "100°" }],
    vzorec: "úhel u C = 180° − 100° = 80°", dosazeni: "β = (180° − 80°) : 2", reseni: "β = 50°", vysledek: "50°", vysledekNa: ["beta", "alfa"],
  },
  UHL_L2_08: {
    svit: ["alfa", "beta", "gama"], pismena: { alfa: "2 díly", beta: "3 díly", gama: "4 díly" },
    vzorec: "2 + 3 + 4 = 9 dílů = 180°", dosazeni: "1 díl = 180° : 9 = 20°", reseni: "γ = 4 · 20° = 80°", vysledek: "80°", vysledekNa: ["gama"],
  },
  GEOB1_03: { svit: ["b", "c"], pismena: { b: "b = 5 cm", c: "c = 12 cm" }, vzorec: "S = b · c : 2", dosazeni: "S = 5 · 12 : 2", reseni: "S = 30 cm²", vysledek: "S = 30 cm²", vysledekNa: ["stred"] },
  GEOB2_05: { svit: ["b", "c", "a"], pismena: { b: "b = 6 m", c: "c = 8 m", a: "a = ?" }, vzorec: "a² = b² + c²", dosazeni: "a² = 6² + 8² = 36 + 64 = 100", reseni: "a = √100 = 10 m", vysledek: "a = 10 m", vysledekNa: ["a"] },
  GEOB2_06: { svit: ["a", "c", "b"], pismena: { a: "a = 13 m", c: "c = 5 m", b: "b = ?" }, vzorec: "b² = a² − c²", dosazeni: "b² = 13² − 5² = 169 − 25 = 144", reseni: "b = √144 = 12 m", vysledek: "b = 12 m", vysledekNa: ["b"] },
  GEOB2_07: {
    svit: ["a", "b", "c"], pismena: { c: "c = 12 cm" },
    pomocne: [{ prvek: "vyska:C", od: 2, popis: { 2: "v", 3: "v = 8 cm" } }],
    vzorec: "v² = 10² − 6² = 64 → v = 8 cm", dosazeni: "S = c · v : 2 = 12 · 8 : 2", reseni: "S = 48 cm²", vysledek: "S = 48 cm²", vysledekNa: ["stred"],
  },
  // rovnoběžník s vnějším úhlem
  UHL_L3_01: { svit: ["prodlouzeni", "vnejsiA", "A", "D"], vzorec: "α + 4α = 180° → α = 36°", dosazeni: "δ = 180° − α = 180° − 36°", reseni: "δ = 144°", vysledek: "144°", vysledekNa: ["D"] },
  UHL_L3_02: { svit: ["prodlouzeni", "vnejsiA", "A", "D"], vzorec: "α + 5α = 180° → α = 30°", dosazeni: "δ = 180° − α = 180° − 30°", reseni: "δ = 150°", vysledek: "150°", vysledekNa: ["D"] },
  // slovní úlohy s obrázkem: vzorec, pak co se s ním dělá dál
  GEOB2_01: { svit: ["plocha", "r"], vzorec: "S = π · r²; cena = S · 20 Kč", dosazeni: "S = 3,14 · 10² = 314 m²; 314 · 20", reseni: "cena = 6 280 Kč", vysledek: "6 280 Kč", vysledekNa: ["stred"] },
  GEOB2_02: { svit: ["predni", "bocni", "a"], pismena: { a: "a = 3 m" }, vzorec: "bez víka 5 stěn: S = 5 · a²", dosazeni: "S = 5 · 3² = 5 · 9", reseni: "S = 45 m²", vysledek: "S = 45 m²", vysledekNa: ["stred"] },
  GEOB2_03: { svit: ["a", "b", "c"], pismena: { a: "a = 5 cm", b: "b = 3 cm", c: "c = 2 cm" }, vzorec: "S = 2 · (a·b + b·c + a·c)", dosazeni: "S = 2 · (15 + 6 + 10) = 62; + 10 %", reseni: "62 + 6,2 = 68,2 cm²", vysledek: "68,2 cm²", vysledekNa: ["stred"] },
  GEOB2_04: { svit: ["podstava", "r", "v"], vzorec: "S = 2 · π · r² + 2 · π · r · v", dosazeni: "S = 2 · 3,14 · 4 + 2 · 3,14 · 2 · 5", reseni: "S = 25,12 + 62,8 = 87,92 cm²", vysledek: "87,92 cm²", vysledekNa: ["stred"] },
  GEOB2_08: { svit: ["a", "c", "v"], pismena: { a: "a = 18 m", c: "c = 12 m", v: "v = 8 m" }, vzorec: "S = (a + c) : 2 · v", dosazeni: "S = 15 · 8 = 120 m²; pytle 120 : 25", reseni: "4,8 → koupit 5 pytlů", vysledek: "5 pytlů", vysledekNa: ["stred"] },
  GEOB2_09: {
    svit: ["obvod"], pismena: { sirka: "a = 15 m", vyska: "b = 10 m" },
    pomocne: [{ prvek: "brana", od: 1, popis: "brána 3 m" }],
    vzorec: "o = 2 · (a + b), bez brány", dosazeni: "o = 2 · (15 + 10) = 50; 50 − 3", reseni: "pletivo = 47 m", vysledek: "47 m", vysledekNa: ["stred"],
  },
  GEOB2_10: { svit: ["a", "b", "c"], pismena: { a: "a = 50 cm", b: "b = 40 cm", c: "c = 30 cm" }, vzorec: "V = a · b · c, napustit 80 %", dosazeni: "V = 60 000 cm³ = 60 l; 60 · 0,8", reseni: "V = 48 l", vysledek: "48 l", vysledekNa: ["stred"] },
};

function zapis(e) {
  if (ZVLASTNI[e.id]) return ZVLASTNI[e.id];
  const d = e.image.diagram;
  switch (d.typ) {
    case "uhel_pricka": return uhelPricka(e);
    case "trojuhelnik": return trojuhelnikSoucet(e);
    case "obdelnik": return obdelnik(e);
    case "lichobeznik": return lichobeznik(e);
    case "kruh": return kruh(e);
    case "mnohouhelnik": return mnohouhelnik(e);
    case "teleso": return teleso(e);
    default: return null;
  }
}

// ── Kontroly ─────────────────────────────────────────────────────────────────

const cisla = (s) => (String(s).match(/\d{1,3}(?: \d{3})+|\d+(?:,\d+)?/g) ?? []).map((x) => x.replace(/ /g, ""));
const chyby = [];
const vystup = {};
for (const e of ulohy) {
  const z = zapis(e);
  if (!z) { chyby.push(`${e.id}: chybí zápis kreslení (${e.image.diagram.typ})`); continue; }
  const k = kostra(e.image.diagram);
  const existuje = (jm) => jm in k.cary || jm in k.uhly || jm in k.plochy || jm in k.popisky;
  for (const jm of z.svit) if (!existuje(jm)) chyby.push(`${e.id}: část obrázku „${jm}“ neexistuje`);
  for (const jm of Object.keys(z.pismena ?? {})) if (!k.popisky[jm]) chyby.push(`${e.id}: popisek „${jm}“ neexistuje`);
  (z.pomocne ?? []).forEach((p) => { if (!k.pomocna(p)) chyby.push(`${e.id}: pomocná čára „${p.prvek}“ neexistuje`); });
  for (const kde of z.vysledekNa) {
    if (kde === "stred") continue;
    if (kde.startsWith("pomocne:")) { if (!z.pomocne?.[Number(kde.slice(8))]) chyby.push(`${e.id}: výsledek na neexistující pomocnou čáru`); continue; }
    if (!k.popisky[kde]) chyby.push(`${e.id}: výsledek na neexistující popisek „${kde}“`);
  }
  // výsledek: první číslo odpovědi musí být v řešení i v krátkém výsledku a nesmí být ve stupních 1–3
  const hlavni = cisla(e.odpoved)[0];
  const vZadani = new Set([...cisla(e.zadani), ...(JSON.stringify(e.image.diagram).match(/\d+(?:\.\d+)?/g) ?? []).map((x) => x.replace(".", ","))]);
  if (!cisla(z.reseni).includes(hlavni) || !cisla(z.vysledek).includes(hlavni)) chyby.push(`${e.id}: řešení „${z.reseni}“ neobsahuje výsledek ${e.odpoved}`);
  if (!vZadani.has(hlavni)) {
    const pomocnePopisy = (z.pomocne ?? []).flatMap((p) => (typeof p.popis === "object" ? Object.entries(p.popis).filter(([s]) => Number(s) <= 3).map(([, t]) => t) : [p.popis ?? ""]));
    const stupne13 = [z.vzorec, z.dosazeni, ...Object.values(z.pismena ?? {}), ...pomocnePopisy];
    for (const t of stupne13) if (cisla(t).includes(hlavni)) chyby.push(`${e.id}: „${t}“ prozradí výsledek ${e.odpoved} před 4. stupněm`);
  }
  for (const t of [z.vzorec, z.dosazeni, z.reseni]) if (t.length > 42) chyby.push(`${e.id}: pruh „${t}“ je moc dlouhý (${t.length} znaků)`);
  vystup[e.id] = z;
}
for (const id of Object.keys(ZVLASTNI)) if (!podleId[id]) chyby.push(`${id}: zvláštní zápis pro úlohu, která nemá parametrický obrázek`);

if (chyby.length) { console.error(chyby.join("\n")); process.exit(1); }
console.log(`Kreslení: ${Object.keys(vystup).length} úloh (${ulohy.length} s parametrickým obrázkem), kontroly prošly.`);
if (!process.argv.includes("--kontrola")) {
  fs.writeFileSync("src/data/napovedy/kresleni.json", JSON.stringify(vystup, null, 1) + "\n");
  console.log("Zapsáno src/data/napovedy/kresleni.json");
}
