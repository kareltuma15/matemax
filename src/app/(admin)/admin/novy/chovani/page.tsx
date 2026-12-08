import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { Info, Prazdne } from "@/components/admin2/Prvky";
import { Mini, Pruhy } from "@/components/admin2/Grafy";
import TabulkaRazeni from "@/components/admin2/TabulkaRazeni";
import { ZmenaDlazdice } from "@/components/admin2/Zmena";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { isoPred } from "@/lib/admin2/metriky";
import { zobraz } from "@/lib/admin2/sdileni";
import { kliky, formular, nactiUdalosti, navstevy, scroll, stranky } from "@/lib/admin2/navstevy";
import { sloucenyZdroj } from "@/lib/admin2/rust";
import { dlazdiceChovani, type DlazdiceChovani } from "@/lib/admin2/chovani-prehled";
import { pragueDateStr } from "@/lib/date";

/**
 * Chování (fáze B4, CH-01, CH-02, CH-04, CH-05) ve stylu Wixu (mockup schválen 8. 12. 2026): nahoře dlaždice chování proti
 * minulému období, pod nimi obrazovky, kliky a návštěvy v tabulkách k řazení, scroll úvodu a formuláře jako kroky s úbytkem.
 * Všude jeden základ: lidé, ne zobrazení. Nic se nenahrává.
 */
export const metadata = { title: "Chování · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const TABY = [["obrazovky", "Obrazovky"], ["kliky", "Kliky"], ["navstevy", "Návštěvy po lidech"], ["formulare", "Formuláře"]] as const;
const OBDOBI = [["1", "Dnes"], ["7", "7 dní"], ["30", "30 dní"]] as const;
const hodnota = (d: DlazdiceChovani) => (d.format === "procenta" ? `${d.hodnota} %` : d.format === "desetiny" ? d.hodnota.toLocaleString("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : d.hodnota.toLocaleString("cs-CZ"));
const cas = (s: number | null) => (s === null ? "–" : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`);
const lidi = (n: number) => (n === 1 ? "člověk" : n >= 2 && n <= 4 ? "lidé" : "lidí");

/** Kroky formuláře s úbytkem mezi nimi (jako cesta k platbě v Růstu). */
function Kroky({ kroky, testid }: { kroky: { nazev: string; pocet: number }[]; testid?: string }) {
  const prvni = kroky[0]?.pocet ?? 0;
  return (
    <div className="a2-kroky a2-kroky3" data-testid={testid}>
      {kroky.map((k, i) => {
        const pred = i ? kroky[i - 1].pocet : null;
        return (
          <div key={k.nazev} className="a2-krok">
            <span className="a2-s">{k.nazev}</span>
            <b style={{ fontSize: 22, fontWeight: 900 }}>{k.pocet}</b>
            <span className="a2-pruh"><span style={{ width: `${prvni ? (k.pocet / prvni) * 100 : 0}%` }} /></span>
            <span className="a2-s">{pred === null ? "100 %" : pred ? `−${pred - k.pocet} · zůstalo ${Math.round((k.pocet / pred) * 100)} %` : "–"}</span>
          </div>
        );
      })}
    </div>
  );
}

export default async function Chovani({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  const tab = TABY.some(([k]) => k === sp.tab) ? (sp.tab as string) : "obrazovky";
  const dni = OBDOBI.some(([k]) => k === sp.dni) ? Number(sp.dni) : 7;
  const filtr = sp.f === "prihlaseni" || sp.f === "novi" || sp.f === "chyba" ? sp.f : null;
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="chovani" titulek="Chování" demo={demo}><ChybaMigrace /></Stranka>;
  // Dvojnásobek dní kvůli srovnání s minulým obdobím
  const udVse = await nactiUdalosti(z.k, isoPred(dni * 2 + 1), new Set(z.zaci.map((x) => x.id)));
  const { dlazdice, udTed: ud } = dlazdiceChovani(udVse, dni, pragueDateStr());
  const odkaz = (zmeny: Record<string, string | null>) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) q.set(k, v); for (const [k, v] of Object.entries(zmeny)) { if (v) q.set(k, v); else q.delete(k); } return `/admin/novy/chovani${q.toString() ? `?${q}` : ""}`; };
  const prazdno = <Prazdne titulek="Zatím žádná data.">Měření stránek běží od 15. 11. 2026, nové názvy událostí od 26. 11. Přihlášení žáci a anonymní návštěvníci se počítají zvlášť.</Prazdne>;

  let telo: React.ReactNode;
  if (!ud.length) telo = prazdno;
  else if (tab === "obrazovky") {
    const st = stranky(ud), sc = scroll(ud, "/");
    telo = (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }} data-testid="a2-obrazovky">
        <section className="a2-sekce">
          <h2 className="a2-h2"><span>Stránky podle lidí</span><Info>Lidé = různí návštěvníci (denní otisk) nebo přihlášení žáci. Vstupní = první stránka dne, odchodová = poslední. Odchod = kolik % lidí na stránce skončilo. Průměrný čas z odchodu ze stránky (měří se na veřejných stránkách).</Info></h2>
          <TabulkaRazeni popis="Stránky podle lidí" testid="a2-ch-stranky" minSirka={720} vychozi={{ klic: "lide", sestupne: true }} radky={st.slice(0, 40).map((x) => ({
            id: x.cesta,
            bunky: {
              stranka: { v: x.nazev, z: <span title={x.cesta} style={{ fontWeight: 700 }}>{x.nazev}</span> },
              lide: { v: x.lide, z: <b>{x.lide}</b> },
              zobrazeni: { v: x.zobrazeni, z: x.zobrazeni },
              vstupni: { v: x.vstupni, z: x.vstupni },
              odchody: { v: x.odchody, z: x.odchody },
              odchod: { v: x.lide ? Math.round((x.odchody / x.lide) * 100) : null, z: x.lide ? `${Math.round((x.odchody / x.lide) * 100)} %` : "–" },
              cas: { v: x.prumerSekund, z: cas(x.prumerSekund) },
            },
          }))} sloupce={[
            { klic: "stranka", nazev: "Stránka" }, { klic: "lide", nazev: "Lidé", cislo: true }, { klic: "zobrazeni", nazev: "Zobrazení", cislo: true },
            { klic: "vstupni", nazev: "Vstupní", cislo: true }, { klic: "odchody", nazev: "Odchodová", cislo: true }, { klic: "odchod", nazev: "Odchod", cislo: true }, { klic: "cas", nazev: "Prům. čas", cislo: true },
          ]} />
        </section>
        <div className="a2-dva">
          <section className="a2-karta" data-testid="a2-ch-scroll">
            <h2 className="a2-h2"><span>Kam lidé na úvodní stránce dojdou</span><Info>Z lidí, kteří odešli z úvodní stránky: kolik jich doscrollovalo aspoň do dané části.</Info></h2>
            {!sc.lide ? <span className="a2-s">Zatím nic.</span> : (
              <>
                <Pruhy radky={sc.prahy.map((p) => ({ nazev: `aspoň ${p.prah} %`, hodnota: p.lide, popis: `${p.lide} · ${Math.round((p.lide / sc.lide) * 100)} %` }))} />
                <span className="a2-s">{sc.lide} {lidi(sc.lide)} odešlo z úvodu. {sc.prahy[1].lide < sc.lide / 2 ? "Méně než polovina dojde do poloviny stránky." : "Většina dojde aspoň do poloviny."}</span>
              </>
            )}
          </section>
          <section className="a2-karta">
            <h2 className="a2-h2"><span>Poslední viděná sekce úvodu</span><Info>Kterou sekci úvodní stránky měl člověk na obrazovce, když odcházel.</Info></h2>
            {sc.sekce.length ? <Pruhy radky={sc.sekce.slice(0, 10).map((x) => ({ nazev: x.sekce, hodnota: x.lide, popis: `${x.lide}` }))} barva="#F5A623" /> : <span className="a2-s">Zatím nic.</span>}
          </section>
        </div>
      </div>
    );
  } else if (tab === "kliky") {
    const k = kliky(ud);
    telo = (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }} data-testid="a2-kliky">
        <section className="a2-sekce">
          <h2 className="a2-h2"><span>Nejklikanější prvky</span><Info>Jen pojmenované prvky z plánu měření (žádné texty tlačítek ani odpovědi). Lidé = kolik různých lidí kliklo.</Info></h2>
          {!k.prvky.length ? <Prazdne titulek="Zatím žádné kliky." /> : (
            <TabulkaRazeni popis="Kliky na prvky" testid="a2-ch-kliky" minSirka={560} vychozi={{ klic: "lide", sestupne: true }} radky={k.prvky.slice(0, 60).map((x) => ({
              id: x.cil,
              bunky: {
                prvek: { v: x.nazev, z: <span style={{ fontWeight: 700 }}>{x.nazev}</span> },
                stranka: { v: x.stranka, z: <span className="a2-s">{x.stranka}</span> },
                lide: { v: x.lide, z: <b>{x.lide}</b> },
                kliku: { v: x.kliku, z: x.kliku },
                naCloveka: { v: x.lide ? Math.round((x.kliku / x.lide) * 10) / 10 : null, z: x.lide ? (Math.round((x.kliku / x.lide) * 10) / 10).toLocaleString("cs-CZ") : "–" },
              },
            }))} sloupce={[{ klic: "prvek", nazev: "Prvek" }, { klic: "stranka", nazev: "Stránka" }, { klic: "lide", nazev: "Lidé", cislo: true }, { klic: "kliku", nazev: "Kliků", cislo: true }, { klic: "naCloveka", nazev: "Na člověka", cislo: true }]} />
          )}
          {k.bezNazvu > 0 && <span className="a2-s">Starší kliky bez názvu (před úklidem měření 26. 11.): {k.bezNazvu}, nepočítají se.</span>}
        </section>
        <div className="a2-dva">
          <section className="a2-karta">
            <h2 className="a2-h2"><span>Opakované rychlé kliky</span><Info>3 kliky do 1 s na stejné místo. Často znamená, že něco nereaguje.</Info></h2>
            {!k.rage.length ? <span className="a2-s">Žádné. Všechno reaguje.</span> : <Pruhy radky={k.rage.map((x) => ({ nazev: x.nazev, hodnota: x.lide, popis: `${x.lide} ${lidi(x.lide)}` }))} barva="var(--a-spatne)" />}
          </section>
          <section className="a2-karta">
            <h2 className="a2-h2"><span>Na tyhle nikdo neklikl ({k.nikdo.length})</span></h2>
            <span className="a2-s">{k.nikdo.slice(0, 30).join(" · ") || "Na všechny pojmenované prvky někdo klikl."}</span>
          </section>
        </div>
      </div>
    );
  } else if (tab === "navstevy") {
    const vse = navstevy(ud);
    const vyber = vse.filter((n) => !filtr || (filtr === "prihlaseni" ? !!n.userId : filtr === "novi" ? !n.userId : n.chyba));
    const podleId = new Map(z.zaci.map((x) => [x.id, x]));
    telo = (
      <section className="a2-sekce" data-testid="a2-navstevy">
        <div className="a2-cipy" role="group" aria-label="Filtr návštěv">
          {([[null, "Všechny"], ["prihlaseni", "Jen přihlášení"], ["novi", "Jen návštěvníci"], ["chyba", "S chybou"]] as const).map(([k, n]) => <Link key={n} className="a2-cip" aria-current={filtr === k ? "true" : undefined} href={odkaz({ f: k })}>{n} <b>{vse.filter((x) => !k || (k === "prihlaseni" ? !!x.userId : k === "novi" ? !x.userId : x.chyba)).length}</b></Link>)}
        </div>
        {!vyber.length ? <Prazdne titulek="Žádná návštěva neodpovídá filtru." /> : (
          <TabulkaRazeni popis="Návštěvy po lidech" testid="a2-ch-navstevy" minSirka={900} radky={vyber.slice(0, 150).map((n, i) => {
            const zak = n.userId ? podleId.get(n.userId) : undefined;
            const delka = Math.max(1, Math.round((Date.parse(n.konec) - Date.parse(n.zacatek)) / 60000));
            const kdo = zak ? `${zobraz(zak, z.k.sdileni, z.ps).jmeno} (${zak.trida}.)` : "Návštěvník";
            return {
              id: `${n.osoba}-${i}`,
              bunky: {
                kdo: { v: kdo, z: zak ? <Link href={`/admin/novy/zaci/${zak.id}?tab=osa`} style={{ color: "var(--a-modra)", fontWeight: 700 }}>{kdo}</Link> : <span style={{ fontWeight: 700 }}>{kdo}{n.chyba ? <span className="a2-stitek spatne" style={{ marginLeft: 6 }}>chyba</span> : null}</span> },
                kdy: { v: n.zacatek, z: new Date(n.zacatek).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) },
                delka: { v: delka, z: `${delka} min` },
                zarizeni: { v: n.zarizeni, z: n.zarizeni },
                zdroj: { v: sloucenyZdroj(n.zdroj, z.nastaveni.kampane), z: <span className="a2-s">{sloucenyZdroj(n.zdroj, z.nastaveni.kampane)}</span> },
                kroky: { v: n.kroky.length, z: n.kroky.length },
                cesta: { v: null, z: <span className="a2-s" style={{ display: "block", maxWidth: 360, whiteSpace: "normal" }}>{n.kroky.join(" → ") || "jen otevřel stránku"}</span> },
              },
            };
          })} sloupce={[
            { klic: "kdo", nazev: "Kdo" }, { klic: "kdy", nazev: "Kdy", sestupne: true }, { klic: "delka", nazev: "Délka", cislo: true }, { klic: "zarizeni", nazev: "Zařízení" },
            { klic: "zdroj", nazev: "Zdroj" }, { klic: "kroky", nazev: "Kroků", cislo: true }, { klic: "cesta", nazev: "Co dělal" },
          ]} />
        )}
      </section>
    );
  } else {
    const r = formular(ud, "/registrace"), p = formular(ud, "/prihlaseni");
    telo = (
      <div className="a2-dva" data-testid="a2-formulare">
        {([["Registrace", r], ["Přihlášení", p]] as const).map(([nazev, x]) => (
          <section key={nazev} className="a2-karta" data-testid={`a2-ch-form-${nazev === "Registrace" ? "reg" : "prihl"}`}>
            <h2 className="a2-h2"><span>{nazev}</span><Info>Otevřeli = různí lidé na stránce. Začali = klepli do formuláře. „Odešel u pole“ = poslední pole, do kterého klepli, než stránku zavřeli. Obsah polí se nikdy neukládá.</Info></h2>
            <Kroky kroky={[{ nazev: "Otevřeli", pocet: x.otevreli }, { nazev: "Začali vyplňovat", pocet: x.zacali }, ...(nazev === "Registrace" ? [{ nazev: "Odeslali", pocet: x.odeslali }] : [])]} />
            <span className="a2-s">Odešli do 5 s bez vyplnění: <b>{x.doPetiSekund}</b>{x.medianSekund !== null ? <> · medián vyplnění <b>{x.medianSekund} s</b></> : null}</span>
            {x.odesliU.length > 0 && <><b style={{ marginTop: 6, fontSize: 14 }}>U kterého pole odcházejí</b><Pruhy radky={x.odesliU.map((y) => ({ nazev: y.nazev, hodnota: y.lide, popis: `${y.lide}` }))} barva="var(--a-pozor)" /></>}
            {x.chyby.length > 0 && <><b style={{ marginTop: 6, fontSize: 14 }}>Chyby formuláře</b><Pruhy radky={x.chyby.map((y) => ({ nazev: y.nazev, hodnota: y.lide, popis: `${y.lide}` }))} barva="var(--a-spatne)" /></>}
            {x.pole.length > 0 && <><b style={{ marginTop: 6, fontSize: 14 }}>Kam klepli nejdřív</b><Pruhy radky={x.pole.map((y) => ({ nazev: y.nazev, hodnota: y.lide, popis: `${y.lide}` }))} /></>}
          </section>
        ))}
      </div>
    );
  }

  return (
    <Stranka sekce="chovani" titulek="Chování" demo={demo}>
      <div className="a2-cipy" role="group" aria-label="Období">{OBDOBI.map(([k, n]) => <Link key={k} className="a2-cip" aria-current={dni === Number(k) ? "true" : undefined} href={odkaz({ dni: k === "7" ? null : k })}>{n}</Link>)}</div>
      <span className="a2-s">{dni === 1 ? "Dnes proti včerejšku do stejné hodiny" : `Posledních ${dni} dní proti předchozím ${dni} dnům do stejné chvíle`} · bez testovacích účtů a admina</span>
      <section className="a2-andl" data-testid="a2-ch-dlazdice">
        {dlazdice.map((d) => (
          <div key={d.id} className="a2-andl-x" title={d.info}>
            <div className="a2-s" style={{ display: "flex", justifyContent: "space-between", gap: 4 }}><span>{d.nazev}</span><Info>{d.info}</Info></div>
            <div style={{ whiteSpace: "nowrap" }}><b style={{ fontSize: 22, fontWeight: 900 }}>{hodnota(d)}</b> <ZmenaDlazdice d={{ ...d, format: d.format === "procenta" ? "procenta" : undefined }} /></div>
            <div style={{ marginTop: "auto", minHeight: 30 }}>{d.rada.some((x) => x > 0) ? <Mini rada={d.rada} plna /> : null}</div>
          </div>
        ))}
      </section>
      <nav className="a2-zalozky" aria-label="Části Chování">{TABY.map(([k, n]) => <Link key={k} href={odkaz({ tab: k === "obrazovky" ? null : k, f: null })} aria-current={tab === k ? "page" : undefined} data-testid={`a2-tab-${k}`}>{n}</Link>)}</nav>
      {telo}
    </Stranka>
  );
}
