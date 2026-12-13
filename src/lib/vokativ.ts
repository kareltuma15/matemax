/**
 * Oslovení křestním jménem v 5. pádu („Vítej, Tomáši!").
 *
 * Automatický vokativ je v češtině ošemetný (Petr→Petře, Marek→Marku — samá
 * výjimka). Proto je záměrně konzervativní: bezpečné a časté případy převede
 * správně, u zbytku nechá 1. pád. Špatný vokativ („Petre") tahá za uši víc než
 * poctivý nominativ, takže když si funkce není jistá, netipuje.
 */

// Nejčastější česká jména, u kterých je vokativ nepravidelný nebo si zaslouží
// jistotu. Klíč je malými písmeny bez diakritiky-nezávisle porovnáváme přes toLowerCase.
const SLOVNIK: Record<string, string> = {
  // mužská
  tomáš: "Tomáši", petr: "Petře", jan: "Jane", jakub: "Jakube", jiří: "Jiří",
  marek: "Marku", martin: "Martine", david: "Davide", adam: "Adame", filip: "Filipe",
  ondřej: "Ondřeji", lukáš: "Lukáši", matěj: "Matěji", vojtěch: "Vojtěchu",
  daniel: "Danieli", pavel: "Pavle", josef: "Josefe", michal: "Michale",
  václav: "Václave", jaroslav: "Jaroslave", štěpán: "Štěpáne", šimon: "Šimone",
  dominik: "Dominiku", patrik: "Patriku", radek: "Radku", roman: "Romane",
  karel: "Karle", havel: "Havle", kryštof: "Kryštofe", vít: "Víte",
  oliver: "Olivere", sebastian: "Sebastiane", alex: "Alexi", max: "Maxi",
  matyáš: "Matyáši", antonín: "Antoníne", richard: "Richarde", robert: "Roberte",
  jonáš: "Jonáši", denis: "Denisi", marcel: "Marceli", emil: "Emile",
  kamil: "Kamile", samuel: "Samueli", hugo: "Hugo", teodor: "Teodore",
  mikuláš: "Mikuláši", ivan: "Ivane", aleš: "Aleši", milan: "Milane",
  // ženská (končící na souhlásku nebo -e, kde pravidlo -a→-o neplatí)
  karolína: "Karolíno",
  // „Ahoj, Emo!“ je sice správně, ale čte se jako jiné slovo; necháváme 1. pád
  ema: "Ema", nikol: "Nikol", ester: "Ester", dagmar: "Dagmar",
};

/**
 * Vrátí jméno v 5. pádu, nebo beze změny, když si není jistá.
 * Prázdný/neznámý vstup vrací "".
 */
export function vokativ(jmeno: string): string {
  const j = (jmeno ?? "").trim();
  if (!j) return "";
  // Jen první slovo (kdyby přišlo celé jméno).
  const prvni = j.split(/\s+/)[0];

  const klic = prvni.toLowerCase();
  if (SLOVNIK[klic]) return SLOVNIK[klic];

  // Ženská jména na -a → -o (Petra→Petro, Hana→Hano, Tereza→Terezo). Pravidelné.
  if (/a$/i.test(prvni) && prvni.length > 2) {
    return prvni.slice(0, -1) + "o";
  }

  // Neznámý tvar (hlavně mužská jména na souhlásku) — raději nominativ.
  return prvni;
}

/** Mužská a domácká jména, která na -o opravdu končí (nejsou to oslovení). */
const JMENA_NA_O = new Set([
  "hugo", "bruno", "oto", "otto", "ivo", "leo", "teo", "theo", "marko", "marco", "mario", "diego", "enzo", "matteo", "mateo", "pedro",
  "antonio", "roberto", "alessandro", "leonardo", "lorenzo", "pablo", "niko", "nico", "milo", "kubo", "jaro", "samo", "miro", "fero",
  "laco", "jano", "janko", "paľo", "palo", "jožo", "ďuro", "igo", "eliso", "romeo", "santiago", "vito", "dino", "gino", "arlo", "otakaro",
]);
/** 5. pád ze slovníku → jméno. Bez tvarů, které jsou samy jménem (Jane, Martine, Danieli…). */
const Z_OSLOVENI: Record<string, string> = Object.fromEntries(
  Object.entries(SLOVNIK)
    .filter(([jmeno, v]) => v.toLowerCase() !== jmeno && !["Jane", "Martine", "Maxi", "Alexi", "Simone"].includes(v))
    .map(([jmeno, v]) => [v.toLowerCase(), jmeno[0].toUpperCase() + jmeno.slice(1)]),
);

/**
 * Vypadá jméno jako oslovení v 5. pádu („Emo“, „Adélko“, „Tomáši“)? Vrátí tvar v 1. pádu jako návrh, jinak null.
 * Děti se takhle zapisovaly, když se registrace ptala „Jak ti říkat?“ (Karel 13. 12. 2026).
 * Nikdy se nemění samo, jen se zeptáme.
 */
export function navrhJmena(jmeno: string): string | null {
  const [prvni, ...zbytek] = (jmeno ?? "").trim().split(/\s+/);
  const klic = (prvni ?? "").toLowerCase();
  if (klic.length < 3) return null;
  const navrh = Z_OSLOVENI[klic] ?? (klic.endsWith("o") && !JMENA_NA_O.has(klic) ? prvni[0].toUpperCase() + prvni.slice(1, -1) + "a" : null);
  return navrh ? [navrh, ...zbytek].join(" ") : null;
}
