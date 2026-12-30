import Link from "next/link";
import KartaAkce from "./KartaAkce";
import { Prazdne } from "./Prvky";
import type { nactiDoporuceni, nactiZaklad } from "@/lib/admin2/stranka";
import { zobraz } from "@/lib/admin2/sdileni";

/** „Na co se podívat“: do 30. 12. 2026 byla na Dnes, zabírala tam moc místa, proto je v Plánu (Karel). */
export default function FrontaAkci({ z, dop, demo }: { z: Awaited<ReturnType<typeof nactiZaklad>>; dop: Awaited<ReturnType<typeof nactiDoporuceni>>; demo: boolean }) {
  const podleId = new Map(z.zaci.map((x) => [x.id, x]));
  const jm = (id: string) => { const x = podleId.get(id); return x ? zobraz(x, z.k.sdileni, z.ps).jmeno : "?"; };
  return (
    <section className="a2-sekce" aria-labelledby="podivat" data-testid="a2-fronta">
      <h2 className="a2-h2" id="podivat"><span>Na co se podívat ({dop.aktivni.length})</span></h2>
      {dop.aktivni.length > 0 && <p className="a2-s" data-testid="a2-fronta-legenda" style={{ margin: 0 }}><b>✓ Hotovo</b> upozornění schová (vrátí se za 3 dny, když problém trvá). <b>👍 👎</b> jen hodnotí, jestli bylo užitečné. Pod <b>⋯</b> je odložení a skrytí natrvalo.</p>}
      {dop.aktivni.length === 0 && <Prazdne titulek="Nic nehoří.">Všechno vyřízené.</Prazdne>}
      <div className="a2-fronta">
        {dop.aktivni.map((d) => (
          <KartaAkce key={d.klic} klic={d.klic} pravidlo={d.pravidlo} oblast={d.oblast} titulek={d.titulek} proc={d.proc}
            lide={d.lide.map((id) => ({ id, jmeno: jm(id), trida: podleId.get(id)?.trida ?? 9 }))} akce={d.akce} palec={dop.stavy.get(d.klic)?.palec ?? null} naostro={z.nastaveni.emailyNaostro} />
        ))}
      </div>
      {dop.aktivni.length > 0 && <Link className="a2-btn a2-akc" href={`/admin/novy/kolecko${demo ? "?demo=1" : ""}`} style={{ alignSelf: "flex-start" }} data-testid="a2-spustit-kolecko">Projít jedno po druhém</Link>}
    </section>
  );
}
