/** Kroky s úbytkem mezi nimi (formuláře v Chování, cesta k platbě Premium v Růstu). Každý krok se počítá z předchozího. */
export default function KrokyUbytek({ kroky, testid }: { kroky: { nazev: string; pocet: number }[]; testid?: string }) {
  const prvni = kroky[0]?.pocet ?? 0;
  return (
    <div className="a2-kroky a2-kroky3" data-testid={testid}>
      {kroky.map((k, i) => {
        const pred = i ? kroky[i - 1].pocet : null;
        return (
          <div key={k.nazev} className="a2-krok">
            <span className="a2-s">{k.nazev}</span>
            <b style={{ fontSize: 22, fontWeight: 900 }}>{k.pocet}</b>
            <span className="a2-pruh"><span style={{ width: `${prvni ? Math.min(100, (k.pocet / prvni) * 100) : 0}%` }} /></span>
            <span className="a2-s">{pred === null ? "100 %" : pred ? `−${Math.max(0, pred - k.pocet)} · zůstalo ${Math.round((k.pocet / pred) * 100)} %` : "–"}</span>
          </div>
        );
      })}
    </div>
  );
}
