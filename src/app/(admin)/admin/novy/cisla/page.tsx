import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { ObdobiCisel, RadekOblasti } from "@/components/admin2/CislaPrvky";
import { Rada } from "@/components/admin2/Rada";
import { nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { dnyZ } from "@/lib/admin2/analytika";
import { nactiCisla } from "@/lib/admin2/cisla";

/** Čísla: pět oblastí s jedním hlavním číslem. Klepnutí otevře graf, rozpad a odkazy na podrobné přehledy. */
export const metadata = { title: "Čísla · MateMax Admin" };
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Cisla({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1", dni = dnyZ(sp.dni);
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="cisla" titulek="Čísla" demo={demo}><ChybaMigrace /></Stranka>;
  const { o, oblasti } = await nactiCisla(z, dni);
  const q = new URLSearchParams(); if (demo) q.set("demo", "1"); if (dni !== 30) q.set("dni", String(dni));
  return (
    <Stranka sekce="cisla" titulek="Čísla" demo={demo}>
      <ObdobiCisel dni={dni} cesta="/admin/novy/cisla" demo={demo} />
      <span className="a2-s">{o.popis}</span>
      <div className="a2-seznam a2-cisla">{oblasti.map((x) => <RadekOblasti key={x.klic} o={x} href={`/admin/novy/cisla/${x.klic}${q.toString() ? `?${q}` : ""}`} />)}</div>
      <div className="a2-seznam">
        <Rada ikona="zaci" nazev="Kdo je za čísly" popis="Noví, aktivovaní, pravidelní a platící se jmény, podle třídy a zdroje" href={`/admin/novy/metriky${demo ? "?demo=1" : ""}`} testid="a2-cisla-metriky" />
      </div>
    </Stranka>
  );
}
