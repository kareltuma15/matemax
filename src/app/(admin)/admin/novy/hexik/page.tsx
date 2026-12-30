import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { Info, Prazdne } from "@/components/admin2/Prvky";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { zobraz } from "@/lib/admin2/sdileni";
import { isoPred } from "@/lib/admin2/metriky";
import { podil } from "@/lib/admin2/mala-cisla";
import { nactiSbirky, stavHry } from "@/lib/admin2/hra";
import { MERI_SE_OD_HEXIK, UDALOSTI_HEXIKA, nactiMinutyHexika, nactiUdalosti, prehledHexika } from "@/lib/admin2/hexik";
import { pragueDateStr } from "@/lib/date";

/**
 * Hexík a hra (Karel schválil mockup 1. 12. 2026): krystaly, nákupy, truhly, čas v částech sekce Hexík a využití herních prvků.
 * Nákupy, truhly a čas v částech se měří od 1. 12. 2026 (lib/mereni-hexik.ts), stav Sbírky je z user_sbirka.
 */
export const metadata = { title: "Hexík a hra · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const OBDOBI = [["7", "7 dní"], ["30", "30 dní"], ["vse", "Od začátku"]] as const;
const cas = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const kdy = (iso: string) => new Date(iso).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const kc = (n: number) => n.toLocaleString("cs-CZ");
const VZACNOST: Record<string, string> = { bezna: "běžná", neobvykla: "neobvyklá", vzacna: "vzácná", legenda: "legendární" };
const TRUHLA: Record<string, string> = { denni: "denní truhla", doporuceni: "truhla za doporučení", generalka: "truhla za generálku", legendarni: "legendární truhla", sezonni: "sezónní truhla", krystalova: "krystalová truhla", velka: "velká truhla", mistrovska: "mistrovská truhla", zlata: "zlatá truhla" };

export default async function Hexik({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  const obdobi = OBDOBI.some(([k]) => k === sp.dni) ? (sp.dni as string) : "30";
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="hexik" titulek="Hexík a hra" demo={demo}><ChybaMigrace /></Stranka>;

  const od = obdobi === "vse" ? undefined : isoPred(Number(obdobi));
  const [sbirky, udalosti, minuty] = await Promise.all([nactiSbirky(z.k, z.zaci), nactiUdalosti(z.k, UDALOSTI_HEXIKA, od), nactiMinutyHexika(z.k, od)]);
  const ids = z.zaci.map((x) => x.id);
  const p = prehledHexika(ids, sbirky, udalosti, minuty);
  const h = stavHry(z.zaci, sbirky, pragueDateStr());
  const zakMapa = new Map(z.zaci.map((x) => [x.id, x]));
  const jm = (id: string) => { const x = zakMapa.get(id); return x ? zobraz(x, z.k.sdileni, z.ps).jmeno : "?"; };
  const tr = (id: string) => zakMapa.get(id)?.trida;
  const odkaz = (dni: string | null) => { const q = new URLSearchParams(); if (demo) q.set("demo", "1"); if (dni) q.set("dni", dni); return `/admin/novy/hexik${q.toString() ? `?${q}` : ""}`; };
  const maxCast = Math.max(1, ...p.casti.map((c) => c.sekund || c.otevreni));
  const meriSeOd = new Date(MERI_SE_OD_HEXIK + "T12:00:00").toLocaleDateString("cs-CZ");
  const pocet = h.aktivni.length;

  return (
    <Stranka sekce="hexik" titulek="Hexík a hra" demo={demo}>
      <div className="a2-cipy" role="group" aria-label="Období">
        {OBDOBI.map(([k, n]) => <Link key={k} className="a2-cip" aria-current={obdobi === k ? "true" : undefined} href={odkaz(k === "30" ? null : k)} data-testid={`a2-hexik-obdobi-${k}`}>{n}</Link>)}
      </div>

      <section className="a2-sekce" data-testid="a2-hexik-kpi">
        <div className="a2-kpi">
          <div><b>{kc(p.ziskano)}</b><span>krystalů získáno</span></div>
          <div><b>{kc(p.utraceno)}</b><span>utraceno žáky</span></div>
          <div><b>{kc(p.truhly)}</b><span>otevřených truhel</span></div>
          <div><b>{p.minut} min</b><span>v sekci Hexík</span></div>
          <div><b>{p.mise}×</b><span>denní mise</span></div>
          <div><b>{p.boss}×</b><span>Boss týdne</span></div>
        </div>
        <span className="a2-s">Krystaly a truhly jsou celkový stav Sbírky. Minuty, mise a boss jsou za zvolené období.</span>
      </section>

      <section className="a2-dva">
        <div className="a2-sekce" data-testid="a2-hexik-casti">
          <h2 className="a2-h2"><span>Co dělají v sekci Hexík</span><Info>Čas v záložkách Sbírky se měří od {meriSeOd} (jen když je stránka vidět, pobyty pod 3 s se nepočítají). Mise, boss, kalendář a kouzla v pokojíčku se počítají jako počet dní, kdy je žák použil.</Info></h2>
          {!p.casti.length ? <Prazdne titulek="Zatím nic.">Čas v částech sekce Hexík se měří od {meriSeOd}.</Prazdne> : (
            <div className="a2-karta">
              {p.casti.map((c) => (
                <span key={c.klic} className="a2-radek" style={{ flexWrap: "nowrap" }} data-testid="a2-hexik-cast">
                  <span style={{ width: 130, flex: "none" }}>{c.nazev}</span>
                  <span className="a2-pruh" style={{ flex: 1 }}><span style={{ width: `${Math.round(((c.sekund || c.otevreni) / maxCast) * 100)}%`, background: "var(--a-akcent)" }} /></span>
                  <span className="a2-s" style={{ width: 92, flex: "none", textAlign: "right" }}>{c.sekund ? cas(c.sekund) : `${c.otevreni}×`}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="a2-sekce" data-testid="a2-hexik-zaci">
          <h2 className="a2-h2"><span>Žáci a krystaly</span><Info>Neutrácí = má aspoň 100 krystalů a ještě nic nekoupil. Věci = odměny ve Sbírce (z úrovní, truhel i nákupů).</Info></h2>
          {!p.zaci.length ? <Prazdne titulek="Zatím nikdo nemá Sbírku." /> : (
            <div className="a2-karta">
              {p.zaci.slice(0, 12).map((x) => (
                <span key={x.id} className="a2-radek a2-mezi">
                  <span><Link href={`/admin/novy/zaci/${x.id}`} style={{ color: "var(--a-modra)", fontWeight: 700 }}>{jm(x.id)}</Link>{tr(x.id) ? <> <span className={`a2-tr t${tr(x.id)}`}>{tr(x.id)}.</span></> : null}
                    <br /><span className="a2-s">{kc(x.zustatek)} krystalů · {x.veci} {x.veci === 1 ? "věc" : x.veci >= 2 && x.veci <= 4 ? "věci" : "věcí"} · {x.nasazeno ? "něco nasazeno" : "nic nenasazeno"} · {x.truhly} {x.truhly === 1 ? "truhla" : x.truhly >= 2 && x.truhly <= 4 ? "truhly" : "truhel"}</span></span>
                  <span className={`a2-stitek ${x.stav === "utraci" ? "ok" : x.stav === "neutraci" ? "pozor" : "seda"}`}>{x.stav === "utraci" ? "utrácí" : x.stav === "neutraci" ? "neutrácí" : "málo krystalů"}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="a2-dva">
        <div className="a2-sekce" data-testid="a2-hexik-nakupy">
          <h2 className="a2-h2"><span>Nákupy v Obchůdku</span><Info>Koupě odměn v šatníku a Obchůdku a vybavení pokojíčku. Měří se od {meriSeOd}.</Info></h2>
          {!p.nakupy.length ? <Prazdne titulek="Zatím žádný nákup.">Nákupy se zapisují od {meriSeOd}: co, za kolik krystalů, kdo a kdy.</Prazdne> : (
            <div className="a2-karta">
              {p.nakupy.slice(0, 20).map((n, i) => (
                <span key={i} className="a2-radek a2-mezi">
                  <span>{n.nazev} <span className="a2-s">· {n.druh === "vybaveni" ? "pokojíček" : "Hexík"}</span><br /><span className="a2-s">{jm(n.kdo)} · {kdy(n.kdy)}</span></span>
                  <b>{n.cena} 💎</b>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="a2-sekce" data-testid="a2-hexik-truhly">
          <h2 className="a2-h2"><span>Truhly</span><Info>Co z truhel padlo. Měří se od {meriSeOd}.</Info></h2>
          {!p.truhlyLog.length ? <Prazdne titulek="Zatím žádná otevřená truhla.">Otevření truhel se zapisuje od {meriSeOd}.</Prazdne> : (
            <div className="a2-karta">
              {p.truhlyLog.slice(0, 20).map((t, i) => (
                <span key={i} className="a2-radek a2-mezi">
                  <span>{t.odmena ?? "krystaly"}<br /><span className="a2-s">{jm(t.kdo)} · {TRUHLA[t.truhla] ?? t.truhla} · {kdy(t.kdy)}</span></span>
                  <span className={`a2-stitek ${t.vzacnost === "legenda" || t.vzacnost === "vzacna" ? "ok" : "seda"}`}>{VZACNOST[t.vzacnost] ?? (t.vzacnost || "?")}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="a2-dva" data-testid="a2-hra">
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Využití herních prvků</span><Info>Z aktivních žáků (trénovali v posledních 30 dnech). Data z Hexíkovy Sbírky, ukládá se od listopadu 2026.</Info></h2>
          {!pocet ? <Prazdne titulek="Zatím žádní aktivní žáci." /> : (
            <div className="a2-karta">
              {h.prvky.map((x) => <span key={x.klic} className="a2-radek a2-mezi"><span>{x.nazev}</span><span>{x.lide.length ? <Link href={`/admin/novy/zaci?ids=${x.lide.join(",")}`} style={{ color: "var(--a-modra)", fontWeight: 800 }}>{podil(x.lide.length, pocet)}</Link> : <span className="a2-s">0 z {pocet}</span>}</span></span>)}
            </div>
          )}
          <h2 className="a2-h2"><span>Vracejí se po odměně?</span><Info>Kolik z aktivních žáků trénovalo v posledních 7 dnech: ti, kdo už otevřeli truhlu, proti těm, kdo ne. Jen orientačně, malý vzorek a nejde o příčinu.</Info></h2>
          <div className="a2-karta">
            <span className="a2-s">Otevřeli truhlu: <b>{podil(h.navrat.sOdmenou[0], h.navrat.sOdmenou[1])}</b> trénovali tento týden</span>
            <span className="a2-s">Bez truhly: <b>{podil(h.navrat.bez[0], h.navrat.bez[1])}</b> trénovali tento týden</span>
          </div>
        </div>
        <div className="a2-sekce">
          <h2 className="a2-h2"><span>Nejoblíbenější odměny</span></h2>
          {!h.oblibene.length ? <Prazdne titulek="Zatím nikdo nic nemá." /> : <div className="a2-karta">{h.oblibene.map((o) => <span key={o.nazev} className="a2-radek a2-mezi"><span>{o.nazev}</span><b>{o.lide}</b></span>)}</div>}
        </div>
      </section>
    </Stranka>
  );
}
