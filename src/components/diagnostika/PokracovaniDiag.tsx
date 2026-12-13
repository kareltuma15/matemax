/** Pruh nad diagnostikou, když žák pokračuje v rozdělané (src/lib/diag-rozdelana.ts). */
export default function PokracovaniDiag({ hotovo, celkem, onZnovu }: { hotovo: number; celkem: number; onZnovu: () => void }) {
  return (
    <div className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3" style={{ background: "#EBEAFE", color: "#312E81" }} data-testid="diag-pokracovani">
      <span className="text-sm"><b>Pokračuješ tam, kde jsme skončili.</b> Hotovo {hotovo} z {celkem}.</span>
      <button type="button" onClick={onZnovu} className="shrink-0 min-h-11 px-2 text-sm font-bold underline" data-testid="diag-znovu">Začít znovu</button>
    </div>
  );
}
