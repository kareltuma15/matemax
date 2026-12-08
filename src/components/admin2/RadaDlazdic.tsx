import { Info } from "./Prvky";
import { Mini } from "./Grafy";
import { ZmenaDlazdice, type DlazdiceSrovnani } from "./Zmena";

/**
 * Řada dlaždic ve stylu Wixu: název s vysvětlením, hodnota, posun proti minulému období a křivka po dnech.
 * Hodnotu posílá stránka už naformátovanou (text), posun se počítá z čísel.
 */
export interface DlazdiceRady extends DlazdiceSrovnani { id: string; nazev: string; text: string; rada: number[]; info: string }

export default function RadaDlazdic({ dlazdice, testid }: { dlazdice: DlazdiceRady[]; testid?: string }) {
  return (
    <section className={`a2-andl${dlazdice.length === 6 ? " a2-andl6" : ""}`} data-testid={testid}>
      {dlazdice.map((d) => (
        <div key={d.id} className="a2-andl-x" title={d.info}>
          <div className="a2-s" style={{ display: "flex", justifyContent: "space-between", gap: 4 }}><span>{d.nazev}</span><Info>{d.info}</Info></div>
          <div style={{ whiteSpace: "nowrap" }}><b style={{ fontSize: 22, fontWeight: 900 }}>{d.text}</b> <ZmenaDlazdice d={d} /></div>
          <div style={{ marginTop: "auto", minHeight: 30 }}>{d.rada.some((x) => x > 0) ? <Mini rada={d.rada} plna barva={d.mensiJeLepsi ? "var(--a-pozor)" : "var(--a-akcent)"} /> : null}</div>
        </div>
      ))}
    </section>
  );
}
