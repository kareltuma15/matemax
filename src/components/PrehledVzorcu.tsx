import MathDisplay from "@/components/MathDisplay";

const VZORCE: [string, string[]][] = [
  ["Úpravy výrazů", ["$(a + b)^2 = a^2 + 2ab + b^2$", "$(a - b)^2 = a^2 - 2ab + b^2$", "$(a + b)(a - b) = a^2 - b^2$"]],
  ["Kruh o poloměru r", ["obvod: $o = 2\\pi r$", "obsah: $S = \\pi r^2$", "$\\pi \\approx 3{,}14$ nebo $\\dfrac{22}{7}$"]],
];

/** Přehled vzorců v simulaci přijímaček 9. třídy: co bývá na poslední straně testu (docs/STRUKTURA-cermat-sesit-matemax.md). */
export default function PrehledVzorcu() {
  return (
    <div className="mm-karta p-5 flex flex-col gap-5" data-testid="prehled-vzorcu">
      <h2 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>Přehled vzorců</h2>
      {VZORCE.map(([nazev, radky]) => (
        <div key={nazev} className="flex flex-col gap-2">
          <h3 className="text-sm font-bold" style={{ color: "var(--text-secondary)" }}>{nazev}</h3>
          {radky.map((r) => <div key={r} className="text-base" style={{ color: "var(--text-primary)" }}><MathDisplay tex={r} /></div>)}
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold" style={{ color: "var(--text-secondary)" }}>Druhé mocniny</h3>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5" style={{ color: "var(--text-primary)" }}>
          {Array.from({ length: 10 }, (_, i) => i + 11).map((n) => <div key={n} className="text-base"><MathDisplay tex={`$${n}^2 = ${n * n}$`} /></div>)}
        </div>
      </div>
    </div>
  );
}
