/**
 * Upozornění do telefonu pro žáky (návrh schválený 2. 1. 2027, docs/upozorneni-2027-01). Čistá pravidla a texty bez databáze,
 * testuje e2e/upozorneni.spec.ts. Nejvýš jedno denně, nic v den, kdy jde e-mail od Hexíka, nic tomu, kdo dnes trénoval,
 * a po týdnu bez tréninku ticho. Série se počítá ze skutečných dnů tréninku, jméno se nepíše.
 */
import { rozdilDni, serie } from "./emaily/rozhodnuti";

/** uloha = běh v 16:00 (Po, St, Pá), serie = běh v 18:00. */
export type BehPush = "uloha" | "serie";
export interface ZpravaPush { sablona: "push_serie" | "push_uloha" | "push_test"; titulek: string; text: string; url: string }
export interface VstupPush {
  beh: BehPush;
  /** Dnes v Praze (YYYY-MM-DD). */
  dnes: string;
  /** Dny s tréninkem (i nedokončeným), libovolné pořadí. */
  treninky: string[];
  ulohaHotova: boolean;
  /** Dnes už odešel nebo ještě odejde e-mail s připomínkou. */
  emailDnes: boolean;
  /** Dnes už nějaké upozornění odešlo (třeba o online testu). */
  pushDnes: boolean;
  /** Název tématu dnešní Úlohy dne. */
  tema: string;
}

export const MIN_SERIE = 2;
export const TICHO_PO_DNECH = 7;

/** Text o sérii, která dnes skončí, když dítě nepřijde. `n` je délka do včerejška. */
export function textSerie(n: number): Pick<ZpravaPush, "titulek" | "text"> {
  if (n >= 30) return { titulek: `${n} dní v řadě 🏆`, text: n < 35 ? "Celý měsíc! Dnes ještě chybí jeden krátký trénink." : "Skvělá výdrž! Dnes ještě chybí jeden krátký trénink." };
  if (n >= 7) return { titulek: `Už ${n} dní v řadě 🔥`, text: `Stačí jeden krátký trénink a máš jich ${n + 1}.` };
  return { titulek: `${n} ${n <= 4 ? "dny" : "dní"} v řadě 🔥`, text: "Dnešní trénink ještě chybí. Stačí jeden krátký a jedeme dál." };
}

/** Pondělí, středa a pátek mají každý svůj text, jiné dny nic. */
export function textUlohy(dnes: string, tema: string): Pick<ZpravaPush, "titulek" | "text"> | null {
  const den = new Date(`${dnes}T12:00:00Z`).getUTCDay();
  if (den === 1) return { titulek: "Úloha dne je tady 🎯", text: `Dnes: ${tema}. Jedna úloha a až 20 krystalů.` };
  if (den === 3) return { titulek: "Máš chvilku?", text: "Hexík má pro tebe jednu úlohu. Pět za týden otevře truhlu." };
  if (den === 5) return { titulek: "Páteční úloha čeká 🎁", text: "Jedna úloha, až 20 krystalů a pak už jen víkend." };
  return null;
}

/** `cas` je poslední možný začátek: tisk a psaní se musí vejít do konce okna, proto ne konec okna. */
export const textTestu = (cas: string, url: string): ZpravaPush => ({ sablona: "push_test", titulek: "Test je otevřený 📝", text: `Začít můžeš dnes do ${cas}. Připrav si papír, tužku a klid.`, url });

export function pushProZaka(v: VstupPush): ZpravaPush | null {
  if (v.pushDnes || v.emailDnes) return null;
  const dny = [...new Set(v.treninky)].sort();
  const posledni = dny.at(-1);
  if (!posledni || posledni >= v.dnes) return null; // ještě nikdy, nebo už dnes
  const pauza = rozdilDni(posledni, v.dnes);
  if (pauza > TICHO_PO_DNECH) return null;
  const n = pauza === 1 ? serie(dny) : 0;
  const bezi = n >= MIN_SERIE;
  if (v.beh === "serie") return bezi ? { sablona: "push_serie", ...textSerie(n), url: "/trenink" } : null;
  if (bezi || v.ulohaHotova) return null; // běžící sérii připomene večerní běh
  const t = textUlohy(v.dnes, v.tema);
  return t && { sablona: "push_uloha", ...t, url: "/uloha-dne" };
}

/** Ukázky textů do adminu (Co kdy chodí → detail zprávy). Vznikají stejnou funkcí jako ostré texty. */
export const UKAZKY_PUSH: Record<string, { titulek: string; text: string; kdy: string }[]> = {
  push_serie: [4, 12, 31].map((n) => ({ ...textSerie(n), kdy: n < 7 ? "2 až 6 dní" : n < 30 ? "7 až 29 dní" : "od 30 dní" })),
  push_uloha: [["2027-01-11", "pondělí"], ["2027-01-13", "středa"], ["2027-01-15", "pátek"]].map(([d, kdy]) => ({ ...textUlohy(d, "Obvod a obsah")!, kdy })),
  push_test: [{ ...textTestu("18:35", ""), kdy: "den testu" }],
};
