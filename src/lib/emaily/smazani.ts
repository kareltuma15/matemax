import { NEAKTIVNI_LET, UPOZORNIT_DNI_PREDEM } from "@/lib/ochrana";
import { APP_URL, type ObsahEmailu } from "./sablona";

/** Upozornění 30 dní před smazáním účtu bez aktivity (cron neaktivni-ucty, náhled v adminu). */
export function emailUpozorneni(): ObsahEmailu {
  return {
    predmet: "Tvůj účet v MateMaxu bude smazán",
    pre: `Do MateMaxu ses nepřihlásil(a) skoro ${NEAKTIVNI_LET} roky.`,
    nadpis: "Chceš si účet nechat?",
    odstavce: [
      `Do MateMaxu ses nepřihlásil(a) skoro ${NEAKTIVNI_LET} roky. Údaje o účtech, které nikdo nepoužívá, mažeme, proto tvůj účet i s pokrokem za ${UPOZORNIT_DNI_PREDEM} dní smažeme.`,
      "Jestli si ho chceš nechat, stačí se do MateMaxu přihlásit. Pak se nic nesmaže.",
    ],
    tlacitko: { text: "Přihlásit se", href: `${APP_URL}/prihlaseni` },
  };
}
