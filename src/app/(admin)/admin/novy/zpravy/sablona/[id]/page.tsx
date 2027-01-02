import Link from "next/link";
import { notFound } from "next/navigation";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { NahledEmailu, PoslatZkusebni } from "@/components/admin2/NahledEmailu";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { automatickaZprava, KOMU } from "@/lib/admin2/automaticke-zpravy";
import { UKAZKY_PUSH } from "@/lib/push-zakum";
import { ChybiMigraceB, dopadSablon, nactiZpravy } from "@/lib/admin2/zpravy";
import { isoPred } from "@/lib/admin2/metriky";
import { nahledZpravy } from "@/lib/emaily/nahledy";

/** Detail jedné automatické zprávy: podoba, pravidlo slovy a výsledek za 30 dní (návrh schválený 1. 1. 2027). */
export const metadata = { title: "Zpráva · MateMax Admin" };

export default async function DetailZpravy({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const a = automatickaZprava(id);
  if (!a) notFound();
  const demo = sp.demo === "1";
  const drobky = [{ nazev: "Zprávy", href: `/admin/novy/zpravy${demo ? "?demo=1" : ""}` }];
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="zpravy" titulek={a.nazev} drobky={drobky} demo={demo}><ChybaMigrace /></Stranka>;

  const trida = sp.trida === "5" ? 5 : 9;
  // Premium má dvě podoby (Pas a měsíční), ostatní e-maily jednu
  const mesic = a.id === "premium" && sp.podoba === "mesic";
  const idNahledu = mesic ? "premium_mesic" : a.id;
  const nahled = a.nahled ? nahledZpravy(idNahledu, trida) : null;
  let dopad: ReturnType<typeof dopadSablon> = [], log = true;
  try { const { zpravy, stavy } = await nactiZpravy(z.k, { od: isoPred(30) }); dopad = dopadSablon(zpravy.filter((m) => a.sablony.includes(m.sablona)), stavy, z.dny); } catch (e) { if (!(e instanceof ChybiMigraceB)) throw e; log = false; }
  const s = (k: "odeslano" | "doruceno" | "kliknuto" | "problemy") => dopad.reduce((n, d) => n + d[k], 0);
  const lide = new Set(dopad.flatMap((d) => d.lide)).size, trenovali = new Set(dopad.flatMap((d) => d.lideTrenovali)).size;
  const adresa = (x: Record<string, string>) => `/admin/novy/zpravy/sablona/${a.id}?${new URLSearchParams({ ...(demo ? { demo: "1" } : {}), ...x })}`;
  const cisla: [string, string][] = [["Odesláno", String(s("odeslano"))], [a.kanal === "push" ? "Zobrazeno" : "Doručeno", String(s("doruceno"))], ["Kliknuto", String(s("kliknuto"))], ["Nedoručeno", String(s("problemy"))],
    ...(a.komu === "ty" || a.sablony.some((x) => x.startsWith("online_test")) ? [] : [["Trénovali do 2 dnů", lide ? `${trenovali} z ${lide}` : "0"] as [string, string]])];

  return (
    <Stranka sekce="zpravy" titulek={a.nazev} drobky={drobky} demo={demo}>
      <div className="a2-ck-detail" data-testid="a2-ck-detail">
        <div className="a2-sekce">
          {nahled ? (
            <>
              {(nahled.podleTridy || a.id === "premium") && (
                <div className="a2-cipy" role="group" aria-label="Podoba e-mailu">
                  {nahled.podleTridy && ([9, 5] as const).map((t) => <Link key={t} className="a2-cip" scroll={false} aria-current={trida === t ? "true" : undefined} href={adresa({ trida: String(t) })}>{t}. třída</Link>)}
                  {a.id === "premium" && ([["Pas", {}], ["Měsíční Premium", { podoba: "mesic" }]] as [string, Record<string, string>][]).map(([n, x]) => <Link key={n} className="a2-cip" scroll={false} aria-current={mesic === !!x.podoba ? "true" : undefined} href={adresa(x)}>{n}</Link>)}
                </div>
              )}
              <div className="a2-karta" style={{ padding: 12 }}>
                <span><span className="a2-s">Předmět</span><br /><b style={{ overflowWrap: "anywhere" }}>{nahled.predmet}</b></span>
                <NahledEmailu key={`${idNahledu}-${trida}`} html={nahled.html} nazev={a.nazev} />
                <span className="a2-s">Jména a čísla jsou ukázková, skutečný e-mail má údaje žáka.</span>
              </div>
            </>
          ) : UKAZKY_PUSH[a.id] ? (
            <div className="a2-karta" data-testid="a2-ck-push">
              <b>Upozornění do telefonu</b>
              {UKAZKY_PUSH[a.id].map((u) => <div key={u.titulek} className="a2-push"><span className="a2-radek a2-mezi" style={{ flexWrap: "nowrap", alignItems: "baseline" }}><b>{u.titulek}</b><span className="a2-s" style={{ flex: "none" }}>{u.kdy}</span></span><span>{u.text}</span></div>)}
              <span className="a2-s">Čísla a téma jsou ukázkové, appka doplní skutečné.</span>
            </div>
          ) : <div className="a2-karta"><b>Upozornění do telefonu</b><span className="a2-s">{a.komu === "zak" ? "Krátký text s výzvou k tréninku. Po klepnutí se otevře trénink." : "Přijde na zařízení, která máš zapnutá v Systému."}</span></div>}
        </div>

        <div className="a2-sekce" style={{ gap: 14 }}>
          <section className="a2-karta">
            <dl className="a2-ck-pravidlo">
              <dt>Komu</dt><dd>{KOMU[a.komu].nazev === "žák" ? "žákovi" : a.komu === "rodic" ? "rodiči" : "jen tobě"}</dd>
              <dt>Kdy</dt><dd>{a.kdy}</dd><dt>Podmínka</dt><dd>{a.podminka}</dd><dt>Jak často</dt><dd>{a.casto}</dd><dt>Kdo ne</dt><dd>{a.kdoNe}</dd>
            </dl>
          </section>
          {a.sablony.length > 0 && (
            <section className="a2-karta" data-testid="a2-ck-vysledek">
              <h2 className="a2-h3"><span>Posledních 30 dní</span></h2>
              {!log ? <span className="a2-s">Chybí migrace pro Zprávy.</span> : s("odeslano") + s("problemy") === 0 ? <span className="a2-s">Za tu dobu se neposlala.</span>
                : <dl className="a2-ck-cisla">{cisla.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>}
            </section>
          )}
          {nahled && <PoslatZkusebni id={idNahledu} trida={trida} />}
          {a.sablony.length > 0 && <Link className="a2-btn a2-sek" href={`/admin/novy/zpravy?tab=odeslane&sablona=${a.sablony.join(",")}${demo ? "&demo=1" : ""}`}>Komu přišla</Link>}
          {!a.sablony.length && a.komu === "ty" && <Link className="a2-btn a2-sek" href="/admin/novy/nastaveni/telefon">Nastavení upozornění</Link>}
        </div>
      </div>
    </Stranka>
  );
}
