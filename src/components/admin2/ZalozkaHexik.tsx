import HexikObrazek from "@/components/hexik/HexikObrazek";
import { Info, Prazdne } from "@/components/admin2/Prvky";
import { Legenda, Pruhy, SloupceDnu } from "@/components/admin2/Grafy";
import { MERI_SE_OD_HEXIK } from "@/lib/admin2/hexik";
import { VZACNOST, type HexikZaka } from "@/lib/admin2/hexik-zak";

/**
 * Záložka Hexík v kartě žáka (mockup 8. 12. 2026, část 1): jak daleko Hexík vyrostl, krystaly, graf po dnech,
 * kde v sekci Hexík tráví čas, truhly, mise a boss, sady a trofeje a herní události. Data: lib/admin2/hexik-zak.ts.
 */
const cas = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const kc = (n: number) => n.toLocaleString("cs-CZ");
const dm = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric" });
function kdy(iso: string): string {
  const d = new Date(iso);
  const den = (x: Date) => x.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
  const dnes = new Date();
  const vcera = new Date(Date.now() - 86_400_000);
  const poledne = iso.endsWith("T12:00:00Z");
  const hod = poledne ? "" : ` ${d.toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" })}`;
  if (den(d) === den(dnes)) return `dnes${hod}`;
  if (den(d) === den(vcera)) return `včera${hod}`;
  return dm(iso);
}

export default function ZalozkaHexik({ h }: { h: HexikZaka }) {
  const meriSeOd = dm(MERI_SE_OD_HEXIK);
  const graf = h.dny.map((d) => ({
    d: d.d, hodnoty: [d.ok, Math.max(0, d.n - d.ok)], tecka: d.trenoval, znacka: d.utraceno ? `−${d.utraceno}` : null,
    popis: `${dm(d.d)}: ${d.n} příkladů (${d.ok} správně)${d.utraceno ? `, utratil ${d.utraceno} krystalů` : ""}${d.truhly ? `, ${d.truhly}× truhla` : ""}${d.mise ? `, ${d.mise} mise` : ""}${d.minut ? `, ${d.minut} min v sekci Hexík` : ""}`,
  }));
  const maGraf = h.dny.some((d) => d.n || d.utraceno || d.trenoval);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }} data-testid="a2-hexik-zak">
      <section className="a2-hex" data-testid="a2-hexik-karta">
        <div style={{ display: "grid", placeItems: "center" }}>
          <HexikObrazek podoba={h.podoba} etapa={h.etapa} px={220} style={{ width: 110, height: 110 }} alt={`Hexík, etapa ${h.etapa}`} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="m">Hexík · etapa {h.etapa} z 5{h.dalsiEtapa ? ` · další (${h.dalsiEtapa.nazev}) od odhadu ${h.dalsiEtapa.od} b., zatím nejvýš ${Math.round(h.maxOdhad)} b.` : " · nejvyšší etapa"}</div>
          <div className="velke">{h.etapaNazev}</div>
          <div className="m">{h.nasazeno.length ? `Nasazeno: ${h.nasazeno.join(", ")}` : "Nic nenasazeno"}{h.vybaveni ? ` · pokojíček: ${h.vybaveni} ${h.vybaveni === 1 ? "koupená věc" : h.vybaveni <= 4 ? "koupené věci" : "koupených věcí"}` : ""}</div>
          <div className="cisla" data-testid="a2-hexik-cisla">
            <div><b>{kc(h.zustatek)} 💎</b><span>zůstatek</span></div>
            <div><b>{kc(h.ziskano)}</b><span>získáno celkem</span></div>
            <div><b>{kc(h.utraceno)}</b><span>utraceno{h.nakupu ? ` (${h.nakupu} nákupů od ${meriSeOd})` : ""}</span></div>
            <div><b>{h.truhly.celkem}</b><span>otevřených truhel</span></div>
            <div><b>{h.veci}</b><span>věcí ve sbírce</span></div>
            <div><b>{h.minut30} min</b><span>v sekci Hexík (30 dní)</span></div>
          </div>
        </div>
      </section>

      <div className="a2-vhled" data-testid="a2-hexik-vhled">💡 <b>Pomáhá mu hra trénovat?</b> {h.vhled.join(" ")}</div>

      <div className="a2-dva">
        <section className="a2-karta">
          <h2 className="a2-h2"><span>Příklady a krystaly po dnech</span><span>30 dní</span></h2>
          {maGraf ? <SloupceDnu data={graf} barvy={["var(--a-akcent)", "#C9C6F5"]} popis="Příklady po dnech za posledních 30 dní, utracené krystaly a dny s tréninkem" testid="a2-hexik-graf" /> : <span className="a2-s">Za posledních 30 dní žádná aktivita.</span>}
          <Legenda polozky={[{ barva: "var(--a-akcent)", nazev: "správně" }, { barva: "#C9C6F5", nazev: "špatně" }, { barva: "var(--a-pozor)", nazev: "utratil krystaly", kosoctverec: true }, { barva: "var(--a-ok)", nazev: "den s tréninkem", tecka: true }]} />
          <span className="a2-s">Kolik krystalů získal v který den, Sbírka neukládá, proto je v grafu počet příkladů (za ty krystaly dostává).</span>
        </section>
        <section className="a2-karta" data-testid="a2-hexik-casti-zak">
          <h2 className="a2-h2"><span>Kde v sekci Hexík tráví čas</span><Info>Čas v záložkách Sbírky se měří od {meriSeOd}, jen když je stránka vidět. Pobyty pod 3 s se nepočítají.</Info></h2>
          {h.casti.length ? <Pruhy radky={h.casti.map((c) => ({ nazev: c.nazev, hodnota: c.sekund, popis: `${cas(c.sekund)} · ${c.otevreni}×` }))} /> : <span className="a2-s">Zatím nic naměřeno (měří se od {meriSeOd}).</span>}
        </section>
      </div>

      <div className="a2-tri">
        <section className="a2-karta">
          <h2 className="a2-h2"><span>Truhly</span></h2>
          <table className="a2-tab"><tbody>
            <tr><td>Otevřeno celkem</td><td className="c"><b>{h.truhly.celkem}</b></td></tr>
            <tr><td>Denní (od {meriSeOd})</td><td className="c"><b>{h.truhly.denni}</b></td></tr>
            <tr><td>Zlatá týdenní (od {meriSeOd})</td><td className="c"><b>{h.truhly.zlata}</b></td></tr>
            <tr><td>Ostatní (od {meriSeOd})</td><td className="c"><b>{h.truhly.ostatni}</b></td></tr>
            <tr><td>Padlo vzácných / legendárních</td><td className="c"><b>{h.truhly.vzacne} / {h.truhly.legendy}</b></td></tr>
          </tbody></table>
          {h.truhly.cekaDenni && <span className="a2-s">Čeká na otevření denní truhla.</span>}
        </section>
        <section className="a2-karta">
          <h2 className="a2-h2"><span>Mise a boss týdne</span></h2>
          <table className="a2-tab"><tbody>
            <tr><td>Splněné mise dnes</td><td className="c"><b>{h.mise.dnes} ze 3</b></td></tr>
            <tr><td>Mise za 30 dní</td><td className="c"><b>{h.mise.za30}</b></td></tr>
            <tr><td>Série dní s misemi / nejdelší</td><td className="c"><b>{h.mise.serie} / {h.mise.maxSerie}</b></td></tr>
            <tr><td>Boss: bojoval / porazil (týdnů)</td><td className="c"><b>{h.boss.pokusy} / {h.boss.porazeno}</b></td></tr>
            <tr><td>Nejdelší combo</td><td className="c"><b>{h.comboRekord}</b></td></tr>
          </tbody></table>
        </section>
        <section className="a2-karta">
          <h2 className="a2-h2"><span>Sady a trofeje</span></h2>
          <table className="a2-tab"><tbody>
            {h.sady.slice(0, 5).map((s) => (
              <tr key={s.nazev}><td>{s.ikona} {s.nazev}</td><td className="c">{s.hotovo !== null ? <span className="a2-stitek ok">hotová{s.hotovo ? ` ${dm(s.hotovo)}` : ""}</span> : <span className={`a2-stitek ${s.polovina ? "pozor" : "seda"}`}>{s.polovina ? "půlka · " : ""}{s.mam}/{s.z}</span>}</td></tr>
            ))}
            {!h.sady.length && <tr><td className="a2-s">Žádnou sadu zatím nezačal.</td><td /></tr>}
            <tr><td>Trofeje ({h.trofeje.length})</td><td className="c" style={{ whiteSpace: "normal" }}>{h.trofeje.join(", ") || "zatím žádná"}</td></tr>
          </tbody></table>
        </section>
      </div>

      <section className="a2-karta" data-testid="a2-hexik-udalosti">
        <h2 className="a2-h2"><span>Herní události</span><span>nejnovější nahoře</span></h2>
        {h.udalosti.length ? h.udalosti.map((u, i) => (
          <div key={i} className="a2-hudalost">
            <time dateTime={u.cas}>{kdy(u.cas)}</time>
            <span aria-hidden="true">{u.ikona}</span>
            <span style={{ minWidth: 0 }}>{u.text}</span>
            {u.krystaly ? <b style={{ color: u.krystaly < 0 ? "var(--a-pozor)" : "var(--a-ok)", whiteSpace: "nowrap" }}>{u.krystaly > 0 ? "+" : "−"}{Math.abs(u.krystaly)} 💎</b> : u.stitek ? <span className={`a2-stitek ${u.stitek === "vzacna" || u.stitek === "legenda" ? "ok" : "seda"}`}>{VZACNOST[u.stitek] ?? u.stitek}</span> : <span />}
          </div>
        )) : <Prazdne titulek="Zatím žádné herní události.">Nákupy, truhly a mise se zapisují od {meriSeOd}.</Prazdne>}
      </section>
    </div>
  );
}
