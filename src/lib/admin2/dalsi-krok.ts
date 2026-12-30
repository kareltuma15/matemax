/**
 * Hlavní tlačítko na kartě žáka podle situace (návrh schválený 30. 12. 2026).
 * Připravený text je jen návrh: Karel ho před odesláním vidí a může přepsat.
 */
import type { EmailZaka } from "@/lib/emaily/katalog";
import { cenaPasu, prodejPasu } from "@/lib/pas";
import { denZ, dnuTreninku, dnyMezi } from "./metriky";
import { dotazNaPlatbu, type Nedokoncena } from "./nedokoncene";
import type { Premium, StavZaka, Zak } from "./typy";

export interface DalsiKrok { popisek: string; sablona?: EmailZaka; predmet?: string; text?: string; /** Nedokončená platba, ke které zpráva patří (zapíše se k ní, že je napsáno). */ platba?: string; rodic?: boolean }

export function dalsiKrok(z: { premium: Premium; diagnostika: string | null; dny_celkem: number }, stav: StavZaka, videlPremium: boolean, ted: Date = new Date(), nedokoncena: Nedokoncena | null = null): DalsiKrok | null {
  if (nedokoncena && !nedokoncena.napsano) return { popisek: "Zeptat se na platbu", ...dotazNaPlatbu(nedokoncena), platba: nedokoncena.platba, rodic: nedokoncena.rodic };
  if (!z.diagnostika && !z.dny_celkem) return { popisek: "Připomenout diagnostiku", sablona: "nezacal" };
  if (stav === "usina" || stav === "spi") return { popisek: "Poslat „Stýská se mi“", sablona: "styska" };
  if (z.premium === "pas") return {
    popisek: "Poděkovat za Pas", predmet: "Díky za Pas do přijímaček",
    text: "Ahoj,\n\ndíky za Pas do přijímaček. Teď máš v MateMaxu odemčené všechno až do 30. dubna.\n\nKdyby ti cokoli nešlo nebo nebylo jasné, stačí odpovědět na tenhle e-mail.\n\nKarel",
  };
  if (z.premium === "zdarma" && videlPremium && prodejPasu(ted)) return {
    popisek: "Napsat o Pasu", predmet: "Pas do přijímaček v MateMaxu",
    text: `Ahoj,\n\nvidím, že v MateMaxu trénuješ, to je super.\n\nPas do přijímaček odemkne všechno až do 30. dubna. Stojí ${cenaPasu(ted)} Kč, platí se jednou a nic se samo neobnovuje. Ukaž to doma rodičům, najdeš ho na stránce Premium.\n\nNa cokoli se můžeš zeptat, stačí odpovědět na tenhle e-mail.\n\nKarel`,
  };
  return null;
}

/** Jedna věta nahoru na kartu: co se se žákem právě děje. Registrace a zdroj jsou v řádku Kontakt a souhlasy. */
export function vetaZaka(z: Pick<Zak, "registrace" | "diagnostika" | "dny_celkem" | "dny_7" | "posledni_aktivita" | "premium">, nejslabsi: string | null, dnes: string): string {
  const plati = z.premium === "stripe" || z.premium === "pas";
  const slabe = nejslabsi ? ` Nejslabší téma: ${nejslabsi.toLowerCase()}.` : "";
  if (!z.dny_celkem) {
    const stari = dnyMezi(denZ(z.registrace), dnes);
    const ucet = stari <= 0 ? "Nový účet z dneška" : stari === 1 ? "Účet od včerejška" : `Účet ${dnuTreninku(stari)} starý`;
    return `${ucet}, ${z.diagnostika ? "diagnostika hotová, ale zatím bez tréninku" : "zatím bez diagnostiky i tréninku"}.${plati ? " Premium už je zaplacené." : ""}`;
  }
  const bez = z.posledni_aktivita ? dnyMezi(z.posledni_aktivita, dnes) : 0;
  if (!z.dny_7) return `${plati ? "Platí, ale " : ""}${dnuTreninku(bez)} bez tréninku.`.replace(/^./, (p) => p.toUpperCase()) + slabe;
  return `Trénuje ${z.dny_7 >= 5 ? "skoro denně" : z.dny_7 >= 3 ? "pravidelně" : "občas"}, ${dnuTreninku(z.dny_7)} za poslední týden.${slabe}`;
}
