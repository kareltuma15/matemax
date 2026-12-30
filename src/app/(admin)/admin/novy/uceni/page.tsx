import Link from "next/link";
import { redirect } from "next/navigation";
import { TEMA_LABELS } from "@/types";
import { nazevDovednosti } from "@/lib/dovednosti";
import { UDALOSTI_UCENI, jakSeUci, nactiUdalosti, type Udalost } from "@/lib/admin2/hexik";
import { nazevUlohy } from "@/lib/admin2/uloha-nazev";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { Info, Prazdne } from "@/components/admin2/Prvky";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { zobraz } from "@/lib/admin2/sdileni";
import { isoPred, posunDen } from "@/lib/admin2/metriky";
import { pragueDateStr } from "@/lib/date";
import { CaraSrovnani, Legenda, Mini, Pruhy, SloupceDnu } from "@/components/admin2/Grafy";
import TabulkaRazeni, { type RadekTabulky } from "@/components/admin2/TabulkaRazeni";
import { prehledUceni, type DlazdiceUceni } from "@/lib/admin2/uceni-prehled";
import { malyVzorek } from "@/lib/admin2/mala-cisla";
import { kontrolyUloh, potlaceneUlohy } from "@/lib/admin2/kontroly";
import { podil } from "@/lib/admin2/mala-cisla";
import { statTreninku, statPrizpusobeni, statVysvetleni, type UdalostTreninku } from "@/lib/admin2/trenink";
import { VYSVETLENI } from "@/lib/vysvetleni";
import { ChybiMigraceUceni, MERI_SE_OD, NAZVY_PRIZNAKU, POPISY_PRIZNAKU, mrizka, nactiKarty, nactiOdpovedi, nactiUdalostiTreninku, opakovani, statTemat, statUloh, type Odpoved, type Karta, type Priznak } from "@/lib/admin2/uceni";
import { BarvaPct, ZmenaDlazdice, ZmenaBodu } from "@/components/admin2/Zmena";

/**
 * Učení (fáze B3, UC-01 až UC-06, UC-10): přehled ve stylu Wixu (dlaždice se srovnáním, grafy po dnech, témata v tabulce
 * k řazení – mockup 8. 12. 2026), úlohy s příznaky v tabulce, mřížka žáci × témata, opakování.
 * Úspěšnost = první pokus u všech, kdo úlohu začali. Data z logu odpovědí od 26. 11. 2026.
 */
export const metadata = { title: "Učení · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const TABY = [["prehled", "Přehled"], ["jak", "Jak se učí"], ["ulohy", "Úlohy"], ["trenink", "Trénink"], ["mrizka", "Žáci × témata"], ["opakovani", "Opakování"]] as const;
const NAZEV_UROVNE = ["Začínám", "Lehká", "Střední", "Těžká"];
const ZDROJ_POSUNU: Record<string, string> = { algoritmus: "podle odpovědí", chci_tezsi: "Chci těžší", hodnoceni: "hodnocení Lehké" };
const kdyKratce = (iso: string) => new Date(iso).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const OBDOBI = [["7", "7 dní"], ["30", "30 dní"], ["90", "90 dní"], ["vse", "Od začátku"]] as const;
const casS = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`);
const hodnotaDl = (d: DlazdiceUceni) => (d.format === "cas" ? (d.hodnota ? casS(d.hodnota) : "–") : d.format === "procenta" ? `${d.hodnota} %` : d.hodnota.toLocaleString("cs-CZ"));
const sek = (ms: number | null) => (ms === null ? "–" : ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
const ton = (u: number | null) => (u === null ? "seda" : u >= 75 ? "ok" : u >= 50 ? "pozor" : "spatne");

export default async function Uceni({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  // Hra a krystaly se přesunuly do vlastní sekce Hexík a hra (1. 12. 2026)
  if (sp.tab === "hra") redirect(`/admin/novy/hexik${demo ? "?demo=1" : ""}`);
  const tab = TABY.some(([k]) => k === sp.tab) ? (sp.tab as string) : "prehled"; // dřívější „Témata“ jsou teď v Přehledu
  const obdobi = OBDOBI.some(([k]) => k === sp.dni) ? (sp.dni as string) : "30";
  const trida = sp.trida === "5" ? 5 : sp.trida === "9" ? 9 : null;
  const priznak = typeof sp.priznak === "string" && sp.priznak in NAZVY_PRIZNAKU ? (sp.priznak as Priznak) : null;
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="uceni" titulek="Učení" demo={demo}><ChybaMigrace /></Stranka>;

  let data: { odp: Odpoved[]; karty: Karta[]; udalosti: UdalostTreninku[]; jak: Udalost[] } | null = null;
  try {
    // Přehled srovnává s minulým obdobím, proto načte dvojnásobek dní
    const od = obdobi === "vse" ? undefined : isoPred(Number(obdobi) * (tab === "prehled" ? 2 : 1) + 1);
    const [odp, karty, udalosti, jak] = await Promise.all([
      nactiOdpovedi(z.k, { od }),
      tab === "opakovani" ? nactiKarty(z.k) : Promise.resolve([] as Karta[]),
      tab === "trenink" ? nactiUdalostiTreninku(z.k, od) : Promise.resolve([] as UdalostTreninku[]),
      tab === "jak" ? nactiUdalosti(z.k, UDALOSTI_UCENI, od) : Promise.resolve([] as Udalost[]),
    ]);
    data = { odp, karty, udalosti, jak };
  } catch (e) { if (!(e instanceof ChybiMigraceUceni)) throw e; }

  const pocitane = new Set(z.zaci.map((x) => x.id));
  const odp = (data?.odp ?? []).filter((r) => pocitane.has(r.user_id) && (!trida || (r.trida === 5 ? 5 : 9) === trida));
  const karty = (data?.karty ?? []).filter((c) => pocitane.has(c.user_id));
  const zakMapa = new Map(z.zaci.map((x) => [x.id, x]));
  const jm = (id: string) => { const x = zakMapa.get(id); return x ? zobraz(x, z.k.sdileni, z.ps).jmeno : "?"; };
  const odkaz = (zmeny: Record<string, string | null>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) q.set(k, v);
    for (const [k, v] of Object.entries(zmeny)) { if (v) q.set(k, v); else q.delete(k); }
    return `/admin/novy/uceni${q.toString() ? `?${q}` : ""}`;
  };
  const prazdno = <Prazdne titulek="Zatím žádné odpovědi.">Log odpovědí se sbírá od {new Date(MERI_SE_OD + "T12:00:00").toLocaleDateString("cs-CZ")}. Čísla se objeví, jakmile žáci začnou trénovat. Pro ukázku zapni demo data.</Prazdne>;

  let telo: React.ReactNode;
  if (!data) telo = <Prazdne titulek="Chybí migrace logu odpovědí.">Spusť supabase/migrations/20261126_admin_a1.sql.</Prazdne>;
  else if (tab === "prehled") {
    const dnes = pragueDateStr();
    const n = obdobi === "vse" ? null : Number(obdobi);
    // Před začátkem logu odpovědí nic není: graf začne 26. 11. a srovnání jen když minulé období do měření aspoň zasahuje
    const odDen = n && posunDen(dnes, -(n - 1)) > MERI_SE_OD ? posunDen(dnes, -(n - 1)) : MERI_SE_OD;
    const p = prehledUceni(odp, odDen, dnes, n && odDen !== MERI_SE_OD ? posunDen(odDen, -n) : null);
    const kazdy = p.dny.length <= 10 ? 1 : p.dny.length <= 31 ? 5 : 14;
    const radky: RadekTabulky[] = p.temata.map((t) => ({
      id: t.tema,
      bunky: {
        tema: { v: t.nazev, z: <Link href={odkaz({ tab: "ulohy", tema: t.tema })} className="a2-radek" style={{ gap: 5, flexWrap: "nowrap", color: "var(--a-modra)", fontWeight: 700 }}><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{t.nazev}</span><span className={`a2-tr t${t.trida}`}>{t.trida}.</span></Link> },
        zaku: { v: t.zaku, z: t.zaku },
        odpovedi: { v: t.odpovedi, z: t.odpovedi.toLocaleString("cs-CZ") },
        uspesnost: { v: t.uspesnost, z: <span title={`${t.prvni} prvních pokusů`}><BarvaPct p={t.uspesnost} />{malyVzorek(t.prvni) ? <small className="a2-s" style={{ display: "block" }}>z {t.prvni}</small> : null}</span> },
        zmena: { v: t.zmena, z: <ZmenaBodu b={t.zmena} /> },
        cas: { v: t.medianMs, z: sek(t.medianMs) },
        napoveda: { v: t.napoveda, z: t.napoveda === null ? "–" : `${t.napoveda} %` },
        preskoceno: { v: t.preskoceno, z: t.preskoceno === null ? "–" : `${t.preskoceno} %` },
        problemove: { v: t.problemovych, z: t.problemovych ? <Link href={odkaz({ tab: "ulohy", tema: t.tema })} className="a2-stitek pozor">{t.problemovych}</Link> : <span className="a2-s">0</span> },
      },
    }));
    telo = !odp.length ? prazdno : (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }} data-testid="a2-uc-prehled">
        <section className="a2-andl" data-testid="a2-uc-dlazdice">
          {p.dlazdice.map((d) => (
            <div key={d.id} className="a2-andl-x" title={d.info}>
              <div className="a2-s" style={{ display: "flex", justifyContent: "space-between", gap: 4 }}><span>{d.nazev}</span><Info>{d.info}</Info></div>
              <div style={{ whiteSpace: "nowrap" }}><b style={{ fontSize: 22, fontWeight: 900 }}>{hodnotaDl(d)}</b> <ZmenaDlazdice d={d} /></div>
              <div style={{ marginTop: "auto", minHeight: 30 }}>{d.rada.some((x) => x > 0) ? <Mini rada={d.rada} plna barva={d.mensiJeLepsi ? "var(--a-pozor)" : "var(--a-akcent)"} /> : null}</div>
            </div>
          ))}
        </section>
        <div className="a2-dva">
          <section className="a2-karta">
            <h2 className="a2-h2"><span>Odpovědi po dnech</span><span>{p.maSrovnani ? "tečkovaně minulé období" : "od začátku měření"}</span></h2>
            <CaraSrovnani body={p.dny.map((d) => ({ stitek: d.stitek, ted: d.odpovedi, pred: d.odpovediPred, sloupec: d.zaku }))} popis="Odpovědi po dnech proti minulému období a počet trénujících žáků" nazevSloupce="žáků" testid="a2-uc-graf-odpovedi" />
            <Legenda polozky={[{ barva: "var(--a-akcent)", nazev: "odpovědi" }, ...(p.maSrovnani ? [{ barva: "#9C98E6", nazev: "minulé období" }] : []), { barva: "#F5A623", nazev: "trénujících žáků" }]} />
          </section>
          <section className="a2-karta">
            <h2 className="a2-h2"><span>Úspěšnost napoprvé po dnech</span><Info>První pokus každého žáka u každé úlohy (bez opakování), rozdělený na správně, špatně a přeskočeno.</Info></h2>
            <SloupceDnu data={p.dny.map((d) => ({ d: d.d, hodnoty: [d.spravne, d.spatne, d.preskoceno], popis: `${d.stitek}: ${d.spravne + d.spatne + d.preskoceno} prvních pokusů, správně ${d.spravne}, špatně ${d.spatne}, přeskočeno ${d.preskoceno}` }))} barvy={["var(--a-ok)", "#F2A9A9", "#C9CDD8"]} popis="Úspěšnost na první pokus po dnech" kazdy={kazdy} testid="a2-uc-graf-uspesnost" />
            <Legenda polozky={[{ barva: "var(--a-ok)", nazev: "správně" }, { barva: "#F2A9A9", nazev: "špatně" }, { barva: "#C9CDD8", nazev: "přeskočeno" }]} />
          </section>
        </div>
        <div className="a2-dva">
          <section className="a2-karta" data-testid="a2-uc-urovne">
            <h2 className="a2-h2"><span>Úspěšnost podle úrovně</span><Info>Správně na první pokus podle úrovně úlohy (1 lehká, 2 střední, 3 na úrovni přijímaček).</Info></h2>
            {p.urovne.length ? <Pruhy radky={p.urovne.map((u) => ({ nazev: `Úroveň ${u.uroven}`, hodnota: u.uspesnost ?? 0, popis: `${u.uspesnost ?? "–"} % · ${u.prvni} pokusů` }))} barva="var(--a-ok)" /> : <span className="a2-s">Zatím bez úrovní.</span>}
          </section>
          <section className="a2-karta" data-testid="a2-uc-pozornost">
            <h2 className="a2-h2"><span>Úlohy, které potřebují pozornost</span><Link href={odkaz({ tab: "ulohy", priznak: null })} className="a2-s">všechny úlohy →</Link></h2>
            {p.pozornost.length ? (
              <table className="a2-tab"><tbody>
                {p.pozornost.map((u) => (
                  <tr key={u.uloha_id}>
                    <td><Link href={`/admin/novy/uceni/uloha/${encodeURIComponent(u.uloha_id)}`} style={{ color: "var(--a-modra)", fontWeight: 700 }}>{nazevUlohy(u.uloha_id)}</Link> <span className="a2-s">· {u.nazevTematu}</span><br />{u.priznaky.map((x) => <span key={x} className={`a2-stitek ${x === "podezrela" || x === "tezka" ? "spatne" : "pozor"}`} style={{ marginRight: 4 }} title={POPISY_PRIZNAKU[x]}>{NAZVY_PRIZNAKU[x]}</span>)}</td>
                    <td className="c"><BarvaPct p={u.uspesnost} /><br /><span className="a2-s">{u.pokusy} pokusů</span></td>
                  </tr>
                ))}
              </tbody></table>
            ) : <span className="a2-s">Žádná úloha nemá příznak. Příznaky se ukazují až od 5–10 pokusů.</span>}
          </section>
        </div>
        <section className="a2-sekce" data-testid="a2-temata">
          <h2 className="a2-h2"><span>Témata</span><Info>Klepnutím na záhlaví sloupce seřadíš. Výchozí pořadí je od nejslabšího. Změna = úspěšnost proti minulému období v procentních bodech, jen když je v obou aspoň 10 prvních pokusů. Problémové = úlohy s příznakem (moc těžká, podezřelá…).</Info></h2>
          <TabulkaRazeni popis="Témata podle úspěšnosti" testid="a2-uc-temata" vychozi={{ klic: "uspesnost", sestupne: false }} minSirka={860} radky={radky} sloupce={[
            { klic: "tema", nazev: "Téma" }, { klic: "zaku", nazev: "Žáků", cislo: true }, { klic: "odpovedi", nazev: "Odpovědí", cislo: true },
            { klic: "uspesnost", nazev: "Napoprvé", cislo: true, sestupne: false }, { klic: "zmena", nazev: "Změna", cislo: true }, { klic: "cas", nazev: "Medián času", cislo: true },
            { klic: "napoveda", nazev: "Nápověda", cislo: true }, { klic: "preskoceno", nazev: "Přeskočeno", cislo: true }, { klic: "problemove", nazev: "Problémové", cislo: true },
          ]} />
        </section>
      </div>
    );
  } else if (tab === "ulohy") {
    const tema = typeof sp.tema === "string" ? sp.tema : null;
    const potlacene = potlaceneUlohy(await kontrolyUloh(z.k.demo), odp);
    const vse = statUloh(odp).map((x) => (potlacene.has(x.uloha_id) ? { ...x, priznaky: [] as Priznak[], zkontrolovano: true } : { ...x, zkontrolovano: false }));
    const u = vse.filter((x) => (!tema || x.tema === tema) && (!priznak || x.priznaky.includes(priznak)));
    telo = (
      <section className="a2-sekce" data-testid="a2-ulohy">
        <div className="a2-cipy" role="group" aria-label="Příznak">
          <Link className="a2-cip" aria-current={!priznak ? "true" : undefined} href={odkaz({ priznak: null })}>Všechny <b>{vse.filter((x) => !tema || x.tema === tema).length}</b></Link>
          {(Object.keys(NAZVY_PRIZNAKU) as Priznak[]).map((p) => <Link key={p} className="a2-cip" aria-current={priznak === p ? "true" : undefined} href={odkaz({ priznak: p })} title={POPISY_PRIZNAKU[p]}>{NAZVY_PRIZNAKU[p]} <b>{vse.filter((x) => (!tema || x.tema === tema) && x.priznaky.includes(p)).length}</b></Link>)}
          {tema && <Link className="a2-cip" href={odkaz({ tema: null })}>× jen téma {vse.find((x) => x.tema === tema)?.nazevTematu ?? tema}</Link>}
        </div>
        {!u.length ? (odp.length ? <Prazdne titulek="Žádná úloha neodpovídá filtru." /> : prazdno) : (
          <TabulkaRazeni popis="Úlohy" testid="a2-ulohy-tab" minSirka={900} radky={u.slice(0, 300).map((x) => ({
            id: x.uloha_id,
            bunky: {
              uloha: { v: x.uloha_id, z: <Link href={`/admin/novy/uceni/uloha/${encodeURIComponent(x.uloha_id)}`} style={{ color: "var(--a-modra)", fontWeight: 700 }} data-testid="a2-uloha">{nazevUlohy(x.uloha_id)}{x.zkontrolovano ? <span className="a2-stitek ok" style={{ marginLeft: 6 }}>zkontrolováno</span> : null}</Link> },
              tema: { v: x.nazevTematu, z: <span className="a2-s">{x.nazevTematu}</span> },
              uroven: { v: x.uroven, z: x.uroven ?? "–" },
              pokusy: { v: x.pokusy, z: x.pokusy },
              zaci: { v: x.zaci, z: x.zaci },
              uspesnost: { v: x.uspesnost, z: <BarvaPct p={x.uspesnost} /> },
              cas: { v: x.medianMs, z: sek(x.medianMs) },
              preskoceno: { v: x.preskoceno, z: x.preskoceno },
              napoveda: { v: x.napoveda, z: x.napoveda },
              priznaky: { v: x.priznaky.length, z: x.priznaky.length ? <span className="a2-radek" style={{ gap: 4 }}>{x.priznaky.map((pz) => <span key={pz} className={`a2-stitek ${pz === "podezrela" || pz === "tezka" ? "spatne" : "pozor"}`} title={POPISY_PRIZNAKU[pz]}>{NAZVY_PRIZNAKU[pz]}</span>)}</span> : <span className="a2-s">–</span> },
            },
          }))} sloupce={[
            { klic: "uloha", nazev: "Úloha" }, { klic: "tema", nazev: "Téma" }, { klic: "uroven", nazev: "Úroveň", cislo: true }, { klic: "pokusy", nazev: "Pokusů", cislo: true },
            { klic: "zaci", nazev: "Žáků", cislo: true }, { klic: "uspesnost", nazev: "Napoprvé", cislo: true, sestupne: false }, { klic: "cas", nazev: "Medián", cislo: true },
            { klic: "preskoceno", nazev: "Přeskoč.", cislo: true }, { klic: "napoveda", nazev: "Nápověda", cislo: true }, { klic: "priznaky", nazev: "Příznaky" , sestupne: true },
          ]} />
        )}
        {u.length > 0 && <span className="a2-s">Nejčastější špatnou odpověď a časy po čtvrtinách najdeš po klepnutí na úlohu.</span>}
      </section>
    );
  } else if (tab === "trenink") {
    const t = statTreninku(odp);
    const pz = statPrizpusobeni(data.udalosti, pocitane);
    const vys = statVysvetleni(data.udalosti, pocitane);
    const NAZVY_VYSVETLENI = Object.fromEntries(VYSVETLENI.map((v) => [v.id, v.nazev]));
    const hodnoceno = pz.hodnoceni.lehke + pz.hodnoceni.akorat + pz.hodnoceni.tezke;
    const maxD = Math.max(1, ...t.delky.map((d) => d.pocet));
    telo = !t.sad ? prazdno : (
      <section className="a2-dva" data-testid="a2-trenink">
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Dokončují sady?</span><Info>Sada = jeden trénink (5 úloh, do konce roku 2026 jich bylo 7) od otevření do konce. Počítá se trénink a opakování chyb, ne testy ani diagnostika.</Info></h2>
          <div className="a2-karta">
            <span className="a2-radek" style={{ gap: 16 }}>
              <span><b style={{ fontSize: 22 }} data-testid="a2-trenink-sad">{t.sad}</b><br /><span className="a2-s">sad</span></span>
              <span><b style={{ fontSize: 22 }}>{podil(t.dokoncenych, t.sad)}</b><br /><span className="a2-s">dokončeno celých</span></span>
            </span>
            {malyVzorek(t.sad) && <span className="a2-maly">malý vzorek</span>}
          </div>
          <div className="a2-karta">
            <b>Kolik úloh v sadě udělají</b>
            {t.delky.map((d) => <span key={d.nazev} className="a2-radek" style={{ flexWrap: "nowrap" }}><span className="a2-s" style={{ width: 96, flex: "none" }}>{d.nazev}</span><span className="a2-pruh" style={{ flex: 1 }}><span style={{ width: `${(d.pocet / maxD) * 100}%` }} /></span><b style={{ width: 32, textAlign: "right" }}>{d.pocet}</b></span>)}
            {t.nedokoncenych > 0 && <span className="a2-s">Z nedokončených sad skončilo hned po chybě nebo přeskočení <b>{podil(t.odchodPoChybe, t.nedokoncenych)}</b>.</span>}
          </div>
        </div>
        <div className="a2-sekce" data-testid="a2-prizpusobeni">
          <h2 className="a2-h2"><span>Trefuje trénink úroveň?</span><Info>Od 29. 11. se úroveň v tréninku tématu nebo dovednosti mění podle odpovědí: 2× rychle a správně = výš, 2 chyby po sobě = níž. Na konci tréninku žák klepne Lehké / Akorát / Těžké.</Info></h2>
          {!pz.treninku && !hodnoceno ? <span className="a2-s">Zatím žádný přizpůsobivý trénink.</span> : (
            <>
              <div className="a2-karta">
                <b>Úroveň během tréninku ({pz.treninku} tréninků)</b>
                <span className="a2-radek a2-mezi"><span>Šla nahoru</span><b>{podil(pz.nahoru, pz.treninku)}</b></span>
                <span className="a2-radek a2-mezi"><span>Zůstala</span><b>{podil(pz.stejne, pz.treninku)}</b></span>
                <span className="a2-radek a2-mezi"><span>Šla dolů</span><b>{podil(pz.dolu, pz.treninku)}</b></span>
                {malyVzorek(pz.treninku) && <span className="a2-maly">malý vzorek</span>}
              </div>
              <div className="a2-karta" data-testid="a2-hodnoceni">
                <b>Jaké to bylo? ({hodnoceno} hodnocení)</b>
                <span className="a2-radek a2-mezi"><span>Lehké</span><b>{podil(pz.hodnoceni.lehke, hodnoceno)}</b></span>
                <span className="a2-radek a2-mezi"><span>Akorát</span><b>{podil(pz.hodnoceni.akorat, hodnoceno)}</b></span>
                <span className="a2-radek a2-mezi"><span>Těžké</span><b>{podil(pz.hodnoceni.tezke, hodnoceno)}</b></span>
                {pz.poUrovni.map((r) => <span key={r.uroven} className="a2-s">Skončil na úrovni {["Začínám", "Lehká", "Střední", "Těžká"][r.uroven] ?? r.uroven}: lehké {r.lehke} · akorát {r.akorat} · těžké {r.tezke}</span>)}
              </div>
            </>
          )}
          <div className="a2-karta" data-testid="a2-vysvetleni">
            <b>Hexík vysvětluje</b>
            {!vys.length ? <span className="a2-s">Zatím nikdo vysvětlení neotevřel.</span> : vys.map((r) => (
              <span key={r.id} className="a2-radek a2-mezi">
                <span>{NAZVY_VYSVETLENI[r.id] ?? r.id}</span>
                <span className="a2-s">otevřeno {r.otevreno} · dokončeno {podil(r.dokonceno, r.otevreno)} · zkus sám správně {podil(r.spravne, r.zkusil)}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Nejsou úlohy moc lehké?</span><Info>Rychlá = správně na první pokus za méně než polovinu očekávaného času úlohy. Podle stejného pravidla posouvá přizpůsobivý trénink žáka o úroveň výš. Odpovědi s časem pod 1,5 s jsou chyba měření (opraveno 29. 11.) a nepočítají se.</Info></h2>
          <div className="a2-karta">
            {t.urovne.map((u) => (
              <span key={u.uroven} className="a2-radek a2-mezi" data-testid="a2-trenink-uroven">
                <b>{u.uroven ? `Úroveň ${u.uroven}` : "Bez úrovně"}</b>
                <span className="a2-s">{u.pokusy} odpovědí · správně napoprvé {podil(u.spravne, u.pokusy)} · rychlých {podil(u.rychlych, u.merenych)} · medián {sek(u.medianMs)}{u.ocekavanoMs ? ` (čeká se ${sek(u.ocekavanoMs)})` : ""}</span>
              </span>
            ))}
            {t.nemereno > 0 && <span className="a2-s">{t.nemereno} odpovědí bez platného času.</span>}
          </div>
          <div className="a2-karta">
            <b>Témata podle podílu rychlých odpovědí</b>
            {t.temata.slice(0, 12).map((x) => (
              <Link key={x.tema} href={odkaz({ tab: "ulohy", tema: x.tema })} className="a2-radek a2-mezi" style={{ color: "inherit" }}>
                <span>{x.nazev}</span>
                <span className="a2-s">rychlých {podil(x.rychlych, x.merenych)} · správně {podil(x.spravne, x.pokusy)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  } else if (tab === "mrizka") {
    const m = mrizka(odp);
    const temata = m.temata.slice(0, 8);
    const zaci = [...m.radky.keys()].sort((a, b) => jm(a).localeCompare(jm(b), "cs"));
    telo = !zaci.length ? prazdno : (
      <section className="a2-sekce" data-testid="a2-mrizka">
        <p className="a2-s">V buňce úspěšnost na první pokus a počet úloh. Číslo je vždy vidět, barva jen doplňuje. Klepnutí otevře učení žáka.</p>
        <div className="a2-karta" style={{ overflowX: "auto", padding: 8 }}>
          <table className="a2-mrizka">
            <thead><tr><th scope="col">Žák</th>{temata.map((t) => <th key={t} scope="col">{statTemat(odp.filter((r) => r.tema === t))[0]?.nazev ?? t}</th>)}</tr></thead>
            <tbody>
              {zaci.map((id) => (
                <tr key={id}>
                  <th scope="row"><Link href={`/admin/novy/zaci/${id}?tab=uceni`} style={{ color: "var(--a-modra)" }}>{jm(id)}</Link></th>
                  {temata.map((t) => { const b = m.radky.get(id)?.get(t); return <td key={t}>{b ? <Link href={`/admin/novy/zaci/${id}?tab=uceni#t-${t}`} className={`a2-bunka ${ton(b.uspesnost)}`}>{b.uspesnost ?? "–"} %<small>{b.odpovedi}</small></Link> : <span className="a2-bunka seda">–<small>0</small></span>}</td>; })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  } else if (tab === "jak") {
    const j = jakSeUci(odp, data.jak, z.zaci.map((x) => x.id));
    const t = statTemat(odp).slice(0, 6);
    const nazevT = (tema: string | null, dov: string | null) => (tema ? (dov ? nazevDovednosti(tema, dov) ?? TEMA_LABELS[tema] ?? tema : TEMA_LABELS[tema] ?? tema) : "celý trénink");
    telo = !odp.length && !data.jak.length ? prazdno : (
      <section className="a2-sekce" data-testid="a2-jak">
        <div className="a2-kpi" data-testid="a2-jak-kpi">
          <div><b>{j.odpovedi}</b><span>odpovědí</span></div>
          <div><b>{j.napoprve ?? "–"} %</b><span>správně napoprvé</span></div>
          <div><b>{sek(j.medianMs)}</b><span>medián času</span></div>
        </div>
        <div className="a2-dva">
          <div className="a2-sekce">
            <h2 className="a2-h2"><span>Témata · od nejslabšího</span><Info>Podíl správných odpovědí na první pokus. Celý seznam s detaily je v záložce Témata.</Info></h2>
            <div className="a2-karta">
              {t.map((s) => (
                <Link key={s.tema} href={odkaz({ tab: "ulohy", tema: s.tema })} className="a2-radek a2-mezi" style={{ color: "inherit" }}>
                  <span>{s.nazev} <span className={`a2-tr t${s.trida}`}>{s.trida}.</span><br /><span className="a2-pruh" style={{ display: "block", minWidth: 120 }}><span style={{ width: `${s.uspesnost ?? 0}%`, background: `var(--a-${ton(s.uspesnost) === "spatne" ? "spatne" : ton(s.uspesnost) === "pozor" ? "pozor" : "ok"})` }} /></span></span>
                  <span className={`a2-stitek ${ton(s.uspesnost)}`}>{s.uspesnost ?? "–"} %</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="a2-sekce" data-testid="a2-jak-napoveda">
            <h2 className="a2-h2"><span>Nápověda po krocích</span><Info>Od 1. 12. 2026 se u každé odpovědi ukládá nejvyšší otevřený stupeň: 1 kam se dívat, 2 první krok, 3 celý postup, 4 řešení. Úlohy s nejvíc nápovědou můžou mít nejasné zadání nebo chybějící krok.</Info></h2>
            <div className="a2-karta">
              <span className="a2-s">S nápovědou <b>{podil(j.napoveda.sNapovedou, j.odpovedi)}</b> odpovědí · z nich správně <b>{podil(j.napoveda.spravneSNapovedou, j.napoveda.sNapovedou)}</b></span>
              {j.napoveda.stupne.map((n, i) => <span key={i} className="a2-radek a2-mezi"><span>{i + 1}. {["Kam se dívat", "První krok", "Celý postup", "Řešení"][i]}</span><b>{n}×</b></span>)}
            </div>
            {j.napoveda.ulohy.length > 0 && (
              <div className="a2-karta">
                <b>Úlohy, kde berou nejvíc nápovědy</b>
                {j.napoveda.ulohy.map((u) => (
                  <Link key={u.id} href={`/admin/novy/uceni/uloha/${encodeURIComponent(u.id)}`} className="a2-radek a2-mezi" style={{ color: "inherit" }} data-testid="a2-jak-uloha">
                    <span>{nazevUlohy(u.id)} <span className="a2-s">· {nazevT(u.tema, null)}</span></span>
                    <span className="a2-s">{u.pocet}× · průměrně {u.prumer.toLocaleString("cs-CZ")}. stupeň · správně {podil(u.spravne, u.pocet)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="a2-dva">
          <div className="a2-sekce" data-testid="a2-jak-posuny">
            <h2 className="a2-h2"><span>Posuny úrovní</span><Info>Měří se od 1. 12. 2026. Podle odpovědí: 3 správně za sebou nebo 2 rychle = výš, 2 chyby = níž, na Těžké přijde testová úloha. Dál „Chci těžší“ a hodnocení tréninku Lehké.</Info></h2>
            {!j.posuny.length ? <Prazdne titulek="Zatím žádný posun.">Posuny úrovní se zapisují od 1. 12. 2026.</Prazdne> : (
              <div className="a2-karta">
                <span className="a2-s">Nahoru <b>{j.souhrnPosunu.nahoru}</b> · dolů <b>{j.souhrnPosunu.dolu}</b> · testová úloha <b>{j.souhrnPosunu.testova}</b></span>
                {j.posuny.slice(0, 15).map((x, i) => (
                  <span key={i} className="a2-radek a2-mezi">
                    <span><Link href={`/admin/novy/zaci/${x.kdo}?tab=uceni`} style={{ color: "var(--a-modra)" }}>{jm(x.kdo)}</Link> · {nazevT(x.tema, x.dovednost)}<br /><span className="a2-s">{x.zmena === "testova" ? "testová úloha" : `${NAZEV_UROVNE[x.od] ?? x.od} → ${NAZEV_UROVNE[x.do] ?? x.do}`} · {ZDROJ_POSUNU[x.zdroj] ?? x.zdroj} · {kdyKratce(x.kdy)}</span></span>
                    <span className={`a2-stitek ${x.zmena === "dolu" ? "pozor" : "ok"}`}>{x.zmena === "dolu" ? "dolů" : x.zmena === "testova" ? "testová" : "nahoru"}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="a2-sekce" data-testid="a2-jak-konec">
            <h2 className="a2-h2"><span>Kde trénink končí</span><Info>Dokončené tréninky proti odchodům před koncem sady (měří se od 1. 12. 2026): po kolika úlohách a s jakou úspěšností žák odešel.</Info></h2>
            <div className="a2-karta">
              <span className="a2-s">Dokončeno <b>{j.dokonceno}</b> · odešel před koncem <b>{j.odchody.length}</b>{j.medianOdchodu !== null ? <> · obvykle po <b>{j.medianOdchodu}</b> úlohách</> : null}</span>
              {j.odchody.slice(0, 10).map((x, i) => (
                <span key={i} className="a2-radek a2-mezi">
                  <span><Link href={`/admin/novy/zaci/${x.kdo}?tab=uceni`} style={{ color: "var(--a-modra)" }}>{jm(x.kdo)}</Link> · {nazevT(x.tema, null)}<br /><span className="a2-s">po {x.odpovedi} z {x.celkem} úloh · správně {x.spravne} · {kdyKratce(x.kdy)}</span></span>
                  <span className="a2-stitek pozor">odešel</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  } else {
    const o = opakovani(karty, odp);
    const max = Math.max(1, ...o.intervaly.map((i) => i.pocet));
    telo = (
      <section className="a2-dva" data-testid="a2-opakovani">
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Opakování v intervalech (SM-2)</span><Info>Karty opakování z appky. Na řadě = termín opakování je dnes nebo dřív. Úspěšnost v opakování z logu odpovědí v režimu opakování (od 26. 11. 2026).</Info></h2>
          <div className="a2-karta">
            <span className="a2-radek" style={{ gap: 16 }}><span><b style={{ fontSize: 22 }}>{o.naRade}</b><br /><span className="a2-s">dnes na řadě</span></span><span><b style={{ fontSize: 22 }}>{o.poTerminu}</b><br /><span className="a2-s">po termínu</span></span><span><b style={{ fontSize: 22 }}>{o.uspesnost ?? "–"}{o.uspesnost !== null ? " %" : ""}</b><br /><span className="a2-s">úspěšnost ({o.opakovani})</span></span></span>
            <span className="a2-s">{o.karet} karet · průměrný faktor snadnosti {o.prumerEase?.toLocaleString("cs-CZ") ?? "–"}</span>
          </div>
          <div className="a2-karta">
            <b>Jak dlouhé jsou intervaly?</b>
            {o.intervaly.map((i) => <span key={i.nazev} className="a2-radek" style={{ flexWrap: "nowrap" }}><span className="a2-s" style={{ width: 70, flex: "none" }}>{i.nazev}</span><span className="a2-pruh" style={{ flex: 1 }}><span style={{ width: `${(i.pocet / max) * 100}%` }} /></span><b style={{ width: 32, textAlign: "right" }}>{i.pocet}</b></span>)}
          </div>
        </div>
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Zapomínají stejné úlohy</span><Info>Žák neuspěl u stejné úlohy v opakování aspoň 4×. Pomůže vysvětlení nebo videolekce.</Info></h2>
          {!o.zapomina.length ? <Prazdne titulek="Nikdo.">Zatím žádný žák nezapomíná stejnou úlohu opakovaně.</Prazdne> : (
            <div className="a2-karta">
              {o.zapomina.slice(0, 20).map((x) => <span key={x.user_id + x.uloha_id} className="a2-radek a2-mezi"><Link href={`/admin/novy/zaci/${x.user_id}?tab=uceni`} style={{ color: "var(--a-modra)" }}>{jm(x.user_id)}</Link><span className="a2-s"><Link href={`/admin/novy/uceni/uloha/${encodeURIComponent(x.uloha_id)}`}>{nazevUlohy(x.uloha_id, 32)}</Link> · {x.neuspechu}× neúspěch</span></span>)}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <Stranka sekce="uceni" titulek="Učení" demo={demo}>
      <nav className="a2-zalozky" aria-label="Části Učení">
        {TABY.map(([k, n]) => <Link key={k} href={odkaz({ tab: k === "prehled" ? null : k, priznak: null, tema: null })} aria-current={tab === k ? "page" : undefined} data-testid={`a2-tab-${k}`}>{n}</Link>)}
      </nav>
      <div className="a2-radek a2-mezi">
        <div className="a2-cipy" role="group" aria-label="Období">{OBDOBI.map(([k, n]) => <Link key={k} className="a2-cip" aria-current={obdobi === k ? "true" : undefined} href={odkaz({ dni: k === "30" ? null : k })}>{n}</Link>)}</div>
        <div className="a2-cipy" role="group" aria-label="Třída">{([[null, "Obě"], ["5", "5."], ["9", "9."]] as const).map(([k, n]) => <Link key={n} className="a2-cip" aria-current={(trida ? String(trida) : null) === k ? "true" : undefined} href={odkaz({ trida: k })}>{n}</Link>)}</div>
      </div>
      {telo}
    </Stranka>
  );
}
