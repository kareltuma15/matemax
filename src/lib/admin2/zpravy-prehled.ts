/**
 * Zprávy ve stylu Wixu (mockup schválen 8. 12. 2026): dlaždice posledních 30 dní proti předchozím 30, zprávy po dnech podle
 * kanálu a příjemce. Testovací zprávy se nepočítají. „Trénovali do 48 h“ = různí žáci s tréninkem v den zprávy nebo v dalších
 * dvou dnech (stejné pravidlo jako dopad šablon). Čistá logika bez databáze, testuje e2e/admin-zpravy-plan.spec.ts.
 */
import { denZ, posunDen, type DnyAktivity } from "./metriky";
import { kroky, type StavRadek, type Zprava } from "./zpravy";

export interface DlazdiceZprav { id: string; nazev: string; hodnota: number; predchozi: number | null; rada: number[]; format?: "procenta"; mensiJeLepsi?: boolean; info: string }
export interface DenZprav { d: string; zakum: number; rodicum: number; push: number }

const pct = (n: number, z: number) => (z ? Math.round((n / z) * 100) : 0);

function cisla(zz: Zprava[], stavy: Map<string, StavRadek[]>, dny: DnyAktivity) {
  let odeslano = 0, doruceno = 0, kliknuto = 0, odpovedi = 0, problemy = 0;
  const prijemci = new Set<string>(), trenovali = new Set<string>();
  for (const z of zz) {
    const k = kroky(z, stavy.get(z.id) ?? []);
    if (k.odeslano) odeslano++;
    if (k.doruceno) doruceno++;
    if (k.kliknuto) kliknuto++;
    if (k.odpoved) odpovedi++;
    if (k.problem) problemy++;
    if (z.user_id && k.odeslano) {
      prijemci.add(z.user_id);
      const d0 = denZ(z.odeslano_at), s = dny.get(z.user_id);
      if (s && [0, 1, 2].some((i) => s.has(posunDen(d0, i)))) trenovali.add(z.user_id);
    }
  }
  return { odeslano, doruceno: pct(doruceno, odeslano), kliknuto: pct(kliknuto, doruceno), odpovedi, problemy, trenovali: pct(trenovali.size, prijemci.size), prijemcu: prijemci.size, zakuTrenovalo: trenovali.size };
}

export function prehledZprav(zpravy: Zprava[], stavy: Map<string, StavRadek[]>, dny: DnyAktivity, dnes: string, dni = 30): { dlazdice: DlazdiceZprav[]; poDnech: DenZprav[] } {
  const od = posunDen(dnes, -(dni - 1)), predDo = posunDen(od, -1), predOd = posunDen(predDo, -(dni - 1));
  const ostre = zpravy.filter((z) => !z.testovaci);
  const ted = ostre.filter((z) => denZ(z.odeslano_at) >= od);
  const pred = ostre.filter((z) => { const d = denZ(z.odeslano_at); return d >= predOd && d <= predDo; });
  const a = cisla(ted, stavy, dny), b = pred.length ? cisla(pred, stavy, dny) : null;

  const poDnech: DenZprav[] = Array.from({ length: dni }, (_, i) => ({ d: posunDen(od, i), zakum: 0, rodicum: 0, push: 0 }));
  for (const z of ted) {
    const i = Math.round((Date.parse(`${denZ(z.odeslano_at)}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000);
    const x = poDnech[i]; if (!x) continue;
    if (z.kanal === "push") x.push++; else if (z.prijemce_typ === "rodic") x.rodicum++; else x.zakum++;
  }

  const dlazdice: DlazdiceZprav[] = [
    { id: "odeslano", nazev: "Odesláno", hodnota: a.odeslano, predchozi: b?.odeslano ?? null, rada: poDnech.map((x) => x.zakum + x.rodicum + x.push), info: "E-maily, push a vzkazy za období bez testovacích zpráv." },
    { id: "doruceno", nazev: "Doručeno", hodnota: a.doruceno, predchozi: b ? b.doruceno : null, rada: [], format: "procenta", info: "Podíl odeslaných zpráv, které došly (u push zobrazené)." },
    { id: "kliknuto", nazev: "Kliknuto", hodnota: a.kliknuto, predchozi: b ? b.kliknuto : null, rada: [], format: "procenta", info: "Podíl doručených zpráv, ve kterých někdo klikl na odkaz. Otevření jsou nespolehlivá, proto je nepočítáme." },
    { id: "trenovali", nazev: "Trénovali do 48 h", hodnota: a.trenovali, predchozi: b ? b.trenovali : null, rada: [], format: "procenta", info: `Z ${a.prijemcu} žáků, kterým přišla zpráva, kolik trénovalo v den zprávy nebo ve dvou dalších dnech (${a.zakuTrenovalo}). U reportu rodičům se počítá dítě.` },
    { id: "odpovedi", nazev: "Odpovědi", hodnota: a.odpovedi, predchozi: b?.odpovedi ?? null, rada: [], info: "Kolikrát někdo na zprávu odpověděl (odpověď je ve Schránce)." },
    { id: "problemy", nazev: "Problémy", hodnota: a.problemy, predchozi: b?.problemy ?? null, rada: [], mensiJeLepsi: true, info: "Vrácené e-maily, spam, potlačené a neodeslané zprávy." },
  ];
  return { dlazdice, poDnech };
}
