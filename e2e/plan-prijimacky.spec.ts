import { test, expect } from "@playwright/test";
import { BODY_TEMAT } from "../src/lib/odhad-vypocet";
import { TERMIN, dalsiKrok, normalizujPlan, odkazKroku, sestavPlan, zapisTestu, zapisTydne, planJesteBezi, type TemaBodu, type UlozenyPlan } from "../src/lib/plan-prijimacky";
import type { Trida } from "../src/types";

// Plán do přijímaček (jen s Pasem, schváleno 31. 12. 2026): výpočet cesty po týdnech.
const umi = (trida: Trida, podil: Record<string, number>, jinak = 0.5): TemaBodu[] => Object.entries(BODY_TEMAT[trida]).map(([tema, max]) => ({ tema, max, body: max * (podil[tema] ?? jinak) }));
const sada = (datum: string, k: string, n = 5) => ({ datum, temata: [{ k, n, ok: n }] });
const temataPlanu = (p: ReturnType<typeof sestavPlan>) => p.tydny.map((t) => t.tema ?? t.druh);

for (const trida of [5, 9] as const) {
  test(`${trida}. třída od 4. 1.: 14 týdnů, každé téma aspoň jednou, závěr testy a lehké opakování`, () => {
    const p = sestavPlan({ trida, ulozeny: null, temata: umi(trida, {}), radky: [], dnes: "2027-01-04" });
    expect(p.tydny).toHaveLength(14);
    expect(p.tydny.map((t) => t.druh).slice(-3)).toEqual(["cely", "cely", "lehky"]);
    expect(p.tydny.at(-1)!.do < TERMIN[trida]).toBe(true);
    for (const k of Object.keys(BODY_TEMAT[trida])) expect(temataPlanu(p), k).toContain(k);
    // Dvakrát za sebou stejné téma nikdy, opakování je vždy z dřívějška
    p.tydny.forEach((t, i) => {
      if (i && t.tema) expect(t.tema).not.toBe(p.tydny[i - 1].tema);
      const o = t.kroky.find((k) => k.typ === "opakovani");
      if (t.druh === "tema" && o) { expect(o.tema).not.toBe(t.tema); expect(p.tydny.slice(0, i).map((x) => x.tema)).toContain(o.tema); }
      if (t.druh === "tema") expect(t.kroky).toHaveLength(4);
    });
    expect(p.tydny.filter((t) => t.kroky.some((k) => k.typ === "kratky"))).toHaveLength(2);
  });
}

test("první je téma, kde chybí nejvíc bodů", () => {
  expect(temataPlanu(sestavPlan({ trida: 9, ulozeny: null, temata: umi(9, { rovnice: 0, slovni_ulohy: 0.9, geometrie: 0.8 }), radky: [], dnes: "2027-01-04" }))[0]).toBe("rovnice");
});

test("koupě kdykoli: plán má smysl i na poslední chvíli a po termínu končí", () => {
  const plan = (dnes: string, trida: Trida = 9) => sestavPlan({ trida, ulozeny: null, temata: umi(trida, {}), radky: [], dnes });
  expect(plan("2027-03-15").tydny.map((t) => t.druh)).toEqual(["tema", "tema", "cely", "lehky"]);
  expect(plan("2027-03-29").tydny.map((t) => t.druh)).toEqual(["tema", "lehky"]);
  expect(plan("2027-04-05").tydny.map((t) => t.druh)).toEqual(["tema"]);
  for (const x of [plan("2027-04-12"), plan("2027-04-12", 5), plan("2027-04-20")]) { expect(x.ted).toBe(-1); expect(zapisTydne(x, null, "2027-04-12")).toBeNull(); }
  // Koupě v sobotu: do neděle zbývají dva dny, takže dva tréninky, ne čtyři
  expect(plan("2027-01-09").tydny[0].kroky).toHaveLength(2);
  expect(plan("2027-01-09").tydny[1].kroky).toHaveLength(4);
});

test("splněné tréninky se počítají po sadách, krátká sada od tří příkladů", () => {
  const ulozeny: UlozenyPlan = { g: 9, n: 4, z: "2027-01-04", w: { "2027-01-04": "geometrie", "2027-01-11": "rovnice+geometrie" }, h: [] };
  const radky = [sada("2027-01-11", "rovnice"), sada("2027-01-12", "rovnice", 2), sada("2027-01-13", "rovnice", 4), sada("2027-01-13", "geometrie"), sada("2027-01-10", "rovnice", 50)];
  const t = sestavPlan({ trida: 9, ulozeny, temata: umi(9, {}), radky, dnes: "2027-01-13" }).tydny[1];
  expect(t.kroky.map((k) => [k.typ, k.tema, k.hotovo])).toEqual([["trenink", "rovnice", true], ["trenink", "rovnice", true], ["trenink", "rovnice", false], ["opakovani", "geometrie", true]]);
  expect(odkazKroku(dalsiKrok(t)!)).toBe("/trenink?tema=rovnice");
});

test("vynechaný týden: téma se vrátí, důležitá témata se stihnou; začaté týdny se nemění", () => {
  const ulozeny: UlozenyPlan = { g: 9, n: 4, z: "2027-01-04", w: { "2027-01-04": "slovni_ulohy" }, h: [] };
  const bez = sestavPlan({ trida: 9, ulozeny, temata: umi(9, { slovni_ulohy: 0.1 }), radky: [], dnes: "2027-01-11" });
  expect(bez.tydny[0].stav).toBe("volny");
  expect(bez.tydny[1].tema).toBe("slovni_ulohy");
  const s = sestavPlan({ trida: 9, ulozeny, temata: umi(9, { slovni_ulohy: 0.1 }), radky: [1, 2, 3, 4].map((d) => sada(`2027-01-0${3 + d}`, "slovni_ulohy")), dnes: "2027-01-11" });
  expect(s.tydny[0].stav).toBe("hotovy");
  expect(s.tydny[1].tema).not.toBe("slovni_ulohy");
  // Pět týdnů bez appky: zbytek plánu dál obsahuje závěr
  const dlouho = sestavPlan({ trida: 9, ulozeny, temata: umi(9, {}), radky: [], dnes: "2027-02-15" });
  expect(dlouho.tydny.slice(1, 6).every((t) => t.stav === "volny" && !t.kroky.length)).toBe(true);
  expect(dlouho.tydny.at(-1)!.druh).toBe("lehky");
});

test("nový test změní budoucí týdny, ale ne tento", () => {
  const p1 = sestavPlan({ trida: 9, ulozeny: null, temata: umi(9, {}), radky: [], dnes: "2027-01-04" });
  const ulozeny = zapisTydne(p1, null, "2027-01-04")!;
  const p2 = sestavPlan({ trida: 9, ulozeny, temata: umi(9, { uhly: 0 }, 0.9), radky: [], dnes: "2027-01-06" });
  expect(p2.tydny[0].tema).toBe(p1.tydny[0].tema);
  expect(p2.tydny[1].tema).toBe("uhly");
  expect(zapisTydne(p2, ulozeny, "2027-01-06")).toBeNull();
});

test("testy: krátký i celý se splní záznamem u týdne", () => {
  const w = { "2027-01-25": "rovnice+zlomky", "2027-03-22": "cely+uhly+rovnice" };
  const plan = (h: string[], dnes: string) => { const p = sestavPlan({ trida: 9, ulozeny: { g: 9, n: 4, z: "2027-01-04", w, h }, temata: umi(9, {}), radky: [], dnes }); return p.tydny[p.ted]; };
  expect(plan([], "2027-01-26").kroky.find((k) => k.typ === "kratky")!.hotovo).toBe(false);
  expect(plan(["2027-01-25"], "2027-01-26").kroky.find((k) => k.typ === "kratky")!.hotovo).toBe(true);
  expect(plan(["2027-03-22"], "2027-03-23").kroky.map((k) => k.hotovo)).toEqual([true, false, false]);
});

test("uložený plán z účtu se očistí a plán druhé třídy se nepoužije", () => {
  const ok = { g: 9, n: 5, z: "2027-01-04", w: { "2027-01-04": "uhly", "2027-01-05": "uhly", "2027-01-11": "<b>", "2027-01-18": "p5_slovni" }, h: ["2027-01-25", 3] };
  expect(normalizujPlan(ok, 9)).toEqual({ g: 9, n: 5, z: "2027-01-04", w: { "2027-01-04": "uhly" }, h: ["2027-01-25"] });
  expect(normalizujPlan({ ...ok, n: 9 }, 9)!.n).toBe(4);
  for (const x of [null, "x", { ...ok, z: "" }]) expect(normalizujPlan(x, 9)).toBeNull();
  expect(normalizujPlan(ok, 5)).toBeNull();
});

test("celá zima týden po týdnu: uložená data zůstanou malá a plán dojde do konce", () => {
  let u: UlozenyPlan | null = null; const radky: { datum: string; temata: unknown }[] = [];
  for (let i = 0; i < 14; i++) {
    const dnes = new Date(Date.UTC(2027, 0, 4 + 7 * i)).toISOString().slice(0, 10);
    const p = sestavPlan({ trida: 9, ulozeny: u, temata: umi(9, {}), radky, dnes });
    expect(p.ted).toBe(i);
    u = zapisTydne(p, u, dnes) ?? u;
    for (const k of p.tydny[i].kroky) if (k.tema) radky.push(sada(dnes, k.tema)); else u = { ...u!, h: [...u!.h, p.tydny[i].od] };
  }
  const konec = sestavPlan({ trida: 9, ulozeny: u, temata: umi(9, {}), radky, dnes: "2027-04-11" });
  expect(konec.tydny.filter((t) => t.od < "2027-04-05").every((t) => t.stav === "hotovy")).toBe(true);
  expect(new Set(konec.tydny.flatMap((t) => t.tema ?? [])).size).toBe(8);
  expect(JSON.stringify(u).length).toBeLessThan(750);
});

test("dokončený test se zapíše jen k týdnu, kam patří, a jen jednou", () => {
  const u: UlozenyPlan = { g: 9, n: 4, z: "2027-01-04", w: { "2027-01-25": "rovnice+zlomky", "2027-03-22": "cely+uhly" }, h: [] };
  expect(zapisTestu(u, "kratky", "2027-01-27")!.h).toEqual(["2027-01-25"]);
  expect(zapisTestu(u, "kratky", "2027-03-24")).toBeNull();
  expect(zapisTestu(u, "cely", "2027-03-24")!.h).toEqual(["2027-03-22"]);
  expect(zapisTestu({ ...u, h: ["2027-01-25"] }, "cely", "2027-01-27")).toBeNull();
  expect(zapisTestu(null, "cely", "2027-01-27")).toBeNull();
  expect(zapisTestu(u, "cely", "2027-02-03")).toBeNull();
});

test("nabídka plánu zmizí, když už do přijímaček nezbývá celý týden", () => {
  expect(planJesteBezi(9, "2027-04-11")).toBe(true);
  expect(planJesteBezi(9, "2027-04-12")).toBe(false);
  expect(planJesteBezi(5, "2027-04-13")).toBe(false);
});
