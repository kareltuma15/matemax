import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { Info, Prazdne } from "@/components/admin2/Prvky";
import { CaraSrovnani, Kobliha, Legenda, MapaDnu, Mini, Pruhy } from "@/components/admin2/Grafy";
import UtrataForm from "@/components/admin2/UtrataForm";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { zobraz } from "@/lib/admin2/sdileni";
import { nactiUdalosti } from "@/lib/admin2/navstevy";
import { nactiUtratu, zdroje } from "@/lib/admin2/rust";
import { nazevZdroje } from "@/lib/admin2/nastaveni";
import { NAZVY_DNU, OBDOBI_ANALYTIKY, dnyZ, nactiZive, obdobiAnalytiky, popisSpicky, spocitejAnalytiku, type Dlazdice } from "@/lib/admin2/analytika";
import { pragueDateStr } from "@/lib/date";

/**
 * Analytika po vzoru Wixu (Karel schválil mockup 8. 12. 2026, část 2): dlaždice s posunem proti minulému období, velký graf
 * návštěvníků proti minulému období s registracemi, kdo je v appce teď, s účtem / bez účtu, zdroje s konverzí a útratou,
 * nejnavštěvovanější stránky, zařízení a kdy lidé chodí. Nahrazuje staré stránky Návštěvnost a Analytika.
 */
export const metadata = { title: "Analytika · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;

const cas = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`);
const hodnota = (d: Dlazdice) => (d.format === "cas" ? cas(d.hodnota) : d.format === "procenta" ? `${d.hodnota} %` : d.hodnota.toLocaleString("cs-CZ"));
const pct = (a: number, b: number) => (b ? `${(Math.round((a / b) * 1000) / 10).toLocaleString("cs-CZ")} %` : "–");

function Zmena({ d }: { d: Dlazdice }) {
  if (d.format === "procenta") {
    const r = d.hodnota - d.predchozi;
    if (!d.predchozi && !d.hodnota) return null;
    const dobre = d.mensiJeLepsi ? r <= 0 : r >= 0;
    return <small style={{ color: r === 0 ? "var(--a-slaby)" : dobre ? "var(--a-ok)" : "var(--a-spatne)" }}>{r > 0 ? "+" : ""}{r} b.</small>;
  }
  if (!d.predchozi) return <small style={{ color: "var(--a-slaby)" }}>{d.hodnota ? "nové" : ""}</small>;
  const z = Math.round(((d.hodnota - d.predchozi) / d.predchozi) * 100);
  const dobre = d.mensiJeLepsi ? z <= 0 : z >= 0;
  return <small style={{ color: z === 0 ? "var(--a-slaby)" : dobre ? "var(--a-ok)" : "var(--a-spatne)" }}>{z > 0 ? "+" : ""}{z} %</small>;
}

export default async function Analytika({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  const dni = dnyZ(sp.dni);
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="analytika" titulek="Analytika" demo={demo}><ChybaMigrace /></Stranka>;

  const dnes = pragueDateStr();
  const o = obdobiAnalytiky(dni, dnes);
  const pocitani = new Set(z.zaci.map((x) => x.id));
  const odIso = new Date(Date.parse(`${o.predOd}T00:00:00Z`) - 3 * 3_600_000).toISOString();
  const [ud, zive, utrata] = await Promise.all([nactiUdalosti(z.k, odIso, pocitani), nactiZive(z.k, pocitani), nactiUtratu(z.k, `${o.od}T00:00:00Z`)]);
  const a = spocitejAnalytiku(ud, z.zaci, z.aktivita, o);
  const zz = zdroje(ud.filter((u) => pragueDateStr(new Date(u.created_at)) >= o.od), z.zaci, z.nastaveni.kampane, utrata, o.od, o.do);
  const podleId = new Map(z.zaci.map((x) => [x.id, x]));
  const jm = (id: string) => { const x = podleId.get(id); return x ? zobraz(x, z.k.sdileni, z.ps).jmeno : "?"; };
  const odkaz = (d: string) => { const q = new URLSearchParams(); if (demo) q.set("demo", "1"); if (d !== "30") q.set("dni", d); return `/admin/novy/analytika${q.toString() ? `?${q}` : ""}`; };
  const kodyZdroju = [...new Set([...z.zaci.map((x) => x.zdroj).filter((x): x is string => !!x && x.startsWith("fb")), ...utrata.keys()])].map((kod) => ({ kod, nazev: nazevZdroje(kod, z.nastaveni.kampane) }));
  const nikdo = a.dlazdice[0].hodnota === 0 && a.dlazdice[0].predchozi === 0;
  const vsechZar = a.zarizeni.reduce((s, x) => s + x.lide, 0);

  return (
    <Stranka sekce="analytika" titulek="Analytika" demo={demo}>
      <div className="a2-cipy" role="group" aria-label="Období">
        {OBDOBI_ANALYTIKY.map(([k, n]) => <Link key={k} className="a2-cip" aria-current={String(dni) === k ? "true" : undefined} href={odkaz(k)} data-testid={`a2-an-obdobi-${k}`}>{n}</Link>)}
      </div>
      <span className="a2-s">{o.popis} · bez testovacích účtů, admina a robotů · obě třídy</span>

      <section className="a2-andl" data-testid="a2-an-dlazdice">
        {a.dlazdice.map((d) => (
          <div key={d.id} className="a2-andl-x" title={d.info}>
            <div className="a2-s" style={{ display: "flex", justifyContent: "space-between", gap: 4 }}><span>{d.nazev}</span><Info>{d.info}</Info></div>
            <div style={{ whiteSpace: "nowrap" }}><b style={{ fontSize: 22, fontWeight: 900 }}>{hodnota(d)}</b> <Zmena d={d} /></div>
            <div style={{ marginTop: "auto", minHeight: 30 }}><Mini rada={d.rada} plna barva={d.mensiJeLepsi ? "var(--a-pozor)" : "var(--a-akcent)"} /></div>
          </div>
        ))}
      </section>

      {nikdo && <Prazdne titulek="Za toto období žádné návštěvy.">Měření stránek běží od 15. 11. 2026.</Prazdne>}

      <div className="a2-dva">
        <section className="a2-karta">
          <h2 className="a2-h2"><span>Návštěvníci {dni === 1 ? "po hodinách" : "po dnech"}</span><span>tečkovaně minulé období</span></h2>
          <CaraSrovnani body={a.graf.map((b) => ({ stitek: b.stitek, ted: b.ted, pred: b.pred, sloupec: b.registrace }))} popis="Návštěvníci v období proti minulému období a registrace" testid="a2-an-graf" />
          <Legenda polozky={[{ barva: "var(--a-akcent)", nazev: "návštěvníci" }, { barva: "#9C98E6", nazev: "minulé období" }, { barva: "#F5A623", nazev: "registrace" }]} />
        </section>
        <div className="a2-sekce">
          <section className="a2-karta" data-testid="a2-an-zive">
            <h2 className="a2-h2"><span>Teď v MateMaxu</span><span>živě</span></h2>
            <div className="a2-radek" style={{ gap: 10 }}>
              <span className={`a2-tecka${zive.zaci.length + zive.anonymne ? " zap" : ""}`} aria-hidden="true" />
              <b style={{ fontSize: 30, fontWeight: 900 }}>{zive.zaci.length + zive.anonymne}</b>
              <span className="a2-s">{zive.zaci.length} {zive.zaci.length === 1 ? "žák" : zive.zaci.length >= 2 && zive.zaci.length <= 4 ? "žáci" : "žáků"} s účtem, {zive.anonymne} bez účtu</span>
            </div>
            {zive.zaci.length > 0 && <div className="a2-s">{zive.zaci.map((id) => <Link key={id} href={`/admin/novy/zaci/${id}`} style={{ color: "var(--a-modra)", fontWeight: 700, marginRight: 8 }}>{jm(id)}</Link>)}</div>}
            {zive.kde.length > 0 && <table className="a2-tab"><tbody>{zive.kde.map((k) => <tr key={k.nazev}><td>{k.nazev}</td><td className="c">{k.lide}</td></tr>)}</tbody></table>}
          </section>
          <section className="a2-karta" data-testid="a2-an-ucet">
            <h2 className="a2-h2"><span>S účtem a bez účtu</span><Info>Návštěvník bez účtu se pozná jen v rámci jednoho dne (bez cookies), proto nejde říct, jestli se vrací. Žák s účtem je „vracející se“, nový návštěvník je bez účtu.</Info></h2>
            <Kobliha popis="Podíl návštěvníků s účtem a bez účtu" casti={[{ nazev: "s účtem (vracející se)", hodnota: a.sUctem, barva: "var(--a-akcent)" }, { nazev: "bez účtu (noví)", hodnota: a.bezUctu, barva: "#F5A623" }]} />
          </section>
        </div>
      </div>

      <div className="a2-dva">
        <section className="a2-karta" data-testid="a2-an-zdroje">
          <h2 className="a2-h2"><span>Odkud přišli</span><Info>Návštěvníci = první stránka dne návštěvníka bez účtu. Registrace podle zdroje uloženého u účtu. Konverze = registrace ÷ návštěvníci. Útrata za reklamu ze zadané útraty.</Info></h2>
          {!zz.length ? <span className="a2-s">Zatím žádná data.</span> : (
            <div style={{ overflowX: "auto" }}>
              <table className="a2-tab" style={{ minWidth: 420 }}>
                <thead><tr><th>Zdroj</th><th className="c">Návštěvníci</th><th className="c">Registrace</th><th className="c">Konv.</th><th className="c">Útrata</th></tr></thead>
                <tbody>{zz.slice(0, 12).map((x) => (
                  <tr key={x.nazev}>
                    <td>{x.zaciIds.length ? <Link href={`/admin/novy/zaci?ids=${x.zaciIds.join(",")}`} style={{ color: "var(--a-modra)" }}>{x.nazev}</Link> : x.nazev}</td>
                    <td className="c">{x.navstevy}</td><td className="c"><b>{x.registrace}</b></td><td className="c">{pct(x.registrace, x.navstevy)}</td>
                    <td className="c">{x.utrata !== null ? <>{x.utrata.toLocaleString("cs-CZ")} Kč{x.registrace ? <div className="a2-s">{Math.round(x.utrata / x.registrace).toLocaleString("cs-CZ")} Kč / účet</div> : null}</> : "–"}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <UtrataForm zdroje={kodyZdroju} dnes={dnes} demo={z.k.demo} />
        </section>
        <section className="a2-karta" data-testid="a2-an-stranky">
          <h2 className="a2-h2"><span>Nejnavštěvovanější stránky</span><Link href="/admin/novy/chovani">Chování</Link></h2>
          {!a.stranky.length ? <span className="a2-s">Zatím žádná data.</span> : (
            <div style={{ overflowX: "auto" }}>
              <table className="a2-tab" style={{ minWidth: 380 }}>
                <thead><tr><th>Stránka</th><th className="c">Lidé</th><th className="c">Zobrazení</th><th className="c">Prům. čas</th><th className="c">Odchody</th></tr></thead>
                <tbody>{a.stranky.slice(0, 10).map((x) => (
                  <tr key={x.cesta}><td style={{ overflowWrap: "anywhere" }}>{x.nazev}</td><td className="c"><b>{x.lide}</b></td><td className="c">{x.zobrazeni}</td><td className="c">{x.prumerSekund !== null ? cas(x.prumerSekund) : "–"}</td><td className="c">{x.odchody}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <span className="a2-s">Odchody = kolik lidí tu stránku vidělo jako poslední. Čas se měří na veřejných stránkách.</span>
        </section>
      </div>

      <div className="a2-dva">
        <section className="a2-karta" data-testid="a2-an-zarizeni">
          <h2 className="a2-h2"><span>Zařízení</span></h2>
          {a.zarizeni.length ? <Pruhy radky={a.zarizeni.map((x) => ({ nazev: x.nazev, hodnota: x.lide, popis: `${pct(x.lide, vsechZar)} · ${x.lide}` }))} /> : <span className="a2-s">Zatím žádná data.</span>}
          {a.zarizeni.length > 0 && <span className="a2-s">Odeslaná registrace: {a.zarizeni.map((x) => `${x.nazev.toLowerCase()} ${pct(x.registrace, x.lide)}`).join(", ")}.</span>}
        </section>
        <section className="a2-karta" data-testid="a2-an-mapa">
          <h2 className="a2-h2"><span>Kdy lidé chodí</span><span>den × hodina</span></h2>
          <MapaDnu mapa={a.mapa} dny={NAZVY_DNU} />
          <span className="a2-s">{a.spicka ? `Nejvíc lidí (${a.spicka.lide}) bylo v ${popisSpicky(a.spicka)}. Sytější barva = víc různých lidí.` : "Zatím žádná data."}</span>
        </section>
      </div>
      <p className="a2-s">Polohu (město, kraj) záměrně neměříme: kvůli ochraně údajů dětí se IP adresy neukládají.</p>
    </Stranka>
  );
}
