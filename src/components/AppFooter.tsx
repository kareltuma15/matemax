"use client";

import { useSyncExternalStore } from "react";
import { readLocalTrida, subscribe } from "@/lib/trida";
import { ODKAZ_ZASADY } from "@/lib/souhlasy";

/**
 * Patička aplikace s odkazem na zásady ochrany osobních údajů (Karel 3. 12. 2026).
 * Žák se zvolenou třídou vidí jen svou třídu (třídy oddělené, e2e/trida.spec.ts), kdo třídu ještě nezvolil
 * (host, první návštěva), vidí „pro 5. a 9. třídu“. Dřív tu bez volby stálo „pro 9. třídu“.
 */
export default function AppFooter() {
  const zvolena = useSyncExternalStore(subscribe, readLocalTrida, () => null);
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  return (
    <footer className="app-chrome text-center text-xs py-4 pb-20 px-4" style={{ color: "#94a3b8" }}>
      {ready ? `MateMax © 2026 · Matematika pro ${zvolena ? `${zvolena}.` : "5. a 9."} třídu · CERMAT · ` : ""}
      <a href={ODKAZ_ZASADY} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2" data-testid="paticka-zasady">Ochrana osobních údajů</a>
    </footer>
  );
}
