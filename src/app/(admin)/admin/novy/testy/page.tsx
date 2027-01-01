import Link from "next/link";
import Stranka from "@/components/admin2/Stranka";
import { Rada } from "@/components/admin2/Rada";
import { TridaStitek } from "@/components/admin2/Prvky";
import { AkceTerminu, NovyTerminTestu, Obnovuj, Zkouska } from "@/components/admin2/TestyPrvky";
import { nactiKontext } from "@/lib/admin2/stranka";
import { denTestu, hodina, kratce, nactiTerminy, prihlasenych, vetaZadani } from "@/lib/admin2/testy";
import { SOBOTY_TESTU } from "@/lib/admin2/testy-termin";
import { dnyMezi } from "@/lib/admin2/metriky";
import { pragueDateStr } from "@/lib/date";

/** Testy (druhé kolo adminu): nejdřív co čeká, pak vypsané termíny a dřívější. Detail termínu má přihlášky a archy. */
export const metadata = { title: "Testy · MateMax Admin" };

export default async function Testy() {
  const k = await nactiKontext();
  const terminy = await nactiTerminy(k);
  const dnes = pragueDateStr();
  const zkousky = terminy.filter((t) => t.zkouska && !t.probehl).sort((a, b) => a.trida - b.trida);
  const vypsane = terminy.filter((t) => !t.probehl && !t.zkouska).sort((a, b) => a.od.localeCompare(b.od) || a.trida - b.trida);
  const drivejsi = terminy.filter((t) => t.probehl);
  const obsazene = new Set(terminy.filter((t) => t.papir && !t.zkouska).map((t) => pragueDateStr(new Date(t.od))));
  const volna = SOBOTY_TESTU.find((d) => d >= dnes && !obsazene.has(d)) ?? dnes;
  const zaDni = dnyMezi(dnes, volna);
  // Zkouška se nabízí do pátku před nejbližším testem
  const sobota = SOBOTY_TESTU.find((d) => d > dnes), patek = sobota ? pragueDateStr(new Date(Date.parse(`${sobota}T12:00:00Z`) - 86_400_000)) : dnes;

  return (
    <Stranka sekce="testy" titulek="Testy">
      {[...vypsane, ...zkousky].some((t) => t.bezi) && <Obnovuj />}
      {vypsane.length === 0 && (
        <div className="a2-karta" style={{ gap: 12, padding: 16 }} data-testid="a2-test-chybi">
          <span className={`a2-stitek ${zaDni <= 14 ? "pozor" : "seda"}`} style={{ alignSelf: "flex-start" }}>{zaDni === 0 ? "dnes" : zaDni === 1 ? "zítra" : `za ${zaDni} ${zaDni < 5 ? "dny" : "dní"}`}</span>
          <b style={{ fontSize: 19, lineHeight: 1.25 }}>Online test {kratce(volna)} ještě není založený</b>
          <span className="a2-s">Založíš ho pro obě třídy najednou. Na web ho pustíš zvlášť.</span>
          <NovyTerminTestu den={volna} dnes={dnes} popisek={`Založit termín ${kratce(volna)}`} />
        </div>
      )}
      {vypsane.length > 0 && (
        <div className="a2-dva" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {vypsane.map((t) => (
            <section key={t.id} className="a2-karta" style={{ gap: 10 }} data-testid="a2-test" aria-label={t.nazev}>
              <span className="a2-radek a2-mezi" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                <Link href={`/admin/novy/testy/${t.id}`} className="a2-t" style={{ fontSize: 17 }}>Online test <TridaStitek t={t.trida} /></Link>
                <span className={`a2-stitek ${t.naWebu ? "ok" : "pozor"}`}>{t.naWebu ? "na webu" : "skrytý"}</span>
              </span>
              <span className="a2-s" style={{ fontSize: 14 }}>{denTestu(t.od)}, {t.posledniStart ? `začít jde ${hodina(t.od)} až ${hodina(t.posledniStart)}` : `začátek ${hodina(t.od)}`}, {t.cena}{"\u00a0"}Kč.<br />{vetaZadani(t)}</span>
              <div className="a2-seznam"><Rada ikona="zaci" nazev={t.pocty.zaplaceno ? prihlasenych(t.pocty.zaplaceno) : "Zatím nikdo přihlášený"} popis={t.pocty.odevzdano || t.pocty.pise ? `teď píše ${t.pocty.pise}, odevzdáno ${t.pocty.odevzdano}` : "Kdo píše a odevzdané archy"} href={`/admin/novy/testy/${t.id}`} testid="a2-test-prihlasky" ton={t.pocty.chyba ? "spatne" : ""} /></div>
              <AkceTerminu id={t.id} naWebu={t.naWebu} probehl={false} papir={t.papir} zkouska={t.zkouska} zadani={t.zadani} lzeSmazat={!t.naWebu && !t.pocty.zaplaceno && !t.pocty.nezaplaceno} veta={vetaZadani({ ...t, naWebu: true })} />
            </section>
          ))}
        </div>
      )}
      {vypsane.length > 0 && <NovyTerminTestu den={volna} dnes={dnes} popisek="Další termín" hlavni={false} />}
      <section className="a2-karta" style={{ gap: 10 }} data-testid="a2-zkouska" aria-label="Generálka">
        <span className="a2-radek a2-mezi" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
          <b className="a2-t" style={{ fontSize: 17 }}>Generálka</b>
          <span className={`a2-stitek ${zkousky.length ? "ok" : "seda"}`}>{zkousky.length ? "otevřená" : "zavřená"}</span>
        </span>
        <span className="a2-s" style={{ fontSize: 14 }}>{zkousky[0]?.do ? `Test ze 14. 11. zdarma, začít jde do: ${denTestu(zkousky[0].do)} ${hodina(zkousky[0].posledniStart ?? zkousky[0].do)}.` : "Celá cesta nanečisto na testu ze 14. 11.: přihláška, tisk, psaní, fotky. Zdarma, na webu není vidět."}</span>
        {zkousky.length > 0 && <div className="a2-seznam">{zkousky.map((t) => (
          <Rada key={t.id} ikona="zaci" nazev={`${t.trida}. třída`} popis={`přihlášeno ${t.pocty.zaplaceno}, píše ${t.pocty.pise}, odevzdáno ${t.pocty.odevzdano}${t.zadani ? "" : ", zadání chybí"}`} href={`/admin/novy/testy/${t.id}`} testid="a2-zkouska-trida" ton={t.pocty.chyba || !t.zadani ? "spatne" : ""} />
        ))}</div>}
        <Zkouska den={zkousky[0]?.do ? pragueDateStr(new Date(zkousky[0].do)) : patek} dnes={dnes} bezi={zkousky.length > 0} />
      </section>
      {drivejsi.length > 0 && (
        <section className="a2-sekce">
          <h2 className="a2-h3">Dřívější termíny</h2>
          <div className="a2-seznam">{drivejsi.map((t) => (
            <Rada key={t.id} ikona="testy" nazev={t.nazev} popis={`${kratce(pragueDateStr(new Date(t.od)))} ${new Date(t.od).getFullYear()}, ${prihlasenych(t.pocty.zaplaceno)}`} href={t.papir ? `/admin/novy/testy/${t.id}` : `/admin/testy/${t.id}/submissions`} />
          ))}</div>
        </section>
      )}
    </Stranka>
  );
}
