import Link from "next/link";
import type { CoKdy, PristiEmail, RadekSamo } from "@/lib/admin2/co-kdy";
import { AUTOMATICKE_ZPRAVY, automatickaZprava, KOMU } from "@/lib/admin2/automaticke-zpravy";
import { zaku } from "./Prvky";

/** Zprávy → Co kdy chodí, příští e-mail na kartě žáka a „Dnes samo“ (návrh schválený 1. 1. 2027, docs/admin-emaily-2027-01). */

const DETAIL = "/admin/novy/zpravy/sablona";
const poledne = (den: string) => new Date(`${den}T12:00:00Z`);
const datum = (den: string) => poledne(den).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
const denTydne = (den: string) => poledne(den).toLocaleDateString("cs-CZ", { weekday: "long", timeZone: "Europe/Prague" });
/** „v pondělí 4. 1.“ */
const V_DEN = ["v neděli", "v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu"];
const vDen = (den: string) => `${V_DEN[poledne(den).getUTCDay()]} ${datum(den)}`;
const nazev = (id: string) => automatickaZprava(id)?.nazev ?? id;
const UKAZAT = 8;

function Jmena({ ids, jmeno, q }: { ids: string[]; jmeno: (id: string) => string | null; q: string }) {
  return (
    <span className="a2-ck-jmena">
      {ids.slice(0, 60).map((id) => jmeno(id) ? <Link key={id} href={`/admin/novy/zaci/${id}?tab=zpravy${q}`}>{jmeno(id)}</Link> : <span key={id}>účet mimo statistiky</span>)}
      {ids.length > 60 && <span>a dalších {ids.length - 60}</span>}
    </span>
  );
}

export function CoKdyChodi({ d, jmeno, demo }: { d: CoKdy; jmeno: (id: string) => string | null; demo: boolean }) {
  const q = demo ? "&demo=1" : "", dq = demo ? "?demo=1" : "";
  const podle = new Map<string, number>();
  for (const p of d.dostanou) podle.set(p.posle, (podle.get(p.posle) ?? 0) + 1);
  const radek = (p: CoKdy["dostanou"][number]) => (
    <div key={p.id} className="a2-ck-radek" data-testid="a2-ck-prijemce">
      <span><b>{jmeno(p.id) ? <Link href={`/admin/novy/zaci/${p.id}?tab=zpravy${q}`}>{jmeno(p.id)}</Link> : "Účet mimo statistiky"}</b><span className="a2-s">{p.duvod}</span></span>
      <Link href={`${DETAIL}/${p.posle}${dq}`} className="a2-stitek">{nazev(p.posle)}</Link>
    </div>
  );
  return (
    <>
      <div className="a2-dva">
        <div className="a2-sekce" style={{ gap: 14 }}>
          <section className="a2-karta" data-testid="a2-ck-nejblizsi">
            <h2 className="a2-h3"><span>{d.dnes ? "Dnes" : "Zítra"} v {d.hodina}</span><span className="a2-stitek">{d.dostanou.length ? zaku(d.dostanou.length) : "nikdo"}</span></h2>
            {!d.dnes && <span className="a2-s">Dnešní připomínky už odešly. <Link className="a2-ck-odkaz" href={`/admin/novy/zpravy?tab=odeslane&filtr=zak${q}`}>Komu přišly</Link></span>}
            {podle.size > 1 && d.dostanou.length > UKAZAT && <span className="a2-radek" style={{ gap: 6 }}>{[...podle].map(([k, n]) => <span key={k} className="a2-stitek seda">{n}× {nazev(k)}</span>)}</span>}
            {d.dostanou.length === 0 && <span className="a2-s">Podle pravidel teď nikdo připomínku dostat nemá.</span>}
            <div>{d.dostanou.slice(0, UKAZAT).map(radek)}</div>
            {d.dostanou.length > UKAZAT && (
              <details className="a2-ck-dalsi"><summary>Ukázat dalších {d.dostanou.length - UKAZAT}</summary><div>{d.dostanou.slice(UKAZAT).map(radek)}</div></details>
            )}
            {d.bez.length > 0 && (
              <details className="a2-ck-dalsi" data-testid="a2-ck-proc">
                <summary>Ostatní {d.dnes ? "dnes" : "zítra"} nic nedostanou. <b>Ukázat proč</b></summary>
                {d.bez.map((s) => (
                  <details key={s.klic} className="a2-ck-skupina"><summary><span>{s.nazev}</span><b>{s.ids.length}</b></summary><Jmena ids={s.ids} jmeno={jmeno} q={q} /></details>
                ))}
              </details>
            )}
            <span className="a2-s">Kdo do té doby přijde trénovat, tomu se připomínka k tréninku nepošle.</span>
          </section>

          <section className="a2-karta" data-testid="a2-ck-dny">
            <h2 className="a2-h3"><span>Nejbližší dny</span></h2>
            {d.dalsi.length === 0 && <span className="a2-s">Ve dvou týdnech nic.</span>}
            {d.dalsi.map((x) => (
              <div key={x.den} className="a2-ck-den">
                <span className="kdy"><b>{datum(x.den)}</b><span className="a2-s">{denTydne(x.den)}</span></span>
                <span className="co">{x.polozky.map((p) => (
                  <span key={p.nazev}>
                    <b>{p.id ? <Link href={`${DETAIL}/${p.id}${dq}`}>{p.nazev}</Link> : p.nazev}</b><span className="a2-s">{p.popis}</span>
                    {p.stitek && <span className="a2-stitek pozor">{p.stitek}</span>}
                  </span>
                ))}</span>
              </div>
            ))}
          </section>
        </div>

        <div className="a2-sekce" style={{ gap: 14 }}>
          <Cesta titulek="Nový účet" kroky={[
            ["hned", "", "uvitani", "každému po registraci"], ["1.", "den", "plan", "má diagnostiku, ale ještě netrénuje"], ["3.", "den", "nezacal", "nemá diagnostiku ani trénink"],
          ]} dq={dq} />
          <Cesta titulek="Když už dřív trénoval" kroky={[
            ["1.–2.", "den", null, "krátká pauza je v pořádku", "Nic"], ["3.", "den", "styska", "série, krystaly a tlačítko na trénink"],
            ["7.", "den", "spi", "poslední připomínka"], ["potom", "", null, "dokud se dítě samo nevrátí", "Ticho"],
          ]} dq={dq} />
          <section className="a2-karta">
            <h2 className="a2-h3"><span>Co platí vždy</span></h2>
            <span className="a2-s">Nejvýš jedna připomínka za den a dvě za týden. Kdo ten den trénoval, nedostane nic. Odhlášeným a testovacím účtům se připomínky neposílají.</span>
          </section>
        </div>
      </div>

      <section className="a2-karta" data-testid="a2-ck-vsechny" style={{ gap: 4 }}>
        <h2 className="a2-h3"><span>Všechny automatické zprávy</span><span className="a2-s">{AUTOMATICKE_ZPRAVY.length}</span></h2>
        <span className="a2-s">Klepnutím uvidíš podobu, pravidlo a výsledek.</span>
        <div className="a2-ck-tab">
          <div className="hl" aria-hidden="true"><span>Komu</span><span>Zpráva</span><span>Kdy</span><span>Podmínka</span></div>
          {AUTOMATICKE_ZPRAVY.map((x) => (
            <Link key={x.id} href={`${DETAIL}/${x.id}${dq}`} data-testid={`a2-ck-z-${x.id}`}>
              <span><span className={`a2-stitek ${KOMU[x.komu].trida}`}>{KOMU[x.komu].nazev}</span></span><b>{x.nazev}</b><span className="kdy">{x.kdy}</span><span className="a2-s">{x.podminka}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

type Krok = [kdy: string, jednotka: string, id: string | null, popis: string, nazev?: string];
function Cesta({ titulek, kroky, dq }: { titulek: string; kroky: Krok[]; dq: string }) {
  return (
    <section className="a2-karta">
      <h2 className="a2-h3"><span>{titulek}</span></h2>
      <ol className="a2-ck-cesta">
        {kroky.map(([kdy, j, id, popis, n]) => (
          <li key={kdy} className={id ? undefined : "nic"}>
            <span className="kdy"><b>{kdy}</b>{j && <small>{j}</small>}</span><i aria-hidden="true" />
            <span><b>{id ? <Link href={`${DETAIL}/${id}${dq}`}>{nazev(id)}</Link> : n}</b><span className="a2-s">{popis}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Karta žáka: co přijde příště a proč dnes nic. */
export function PristiEmailZaka({ p, demo }: { p: PristiEmail | null; demo: boolean }) {
  if (!p) return null;
  const dq = demo ? "?demo=1" : "";
  const kdyProc = p.kdy === "dnes" ? "Dnes nic, protože" : "Zítra nic, protože";
  return (
    <div className="a2-sekce" data-testid="a2-pristi-email">
      <div className={`a2-karta${p.pristi ? " a2-ck-pristi" : ""}`}>
        <span><span className={`a2-stitek${p.pristi ? "" : " seda"}`}>Příští e-mail</span></span>
        {p.pristi ? (
          <>
            <b style={{ fontSize: 17 }}><Link href={`${DETAIL}/${p.pristi.posle}${dq}`}>{nazev(p.pristi.posle)}</Link>, {denTydne(p.pristi.den)} {datum(p.pristi.den)}</b>
            <span className="a2-s">V {p.pristi.hodina}, {p.pristi.duvod}. {p.posledniTrenink ? `Poslední trénink byl ${vDen(p.posledniTrenink)} ` : ""}{["nezacal", "plan", "styska", "spi"].includes(p.pristi.posle) ? "Když mezitím proběhne trénink, e-mail se posune nebo nepřijde." : ""}</span>
          </>
        ) : <><b>Žádný není naplánovaný</b><span className="a2-s">V příštích třech týdnech by podle pravidel nic nepřišlo.</span></>}
      </div>
      {p.proc && <div className="a2-karta" data-testid="a2-proc-nic"><b>{kdyProc}</b><span className="a2-s">{p.proc}</span></div>}
      {p.rodic && <div className="a2-karta a2-radek a2-mezi" style={{ flexDirection: "row" }}><span style={{ flex: 1, minWidth: 0 }}>{p.rodic}</span><span className="a2-stitek pozor">rodič</span></div>}
    </div>
  );
}

/** Dnes: co appka dnes udělá sama, co už proběhlo a co se nepovedlo. */
export function DnesSamoKarta({ radky, vPoradku, demo }: { radky: RadekSamo[]; vPoradku: boolean; demo: boolean }) {
  const T = { ok: "ok", ceka: "", nic: "seda", chyba: "spatne" } as const;
  return (
    <section className="a2-karta" aria-labelledby="h-samo" data-testid="a2-dnes-samo" style={{ gap: 0 }}>
      <h2 className="a2-h3" id="h-samo" style={{ marginBottom: 4 }}><span>Dnes samo</span><span className={`a2-stitek ${vPoradku ? "ok" : "spatne"}`}>{vPoradku ? "vše v pořádku" : "něco se nepovedlo"}</span></h2>
      {radky.map((r) => (
        <Link key={r.nazev} href={demo ? `${r.href}${r.href.includes("?") ? "&" : "?"}demo=1` : r.href} className="a2-ck-samo" data-stav={r.stav}>
          <b>{r.cas}</b><span>{r.nazev}{r.proc && <span className="a2-s">{r.proc}</span>}</span><span className={`a2-stitek ${T[r.stav]}`}>{r.text}</span>
        </Link>
      ))}
    </section>
  );
}
