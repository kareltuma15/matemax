import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import VyberZaku, { type KartaZaka } from "@/components/admin2/VyberZaku";
import { Info, Prazdne, zaku } from "@/components/admin2/Prvky";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace, filtryDoAdresy, nactiFiltry } from "@/lib/admin2/data";
import { DEFINICE, NAZEV_STAVU, krokyAktivace, lideMetriky, stavZaka, uspesnost, vyhovujeFiltru, denZ, dnyMezi, type MetrikaId } from "@/lib/admin2/metriky";
import { segmenty, serad, type Razeni } from "@/lib/admin2/segmenty";
import { nazevZdroje } from "@/lib/admin2/nastaveni";
import { zobraz } from "@/lib/admin2/sdileni";
import type { Zak } from "@/lib/admin2/typy";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { nactiSbirky } from "@/lib/admin2/hra";
import { posunDen } from "@/lib/admin2/metriky";
import { DRUHY_PREMIUM, druhPremium, filtrPremium, nactiNakupy } from "@/lib/admin2/nakupy";

/**
 * Žáci (ZA-01 až ZA-03, přestavba 30. 12. 2026): hledání, skupiny podle Premium (kdo má Pas, kdo platí měsíčně…), ostatní filtry schované, tabulka žáků s řazením podle sloupců (mockup 8. 12. 2026), tečky aktivace,
 * hromadné akce a export. ?metrika=… ukáže přesně ty lidi, kteří stojí za dlaždicí na Dnes.
 */
export const metadata = { title: "Žáci · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;

const TON: Record<string, string> = { novy: "", aktivni: "ok", usina: "pozor", spi: "spatne", nezacal: "seda" };

const datum = (d: string) => new Date(d).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
/** Štítek Premium u žáka: druh a pod ním do kdy nebo kdy přišla poslední platba. */
function premiumZaka(x: Zak, platba: string | undefined): KartaZaka["premium"] {
  const d = druhPremium(x.premium);
  const casti = [platba ? `${x.premium === "pas" ? "koupeno" : "platba"} ${datum(platba)}` : "", x.premium_do ? `do ${datum(x.premium_do)}` : ""].filter(Boolean);
  return { klic: x.premium, nazev: d.kratce, ton: d.ton, detail: x.premium === "zdarma" ? "" : casti.join(", "), poradi: DRUHY_PREMIUM.findIndex((y) => y.klic === x.premium) };
}

export default async function Zaci({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  let obsah: React.ReactNode;
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="zaci" titulek="Žáci" demo={demo}><ChybaMigrace /></Stranka>;
  {
    const f = nactiFiltry(sp);
    const dnes = pragueDateStr();
    const segs = segmenty(z.nastaveni, dnes);
    const segKlic = typeof sp.segment === "string" ? sp.segment : null;
    const seg = segs.find((s) => s.klic === segKlic) ?? null;
    const metrika = typeof sp.metrika === "string" && sp.metrika in DEFINICE ? (sp.metrika as MetrikaId) : null;
    const ids = typeof sp.ids === "string" && sp.ids ? new Set(sp.ids.split(",")) : null;
    const hledat = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
    const razeni: Razeni = sp.razeni === "aktivita" || sp.razeni === "pauza" ? sp.razeni : "registrace";

    let seznam = z.zaci.filter((x) => vyhovujeFiltru(x, f));
    let popis = "";
    if (metrika) {
      const m = lideMetriky(metrika, seznam, z.dny, f.od, f.do);
      const lide = new Set(m.lide);
      seznam = seznam.filter((x) => lide.has(x.id));
      popis = `${DEFINICE[metrika].nazev}: ${m.lide.length}${metrika === "aktivovani" ? ` z ${m.zaklad.length}` : ""} (${new Date(f.od + "T12:00:00").toLocaleDateString("cs-CZ")} až ${new Date(f.do + "T12:00:00").toLocaleDateString("cs-CZ")})`;
    }
    if (seg) seznam = seznam.filter(seg.test);
    if (ids) seznam = seznam.filter((x) => ids.has(x.id));
    if (hledat) seznam = seznam.filter((x) => { const zz = zobraz(x, z.k.sdileni, z.ps); return [zz.jmeno, z.k.sdileni ? "" : x.email ?? "", x.prezdivka ?? ""].some((s) => s.toLowerCase().includes(hledat)); });
    // Počty ve skupinách Premium se počítají z ostatních filtrů, teprve potom se vybere skupina
    const predPremium = seznam;
    const premium = typeof sp.premium === "string" && filtrPremium(sp.premium) ? sp.premium : null;
    const fp = filtrPremium(premium ?? undefined);
    if (fp) seznam = seznam.filter(fp);
    seznam = serad(seznam, razeni, dnes);
    const platby = new Map<string, string>();
    for (const n of await nactiNakupy(z.zaci, () => "", z.k.demo, 400, 1000).catch(() => [])) if (n.userId && !n.vraceno && n.nazev !== "Online test" && !platby.has(n.userId)) platby.set(n.userId, n.cas);

    const stitkyMapa = new Map<string, string[]>();
    if (!z.k.demo && supabaseAdmin) {
      const { data } = await supabaseAdmin.from("admin_stitky").select("user_id, stitek").limit(5000);
      for (const r of data ?? []) stitkyMapa.set(r.user_id as string, [...(stitkyMapa.get(r.user_id as string) ?? []), r.stitek as string]);
    }
    const sbirky = await nactiSbirky(z.k, seznam).catch(() => new Map() as Awaited<ReturnType<typeof nactiSbirky>>);
    const dny28 = Array.from({ length: 28 }, (_, i) => posunDen(dnes, i - 27));
    const karty: KartaZaka[] = seznam.map((x) => {
      const st = stavZaka(x, z.nastaveni, dnes);
      const pred = dnyMezi(denZ(x.registrace), dnes);
      const u = uspesnost(x);
      return {
        id: x.id, jmeno: zobraz(x, z.k.sdileni, z.ps).jmeno, trida: x.trida,
        prisel: `Přišel ${pred === 0 ? "dnes" : pred === 1 ? "včera" : new Date(x.registrace).toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" })} · ${nazevZdroje(x.zdroj, z.nastaveni.kampane)}`,
        stav: NAZEV_STAVU[st], stavTon: TON[st],
        posledni: x.posledni_aktivita ? `naposledy ${dnyMezi(x.posledni_aktivita, dnes) === 0 ? "dnes" : `před ${dnyMezi(x.posledni_aktivita, dnes)} d`}` : "zatím netrénoval",
        treninky: `${x.dny_celkem} ${x.dny_celkem === 1 ? "den" : x.dny_celkem >= 2 && x.dny_celkem <= 4 ? "dny" : "dní"} s tréninkem${u !== null ? ` · ${u} % (${x.odpovedi})` : ""}`,
        kroky: krokyAktivace(x), stitky: stitkyMapa.get(x.id) ?? [],
        zdroj: nazevZdroje(x.zdroj, z.nastaveni.kampane), registrace: x.registrace,
        naposledy: x.posledni_aktivita ? dnyMezi(x.posledni_aktivita, dnes) : null,
        dny: x.dny_celkem, uspesnost: u, odpovedi: x.odpovedi,
        krystaly: sbirky.has(x.id) ? (sbirky.get(x.id)!.ziskano ?? 0) - (sbirky.get(x.id)!.utraceno ?? 0) : null,
        aktivita: dny28.map((d) => (z.dny.get(x.id)?.has(d) ? 1 : 0)),
        premium: premiumZaka(x, platby.get(x.id)),
        poradiStavu: ["aktivni", "novy", "usina", "spi", "nezacal"].indexOf(st),
      };
    });

    const zakladni = z.zaci.filter((x) => vyhovujeFiltru(x, f));
    const odkaz = (zmeny: Record<string, string | null>) => {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && !["segment", "metrika", "ids", "premium"].includes(k)) q.set(k, v);
      for (const [k, v] of Object.entries(zmeny)) { if (v) q.set(k, v); else q.delete(k); }
      return `/admin/novy/zaci${q.toString() ? `?${q}` : ""}`;
    };
    const ted = { segment: seg?.klic ?? null, metrika, ids: ids ? [...ids].join(",") : null, premium };
    const pocet = (kl: string) => predPremium.filter((x) => x.premium === kl).length;
    const skupiny: [string | null, string, number][] = [
      [null, "Všichni", predPremium.length], ["ano", "Premium", predPremium.filter((x) => x.premium !== "zdarma").length], ["pas", "Pas", pocet("pas")], ["zdarma", "Zdarma", pocet("zdarma")],
    ];
    // Ostatní druhy Premium (měsíční, od tebe, zkušební) jsou ve filtrech
    const druhy = DRUHY_PREMIUM.filter((d) => d.klic !== "pas" && d.klic !== "zdarma" && (pocet(d.klic) > 0 || d.klic === "stripe" || d.klic === premium));
    const dalsiFiltr = !!seg || razeni !== "registrace" || druhy.some((d) => d.klic === premium);
    const exportQ = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) exportQ.set(k, v);

    obsah = (
      <>
        <form className="a2-radek" action="/admin/novy/zaci" role="search">
          {Object.entries(sp).filter(([k, v]) => typeof v === "string" && v && k !== "q").map(([k, v]) => <input key={k} type="hidden" name={k} value={v as string} />)}
          <input type="search" name="q" defaultValue={hledat} placeholder="Hledat jméno, přezdívku, e-mail" aria-label="Hledat žáka" id="zaci-hledat" style={{ flex: 1 }} />
          <button type="submit" className="a2-btn a2-sek">Hledat</button>
        </form>
        <nav className="a2-skupiny" aria-label="Skupiny podle Premium" data-testid="a2-skupiny">
          {skupiny.map(([kl, n, kolik]) => (
            <Link key={n} href={odkaz({ ...ted, premium: kl })} aria-current={premium === kl ? "true" : undefined} data-druh={kl ?? "vse"} data-testid={`a2-skupina-${kl ?? "vse"}`}><b>{kolik}</b><span>{n}</span></Link>
          ))}
        </nav>
        {(popis || ids) && (
          <div className="a2-banner" style={{ background: "var(--a-akcent-slaby)" }}>
            <span>{popis || `Vybraní žáci (${seznam.length})`} {metrika && <Info>{DEFINICE[metrika].definice}</Info>}</span>
            <Link className="a2-btn a2-sek a2-male" href={odkaz({})}>Zrušit výběr</Link>
          </div>
        )}
        <details className="a2-dalsi" open={dalsiFiltr || undefined} data-testid="a2-dalsi-filtry">
          <summary><span><b>{zaku(seznam.length)}</b>{seg ? ` · ${seg.nazev}` : ""}{f.trida ? ` · ${f.trida}. třída` : ""}{f.zdroj ? ` · ${nazevZdroje(f.zdroj, z.nastaveni.kampane)}` : ""}</span><span className="a2-btn a2-sek a2-male">Filtry a řazení</span></summary>
          <div className="a2-cipy" role="group" aria-label="Druh Premium">
            {druhy.map((d) => <Link key={d.klic} className="a2-cip" aria-current={premium === d.klic ? "true" : undefined} href={odkaz({ ...ted, premium: premium === d.klic ? null : d.klic })} data-testid={`a2-skupina-${d.klic}`}>{d.nazev} <b>{pocet(d.klic)}</b></Link>)}
          </div>
          <div className="a2-cipy" role="group" aria-label="Segmenty" data-testid="a2-segmenty">
            <Link className="a2-cip" aria-current={!seg && !metrika && !ids ? "true" : undefined} href={odkaz({ premium })}>Všichni <b>{zakladni.length}</b></Link>
            {segs.filter((x) => x.klic !== "premium").map((x) => <Link key={x.klic} className="a2-cip" aria-current={seg?.klic === x.klic ? "true" : undefined} href={odkaz({ segment: x.klic, premium })} title={x.popis}>{x.nazev} <b>{zakladni.filter(x.test).length}</b></Link>)}
            {z.nastaveni.segmenty.map((x) => <Link key={x.nazev} className="a2-cip" href={`/admin/novy/zaci?${x.dotaz}`}>★ {x.nazev}</Link>)}
          </div>
          <div className="a2-cipy" role="group" aria-label="Řazení">
            {([["registrace", "Nejnovější"], ["aktivita", "Poslední aktivita"], ["pauza", "Nejdelší pauza"]] as const).map(([kl, n]) => <Link key={kl} className="a2-cip" aria-current={razeni === kl ? "true" : undefined} href={odkaz({ ...ted, razeni: kl === "registrace" ? null : kl })}>{n}</Link>)}
          </div>
        </details>
        {karty.length === 0 ? <Prazdne titulek="Nikdo neodpovídá filtrům.">Zkus jiný segment nebo období. <Link href="/admin/novy/zaci" style={{ color: "var(--a-modra)" }}>Zobrazit všechny</Link></Prazdne>
          : <VyberZaku zaci={karty} naostro={z.nastaveni.emailyNaostro} exportHref={`/admin/novy/zaci/export${exportQ.toString() ? `?${exportQ}` : ""}`} demo={z.k.demo} />}
        <Link className="a2-btn a2-sek" href="/admin/novy/zaci/rodice" data-testid="a2-odkaz-rodice" style={{ alignSelf: "flex-start" }}>Rodiče</Link>
        <p className="a2-s">Tečky aktivace: e-mail ověřen · diagnostika · 1. trénink · návrat 2. den. Filtry: {filtryDoAdresy(f) || "7 dní, obě třídy"}.</p>
      </>
    );
  }
  return <Stranka sekce="zaci" titulek="Žáci" demo={demo}>{obsah}</Stranka>;
}
