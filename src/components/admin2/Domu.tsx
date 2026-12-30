import Link from "next/link";
import type { Nakup } from "@/lib/admin2/nakupy";
import { OBDOBI_DOMU, type Metrika, type ObdobiDomu, type PolozkaAktivity, type Rozsah } from "@/lib/admin2/domu";

/**
 * Horní část stránky Dnes ve stylu Wixu (mockup 30. 11. 2026): kdo je teď v MateMaxu, analytika
 * s výběrem období (porovnání a graf u každého čísla) a Aktivita. Serverová komponenta, období v adrese ?obdobi=.
 */

const IKONA: Record<PolozkaAktivity["typ"], [string, string]> = {
  trenink: ["🟢", "var(--a-ok-slaby)"], novy: ["👋", "var(--a-akcent-slaby)"], platba: ["💳", "var(--a-pozor-slaby)"],
  test: ["📝", "var(--a-pozor-slaby)"], diagnostika: ["🏁", "var(--a-ok-slaby)"], zprava: ["💬", "var(--a-spatne-slaby)"],
};

function pred(cas: string): string {
  const m = Math.round((Date.now() - Date.parse(cas)) / 60_000);
  if (m < 1) return "teď";
  if (m < 60) return `před ${m} min`;
  const d = new Date(cas), dnes = new Date();
  const den = (x: Date) => x.toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" });
  const hod = d.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
  if (den(d) === den(dnes)) return hod;
  return `${d.toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" })} ${hod}`;
}

function Graf({ rada, barva }: { rada: number[]; barva: string }) {
  const w = 92, h = 30, max = Math.max(1, ...rada), n = Math.max(1, rada.length - 1);
  const body = rada.map((v, i) => `${((i / n) * w).toFixed(1)},${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" className="a2-graf">
      <polyline points={`0,${h} ${body} ${w},${h}`} fill={barva} opacity="0.12" stroke="none" />
      <polyline points={body} fill="none" stroke={barva} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const fmt = (v: number, j?: string) => `${Math.round(v).toLocaleString("cs-CZ")}${j ? ` ${j}` : ""}`;

export function TedVAppce({ zaci, anonymne, sdileni }: { zaci: { id: string; jmeno: string; trida: number }[]; anonymne: number; sdileni: boolean }) {
  return (
    <section className="a2-karta a2-zive" aria-label="Teď v MateMaxu" data-testid="a2-zive">
      <span className={`a2-tecka${zaci.length ? " zap" : ""}`} aria-hidden="true" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ fontSize: 15 }}>{zaci.length ? `${zaci.length} ${zaci.length === 1 ? "žák" : zaci.length <= 4 ? "žáci" : "žáků"} teď v MateMaxu` : "Teď nikdo v MateMaxu"}</b>
        <div className="a2-s">
          {zaci.map((z) => <Link key={z.id} href={`/admin/novy/zaci/${z.id}`} style={{ color: "var(--a-modra)", fontWeight: 700, marginRight: 6 }}>{z.jmeno}</Link>)}
          {anonymne} {anonymne === 1 ? "návštěvník" : anonymne >= 2 && anonymne <= 4 ? "návštěvníci" : "návštěvníků"} bez účtu
        </div>
      </div>
      <span className="a2-avatary" aria-hidden="true">
        {zaci.slice(0, 4).map((z) => <i key={z.id} className={`t${z.trida}`}>{sdileni ? "•" : (z.jmeno[0] ?? "?").toUpperCase()}</i>)}
      </span>
    </section>
  );
}

/** Kdo si naposledy co koupil. Klepnutí otevře kartu žáka. */
export function Nakupy({ polozky }: { polozky: Nakup[] }) {
  return (
    <section className="a2-karta" aria-labelledby="h-nakupy" data-testid="a2-nakupy" style={{ gap: 0 }}>
      <h2 className="a2-h2" id="h-nakupy" style={{ margin: "0 0 4px" }}><span style={{ fontSize: 16, textTransform: "none", letterSpacing: 0, color: "var(--a-text)" }}>Poslední nákupy</span><Link href="/admin/novy/rust?tab=penize">všechny peníze</Link></h2>
      {polozky.length === 0 && <span className="a2-s">Za posledních 60 dní žádný.</span>}
      {polozky.map((p, i) => {
        const radek = (
          <>
            <span className="a2-ikona-akt" style={{ background: p.vraceno ? "var(--a-spatne-slaby)" : "var(--a-pozor-slaby)" }} aria-hidden="true">💳</span>
            <span style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 15 }}>{p.jmeno}{p.trida && <> <span className={`a2-tr t${p.trida}`}>{p.trida}.</span></>}</b><span className="a2-s">{p.nazev}</span></span>
            <span style={{ textAlign: "right", whiteSpace: "nowrap" }}><b style={{ display: "block", fontSize: 15, color: p.vraceno ? "var(--a-spatne)" : undefined }}>{p.vraceno ? "−" : ""}{p.castka.toLocaleString("cs-CZ")} Kč</b><time className="a2-s" dateTime={p.cas}>{pred(p.cas)}</time></span>
          </>
        );
        return p.userId ? <Link key={i} href={`/admin/novy/zaci/${p.userId}`} className="a2-akt">{radek}</Link> : <div key={i} className="a2-akt">{radek}</div>;
      })}
    </section>
  );
}

export function Analytika({ obdobi, r, metriky, adresa }: { obdobi: ObdobiDomu; r: Rozsah; metriky: Metrika[]; adresa: (o: ObdobiDomu) => string }) {
  return (
    <section className="a2-karta" aria-labelledby="h-analytika" data-testid="a2-analytika" style={{ gap: 8 }}>
      <h2 className="a2-h2" id="h-analytika" style={{ margin: 0 }}><span style={{ fontSize: 16, textTransform: "none", letterSpacing: 0, color: "var(--a-text)" }}>Analytika</span><Link href="/admin/novy/analytika">víc přehledů</Link></h2>
      <nav className="a2-cipy" aria-label="Období">
        {OBDOBI_DOMU.map((o) => <Link key={o.id} href={adresa(o.id)} className="a2-cip" aria-current={o.id === obdobi ? "true" : undefined} data-testid={`a2-obdobi-${o.id}`}>{o.nazev}</Link>)}
      </nav>
      <span className="a2-s">{r.popis}</span>
      <div className="a2-metriky">
        {metriky.map((m) => {
          const zmena = m.predchozi > 0 ? Math.round(((m.hodnota - m.predchozi) / m.predchozi) * 100) : null;
          const barva = zmena !== null && zmena < 0 ? "var(--a-spatne)" : "var(--a-modra)";
          const obsah = (
            <>
              <div style={{ minWidth: 0 }}>
                <div className="a2-s">{m.nazev}</div>
                <div className="a2-t" style={{ fontSize: 20 }}>
                  {fmt(m.hodnota, m.jednotka)}
                  <small style={{ marginLeft: 6, fontSize: 12, fontWeight: 800, color: zmena === null ? "var(--a-slaby)" : zmena < 0 ? "var(--a-spatne)" : "var(--a-ok)" }}>
                    {zmena === null ? (m.hodnota ? "nové" : "") : `${zmena > 0 ? "+" : ""}${zmena} %`}
                  </small>
                </div>
              </div>
              <Graf rada={m.rada} barva={barva} />
            </>
          );
          return m.odkaz ? <Link key={m.id} href={m.odkaz} className="a2-metrika" data-testid={`a2-metrika-${m.id}`}>{obsah}</Link> : <div key={m.id} className="a2-metrika">{obsah}</div>;
        })}
      </div>
    </section>
  );
}

export function AktivitaFeed({ polozky }: { polozky: PolozkaAktivity[] }) {
  return (
    <section className="a2-karta" aria-labelledby="h-aktivita" data-testid="a2-aktivita" style={{ gap: 0 }}>
      <h2 className="a2-h2" id="h-aktivita" style={{ margin: "0 0 4px" }}><span style={{ fontSize: 16, textTransform: "none", letterSpacing: 0, color: "var(--a-text)" }}>Aktivita</span><span>posledních 7 dní</span></h2>
      {polozky.length === 0 && <span className="a2-s">Za posledních 7 dní se nic nestalo.</span>}
      {polozky.map((p, i) => {
        const [ik, bg] = IKONA[p.typ];
        const radek = (
          <>
            <span className="a2-ikona-akt" style={{ background: bg }} aria-hidden="true">{ik}</span>
            <span style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 13 }}>{p.titulek}</b>{p.text && <span className="a2-s">{p.text}</span>}</span>
            <time className="a2-s" dateTime={p.cas}>{pred(p.cas)}</time>
          </>
        );
        return p.href ? <Link key={i} href={p.href} className="a2-akt">{radek}</Link> : <div key={i} className="a2-akt">{radek}</div>;
      })}
    </section>
  );
}
