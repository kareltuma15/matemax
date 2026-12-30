import Stranka from "@/components/admin2/Stranka";
import { RadaRozbal } from "@/components/admin2/Rada";
import { Legenda } from "@/components/admin2/Grafy";
import { MALO_ULOH, prehledObsahu, type Cerstvost, type PrehledObsahu, type StavCerstvosti } from "@/lib/obsah";
import { pragueDateStr } from "@/lib/date";

/**
 * Obsah: kolik je úloh a odměn, kde dlouho nic nepřibylo a kronika novinek. Stejná data jako dřívější stránka
 * „Obsah a odměny“ (počty z kódu appky, data novinek z kroniky), od 30. 12. 2026 v novém vzhledu.
 */
export const metadata = { title: "Obsah · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;

const n = (x: number) => x.toLocaleString("cs-CZ");
const datum = (d: string) => `${Number(d.slice(8, 10))}. ${Number(d.slice(5, 7))}. ${d.slice(0, 4)}`;
const STAV: Record<StavCerstvosti, { ton: "ok" | "pozor" | "spatne" | "seda"; text: string }> = {
  ok: { ton: "ok", text: "v pořádku" }, pozor: { ton: "pozor", text: "brzy něco přidat" }, zle: { ton: "spatne", text: "dlouho nic nového" }, ceka: { ton: "seda", text: "čeká na nasazení" },
};
const kdy = (dni: number | null) => (dni === null ? "zatím bez novinky" : dni === 0 ? "dnes" : dni === 1 ? "včera" : `před ${dni} dny`);

function pocetOblasti(c: Cerstvost, p: PrehledObsahu["pocty"]) {
  return c.oblast === "odmeny" ? p.odmeny5 + p.odmeny9 : c.oblast === "testy" ? p.cvicne_testy : p[c.oblast];
}

function Trida({ data, testid }: { data: PrehledObsahu["priklady"]["t9"]; testid: string }) {
  return (
    <div data-testid={testid}>
      {data.temata.map((t) => {
        const malo = t.dovednosti.filter((d) => d.n < MALO_ULOH).length;
        return (
          <details key={t.tema} className="a2-obsahtema" data-testid={`obsah-tema-${t.tema}`}>
            <summary>
              <span><b>{t.nazev}</b>{malo > 0 && <span className="a2-s" style={{ color: "var(--a-pozor)" }}> {malo}× málo úloh</span>}</span>
              <span><b>{n(t.n)}</b><span className="a2-s"> z toho {t.testove} testových</span></span>
              <span className="a2-urovne" role="img" aria-label={`Úroveň 1: ${t.urovne[0]}, úroveň 2: ${t.urovne[1]}, úroveň 3: ${t.urovne[2]}`}>{t.urovne.map((x, i) => <i key={i} style={{ width: `${(x / t.n) * 100}%` }} />)}</span>
            </summary>
            <div className="a2-cipy">
              {t.dovednosti.map((d) => <span key={d.klic} className={`a2-stitek ${d.n < MALO_ULOH ? "pozor" : "seda"}`}>{d.nazev} {d.n}</span>)}
            </div>
          </details>
        );
      })}
      <p className="a2-s" style={{ margin: "10px 0 0" }}>Podle druhu: {data.druhy.map((d) => `${d.nazev.toLowerCase()} ${n(d.n)}`).join(", ")}. Oranžově jsou dovednosti s méně než {MALO_ULOH} úlohami.</p>
    </div>
  );
}

export default async function Obsah({ searchParams }: { searchParams: SP }) {
  const demo = (await searchParams).demo === "1";
  const d = prehledObsahu(pragueDateStr());
  const { t9, t5 } = d.priklady, o = d.odmeny;
  const popisTridy = (t: typeof t9) => `${n(t.celkem)} úloh, z toho ${n(t.testove)} testových`;
  const poradi: StavCerstvosti[] = ["zle", "pozor", "ceka", "ok"];
  const cerstvost = [...d.cerstvost].sort((a, b) => poradi.indexOf(a.stav) - poradi.indexOf(b.stav));
  const posledni = d.kronika.find((z) => z.datum);
  const nazevOblasti = new Map(d.cerstvost.map((c) => [c.oblast, c.nazev]));
  return (
    <Stranka sekce="obsah" titulek="Obsah" demo={demo}>
      {!d.kronikaSedi && <div className="a2-banner"><span><b>Počty se liší od kroniky.</b> Do kroniky chybí zápis o poslední novince.</span></div>}
      <div className="a2-dva">
        <div className="a2-sekce">
          <div className="a2-seznam">
            <RadaRozbal ikona="uceni" nazev="9. třída" popis={popisTridy(t9)} testid="a2-obsah-9"><Trida data={t9} testid="a2-obsah-temata-9" /></RadaRozbal>
            <RadaRozbal ikona="uceni" nazev="5. třída" popis={popisTridy(t5)} testid="a2-obsah-5"><Trida data={t5} testid="a2-obsah-temata-5" /></RadaRozbal>
            <RadaRozbal ikona="hexik" nazev="Odměny a hra" popis={`${n(o.t9)} pro 9. třídu, ${n(o.t5)} pro 5. třídu`}>
              <dl className="a2-udaje" style={{ gridTemplateColumns: "minmax(0, 1fr) auto auto" }}>
                <dt /><dd>9. třída</dd><dd>5. třída</dd>
                {o.typy.flatMap((t) => [<dt key={t.typ}>{t.nazev}</dt>, <dd key={`${t.typ}9`} style={{ textAlign: "right" }}>{t.t9}</dd>, <dd key={`${t.typ}5`} style={{ textAlign: "right" }}>{t.t5}</dd>])}
              </dl>
              <div className="a2-cipy">
                {([["Truhly", o.truhly], ["Trofeje", o.trofeje], ["Sady", o.sady], ["Legendární věci", o.legendarni], ["Sezónní věci", o.sezonni], ["Věci za úrovně", o.zaUroven], ["Odznaky na profilu", o.odznaky]] as const).map(([k, x]) => <span key={k} className="a2-stitek seda">{k} {x}</span>)}
              </div>
              {d.dalsiSezona && <span className="a2-s">Další sezóna: {d.dalsiSezona.nazev}, začíná {datum(d.dalsiSezona.datum)} (za {d.dalsiSezona.dni} dní).</span>}
            </RadaRozbal>
            <RadaRozbal ikona="testy" nazev="Cvičné testy" popis={`${d.testy.length} v appce`}>
              <ul className="a2-kronika">{d.testy.map((t) => <li key={t.nazev + t.trida}><span>{t.nazev}</span><span className={`a2-tr t${t.trida}`}>{t.trida}.</span></li>)}</ul>
            </RadaRozbal>
            <RadaRozbal ikona="obsah" id="kronika" nazev="Kronika novinek" popis={posledni ? `Naposledy ${datum(posledni.datum!)}` : "Zatím bez zápisu"} testid="a2-obsah-kronika">
              <ul className="a2-kronika">
                {d.kronika.map((z, i) => <li key={i}><b>{nazevOblasti.get(z.oblast) ?? "Novinka"}</b><span className="a2-s">{z.datum ? datum(z.datum) : "čeká na nasazení"}</span><p className="a2-s">{z.popis}</p></li>)}
              </ul>
            </RadaRozbal>
          </div>
          <Legenda polozky={[{ barva: "#9FD3B5", nazev: "1. úroveň" }, { barva: "#5FA8E8", nazev: "2. úroveň" }, { barva: "#4A6FD0", nazev: "3. úroveň" }]} />
        </div>
        <section className="a2-karta" style={{ gap: 0 }}>
          <h2 className="a2-h3"><span>Kdy naposledy něco přibylo</span></h2>
          <ul className="a2-kronika">
            {cerstvost.map((c) => {
              const s = STAV[c.stav];
              return (
                <li key={c.oblast} data-testid={`obsah-semafor-${c.oblast}`} data-stav={c.stav}>
                  <b>{c.nazev} <span className="a2-s">{n(pocetOblasti(c, d.pocty) ?? 0)}</span></b>
                  <span className={`a2-stitek ${s.ton}`}>{s.text}</span>
                  <p className="a2-s">{c.posledni ? `${kdy(c.dni)}: ${c.posledni.popis.replace(/\.$/, "")}.` : "Zatím bez zápisu."} Hlídám po {c.limit} dnech.{c.cekajici.length > 0 && ` Čeká: ${c.cekajici.map((z) => z.popis).join("; ")}`}</p>
                </li>
              );
            })}
          </ul>
          {d.navrhy.length > 0 && <p className="a2-s" style={{ margin: "8px 0 0" }}>Z oblastí, kde dlouho nic nepřibylo ({d.navrhy.length}), navrhne MS Dashboard úkoly.</p>}
        </section>
      </div>
    </Stranka>
  );
}
