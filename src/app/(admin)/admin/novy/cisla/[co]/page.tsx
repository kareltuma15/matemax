import { notFound } from "next/navigation";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { ObdobiCisel, Rozpad, ZmenaCisla } from "@/components/admin2/CislaPrvky";
import { SloupceDnu } from "@/components/admin2/Grafy";
import { Rada } from "@/components/admin2/Rada";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { dnyZ } from "@/lib/admin2/analytika";
import { NAZVY_CISEL, jeKlicCisel, nactiCisla } from "@/lib/admin2/cisla";

/** Jedna oblast Čísel: hlavní číslo s grafem, rozpad a odkazy na podrobné přehledy. */
export const metadata = { title: "Čísla · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const datum = (d: string) => (/^\d{4}-/.test(d) ? `${Number(d.slice(8, 10))}. ${Number(d.slice(5, 7))}.` : d);

export default async function Oblast({ params, searchParams }: { params: Promise<{ co: string }>; searchParams: SP }) {
  const [{ co }, sp] = await Promise.all([params, searchParams]);
  if (!jeKlicCisel(co)) notFound();
  const demo = sp.demo === "1", dni = dnyZ(sp.dni), nazev = NAZVY_CISEL[co];
  const drobky = [{ nazev: "Čísla", href: `/admin/novy/cisla${dni === 30 ? "" : `?dni=${dni}`}` }];
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="cisla" titulek={nazev} drobky={drobky} demo={demo}><ChybaMigrace /></Stranka>;
  const { o, oblasti: [x] } = await nactiCisla(z, dni, [co]);
  const jednotka = co === "penize" ? " Kč" : co === "uceni" ? " odpovědí" : " lidí";
  return (
    <Stranka sekce="cisla" titulek={nazev} drobky={drobky} demo={demo}>
      <ObdobiCisel dni={dni} cesta={`/admin/novy/cisla/${co}`} demo={demo} />
      <div className="a2-dva">
        <div className="a2-sekce">
          <section className="a2-karta" data-testid="a2-cislo-hlavni">
            <span className="a2-velke">{x.text} <ZmenaCisla o={x} /></span>
            <span className="a2-s">{x.popis}. {o.popis}</span>
            {x.rada.some((r) => r.v > 0) && <SloupceDnu data={x.rada.map((r) => ({ d: r.d, hodnoty: [r.v], popis: `${datum(r.d)}: ${r.v.toLocaleString("cs-CZ")}${jednotka}` }))} barvy={["var(--a-akcent)"]} popis={`${nazev} po dnech`} kazdy={x.rada.length <= 10 ? 1 : x.rada.length <= 31 ? 5 : 14} vyska={190} />}
          </section>
          {x.casti.slice(0, 1).map((c) => <Rozpad key={c.nazev} cast={c} />)}
        </div>
        <div className="a2-sekce">
          {x.casti.slice(1).map((c) => <Rozpad key={c.nazev} cast={c} />)}
          <div className="a2-seznam" data-testid="a2-cisla-dal">{x.dal.map((d) => <Rada key={d.nazev} ikona={x.ikona} nazev={d.nazev} popis={d.popis} href={demo ? `${d.href.split("#")[0]}${d.href.includes("?") ? "&" : "?"}demo=1${d.href.includes("#") ? `#${d.href.split("#")[1]}` : ""}` : d.href} />)}</div>
          <p className="a2-s">{x.odkud}, všechno je pod odkazy výš.</p>
        </div>
      </div>
    </Stranka>
  );
}
