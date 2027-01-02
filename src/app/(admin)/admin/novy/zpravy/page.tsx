import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import Schranka, { type PolozkaKarty } from "@/components/admin2/Schranka";
import { Prazdne, zaku } from "@/components/admin2/Prvky";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { zobraz } from "@/lib/admin2/sdileni";
import { kdy, doba } from "@/lib/admin2/cas";
import { malyVzorek, podil } from "@/lib/admin2/mala-cisla";
import { ChybiMigraceB, DRUHY_SCHRANKY, dopadSablon, dorucitelnost, kroky, nactiSchranku, nactiZpravy, nazevSablony, nazevStavu, type Polozka, type StavRadek, type Zprava } from "@/lib/admin2/zpravy";
import { isoPred, posunDen } from "@/lib/admin2/metriky";
import { pragueDateStr } from "@/lib/date";
import { Legenda, SloupceDnu } from "@/components/admin2/Grafy";
import TabulkaRazeni from "@/components/admin2/TabulkaRazeni";
import RadaDlazdic from "@/components/admin2/RadaDlazdic";
import { prehledZprav } from "@/lib/admin2/zpravy-prehled";
import { CoKdyChodi } from "@/components/admin2/CoKdy";
import { nactiCoKdy, nactiOdhlaseni } from "@/lib/admin2/co-kdy";
import { zpravaPodleSablony } from "@/lib/admin2/automaticke-zpravy";

/**
 * Zprávy (fáze B2, ZP-01 až ZP-08, ZP-13): Schránka, odeslané zprávy se stavy a šablony s dopadem. Odeslané a Šablony ve stylu
 * Wixu (mockup 8. 12. 2026): dlaždice 30 dní proti předchozím 30, zprávy po dnech, tabulky k řazení.
 * Co kdy chodí (návrh schválený 1. 1. 2027): kdo co dostane a proč, další dny, všechny automatické zprávy; nahradilo starou stránku E-maily.
 */
export const metadata = { title: "Zprávy · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;

const TABY = [["kdy", "Co kdy chodí"], ["schranka", "Schránka"], ["odeslane", "Odeslané"], ["sablony", "Dopad"]] as const;
const FILTRY_ODESLANE = [["vse", "Vše"], ["zak", "Žákům"], ["rodic", "Rodičům"], ["push", "Push"], ["problemy", "Problémy"]] as const;

export default async function Zpravy({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  const tab = TABY.some(([k]) => k === sp.tab) ? (sp.tab as string) : sp.druh || sp.stav ? "schranka" : "kdy"; // upozornění v telefonu vedou rovnou do Schránky
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="zpravy" titulek="Zprávy" demo={demo}><ChybaMigrace /></Stranka>;

  const zakMapa = new Map(z.zaci.map((x) => [x.id, x]));
  const jmeno = (uid: string | null) => { const x = uid ? zakMapa.get(uid) : undefined; return x ? zobraz(x, z.k.sdileni, z.ps).jmeno : null; };
  const komu = (m: Zprava) => {
    const j = jmeno(m.user_id);
    if (m.prijemce_typ === "rodic") return j ? `Rodič: ${j}` : z.k.sdileni ? "Rodič" : m.prijemce ?? "Rodič";
    if (m.prijemce_typ === "admin") return "Ty (test)";
    if (j) return j;
    return z.k.sdileni ? "Příjemce skrytý" : m.prijemce ?? (m.kanal === "push" ? "Anonymní odběr" : "Neznámý");
  };
  const odkaz = (zmeny: Record<string, string | null>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) q.set(k, v);
    for (const [k, v] of Object.entries(zmeny)) { if (v) q.set(k, v); else q.delete(k); }
    return `/admin/novy/zpravy${q.toString() ? `?${q}` : ""}`;
  };

  // Načtení dat (jen data v try/catch, JSX až potom)
  let data: { schranka: Polozka[]; zpravy: Zprava[]; stavy: Map<string, StavRadek[]> } | null = null;
  try {
    const [schranka, zz] = await Promise.all([
      nactiSchranku(z.k, { stav: "vse" }),
      tab === "schranka" || tab === "kdy" ? Promise.resolve({ zpravy: [] as Zprava[], stavy: new Map<string, StavRadek[]>() }) : nactiZpravy(z.k, { od: isoPred(61) }),
    ]);
    data = { schranka, ...zz };
  } catch (e) {
    if (!(e instanceof ChybiMigraceB)) throw e;
  }
  const chybi = !data;
  const { schranka, zpravy: zpravy60, stavy } = data ?? { schranka: [] as Polozka[], zpravy: [] as Zprava[], stavy: new Map<string, StavRadek[]>() };
  // Načítá se 60 dní kvůli srovnání; seznamy a dopad ukazují posledních 30
  const dnes = pragueDateStr();
  const od30 = posunDen(dnes, -29);
  const zpravy = zpravy60.filter((m) => pragueDateStr(new Date(m.odeslano_at)) >= od30);
  const prehled = tab === "schranka" || tab === "kdy" ? null : prehledZprav(zpravy60, stavy, z.dny, dnes);
  const dlazdiceZprav = prehled ? (
    <RadaDlazdic testid="a2-zp-dlazdice" dlazdice={prehled.dlazdice.map((d) => ({ ...d, text: d.format === "procenta" ? `${d.hodnota} %` : d.hodnota.toLocaleString("cs-CZ") }))} />
  ) : null;
  const pocetNovych = schranka.filter((p) => p.stav === "nove").length;
  let telo: React.ReactNode = null;
  {

    if (tab === "kdy") {
      telo = <CoKdyChodi d={await nactiCoKdy(z)} jmeno={jmeno} demo={demo} />;
    } else if (tab === "schranka") {
      const stav = sp.stav === "vyrizeno" ? "vyrizeno" : "nove";
      const druh = typeof sp.druh === "string" && sp.druh in DRUHY_SCHRANKY ? sp.druh : null;
      const vybrane = schranka.filter((p) => p.stav === stav && (!druh || p.druh === druh));
      const karty: PolozkaKarty[] = vybrane.map((p) => {
        const zak = p.user_id ? zakMapa.get(p.user_id) : undefined;
        const d = (p.detail ?? {}) as Record<string, unknown>;
        const kontext = p.druh === "odpoved" ? `Na: ${p.predmet?.replace(/^Re:\s*/i, "") ?? "e-mail"}${!zak && !z.k.sdileni && p.od ? ` · od ${p.od}` : ""}`
          : p.druh === "zpetna_vazba" ? `${d.hodnoceni ? `${d.hodnoceni} z 5` : ""}${Array.isArray(d.libi) && d.libi.length ? ` · líbí se: ${(d.libi as string[]).join(", ")}` : ""}`
          : p.druh === "chyba_ulohy" ? `Úloha ${p.uloha_id ?? "?"}${d.odpoved ? ` · odpověď žáka „${String(d.odpoved)}“` : ""}${d.duvod ? ` · ${DUVODY_CHYBY[String(d.duvod)] ?? String(d.duvod).replace(/_/g, " ")}` : ""}` : null;
        return {
          id: p.id, druh: p.druh, druhNazev: DRUHY_SCHRANKY[p.druh], kdo: zak ? zobraz(zak, z.k.sdileni, z.ps).jmeno : z.k.sdileni ? "Neznámý odesílatel" : p.od ?? "Anonym",
          zakId: zak?.id ?? null, trida: zak?.trida ?? null, kdy: kdy(p.created_at), text: p.text, kontext: kontext || null, ulohaId: p.uloha_id,
          nove: p.stav === "nove", mohuOdpovedet: p.druh === "odpoved" ? !!p.od || !!zak : !!zak,
        };
      });
      const pocty = (dr: string | null) => schranka.filter((p) => p.stav === stav && (!dr || p.druh === dr)).length;
      telo = (
        <>
          <div className="a2-cipy" role="group" aria-label="Stav">
            <Link className="a2-cip" aria-current={stav === "nove" ? "true" : undefined} href={odkaz({ tab: "schranka", stav: null, druh: null })}>Nové <b>{pocetNovych}</b></Link>
            <Link className="a2-cip" aria-current={stav === "vyrizeno" ? "true" : undefined} href={odkaz({ stav: "vyrizeno", druh: null })}>Vyřízené</Link>
            {(["odpoved", "zpetna_vazba", "chyba_ulohy"] as const).map((d) => <Link key={d} className="a2-cip" aria-current={druh === d ? "true" : undefined} href={odkaz({ druh: druh === d ? null : d })}>{DRUHY_SCHRANKY[d]} <b>{pocty(d)}</b></Link>)}
          </div>
          {karty.length === 0
            ? <Prazdne titulek={stav === "nove" ? "Nic nového." : "Zatím nic vyřízeného."}>Odpovědi na e-maily se sbírají od 27. 11. Přijímání odpovědí začne po nastavení poddomény v Resendu, do té doby chodí odpovědi jen do tvé schránky. Zpětná vazba z appky a nahlášené chyby chodí sem.</Prazdne>
            : <Schranka polozky={karty} naostro={z.nastaveni.emailyNaostro} />}
        </>
      );
    } else if (tab === "odeslane") {
      const filtr = FILTRY_ODESLANE.some(([k]) => k === sp.filtr) ? (sp.filtr as string) : "vse";
      const bezTestu = sp.testy !== "1";
      const jen = typeof sp.sablona === "string" && sp.sablona ? sp.sablona.split(",") : null;
      const vyber = zpravy.filter((m) => (!bezTestu || !m.testovaci) && (!jen || jen.includes(m.sablona)) && (filtr === "vse" || (filtr === "push" ? m.kanal === "push" : filtr === "problemy" ? kroky(m, stavy.get(m.id) ?? []).problem : m.prijemce_typ === filtr && m.kanal === "email")));
      const dor = dorucitelnost(zpravy);
      telo = (
        <>
          <div className="a2-cipy" role="group" aria-label="Filtr zpráv">
            {FILTRY_ODESLANE.map(([k, n]) => <Link key={k} className="a2-cip" aria-current={filtr === k ? "true" : undefined} href={odkaz({ filtr: k === "vse" ? null : k })}>{n}{k === "problemy" ? <b>{zpravy.filter((m) => kroky(m, stavy.get(m.id) ?? []).problem).length}</b> : null}</Link>)}
            {jen && <Link className="a2-cip" aria-current="true" href={odkaz({ sablona: null })} data-testid="a2-jen-sablona">Jen {zpravaPodleSablony(jen[0])?.nazev ?? nazevSablony(jen[0])} ✕</Link>}
            <Link className="a2-cip" aria-pressed={!bezTestu} href={odkaz({ testy: bezTestu ? "1" : null })}>{bezTestu ? "Ukázat testovací" : "Skrýt testovací"}</Link>
          </div>
          {dlazdiceZprav}
          <section className="a2-karta">
            <h2 className="a2-h2"><span>Zprávy po dnech</span><span>30 dní</span></h2>
            <SloupceDnu data={prehled!.poDnech.map((d) => ({ d: d.d, hodnoty: [d.zakum, d.rodicum, d.push], popis: `${d.d.slice(8, 10)}. ${Number(d.d.slice(5, 7))}.: žákům ${d.zakum}, rodičům ${d.rodicum}, push ${d.push}` }))} barvy={["var(--a-akcent)", "#F5A623", "#9C98E6"]} popis="Odeslané zprávy po dnech podle příjemce a kanálu" kazdy={5} vyska={160} testid="a2-zp-graf" />
            <Legenda polozky={[{ barva: "var(--a-akcent)", nazev: "e-mail žákům" }, { barva: "#F5A623", nazev: "e-mail rodičům" }, { barva: "#9C98E6", nazev: "push" }]} />
          </section>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <section className="a2-sekce">
              <h2 className="a2-h2">Za 30 dní · {vyber.length}</h2>
              {vyber.length === 0 ? <Prazdne titulek="Žádné zprávy.">Log zpráv běží od 27. 11. Starší e-maily jsou na časové ose u žáka.</Prazdne> : (
                <TabulkaRazeni popis="Odeslané zprávy" testid="a2-odeslane" minSirka={640} radky={vyber.slice(0, 300).map((m) => {
                  const kr = kroky(m, stavy.get(m.id) ?? []);
                  const posledni = (stavy.get(m.id) ?? []).at(-1);
                  const textStavu = kr.problem ? `${nazevStavu(m.stav)}${posledni?.detail && STAV_DETAIL.has(m.stav) ? `: ${posledni.detail}` : ""}` : kr.odpoved ? `odpověděl za ${doba(m.odeslano_at, (stavy.get(m.id) ?? []).find((x) => x.stav === "odpovezeno")?.cas ?? m.stav_at)}` : nazevStavu(m.stav).toLowerCase();
                  return {
                    id: m.id,
                    bunky: {
                      komu: { v: komu(m), z: <span style={{ fontWeight: 700 }}>{m.user_id && zakMapa.has(m.user_id) ? <Link href={`/admin/novy/zaci/${m.user_id}?tab=zpravy`} style={{ color: "var(--a-modra)" }}>{komu(m)}</Link> : komu(m)}</span> },
                      co: { v: m.predmet ?? nazevSablony(m.sablona), z: <span><span style={{ display: "block", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }}>{m.predmet ?? nazevSablony(m.sablona)}</span><span className="a2-s">{m.kanal === "push" ? "push" : "e-mail"} · {nazevSablony(m.sablona)}{m.testovaci ? " · test" : ""}</span></span> },
                      kdy: { v: m.odeslano_at, z: <span className="a2-s">{kdy(m.odeslano_at)}</span> },
                      stav: { v: kr.problem ? 0 : kr.odpoved ? 4 : kr.kliknuto ? 3 : kr.doruceno ? 2 : 1, z: (
                        <span data-testid="a2-zprava" style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                          <span className="a2-tecky" aria-label={`Stav: ${nazevStavu(m.stav)}`} title={nazevStavu(m.stav)}><b className={kr.odeslano ? "ok" : "sp"} /><b className={kr.problem ? "sp" : kr.doruceno ? "ok" : ""} /><b className={kr.kliknuto ? "ok" : ""} /><b className={kr.odpoved ? "ok" : ""} /></span>
                          <span className="a2-s" style={kr.problem ? { color: "var(--a-spatne)", fontWeight: 800 } : undefined}>{textStavu}</span>
                        </span>
                      ) },
                    },
                  };
                })} sloupce={[{ klic: "komu", nazev: "Komu" }, { klic: "co", nazev: "Zpráva" }, { klic: "kdy", nazev: "Kdy", sestupne: true }, { klic: "stav", nazev: "Stav", cislo: true }]} />
              )}
              <p className="a2-s">Tečky: odesláno · doručeno (u push zobrazeno) · kliknuto · odpověděl. Otevření jsou jen orientační, proto je neukazuju jako tečku. Řazení podle stavu: od problémů po odpovědi.</p>
            </section>
            <section className="a2-sekce">
              <h2 className="a2-h2">Doručitelnost · 30 dní</h2>
              <div className="a2-karta" data-testid="a2-dorucitelnost">
                <div className="a2-radek a2-mezi"><span className="a2-t">{dor.vraceno + dor.spam === 0 ? "V pořádku" : "Pozor na adresy"}</span><span className={`a2-stitek ${dor.vraceno + dor.spam === 0 ? "ok" : "pozor"}`}>{podil(dor.vraceno + dor.spam, dor.celkem)}</span></div>
                <span className="a2-s">Vráceno {dor.vraceno} · spam {dor.spam} · potlačeno {dor.potlaceno} · neodešlo {dor.selhalo} (z {dor.celkem} e-mailů)</span>
                <span className="a2-s">Vrácená adresa a spam: appka tomu žákovi další připomínky neposílá.</span>
              </div>
            </section>
          </div>
        </>
      );
    } else {
      const dopad = dopadSablon(zpravy, stavy, z.dny), odhl = await nactiOdhlaseni(z.k);
      telo = (
        <>
          {dlazdiceZprav}
          <p className="a2-s">Za posledních 30 dní, bez testovacích zpráv. Trénovali do 48 h = kolik různých žáků po zprávě trénovalo (den zprávy nebo dva další dny; u reportu rodičům dítě). Klepnutím na záhlaví seřadíš.</p>
          {dopad.length === 0 ? <Prazdne titulek="Zatím žádná data.">Log zpráv běží od 27. 11., první čísla budou po prvních připomínkách (denně 16:00).</Prazdne> : (
            <TabulkaRazeni popis="Šablony a jejich dopad" testid="a2-sablony" minSirka={860} vychozi={{ klic: "odeslano", sestupne: true }} radky={dopad.map((d) => {
              const pDor = d.odeslano ? Math.round((d.doruceno / d.odeslano) * 100) : null, pKlik = d.doruceno ? Math.round((d.kliknuto / d.doruceno) * 100) : null, pTr = d.zaci ? Math.round((d.trenovali / d.zaci) * 100) : null;
              return {
                id: d.sablona,
                bunky: {
                  sablona: { v: d.nazev, z: <span><b>{d.nazev}</b>{malyVzorek(d.zaci) ? <span className="a2-maly" style={{ marginLeft: 6 }}>malý vzorek</span> : null}<br /><span className="a2-s">{d.kanal === "push" ? "push" : "e-mail"}</span></span> },
                  odeslano: { v: d.odeslano, z: <b>{d.odeslano}</b> },
                  doruceno: { v: pDor, z: pDor === null ? "–" : `${pDor} %` },
                  kliknuto: { v: pKlik, z: pKlik === null ? "–" : `${pKlik} %` },
                  odpovedi: { v: d.odpovedi, z: d.odpovedi },
                  problemy: { v: d.problemy, z: d.problemy ? <span className="a2-stitek spatne">{d.problemy}</span> : <span className="a2-s">0</span> },
                  trenovali: { v: pTr, z: <span title={`${d.trenovali} z ${d.zaci} žáků`}><b>{pTr === null ? "–" : `${pTr} %`}</b> <span className="a2-s">({d.trenovali} z {d.zaci})</span></span> },
                  lide: { v: null, z: <span className="a2-radek" style={{ gap: 4, justifyContent: "flex-end", flexWrap: "nowrap" }}>
                    {d.lide.length > 0 && <Link className="a2-btn a2-sek a2-male" href={`/admin/novy/zaci?ids=${d.lide.join(",")}`}>Komu</Link>}
                    {d.lideTrenovali.length > 0 && <Link className="a2-btn a2-sek a2-male" href={`/admin/novy/zaci?ids=${d.lideTrenovali.join(",")}`}>Trénovali</Link>}
                  </span> },
                },
              };
            })} sloupce={[
              { klic: "sablona", nazev: "Šablona" }, { klic: "odeslano", nazev: "Odesláno", cislo: true }, { klic: "doruceno", nazev: "Doručeno", cislo: true }, { klic: "kliknuto", nazev: "Kliknuto", cislo: true },
              { klic: "odpovedi", nazev: "Odpovědi", cislo: true }, { klic: "problemy", nazev: "Problémy", cislo: true }, { klic: "trenovali", nazev: "Trénovali do 48 h", cislo: true }, { klic: "lide", nazev: "Žáci", cislo: true },
            ]} />
          )}
          <div className="a2-karta" data-testid="a2-odhlaseni"><span className="a2-t">Odhlášení za 30 dní</span><span className="a2-s">Připomínky si odhlásilo {zaku(odhl.zaci)}{odhl.po ? `, nejčastěji po e-mailu „${odhl.po}“` : ""}. Přehled pro rodiče: {odhl.rodice}.</span></div>
          <Link className="a2-btn a2-akc" href="/admin/novy/zpravy/hromadne" style={{ alignSelf: "flex-start" }}>Hromadné odeslání</Link>
        </>
      );
    }
  }

  return (
    <Stranka sekce="zpravy" titulek="Zprávy" demo={demo}>
      <nav className="a2-zalozky" aria-label="Části Zpráv">
        {TABY.map(([k, n]) => <Link key={k} href={odkaz({ tab: k === "kdy" ? null : k, stav: null, druh: null, filtr: null, sablona: null })} aria-current={tab === k ? "page" : undefined} data-testid={`a2-tab-${k}`}>{n}{k === "schranka" && pocetNovych ? ` (${pocetNovych})` : ""}</Link>)}
      </nav>
      {chybi ? <Prazdne titulek="Chybí migrace pro Zprávy.">V Supabase → SQL Editor spusť supabase/migrations/20261128_admin_b1.sql. Do té doby můžeš zapnout demo data.</Prazdne> : telo}
    </Stranka>
  );
}

const STAV_DETAIL = new Set(["vraceno", "selhalo", "potlaceno"]);
const DUVODY_CHYBY: Record<string, string> = { spatny_vysledek: "špatný výsledek", nejasne_zadani: "nejasné zadání", chyba_obrazku: "chyba v obrázku", jine: "jiné" };
