import Link from "next/link";
import { notFound } from "next/navigation";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import AkceZaka from "@/components/admin2/AkceZaka";
import { Prazdne, TridaStitek } from "@/components/admin2/Prvky";
import { RadaRozbal } from "@/components/admin2/Rada";
import { RadaTab, SjedNa } from "@/components/admin2/RadaTab";
import { malym, KalendarTreninku, KamDosel, KrokyCesty, OdhadBodu, PruhPremium, TemataZaka } from "@/components/admin2/KartaZaka";
import { dalsiKrok, vetaZaka } from "@/lib/admin2/dalsi-krok";
import { odhadZaka } from "@/lib/admin2/odhad";
import { nactiTesty } from "@/lib/admin2/rodiny";
import { UkolRadek, NovyUkol } from "@/components/admin2/Ukoly";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { jeZablokovany, NAZEV_STAVU, posunDen, dnyMezi, denZ, stavZaka, uspesnost } from "@/lib/admin2/metriky";
import { nazevZdroje } from "@/lib/admin2/nastaveni";
import { zobraz, skryjEmail } from "@/lib/admin2/sdileni";
import { nactiOsu, type TypUdalosti } from "@/lib/admin2/osa";
import { prezdivkaUctu } from "@/lib/prezdivka";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { zapisAudit } from "@/lib/admin-audit";
import { stavAdmina } from "@/lib/admin2/auth";
import { pragueDateStr } from "@/lib/date";
import type { Zak } from "@/lib/admin2/typy";
import { DRUHY_SCHRANKY, kroky as krokyZpravy, nazevSablony, nazevStavu, platbyZaka, zpravyZaka } from "@/lib/admin2/zpravy";
import { kdy } from "@/lib/admin2/cas";
import { pristiEmailZaka } from "@/lib/admin2/co-kdy";
import { PristiEmailZaka } from "@/components/admin2/CoKdy";
import { ZalozkaRodina, ZalozkaTesty, ZalozkaUceni } from "@/components/admin2/KartaUceni";
import ZalozkaHexik from "@/components/admin2/ZalozkaHexik";
import NeresitPlatbu from "@/components/admin2/NeresitPlatbu";
import { nactiNedokoncene } from "@/lib/admin2/nedokoncene";
import { nactiHexikZaka } from "@/lib/admin2/hexik-zak";

/**
 * Karta žáka jako jedna stránka bez záložek (druhé kolo adminu, návrh schválený 30. 12. 2026): kdo to je a jestli má
 * Premium, jedna věta a tlačítko podle situace, trénink, odhad bodů, témata, co se dělo. Zbytek jsou řádky, které se
 * rozbalí na místě (?tab=…). Kdo ještě nezačal, místo prázdných grafů ukazuje, kam v appce došel.
 * Otevření karty se zapisuje do auditu.
 */
export const metadata = { title: "Žák · MateMax Admin" };
type P = Promise<{ id: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

const RADY = ["osa", "uceni", "zpravy", "testy", "rodina", "hexik", "platby"] as const;
const TYPY: [TypUdalosti | "", string][] = [["", "Vše"], ["trenink", "Trénink"], ["zpravy", "Zprávy"], ["platby", "Platby"], ["ucet", "Účet"], ["admin", "Admin"]];
const cas = (iso: string | null) => (iso ? new Date(iso).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const za = (od: string, doo: string | null) => { if (!doo) return ""; const m = Math.round((Date.parse(doo) - Date.parse(od)) / 60000); return m < 60 ? `za ${Math.max(0, m)} min` : m < 1440 ? `za ${Math.round(m / 60)} h` : `za ${Math.round(m / 1440)} d`; };

export default async function KartaZaka({ params, searchParams }: { params: P; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const demo = sp.demo === "1";
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const rada = RADY.find((k) => k === sp.tab) ?? null;
  let titulek = "Žák";
  let obsah: React.ReactNode;
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="zaci" titulek="Žák" drobky={[{ nazev: "Žáci", href: "/admin/novy/zaci" }]} demo={demo}><ChybaMigrace /></Stranka>;
  {
    let zak: Zak | undefined = z.zaci.find((x) => x.id === id);
    let vyloucen: string | null = null;
    let meta: Record<string, unknown> = {}, appMeta: Record<string, unknown> = {}, deaktivovan = false;
    if (!z.k.demo && supabaseAdmin) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(id);
      const u = data.user;
      if (!u && !zak) notFound();
      if (u) {
        meta = u.user_metadata ?? {}; appMeta = u.app_metadata ?? {};
        deaktivovan = jeZablokovany(u as { banned_until?: string | null });
        if (!zak) {
          vyloucen = appMeta.testovaci ? "Testovací účet: nikde se nepočítá." : "Účet se nepočítá (admin).";
          zak = { id, email: u.email ?? null, jmeno: (meta.first_name as string) || null, trida: Number(meta.trida) === 5 ? 5 : 9, registrace: u.created_at, zdroj: (meta.zdroj as string) ?? null, odkud: (meta.odkud as string) ?? null, email_overen: u.email_confirmed_at ?? null, posledni_prihlaseni: u.last_sign_in_at ?? null, diagnostika: null, prvni_trenink: null, posledni_aktivita: null, dny_7: 0, dny_celkem: 0, odpovedi: 0, spravne: 0, vratil_2den: false, premium: "zdarma", premium_do: null, souhlas_podminky: null, souhlas_novinky: null, prezdivka: (meta.prezdivka as string) ?? null, rodic_email: null, propojeno_vysledky: null, odhlasen_emaily: false };
        }
      }
      const s = await stavAdmina();
      if (s.ok) await zapisAudit({ adminId: s.user.id, akce: "karta_otevrena", cilUserId: id });
    }
    if (!zak) notFound();
    const dnes = pragueDateStr();
    const zz = zobraz(zak, z.k.sdileni, z.ps);
    titulek = zz.jmeno;
    const zdroj = nazevZdroje(zak.zdroj, z.nastaveni.kampane);
    const osa = await nactiOsu(zak, z.k);
    const stav = stavZaka(zak, z.nastaveni, dnes);
    const u = uspesnost(zak);
    // 3 dny v týdnu: první den, kdy měl za posledních 7 dní 3 dny s tréninkem
    const dnyZaka = [...(z.dny.get(id) ?? [])].sort();
    const tri = dnyZaka.find((d) => dnyZaka.filter((x) => x <= d && x >= posunDen(d, -6)).length >= 3) ?? null;
    const regDen = denZ(zak.registrace);
    const aktivace: { nazev: string; kdy: string | null; ok: boolean; pozn?: string }[] = [
      { nazev: "Registrace", kdy: zak.registrace, ok: true },
      { nazev: "Potvrzení e-mailu", kdy: zak.email_overen, ok: !!zak.email_overen },
      { nazev: "Diagnostika", kdy: zak.diagnostika, ok: !!zak.diagnostika },
      { nazev: "1. trénink", kdy: zak.prvni_trenink, ok: !!zak.prvni_trenink },
      { nazev: "Návrat 2. den", kdy: zak.vratil_2den ? `${posunDen(regDen, 1)}T12:00:00Z` : null, ok: zak.vratil_2den, pozn: !zak.vratil_2den && dnyMezi(regDen, dnes) >= 2 ? `nevrátil se${zak.posledni_aktivita && zak.posledni_aktivita > posunDen(regDen, 1) ? `, další trénink ${new Date(zak.posledni_aktivita + "T12:00:00").toLocaleDateString("cs-CZ")}` : ""}` : undefined },
      { nazev: "3 dny v týdnu", kdy: tri ? `${tri}T12:00:00Z` : null, ok: !!tri, pozn: tri ? undefined : `zatím ${zak.dny_7} za posledních 7 dní` },
      { nazev: "Stránka Premium", kdy: osa.premiumVidel, ok: !!osa.premiumVidel },
      { nazev: "Platba", kdy: null, ok: zak.premium === "stripe" || zak.premium === "pas", pozn: zak.premium === "stripe" ? "platí přes Stripe" : zak.premium === "pas" ? "Pas do přijímaček" : undefined },
    ];
    const nejblizsiTyp = typeof sp.typ === "string" ? (sp.typ as TypUdalosti) : "";
    const vyber = zak;
    const [ukoly, pozn] = z.k.demo || !supabaseAdmin ? [[], []] as const : await Promise.all([
      supabaseAdmin.from("admin_ukoly").select("id, nazev, popis, stav, termin").contains("zaci", [id]).neq("stav", "hotovo").limit(10).then((r) => r.data ?? []),
      supabaseAdmin.from("admin_poznamky").select("id, text, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(5).then((r) => r.data ?? []),
    ]);
    const prezdivka = prezdivkaUctu(id, meta);
    const zacal = zak.dny_celkem > 0 || !!zak.diagnostika;
    const [zpr, testy, platby, odhad, hexik, nedokoncene, pristi] = await Promise.all([
      zpravyZaka(z.k, id), nactiTesty(z.k, id), platbyZaka(z.k, id), zacal ? odhadZaka(z.k, zak) : null,
      rada === "hexik" ? nactiHexikZaka(z.k, id, vyber.trida, new Set(dnyZaka), dnes) : null,
      vyloucen ? [] : nactiNedokoncene(z.zaci, z.k, id),
      rada === "zpravy" && !vyloucen ? pristiEmailZaka(z, vyber).catch((e) => { console.error("[admin2] příští e-mail", e); return null; }) : null,
    ]);
    const zaklad = `/admin/novy/zaci/${id}`;
    const temata = osa.temata.filter((t) => t.n > 0).map((t) => ({ nazev: t.nazev, pct: Math.round((t.ok / t.n) * 100), n: t.n }));
    const noveOdZaka = zpr.schranka.filter((p) => p.stav === "nove").length;
    const hotovo = aktivace.filter((x) => x.ok).length;
    const krok = vyloucen ? null : dalsiKrok(vyber, stav, !!osa.premiumVidel, new Date(), nedokoncene[0] ?? null);
    const pocty = new Map<string, number>();
    for (const x of z.aktivita) if (x.user_id === id && x.druh !== "diagnostika") pocty.set(x.den, (pocty.get(x.den) ?? 0) + x.pocet);

    const osaVypis = (omezit?: number) => {
      const navstevy = osa.navstevy.map((n) => ({ ...n, polozky: n.polozky.filter((p) => !nejblizsiTyp || p.typ === nejblizsiTyp) })).filter((n) => n.polozky.length || (!nejblizsiTyp && n.minut));
      const vypis = omezit ? navstevy.slice(0, omezit) : navstevy;
      return (
        <div className="a2-osa" data-testid="a2-osa">
          {vypis.map((n) => (
            <div key={n.od + n.nazev}>
              <div className="n">{n.nazev}</div>
              {n.polozky.map((p, i) => <div key={i} className="p"><time dateTime={p.cas}>{new Date(p.cas).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" })}</time><span>{p.text}</span></div>)}
              {!n.polozky.length && <div className="p"><time /><span className="a2-s">V appce bez dokončené aktivity</span></div>}
            </div>
          ))}
          {(!omezit || !nejblizsiTyp) && osa.predRegistraci.length > 0 && (!omezit || vypis.length < omezit + 1) && (
            <div>
              <div className="n">Před registrací na stejném zařízení, {new Date(osa.predRegistraci[0].cas).toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" })}</div>
              {osa.predRegistraci.map((p, i) => <div key={i} className="p"><time>{new Date(p.cas).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" })}</time><span>{p.text}</span></div>)}
            </div>
          )}
          {!vypis.length && !osa.predRegistraci.length && <Prazdne titulek="Zatím nic.">Časová osa se plní od registrace. Cesta před registrací se měří od 27. 11. 2026.</Prazdne>}
        </div>
      );
    };

    obsah = (
      <>
        <SjedNa klic={rada} />
        {vyloucen && <div className="a2-banner" style={{ background: "var(--a-pozor-slaby)", color: "var(--a-pozor)" }}>{vyloucen}</div>}
        <div className="a2-dva">
          <div className="a2-sekce" style={{ gap: 14 }}>
            <section className="a2-karta" style={{ gap: 12, padding: 16 }} data-testid="a2-karta-hlavicka">
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <span className={`a2-av t${vyber.trida}`} style={{ width: 52, height: 52, fontSize: 18 }}>{zz.jmeno.replace("Žák ", "").slice(0, 2)}</span>
                <div style={{ minWidth: 0 }}>
                  <b style={{ fontSize: 21, lineHeight: 1.2, overflowWrap: "anywhere" }}>{zz.jmeno}</b>
                  <div className="a2-radek" style={{ gap: 6, marginTop: 2 }}><TridaStitek t={vyber.trida} /><span className={`a2-stitek ${stav === "aktivni" ? "ok" : stav === "usina" ? "pozor" : stav === "novy" ? "" : "seda"}`}>{NAZEV_STAVU[stav]}</span></div>
                </div>
              </div>
              {nedokoncene.map((n) => (
                <div key={n.platba} className="a2-pruhpremium a2-nedokoncena" data-druh="pas" data-testid="a2-pruh-platba">
                  <div style={{ minWidth: 0 }}><b>Nedokončená platba, {n.castka.toLocaleString("cs-CZ")}{"\u00a0"}Kč</b><span>{n.nazev}, {kdy(n.cas)}{n.napsano ? `. Napsáno ${kdy(n.napsano)}` : ""}</span></div>
                  <NeresitPlatbu userId={id} platba={n.platba} demo={z.k.demo} />
                </div>
              ))}
              <PruhPremium zak={vyber} platby={platby} videl={osa.premiumVidel ?? nedokoncene.find((n) => n.co !== "online_test")?.cas ?? null} />
              <p style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.4 }} data-testid="a2-shrnuti">{vetaZaka(vyber, osa.nejslabsi?.nazev ?? null, dnes)}</p>
              <AkceZaka id={id} jmeno={zz.jmeno} trida={vyber.trida} premium={vyber.premium} premiumDo={vyber.premium_do} naostro={z.nastaveni.emailyNaostro} testovaci={!!appMeta.testovaci} deaktivovan={deaktivovan} prezdivka={(meta.prezdivka as string) ?? ""} demo={z.k.demo} otevrit={sp.akce === "email" ? "email" : sp.akce === "premium" ? "premium" : undefined} krok={krok} />
            </section>
            {!zacal ? <KamDosel kroky={aktivace} /> : (
              <>
                <KalendarTreninku pocty={pocty} dny={dnyZaka} dnes={dnes} posledni={vyber.posledni_aktivita} />
                <OdhadBodu odhad={odhad} />
                <TemataZaka temata={temata.length ? temata : (odhad?.temata ?? []).map((t) => ({ nazev: t.label, pct: Math.round((t.body / Math.max(1, t.max)) * 100), n: null }))} />
              </>
            )}
          </div>
          <div className="a2-sekce" style={{ gap: 14 }}>
            <section className="a2-karta" style={{ gap: 4 }} id="k-osa" data-testid="a2-co-delal">
              <h2 className="a2-h3"><span>Co se dělo</span><Link href={rada === "osa" ? zaklad : `${zaklad}?tab=osa`} scroll={false}>{rada === "osa" ? "jen poslední" : "celá osa"}</Link></h2>
              {rada === "osa" && (
                <div className="a2-cipy" role="group" aria-label="Typ událostí" style={{ margin: "6px 0" }}>
                  {TYPY.map(([k, n]) => <Link key={k} className="a2-cip" scroll={false} aria-current={nejblizsiTyp === k ? "true" : undefined} href={`${zaklad}?tab=osa${k ? `&typ=${k}` : ""}`}>{n}</Link>)}
                </div>
              )}
              {osaVypis(rada === "osa" ? undefined : 2)}
              {rada === "osa" && <p className="a2-s">Jedna návštěva jsou signály z appky s mezerou nejvýš 30 minut.</p>}
            </section>
            <div className="a2-seznam" data-testid="a2-rady">
              <RadaTab klic="uceni" otevreno={rada === "uceni"} zaklad={zaklad} ikona="uceni" nazev="Učení podrobně" popis={u !== null ? `${u} % správně z ${vyber.odpovedi} odpovědí` : "Zatím žádné odpovědi"}><ZalozkaUceni k={z.k} zak={vyber} dny={z.dny} pseudonym={z.ps.get(id) ?? "Žák"} /></RadaTab>
              <RadaTab klic="zpravy" otevreno={rada === "zpravy"} zaklad={zaklad} ikona="zpravy" ton={noveOdZaka ? "pozor" : ""} nazev="Zprávy" popis={`${zpr.zpravy.length ? `${zpr.zpravy.length} ${zpr.zpravy.length === 1 ? "odeslaná" : zpr.zpravy.length < 5 ? "odeslané" : "odeslaných"}` : "Zatím žádná"}${noveOdZaka ? `, ${noveOdZaka} ${noveOdZaka === 1 ? "nová" : noveOdZaka < 5 ? "nové" : "nových"} od žáka` : ""}`}>
                <div className="a2-sekce" data-testid="a2-zpravy-zaka">
                  <PristiEmailZaka p={pristi} demo={demo} />
                  {zpr.chybi ? <Prazdne titulek="Chybí migrace pro Zprávy.">Spusť supabase/migrations/20261128_admin_b1.sql.</Prazdne> : (
                    <>
                      {zpr.schranka.length > 0 && (
                        <>
                          <h2 className="a2-h3"><span>Od žáka</span><Link href="/admin/novy/zpravy?tab=schranka">Schránka</Link></h2>
                          {zpr.schranka.map((p) => <div key={p.id} className={`a2-karta${p.stav === "nove" ? " a2-nova" : ""}`}><div className="a2-radek a2-mezi"><b>{DRUHY_SCHRANKY[p.druh]}</b><span className="a2-s">{kdy(p.created_at)}{p.stav === "vyrizeno" ? " · vyřízeno" : ""}</span></div>{p.text && <div className="a2-bublina">{p.text}</div>}</div>)}
                        </>
                      )}
                      <h2 className="a2-h3"><span>Odeslané zprávy ({zpr.zpravy.length})</span></h2>
                      {zpr.zpravy.length === 0 ? <Prazdne titulek="Zatím nic.">Log zpráv běží od 27. 11. 2026. Starší e-maily jsou na časové ose.</Prazdne> : (
                        <div className="a2-karta">
                          {zpr.zpravy.map((m) => { const kr = krokyZpravy(m, zpr.stavy.get(m.id) ?? []); const hist = zpr.stavy.get(m.id) ?? []; return (
                            <div key={m.id} className="a2-zprava">
                              <span className="a2-t">{m.predmet ?? nazevSablony(m.sablona)}{m.prijemce_typ === "rodic" ? " (rodiči)" : ""}</span>
                              <span className="a2-tecky" title={nazevStavu(m.stav)}><b className={kr.odeslano ? "ok" : "sp"} /><b className={kr.problem ? "sp" : kr.doruceno ? "ok" : ""} /><b className={kr.kliknuto ? "ok" : ""} /><b className={kr.odpoved ? "ok" : ""} /></span>
                              <span className="a2-s" style={{ gridColumn: "1 / -1" }}>{m.kanal === "push" ? "push" : "e-mail"} · {cas(m.odeslano_at)} · {hist.filter((s) => s.stav !== "odeslano").map((s) => `${nazevStavu(s.stav).toLowerCase()} ${za(m.odeslano_at, s.cas)}`).join(" · ") || nazevStavu(m.stav).toLowerCase()}{m.testovaci ? " · test" : ""}</span>
                            </div>
                          ); })}
                        </div>
                      )}
                      <p className="a2-s">Tečky zleva: odesláno, doručeno, kliknuto, odpověď.</p>
                    </>
                  )}
                </div>
              </RadaTab>
              <RadaTab klic="testy" otevreno={rada === "testy"} zaklad={zaklad} ikona="testy" nazev="Testy nanečisto" popis={testy[0] ? `${testy[0].n}. test${testy[0].celkem ? `: ${testy[0].celkem.pts} z ${testy[0].celkem.max} bodů` : ""}` : vyber.propojeno_vysledky ? "Propojeno, výsledky zatím nepřišly" : "Zatím žádný"}><ZalozkaTesty k={z.k} zak={vyber} /></RadaTab>
              <RadaTab klic="rodina" otevreno={rada === "rodina"} zaklad={zaklad} ikona="zaci" nazev="Rodina" popis={vyber.rodic_email ? "E-mail rodiče zadaný" : "Rodič nezadaný"}><ZalozkaRodina k={z.k} zak={vyber} zaci={z.zaci} ps={z.ps} /></RadaTab>
              <RadaTab klic="hexik" otevreno={rada === "hexik"} zaklad={zaklad} ikona="hexik" nazev="Hexík" popis="Etapa, krystaly, truhly a mise">{hexik && <ZalozkaHexik h={hexik} />}</RadaTab>
              <RadaTab klic="platby" otevreno={rada === "platby"} zaklad={zaklad} ikona="penize" nazev="Platby" popis={platby.length ? `${platby.length} ${platby.length === 1 ? "platba" : platby.length < 5 ? "platby" : "plateb"}, celkem ${platby.reduce((a, p) => a + (p.druh === "zaplaceno" ? p.castka : -p.castka), 0).toLocaleString("cs-CZ")} Kč` : "Zatím žádná"}>
                {platby.map((p, i) => <span key={i} className="a2-radek a2-mezi"><span>{p.druh === "zaplaceno" ? "Zaplaceno" : "Vráceno"}, {cas(p.cas)}</span><b>{p.castka.toLocaleString("cs-CZ")} {p.mena === "CZK" ? "Kč" : p.mena}</b></span>)}
                <span className="a2-s">Platby se ukládají od 27. 11. 2026, starší jsou ve Stripe.</span>
              </RadaTab>
              {zacal && <RadaRozbal testid="a2-cesta" ikona="cesta" nazev="Cesta v appce" popis={hotovo === aktivace.length ? "Všech 8 kroků hotovo" : `${hotovo} z 8, chybí ${aktivace.filter((x) => !x.ok).map((x) => malym(x.nazev)).join(", ")}`}><KrokyCesty kroky={aktivace} od={vyber.registrace} /></RadaRozbal>}
              <RadaRozbal testid="a2-poznamky" ikona="obsah" nazev="Poznámky a úkoly" popis={pozn.length + ukoly.length ? `${pozn.length} ${pozn.length === 1 ? "poznámka" : pozn.length > 1 && pozn.length < 5 ? "poznámky" : "poznámek"}, ${ukoly.length} ${ukoly.length === 1 ? "úkol" : ukoly.length > 1 && ukoly.length < 5 ? "úkoly" : "úkolů"}` : "Zatím nic"}>
                {pozn.map((p) => <span key={p.id as number} className="a2-s"><b>{new Date(p.created_at as string).toLocaleDateString("cs-CZ")}:</b> {p.text as string}</span>)}
                {ukoly.map((x) => <UkolRadek key={x.id as number} id={x.id as number} nazev={x.nazev as string} popis={x.popis as string | null} stav={x.stav as string} termin={x.termin as string | null} />)}
                {!z.k.demo && <NovyUkol zaci={[id]} />}
              </RadaRozbal>
              <RadaRozbal testid="a2-kontakt" ikona="zamek" nazev="Kontakt a souhlasy" popis={`E-mail ${vyber.email_overen ? "ověřený" : "neověřený"}, novinky ${vyber.odhlasen_emaily ? "odhlášené" : vyber.souhlas_novinky === null ? "neevidováno" : vyber.souhlas_novinky ? "ano" : "ne"}`}>
                <dl className="a2-udaje">
                  {!z.k.sdileni && <><dt>E-mail</dt><dd>{zz.email}</dd></>}
                  <dt>Registrace</dt><dd>{cas(vyber.registrace)}, {zdroj}{vyber.odkud ? `, podle dotazníku ${vyber.odkud}` : ""}</dd>
                  <dt>Zařízení</dt><dd>{osa.zarizeni === "mobil" ? "mobil" : osa.zarizeni ? "počítač" : "neznámé"}</dd>
                  <dt>Přezdívka</dt><dd>{prezdivka}</dd>
                  <dt>Podmínky</dt><dd>{vyber.souhlas_podminky ? `souhlas ${new Date(vyber.souhlas_podminky).toLocaleDateString("cs-CZ")}` : "registrace před 27. 11. 2026, neevidováno"}</dd>
                  <dt>E-mail rodiče</dt><dd>{skryjEmail(vyber.rodic_email, z.k.sdileni) ?? "nemá"}</dd>
                </dl>
              </RadaRozbal>
            </div>
          </div>
        </div>
      </>
    );
  }
  return <Stranka sekce="zaci" titulek={titulek} drobky={[{ nazev: "Žáci", href: "/admin/novy/zaci" }]} demo={demo}>{obsah}</Stranka>;
}
