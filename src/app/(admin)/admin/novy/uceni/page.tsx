import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { Info, Prazdne } from "@/components/admin2/Prvky";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { zobraz } from "@/lib/admin2/sdileni";
import { isoPred } from "@/lib/admin2/metriky";
import { malyVzorek, wilson } from "@/lib/admin2/mala-cisla";
import { kontrolyUloh, potlaceneUlohy } from "@/lib/admin2/kontroly";
import { nactiSbirky, stavHry } from "@/lib/admin2/hra";
import { podil } from "@/lib/admin2/mala-cisla";
import { pragueDateStr } from "@/lib/date";
import { statTreninku, statPrizpusobeni, statVysvetleni, type UdalostTreninku } from "@/lib/admin2/trenink";
import { VYSVETLENI } from "@/lib/vysvetleni";
import { ChybiMigraceUceni, MERI_SE_OD, NAZVY_PRIZNAKU, POPISY_PRIZNAKU, mrizka, nactiKarty, nactiOdpovedi, nactiUdalostiTreninku, opakovani, statTemat, statUloh, type Odpoved, type Karta, type Priznak } from "@/lib/admin2/uceni";

/**
 * Učení (fáze B3, UC-01 až UC-06, UC-10): témata od nejslabšího, úlohy s příznaky, mřížka žáci × témata, opakování.
 * Úspěšnost = první pokus u všech, kdo úlohu začali. Data z logu odpovědí od 26. 11. 2026.
 */
export const metadata = { title: "Učení · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const TABY = [["temata", "Témata"], ["ulohy", "Úlohy"], ["trenink", "Trénink"],["mrizka", "Žáci × témata"], ["opakovani", "Opakování"], ["hra", "Hra a krystaly"]] as const;
const OBDOBI = [["30", "30 dní"], ["90", "90 dní"], ["vse", "Od začátku"]] as const;
const sek = (ms: number | null) => (ms === null ? "–" : ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
const ton = (u: number | null) => (u === null ? "seda" : u >= 75 ? "ok" : u >= 50 ? "pozor" : "spatne");

export default async function Uceni({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  const tab = TABY.some(([k]) => k === sp.tab) ? (sp.tab as string) : "temata";
  const obdobi = OBDOBI.some(([k]) => k === sp.dni) ? (sp.dni as string) : "30";
  const trida = sp.trida === "5" ? 5 : sp.trida === "9" ? 9 : null;
  const priznak = typeof sp.priznak === "string" && sp.priznak in NAZVY_PRIZNAKU ? (sp.priznak as Priznak) : null;
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="uceni" titulek="Učení" demo={demo}><ChybaMigrace /></Stranka>;

  let data: { odp: Odpoved[]; karty: Karta[]; udalosti: UdalostTreninku[] } | null = null;
  try {
    const od = obdobi === "vse" ? undefined : isoPred(Number(obdobi));
    const [odp, karty, udalosti] = await Promise.all([
      nactiOdpovedi(z.k, { od }),
      tab === "opakovani" ? nactiKarty(z.k) : Promise.resolve([] as Karta[]),
      tab === "trenink" ? nactiUdalostiTreninku(z.k, od) : Promise.resolve([] as UdalostTreninku[]),
    ]);
    data = { odp, karty, udalosti };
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
  else if (tab === "temata") {
    const t = statTemat(odp);
    telo = !t.length ? prazdno : (
      <section className="a2-sekce" data-testid="a2-temata">
        <h2 className="a2-h2"><span>Témata · od nejslabšího</span><Info>Úspěšnost = podíl správných odpovědí na první pokus u všech, kdo úlohu začali (přeskočení = neúspěch). Opakování se nepočítá. Trend = posledních 14 dní proti předchozím 14 (až od 10 pokusů v obou).</Info></h2>
        {t.map((s) => {
          const w = s.prvni ? wilson(s.spravne, s.prvni) : null;
          return (
            <Link key={s.tema} href={odkaz({ tab: "ulohy", tema: s.tema })} className="a2-karta" data-testid="a2-tema">
              <span className="a2-radek a2-mezi"><b>{s.nazev} <span className={`a2-tr t${s.trida}`}>{s.trida}.</span></b><span className={`a2-stitek ${ton(s.uspesnost)}`}>{s.uspesnost ?? "–"} %</span></span>
              <span className="a2-pruh"><span style={{ width: `${s.uspesnost ?? 0}%`, background: `var(--a-${ton(s.uspesnost) === "spatne" ? "spatne" : ton(s.uspesnost) === "pozor" ? "pozor" : "ok"})` }} /></span>
              <span className="a2-s">{s.zaci.length} {s.zaci.length === 1 ? "žák" : s.zaci.length <= 4 ? "žáci" : "žáků"} · {s.spravne} z {s.prvni} na první pokus{w ? ` (nejspíš ${w[0]}–${w[1]} %)` : ""} · {s.odpovedi} odpovědí · medián {sek(s.medianMs)}{s.trend !== null ? ` · trend ${s.trend > 0 ? "+" : ""}${s.trend} b.` : ""}</span>
              {malyVzorek(s.prvni) && <span className="a2-maly">malý vzorek</span>}
            </Link>
          );
        })}
      </section>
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
        {!u.length ? (odp.length ? <Prazdne titulek="Žádná úloha neodpovídá filtru." /> : prazdno) : u.slice(0, 100).map((x) => (
          <Link key={x.uloha_id} href={`/admin/novy/uceni/uloha/${encodeURIComponent(x.uloha_id)}`} className={`a2-karta${x.priznaky.length ? " a2-akce" : ""}`} data-oblast={x.priznaky.includes("podezrela") ? "penize" : undefined} data-testid="a2-uloha">
            <span className="a2-radek a2-mezi"><b>{x.uloha_id} · {x.nazevTematu}{x.zkontrolovano ? <span className="a2-stitek ok" style={{ marginLeft: 6 }}>zkontrolováno</span> : null}</b><span className="a2-s">{x.pokusy} {x.pokusy === 1 ? "pokus" : x.pokusy <= 4 ? "pokusy" : "pokusů"} · {x.zaci} {x.zaci === 1 ? "žák" : x.zaci <= 4 ? "žáci" : "žáků"}</span></span>
            {x.priznaky.length > 0 && <span className="a2-radek" style={{ gap: 4 }}>{x.priznaky.map((p) => <span key={p} className={`a2-stitek ${p === "podezrela" || p === "tezka" ? "spatne" : "pozor"}`} title={POPISY_PRIZNAKU[p]}>{NAZVY_PRIZNAKU[p]}</span>)}</span>}
            <span className="a2-s">Na první pokus {x.spravne} z {x.pokusy}{x.uspesnost !== null ? ` (${x.uspesnost} %)` : ""} · medián {sek(x.medianMs)}{x.kvartilyMs ? ` (${sek(x.kvartilyMs[0])}–${sek(x.kvartilyMs[1])})` : ""} · přeskočeno {x.preskoceno} · nápověda {x.napoveda}</span>
            {x.spatna && <span className="a2-s">Nejčastější špatná odpověď „{x.spatna.odpoved}“ {x.spatna.pocet}× (správně {x.spravnaPocet}×){x.tipovani ? ` · rychlé špatné odpovědi pod 5 s: ${x.tipovani} z ${x.spatnych}` : ""}</span>}
            {malyVzorek(x.pokusy) && <span className="a2-maly">malý vzorek</span>}
          </Link>
        ))}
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
          <h2 className="a2-h2"><span>Dokončují sady?</span><Info>Sada = jeden trénink (7 úloh) od otevření do konce. Počítá se trénink a opakování chyb, ne testy ani diagnostika.</Info></h2>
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
  } else if (tab === "hra") {
    const h = stavHry(z.zaci, await nactiSbirky(z.k, z.zaci), pragueDateStr());
    const pocet = h.aktivni.length;
    telo = (
      <section className="a2-dva" data-testid="a2-hra">
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Využití herních prvků</span><Info>Z aktivních žáků (trénovali v posledních 30 dnech). Data z Hexíkovy Sbírky, ukládá se od listopadu 2026.</Info></h2>
          {!pocet ? <Prazdne titulek="Zatím žádní aktivní žáci." /> : (
            <div className="a2-karta">
              {h.prvky.map((p) => <span key={p.klic} className="a2-radek a2-mezi"><span>{p.nazev}</span><span>{p.lide.length ? <Link href={`/admin/novy/zaci?ids=${p.lide.join(",")}`} style={{ color: "var(--a-modra)", fontWeight: 800 }}>{podil(p.lide.length, pocet)}</Link> : <b>0 z {pocet}</b>}</span></span>)}
            </div>
          )}
          <h2 className="a2-h2"><span>Vracejí se po odměně?</span><Info>Kolik z aktivních žáků trénovalo v posledních 7 dnech: ti, kdo už otevřeli truhlu, proti těm, kdo ne. Jen orientačně, malý vzorek a nejde o příčinu.</Info></h2>
          <div className="a2-karta">
            <span className="a2-s">Otevřeli truhlu: <b>{podil(h.navrat.sOdmenou[0], h.navrat.sOdmenou[1])}</b> trénovali tento týden</span>
            <span className="a2-s">Bez truhly: <b>{podil(h.navrat.bez[0], h.navrat.bez[1])}</b> trénovali tento týden</span>
          </div>
        </div>
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Krystaly</span></h2>
          <div className="a2-karta">
            <span className="a2-s">Získané celkem <b>{h.ziskano.toLocaleString("cs-CZ")}</b> · utracené <b>{h.utraceno.toLocaleString("cs-CZ")}</b> · nevyužité <b>{(h.ziskano - h.utraceno).toLocaleString("cs-CZ")}</b></span>
            {h.zustatky.slice(0, 5).filter((x) => x.zustatek > 0).map((x) => <span key={x.id} className="a2-radek a2-mezi"><Link href={`/admin/novy/zaci/${x.id}`} style={{ color: "var(--a-modra)" }}>{jm(x.id)}</Link><span className="a2-s">{x.zustatek.toLocaleString("cs-CZ")} krystalů nevyužito</span></span>)}
          </div>
          <h2 className="a2-h2"><span>Nejoblíbenější odměny</span></h2>
          {!h.oblibene.length ? <Prazdne titulek="Zatím nikdo nic nemá." /> : <div className="a2-karta">{h.oblibene.map((o) => <span key={o.nazev} className="a2-radek a2-mezi"><span>{o.nazev}</span><b>{o.lide}</b></span>)}</div>}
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
              {o.zapomina.slice(0, 20).map((x) => <span key={x.user_id + x.uloha_id} className="a2-radek a2-mezi"><Link href={`/admin/novy/zaci/${x.user_id}?tab=uceni`} style={{ color: "var(--a-modra)" }}>{jm(x.user_id)}</Link><span className="a2-s"><Link href={`/admin/novy/uceni/uloha/${encodeURIComponent(x.uloha_id)}`}>{x.uloha_id}</Link> · {x.neuspechu}× neúspěch</span></span>)}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <Stranka sekce="uceni" titulek="Učení" demo={demo}>
      <nav className="a2-zalozky" aria-label="Části Učení">
        {TABY.map(([k, n]) => <Link key={k} href={odkaz({ tab: k === "temata" ? null : k, priznak: null })} aria-current={tab === k ? "page" : undefined} data-testid={`a2-tab-${k}`}>{n}</Link>)}
      </nav>
      <div className="a2-radek a2-mezi">
        <div className="a2-cipy" role="group" aria-label="Období">{OBDOBI.map(([k, n]) => <Link key={k} className="a2-cip" aria-current={obdobi === k ? "true" : undefined} href={odkaz({ dni: k === "30" ? null : k })}>{n}</Link>)}</div>
        <div className="a2-cipy" role="group" aria-label="Třída">{([[null, "Obě"], ["5", "5."], ["9", "9."]] as const).map(([k, n]) => <Link key={n} className="a2-cip" aria-current={(trida ? String(trida) : null) === k ? "true" : undefined} href={odkaz({ trida: k })}>{n}</Link>)}</div>
      </div>
      {telo}
    </Stranka>
  );
}
