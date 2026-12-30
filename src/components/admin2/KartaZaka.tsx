/** Bloky karty žáka (druhé kolo adminu, návrh schválený 30. 12. 2026). Serverové, jen kreslí předaná data. */
import { Prazdne } from "./Prvky";
import { dnuTreninku, dnyMezi, posunDen } from "@/lib/admin2/metriky";
import { druhPremium } from "@/lib/admin2/nakupy";
import type { OdhadDitete } from "@/lib/odhad-server";
import type { Zak } from "@/lib/admin2/typy";

const TZ = "Europe/Prague";
const datum = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("cs-CZ", { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric" });
const den = (iso: string) => new Date(iso).toLocaleDateString("cs-CZ", { timeZone: TZ, day: "numeric", month: "numeric" });

/** Co má za Premium, kdy to koupil a za kolik. */
export function PruhPremium({ zak, platby, videl }: { zak: Zak; platby: { druh: string; castka: number; cas: string }[]; videl: string | null }) {
  const d = druhPremium(zak.premium), koupe = platby.find((p) => p.druh === "zaplaceno");
  const konec = zak.premium_do ? new Date(zak.premium_do) : null;
  // Konec je půlnoc po posledním dni (Pas do 30. 4. končí 1. 5. v 0:00), proto o chvíli dřív
  const plati = konec ? `platí do ${datum(new Date(konec.getTime() - 1000).toISOString())}` : null;
  const zaplaceno = koupe ? `${zak.premium === "stripe" ? "Poslední platba" : "Koupeno"} ${den(koupe.cas)} za ${koupe.castka.toLocaleString("cs-CZ")} Kč` : null;
  const popis = zak.premium === "zdarma" ? (videl ? `Stránka Premium poprvé otevřená ${den(videl)}` : "Stránka Premium zatím neotevřená")
    : zak.premium === "stripe" ? zaplaceno ?? "Platí se každý měsíc přes Stripe"
      : [zak.premium === "pas" ? zaplaceno : null, plati ?? "bez omezení"].filter(Boolean).join(", ");
  return <div className="a2-pruhpremium" data-druh={zak.premium} data-testid="a2-pruh-premium"><b>{d.nazev}</b><span>{popis.charAt(0).toUpperCase() + popis.slice(1)}</span></div>;
}

/** 28 dní: sytá = 10 a víc vyřešených příkladů, světlejší = méně. */
export function KalendarTreninku({ pocty, dny, dnes, posledni }: { pocty: Map<string, number>; dny: string[]; dnes: string; posledni: string | null }) {
  const mel = new Set(dny), rada = Array.from({ length: 28 }, (_, i) => posunDen(dnes, i - 27));
  const mesic = rada.filter((d) => mel.has(d)).length, tyden = rada.slice(-7).filter((d) => mel.has(d)).length;
  const pred = posledni ? dnyMezi(posledni, dnes) : null;
  return (
    <section className="a2-karta" style={{ gap: 10 }} data-testid="a2-kalendar">
      <h2 className="a2-h3"><span>Trénink</span><span className="a2-s">poslední 4 týdny</span></h2>
      <div className="a2-kal" role="img" aria-label={`${dnuTreninku(mesic)} s tréninkem z 28`}>
        {rada.map((d) => <i key={d} title={`${datum(d)}: ${mel.has(d) ? "trénink" : "bez tréninku"}`} className={!mel.has(d) ? "" : (pocty.get(d) ?? 0) >= 10 ? "jj" : "j"} data-dnes={d === dnes || undefined} />)}
      </div>
      <p className="a2-s" style={{ margin: 0 }}><b style={{ color: "var(--a-text)" }}>{tyden ? `${dnuTreninku(tyden)} za poslední týden` : "Poslední týden bez tréninku"}</b>, {dnuTreninku(mesic)} za 4 týdny.{pred !== null && ` Naposledy ${pred <= 0 ? "dnes" : pred === 1 ? "včera" : `před ${pred} dny`}.`}</p>
    </section>
  );
}

/** Odhad bodů s čárou po týdnech. Stejný výpočet, jaký chodí rodičům. */
export function OdhadBodu({ odhad }: { odhad: OdhadDitete | null }) {
  if (!odhad || odhad.bezDat) return <Prazdne titulek="Odhad bodů zatím není.">Vznikne po diagnostice a prvních trénincích.</Prazdne>;
  const body = [...odhad.tydny.map((t) => t.b), odhad.celkem].slice(-8), n = body.length;
  const min = Math.min(...body), max = Math.max(...body), y = (b: number) => 36 - ((b - min) / Math.max(1, max - min)) * 28;
  const tyden = odhad.tydny.at(-1), nejstarsi = odhad.tydny.slice(-7)[0];
  return (
    <section className="a2-karta" data-testid="a2-odhad">
      <h2 className="a2-h3"><span>Odhad bodů</span><span className="a2-s">orientačně</span></h2>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 14 }}>
        <span style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.1, whiteSpace: "nowrap" }}>{odhad.celkem} <span className="a2-s">z {odhad.max}</span></span>
        {n > 1 && (
          <svg viewBox="0 0 120 44" width="150" height="55" role="img" aria-label={`Odhad po týdnech: ${body.join(", ")}`} style={{ flex: "0 1 150px", minWidth: 0 }}>
            <polyline points={body.map((b, i) => `${5 + (i / (n - 1)) * 110},${y(b)}`).join(" ")} fill="none" stroke="var(--a-akcent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            <circle cx="115" cy={y(body[n - 1])} r="4" fill="var(--a-akcent)" />
          </svg>
        )}
      </div>
      <p className="a2-s" style={{ margin: 0 }}>{tyden ? `${nejstarsi && nejstarsi !== tyden ? `${den(`${nejstarsi.d}T12:00:00Z`)} to bylo ${nejstarsi.b}, ` : ""}minulý týden ${tyden.b}.` : "Vývoj se ukáže po prvním celém týdnu."}{odhad.cil ? ` Cíl ${odhad.cil}.` : ""}</p>
    </section>
  );
}

interface TemaKarty { nazev: string; pct: number; n: number | null }
function RadekTematu({ t }: { t: TemaKarty }) {
  return (
    <div className="a2-tema">
      <span>{t.nazev}</span><b>{t.pct} %</b>
      <span className="a2-pruh"><span style={{ width: `${t.pct}%`, background: t.pct < 50 ? "var(--a-spatne)" : t.pct >= 80 ? "var(--a-ok)" : "var(--a-pozor)" }} /></span>
      {t.n !== null && <span className="a2-s">z {t.n} odpovědí</span>}
    </div>
  );
}
/** Tři nejslabší nahoře, zbytek po rozbalení. */
export function TemataZaka({ temata }: { temata: TemaKarty[] }) {
  const s = [...temata].sort((a, b) => a.pct - b.pct);
  return (
    <section className="a2-karta" style={{ gap: 10 }} data-testid="a2-temata-zaka">
      <h2 className="a2-h3"><span>Slabá a silná témata</span></h2>
      {!s.length && <span className="a2-s">Ukážou se po prvním tréninku.</span>}
      {s.slice(0, 3).map((t) => <RadekTematu key={t.nazev} t={t} />)}
      {s.length > 3 && <details className="a2-dalsitemata"><summary>{s.length - 3 === 1 ? "další téma" : `další témata (${s.length - 3})`}</summary>{s.slice(3).map((t) => <RadekTematu key={t.nazev} t={t} />)}</details>}
    </section>
  );
}

/** Malé písmeno na začátku, vlastní názvy (Premium) zůstanou. */
export const malym = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export interface KrokCesty { nazev: string; kdy: string | null; ok: boolean; pozn?: string }
const za = (od: string, doo: string) => { const m = Math.max(0, Math.round((Date.parse(doo) - Date.parse(od)) / 60000)); return m < 60 ? `za ${m} min` : m < 1440 ? `za ${Math.round(m / 60)} h` : `za ${dnuTreninku(Math.round(m / 1440))}`; };

export function KrokyCesty({ kroky, od }: { kroky: KrokCesty[]; od: string }) {
  return (
    <div data-testid="a2-aktivace">
      {kroky.map((a) => (
        <span key={a.nazev} className="a2-check" style={{ alignItems: "center" }}>
          <span aria-hidden="true" style={{ color: a.ok ? "var(--a-ok)" : "var(--a-slaby)", fontWeight: 800 }}>{a.ok ? "✓" : "○"}</span>
          <span>{a.nazev}{(a.kdy || a.pozn) && <span className="a2-s"> {[a.kdy && (a.nazev === "Registrace" ? datum(a.kdy) : za(od, a.kdy)), a.pozn].filter(Boolean).join(", ")}</span>}</span>
        </span>
      ))}
    </div>
  );
}

/** Kdo ještě nezačal: místo prázdných grafů, kolik kroků má za sebou a co ho čeká. */
export function KamDosel({ kroky }: { kroky: KrokCesty[] }) {
  const hotovo = kroky.filter((k) => k.ok), ceka = kroky.find((k) => !k.ok);
  return (
    <section className="a2-karta" style={{ gap: 10 }} data-testid="a2-kam-dosel">
      <h2 className="a2-h3"><span>Cesta v appce</span><span className="a2-s">{hotovo.length} z {kroky.length}</span></h2>
      <div className="a2-8kroku" aria-hidden="true">{kroky.map((k) => <i key={k.nazev} className={k.ok ? "j" : ""} />)}</div>
      <p className="a2-s" style={{ margin: 0 }}>Hotovo: {hotovo.map((k) => malym(k.nazev)).join(", ")}.{ceka && <><br /><b style={{ color: "var(--a-text)" }}>Čeká: {malym(ceka.nazev)}</b></>}</p>
    </section>
  );
}
