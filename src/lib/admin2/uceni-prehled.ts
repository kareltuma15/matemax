/**
 * Přehled Učení ve stylu Wixu (mockup schválen 8. 12. 2026, „stejně se pak předělá Učení…“): dlaždice s posunem proti
 * minulému období, odpovědi po dnech proti minulému období, úspěšnost napoprvé po dnech, úrovně a tabulka témat k řazení.
 * Vše z logu odpovědí (od 26. 11. 2026), stejná pravidla jako zbytek Učení: úspěšnost = první pokus, přeskočení = neúspěch.
 * Čistá logika bez databáze, testuje e2e/admin-uceni-prehled.spec.ts.
 */
import { prvniPokusy, statTemat, statUloh, type Odpoved, type Priznak } from "./uceni";
import { statTreninku } from "./trenink";
import { denZ, posunDen } from "./metriky";

export interface DlazdiceUceni { id: string; nazev: string; hodnota: number; predchozi: number | null; rada: number[]; format?: "procenta" | "cas"; mensiJeLepsi?: boolean; neutralni?: boolean; info: string }
export interface DenUceni { d: string; stitek: string; odpovedi: number; odpovediPred: number; zaku: number; spravne: number; spatne: number; preskoceno: number }
export interface RadekTematuPrehled {
  tema: string; nazev: string; trida: 5 | 9; zaku: number; odpovedi: number; prvni: number; uspesnost: number | null;
  /** změna úspěšnosti v bodech proti minulému období (jen když je v obou aspoň 10 prvních pokusů) */
  zmena: number | null; medianMs: number | null; napoveda: number | null; preskoceno: number | null; problemovych: number;
}
export interface UlohaPozornost { uloha_id: string; nazevTematu: string; pokusy: number; uspesnost: number | null; priznaky: Priznak[] }
export interface PrehledUceni {
  dlazdice: DlazdiceUceni[];
  dny: DenUceni[];
  urovne: { uroven: number; prvni: number; uspesnost: number | null }[];
  temata: RadekTematuPrehled[];
  pozornost: UlohaPozornost[];
  maSrovnani: boolean;
}

const pct = (n: number, z: number) => (z ? Math.round((n / z) * 100) : null);
const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
const uspech = (r: Odpoved) => !r.preskoceno && (r.spravne_napoprve ?? r.spravne) === true;
const MIN_PRO_ZMENU = 10;

/** Čísla jednoho období. */
function souhrn(odp: Odpoved[]) {
  const prvni = prvniPokusy(odp);
  const t = statTreninku(odp);
  const casy = odp.filter((r) => r.cas_ms !== null && !r.preskoceno && r.cas_ms >= 1500).map((r) => r.cas_ms!);
  return {
    odpovedi: odp.length,
    zaku: new Set(odp.map((r) => r.user_id).filter(Boolean)).size,
    napoprve: pct(prvni.filter(uspech).length, prvni.length),
    prvni: prvni.length,
    dokonceno: pct(t.dokoncenych, t.sad),
    sad: t.sad,
    napoveda: pct(odp.filter((r) => r.napoveda || (r.napoveda_uroven ?? 0) > 0).length, odp.length),
    preskoceno: pct(odp.filter((r) => r.preskoceno).length, odp.length),
    medianMs: median(casy),
  };
}

/**
 * @param odp odpovědi od začátku minulého období (předOd) do dneška; ty starší se ignorují
 * @param predOd začátek minulého období, nebo null (období „Od začátku“ nemá s čím srovnat)
 */
export function prehledUceni(odp: Odpoved[], od: string, doo: string, predOd: string | null): PrehledUceni {
  const predDo = posunDen(od, -1);
  const ted = odp.filter((r) => { const d = denZ(r.created_at); return d >= od && d <= doo; });
  const pred = predOd ? odp.filter((r) => { const d = denZ(r.created_at); return d >= predOd && d <= predDo; }) : [];
  const a = souhrn(ted), b = predOd ? souhrn(pred) : null;

  // Řada po dnech (pro dlaždice i grafy)
  const pocetDni = Math.round((Date.parse(`${doo}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000) + 1;
  const dny: DenUceni[] = Array.from({ length: pocetDni }, (_, i) => {
    const d = posunDen(od, i);
    return { d, stitek: new Date(`${d}T12:00:00`).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" }), odpovedi: 0, odpovediPred: 0, zaku: 0, spravne: 0, spatne: 0, preskoceno: 0 };
  });
  const index = (d: string) => Math.round((Date.parse(`${d}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000);
  const zaciDne = dny.map(() => new Set<string>());
  for (const r of ted) { const i = index(denZ(r.created_at)); dny[i].odpovedi++; if (r.user_id) zaciDne[i].add(r.user_id); }
  zaciDne.forEach((s, i) => { dny[i].zaku = s.size; });
  for (const r of prvniPokusy(ted)) {
    const x = dny[index(denZ(r.created_at))];
    if (r.preskoceno) x.preskoceno++; else if (uspech(r)) x.spravne++; else x.spatne++;
  }
  if (predOd) for (const r of pred) { const i = Math.round((Date.parse(`${denZ(r.created_at)}T12:00:00Z`) - Date.parse(`${predOd}T12:00:00Z`)) / 86_400_000); if (dny[i]) dny[i].odpovediPred++; }

  const radaPct = (f: (x: DenUceni) => [number, number]) => dny.map((x) => { const [k, n] = f(x); return n ? Math.round((k / n) * 100) : 0; });
  const dlazdice: DlazdiceUceni[] = [
    { id: "odpovedi", nazev: "Odpovědí", hodnota: a.odpovedi, predchozi: b?.odpovedi ?? null, rada: dny.map((x) => x.odpovedi), info: "Všechny odpovědi v tréninku, opakování, testech i diagnostice za období." },
    { id: "zaku", nazev: "Trénujících žáků", hodnota: a.zaku, predchozi: b?.zaku ?? null, rada: dny.map((x) => x.zaku), info: "Různí žáci, kteří za období odpověděli aspoň na jednu úlohu." },
    { id: "napoprve", nazev: "Správně napoprvé", hodnota: a.napoprve ?? 0, predchozi: b ? b.napoprve : null, rada: radaPct((x) => [x.spravne, x.spravne + x.spatne + x.preskoceno]), format: "procenta", info: "Podíl správných odpovědí na první pokus u všech, kdo úlohu začali (přeskočení = neúspěch). Opakování se nepočítá." },
    { id: "dokonceno", nazev: "Dokončené sady", hodnota: a.dokonceno ?? 0, predchozi: b ? b.dokonceno : null, rada: [], format: "procenta", info: `Podíl tréninků (5 úloh, do konce roku 2026 jich bylo 7), které žák dodělal do konce. Za období ${a.sad} sad.` },
    { id: "napoveda", nazev: "S nápovědou", hodnota: a.napoveda ?? 0, predchozi: b ? b.napoveda : null, rada: [], format: "procenta", neutralni: true, info: "Podíl odpovědí, u kterých žák otevřel nápovědu nebo postup. Víc nápovědy není chyba, jen ukazuje, kde se zasekávají." },
    { id: "preskoceno", nazev: "Přeskočeno", hodnota: a.preskoceno ?? 0, predchozi: b ? b.preskoceno : null, rada: radaPct((x) => [x.preskoceno, x.spravne + x.spatne + x.preskoceno]), format: "procenta", mensiJeLepsi: true, info: "Podíl odpovědí, kdy žák úlohu přeskočil." },
    { id: "cas", nazev: "Medián času", hodnota: Math.round((a.medianMs ?? 0) / 1000), predchozi: b?.medianMs != null ? Math.round(b.medianMs / 1000) : null, rada: [], format: "cas", neutralni: true, info: "Prostřední doba od zobrazení úlohy po odpověď. Odpovědi pod 1,5 s jsou chyba měření a nepočítají se." },
  ];

  // Úrovně
  const poUrovni = new Map<number, [number, number]>();
  for (const r of prvniPokusy(ted)) { const u = r.uroven ?? 0; const x = poUrovni.get(u) ?? [0, 0]; x[1]++; if (uspech(r)) x[0]++; poUrovni.set(u, x); }
  const urovne = [...poUrovni].filter(([u]) => u > 0).sort((x, y) => x[0] - y[0]).map(([uroven, [k, n]]) => ({ uroven, prvni: n, uspesnost: pct(k, n) }));

  // Témata
  const tedT = statTemat(ted, doo), predT = new Map(statTemat(pred, predDo).map((s) => [s.tema, s]));
  const ulohy = statUloh(ted);
  const temata: RadekTematuPrehled[] = tedT.map((s) => {
    const p = predT.get(s.tema);
    const vT = ted.filter((r) => r.tema === s.tema);
    return {
      tema: s.tema, nazev: s.nazev, trida: s.trida, zaku: s.zaci.length, odpovedi: s.odpovedi, prvni: s.prvni, uspesnost: s.uspesnost,
      zmena: p && p.prvni >= MIN_PRO_ZMENU && s.prvni >= MIN_PRO_ZMENU && s.uspesnost !== null && p.uspesnost !== null ? s.uspesnost - p.uspesnost : null,
      medianMs: s.medianMs,
      napoveda: pct(vT.filter((r) => r.napoveda || (r.napoveda_uroven ?? 0) > 0).length, vT.length),
      preskoceno: pct(vT.filter((r) => r.preskoceno).length, vT.length),
      problemovych: ulohy.filter((u) => u.tema === s.tema && u.priznaky.length > 0).length,
    };
  });
  const pozornost = ulohy.filter((u) => u.priznaky.length).slice(0, 8).map((u) => ({ uloha_id: u.uloha_id, nazevTematu: u.nazevTematu, pokusy: u.pokusy, uspesnost: u.uspesnost, priznaky: u.priznaky }));

  return { dlazdice, dny, urovne, temata, pozornost, maSrovnani: !!predOd };
}
