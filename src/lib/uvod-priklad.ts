/**
 * Příklad vyřešený na úvodní stránce se po registraci odmění krystaly (jednou, jako správná odpověď na úlohu 2. úrovně).
 * Úvod si do prohlížeče uloží, že je hotový, a krystaly se připíšou po prvním přihlášení do čerstvého účtu (ProgressSync).
 */
import { localDateStr } from "./date";
import { krystalyZaOdpoved, pripis, upravSbirku } from "./sbirka";

const KLIC = "matemax-uvod-priklad", PRIPSANO = "matemax-uvod-pripsano";

export function ulozUvodniPriklad(): void { try { localStorage.setItem(KLIC, "1"); } catch { /* soukromé okno */ } }
export function cekaUvodniPriklad(): boolean { try { return localStorage.getItem(KLIC) === "1"; } catch { return false; } }
/** Připsalo se v této návštěvě? (hláška na uvítání) */
export function pripsanUvodniPriklad(): boolean { try { return sessionStorage.getItem(PRIPSANO) === "1"; } catch { return false; } }

export function pripisUvodniPriklad(ucetVytvoren: string): void {
  if (!cekaUvodniPriklad()) return;
  try {
    localStorage.removeItem(KLIC);
    if (Date.now() - Date.parse(ucetVytvoren) > 86_400_000) return; // starý účet už první příklady dávno má
    sessionStorage.setItem(PRIPSANO, "1");
    upravSbirku((s) => pripis(s, krystalyZaOdpoved(true, 2, 1, null, false), localDateStr()));
  } catch { /* bez úložiště */ }
}
