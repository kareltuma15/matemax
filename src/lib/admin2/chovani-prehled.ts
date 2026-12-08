/**
 * Dlaždice Chování ve stylu Wixu (mockup schválen 8. 12. 2026): jak se lidé chovají teď proti minulému období stejné délky.
 * U „Dnes“ i u delších období se minulé období bere jen do stejné chvíle (včera do stejné hodiny), ať srovnání nelže.
 * Stejný základ jako zbytek Chování: lidé (přihlášený žák nebo denní otisk návštěvníka), návštěva = mezera pod 30 min.
 * Čistá logika bez databáze, testuje e2e/admin-chovani-prehled.spec.ts.
 */
import { pragueDateStr } from "@/lib/date";
import { cesta, formular, navstevy, osoba, scroll, type Udalost } from "./navstevy";
import { posunDen } from "./metriky";

export interface DlazdiceChovani { id: string; nazev: string; hodnota: number; predchozi: number | null; rada: number[]; format?: "procenta" | "desetiny"; mensiJeLepsi?: boolean; info: string }

const den = (iso: string) => pragueDateStr(new Date(iso));
const hodina = (iso: string) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Prague" }).format(new Date(iso)));
const pct = (n: number, z: number) => (z ? Math.round((n / z) * 100) : 0);

function cisla(ud: Udalost[]) {
  const nav = navstevy(ud);
  const zobrazeni = ud.filter((u) => u.event_name === "page_viewed").length;
  const sc = scroll(ud, "/");
  const reg = formular(ud, "/registrace");
  const rage = new Set(ud.filter((u) => u.event_name === "rage_clicked").map(osoba).filter(Boolean)).size;
  // Rychlý odchod z úvodu: poslední odchod z „/“ do 10 s (lidé, kteří úvod opustili)
  const odchodUvod = new Map<string, number>();
  for (const u of ud) if (u.event_name === "page_left" && cesta(u) === "/") { const o = osoba(u); const sek = Number(u.p.sekund); if (o && Number.isFinite(sek)) odchodUvod.set(o, Math.max(odchodUvod.get(o) ?? 0, sek)); }
  const rychle = [...odchodUvod.values()].filter((s) => s <= 10).length;
  return {
    navstev: nav.length,
    stranek: nav.length ? Math.round((zobrazeni / nav.length) * 10) / 10 : 0,
    dojdou: pct(sc.prahy[1].lide, sc.lide), dojdouZaklad: sc.lide,
    rychlyOdchod: pct(rychle, odchodUvod.size), odchodZaklad: odchodUvod.size,
    registrace: pct(reg.odeslali, reg.otevreli), registraceZaklad: reg.otevreli,
    rage,
    chyby: pct(nav.filter((n) => n.chyba).length, nav.length),
  };
}

/**
 * @param ud události od začátku minulého období
 * @param dni délka období (1 = dnes po hodinách)
 * @param ted aktuální čas (kvůli srovnání do stejné chvíle)
 */
export function dlazdiceChovani(ud: Udalost[], dni: number, dnes: string, ted = Date.now()): { dlazdice: DlazdiceChovani[]; udTed: Udalost[] } {
  const od = posunDen(dnes, -(dni - 1)), predDo = posunDen(od, -1), predOd = posunDen(predDo, -(dni - 1));
  const posun = dni * 86_400_000;
  const udTed = ud.filter((u) => den(u.created_at) >= od);
  const udPred = ud.filter((u) => { const d = den(u.created_at); return d >= predOd && d <= predDo && Date.parse(u.created_at) <= ted - posun; });
  const a = cisla(udTed), b = cisla(udPred);

  // Návštěvy po dnech (u Dnes po hodinách) podle začátku návštěvy
  const kosu = dni === 1 ? 24 : dni;
  const rada = new Array(kosu).fill(0);
  for (const n of navstevy(udTed)) {
    const i = dni === 1 ? hodina(n.zacatek) : Math.round((Date.parse(`${den(n.zacatek)}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000);
    if (i >= 0 && i < kosu) rada[i]++;
  }

  const dlazdice: DlazdiceChovani[] = [
    { id: "navstevy", nazev: "Návštěvy", hodnota: a.navstev, predchozi: b.navstev, rada, info: "Návštěva = souvislý pobyt jednoho člověka, mezera nad 30 minut začíná novou. Přihlášení žáci i návštěvníci bez účtu." },
    { id: "stranek", nazev: "Stránek na návštěvu", hodnota: a.stranek, predchozi: b.stranek, rada: [], format: "desetiny", info: "Průměrný počet zobrazených stránek během jedné návštěvy." },
    { id: "dojdou", nazev: "Dojdou do půlky úvodu", hodnota: a.dojdou, predchozi: b.dojdouZaklad ? b.dojdou : null, rada: [], format: "procenta", info: `Z lidí, kteří odešli z úvodní stránky, kolik jich doscrollovalo aspoň do poloviny. Za období ${a.dojdouZaklad} lidí.` },
    { id: "rychly", nazev: "Odešli z úvodu do 10 s", hodnota: a.rychlyOdchod, predchozi: b.odchodZaklad ? b.rychlyOdchod : null, rada: [], format: "procenta", mensiJeLepsi: true, info: `Z lidí, kteří úvodní stránku opustili, kolik na ní bylo nejvýš 10 sekund. Za období ${a.odchodZaklad} lidí.` },
    { id: "registrace", nazev: "Odeslali registraci", hodnota: a.registrace, predchozi: b.registraceZaklad ? b.registrace : null, rada: [], format: "procenta", info: `Z lidí, kteří otevřeli registraci, kolik ji odeslalo (i přes Google). Za období registraci otevřelo ${a.registraceZaklad} lidí.` },
    { id: "rage", nazev: "Rychlé opakované kliky", hodnota: a.rage, predchozi: b.rage, rada: [], mensiJeLepsi: true, info: "Kolik lidí klepnulo 3× do 1 s na stejné místo. Často to znamená, že něco nereaguje." },
    { id: "chyby", nazev: "Návštěvy s chybou", hodnota: a.chyby, predchozi: b.chyby, rada: [], format: "procenta", mensiJeLepsi: true, info: "Podíl návštěv s chybou formuláře nebo rychlými opakovanými kliky." },
  ];
  return { dlazdice, udTed };
}
