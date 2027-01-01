/** Jeden krok interaktivní konstrukce — žák vybírá správnou volbu postupu. */
export interface ConstructionStep {
  otazka: string;         // "Jaký je první krok konstrukce?"
  volby: string[];        // nabídnuté možnosti postupu
  spravna: number;        // index správné volby ve `volby`
  vysvetleni?: string;    // proč je to správně (ukáže se po výběru)
}

/**
 * Porovnávací úloha. Psát „<" do textového pole je pro žáka past — neví,
 * jestli se čeká „3/4 < 5/6", „<", nebo „menší". Strany se proto vykreslí
 * a žák vybere jen znaménko.
 */
export interface Porovnani {
  levy: string;              // levá strana (text nebo LaTeX dle `latex`)
  pravy: string;             // pravá strana
  znak: "<" | "=" | ">";     // správné znaménko
}

/**
 * Parametrický diagram k úloze. CERMAT je z velké části obrázkový (úhly,
 * geometrie, grafy) a appka obrázky neměla vůbec. Místo statických obrázků
 * nese úloha jen POPIS (typ + parametry) a vykreslí se ostré, dark-mode-aware
 * SVG (viz DiagramView). Škáluje, je zdarma a bez copyright rizika.
 *
 * Diskriminovaná unie podle `typ` — přidání nového typu = nová varianta zde
 * + větev v DiagramView.
 */
export type Diagram =
  | UhelPrickaDiagram
  | TrojuhelnikDiagram
  | ObdelnikDiagram
  | LichobeznikDiagram
  | KruhDiagram
  | KolacovyGrafDiagram
  | SloupcovyGrafDiagram
  | MnohouhelnikDiagram
  | TelesoDiagram
  | PaprskyDiagram
  | FiguralniDiagram
  | RovnobeznikDiagram
  | ThalesDiagram;

/**
 * Obrázek k úloze — hybridní model. Většinu obrázkových úloh (opakující se typy:
 * úhly, rovinné obrazce, grafy…) nese PARAMETRICKY jako popis a vykreslíme ostré,
 * dark-mode-aware SVG. Nepravidelný „dlouhý ocas" (netypické figury, plánky) nese
 * STATICKY jako soubor v public/obrazky/. Viz docs/OBRAZKOVE_ULOHY_STRATEGIE.md.
 *
 * Autoring: parametrickou úlohu přidáš jen pár čísly v JSON (bez kódu), pokud typ
 * už existuje; statickou nakreslíš (nejlépe SVG) a jen odkážeš `url`.
 */
export type TaskImage =
  | { kind: "parametric"; diagram: Diagram }
  | {
      kind: "static";
      url: string;      // cesta v public/, např. „/obrazky/uhly/priklad-01.svg"
      width: number;    // přirozená šířka (px) — proti CLS
      height: number;   // přirozená výška (px)
      alt: string;      // POVINNÝ popis pro čtečky/nevidomé
    }
  | {
      // Datová tabulka ke slovní úloze (formát CERMAT) — vykreslí se jako HTML
      // tabulka. `null` buňka = „?" (chybí, žák dopočítá z celku/řádku/sloupce).
      kind: "tabulka";
      nazev?: string;                          // titulek nad tabulkou
      hlavicka: string[];                      // záhlaví sloupců (tučně)
      radky: (string | number | null)[][];     // řádky; 1. buňka řádku = záhlaví řádku
    };

/** Dvě rovnoběžky p ∥ q proťaté příčkou; jeden úhel je zadaný, jeden hledaný. */
export interface UhelPrickaDiagram {
  typ: "uhel_pricka";
  danyUhel: number;                                   // velikost vyznačeného úhlu (°)
  hledany: "souhlasny" | "stridavy" | "vedlejsi" | "vrcholovy"; // který úhl se ptáme (vyznačí „?")
}

/** Trojúhelník ABC s možnými popisky úhlů a stran; volitelně vyznačený úhel „?". */
export interface TrojuhelnikDiagram {
  typ: "trojuhelnik";
  alfa?: number;                 // úhel u A (°) — když je uveden, zobrazí se
  beta?: number;                 // úhel u B
  gama?: number;                 // úhel u C
  strany?: { a?: string; b?: string; c?: string };  // popisky stran (a proti A…)
  hledany?: "alfa" | "beta" | "gama";               // vyznačí „?" místo hodnoty
}

/** Obdélník/čtverec s popiskem šířky a výšky (obvod, obsah). */
export interface ObdelnikDiagram {
  typ: "obdelnik";
  sirka: string;                 // popisek vodorovné strany (např. „6 cm")
  vyska: string;                 // popisek svislé strany
}

/**
 * Lichoběžník se základnami a ∥ c a výškou v. Kreslí se rovnoramenný obrys;
 * kóty se zobrazí jen tam, kde je popisek. Ramena b, d volitelně (obvod).
 */
export interface LichobeznikDiagram {
  typ: "lichobeznik";
  a?: string;                    // dolní (delší) základna
  c?: string;                    // horní (kratší) základna
  vyska?: string;                // výška v (svislá kóta)
  b?: string;                    // pravé rameno
  d?: string;                    // levé rameno
}

/** Kruh/kružnice s vyznačeným poloměrem nebo průměrem (obvod, obsah). */
export interface KruhDiagram {
  typ: "kruh";
  polomer?: string;              // popisek poloměru (např. „5 cm") — nakreslí se r
  prumer?: string;               // popisek průměru — nakreslí se d (místo r)
}

/**
 * Koláčový graf ke slovní úloze — přesně formát CERMAT (rozdělení celku na
 * procenta: denní činnosti z 24 h, volný čas, rozpočet…). Figura ukazuje jen
 * procenta a legendu; absolutní celek (24 h, 30 žáků) nese text zadání.
 *
 * NE kartézská soustava — CERMAT „grafy" jsou koláčové a sloupcové ke slovním
 * úlohám. Viz docs/OBRAZKOVE_ULOHY_STRATEGIE.md.
 */
export interface KolacovyGrafDiagram {
  typ: "kolac";
  nazev?: string;                          // titulek nad grafem
  // výseče (součet ≈ 100); `skryta` → místo procent se zobrazí „?" (žák dopočítá ze 100 %)
  casti: { label: string; procenta: number; skryta?: boolean }[];
}

/**
 * Sloupcový graf ke slovní úloze (formát CERMAT) — čtení hodnot z osy y
 * (počty, teploty, tržby po měsících…). Osa y se škáluje automaticky na
 * „hezké" maximum; nad každým sloupcem je jeho hodnota.
 */
export interface SloupcovyGrafDiagram {
  typ: "sloupce";
  nazev?: string;                          // titulek nad grafem
  jednotka?: string;                       // popisek osy y (např. „ks", „°C")
  // `skryta` → sloupec se vykreslí, ale místo hodnoty se zobrazí „?" (žák dopočítá z celku / přečte z osy)
  sloupce: { label: string; hodnota: number; skryta?: boolean }[];
}

/**
 * Mnohoúhelník (čtyřúhelník, pětiúhelník…) s vnitřními úhly ve vrcholech.
 * Figura je schematická (vrcholy z předlohy) — úhly nese popisek. `null`
 * značí hledaný úhel „?" (žák dopočítá ze součtu vnitřních úhlů = (n−2)·180°).
 */
export interface MnohouhelnikDiagram {
  typ: "mnohouhelnik";
  uhly: (number | null)[];       // vnitřní úhly po vrcholech; null = „?"
}

/**
 * Několik přímek/paprsků procházejících jedním bodem (těžší úhlové úlohy,
 * formát CERMAT — „přímky p, r, s se protínají v jednom bodě"). Figura je
 * ILUSTRAČNÍ (neměřit) — úhly nese popisek (α, β, γ nebo „126°30′"). Obloučky
 * `uhly` označí klín mezi dvěma paprsky, `pravy` vykreslí značku pravého úhlu.
 */
export interface PaprskyDiagram {
  typ: "paprsky";
  paprsky: { smer: number; label?: string }[];   // směr ve stupních (0=vpravo, roste ve směru h. ručiček), popisek konce (p, r, s)
  uhly?: { mezi: [number, number]; popis: string; pravy?: boolean; r?: number }[]; // klín mezi paprsky[i] a paprsky[j]
}

/**
 * Obrázková (figurální) posloupnost — obrazec z jednotkových čtverečků/krychliček
 * po řadách (pyramidy, schodiště…). `rady[i]` = počet čtverečků v i-té řadě shora,
 * kreslí se vycentrovaně. Pro logické úlohy „kolik dílů má n-tý obrazec".
 */
export interface FiguralniDiagram {
  typ: "figuralni";
  rady: number[];                // počty čtverečků v řadách shora dolů (např. [1,3,5])
  popisek?: string;              // volitelný titulek (např. „3. obrazec")
}

/**
 * Rovnoběžník ABCD s popisky vnitřních úhlů u vrcholů. `vnejsiA` navíc prodlouží
 * základnu za vrchol A a vyznačí vnější úhel (styl CERMAT: „4α" venku, „α" uvnitř).
 * Popisky úhlů jsou řetězce (číslo°, „?", „α", „δ"…). Figura je ilustrační.
 */
export interface RovnobeznikDiagram {
  typ: "rovnobeznik";
  uhly?: { A?: string; B?: string; C?: string; D?: string };
  vnejsiA?: string;              // vnější úhel na prodloužené základně u A
}

/**
 * Trojúhelník ABC vepsaný do kružnice opsané se středem S na straně AB — tedy
 * AB je průměr a úhel u C je pravý (Thalés). Formát CERMAT (úloha s kružnicí
 * opsanou). `stredCSB` udává polohu vrcholu C (středový úhel CSB ve stupních).
 */
export interface ThalesDiagram {
  typ: "thales";
  stredCSB: number;              // středový úhel CSB (poloha C na kružnici)
  stredLabel?: string;           // popisek u středového úhlu CSB („100°" / „?")
  uhelA?: string;                // popisek úhlu u vrcholu A
  uhelB?: string;                // popisek úhlu u vrcholu B
}

/**
 * Prostorové těleso v šikmé axonometrii (kvádr, krychle, válec) s kótami —
 * pro objem a povrch. Skryté hrany čárkovaně. Figura je schematická.
 */
export interface TelesoDiagram {
  typ: "teleso";
  tvar: "kvadr" | "krychle" | "valec";
  a?: string;                    // kvádr: šířka; krychle: hrana
  b?: string;                    // kvádr: hloubka
  c?: string;                    // kvádr: výška
  r?: string;                    // válec: poloměr podstavy
  v?: string;                    // válec: výška
}

export interface DBExample {
  id: string;
  /** Třída, pro kterou je úloha. Bez hodnoty = 9. třída (všechny dřívější úlohy). */
  trida?: Trida;
  tema: string;
  podtema: string;
  /**
   * Dovednost uvnitř tématu, když neplyne z podtématu (viz src/lib/dovednosti.ts).
   * `"testove"` = testový příklad ve stylu CERMAT, nepatří do žádné dovednosti.
   */
  dovednost?: string;
  obtiznost: 1 | 2 | 3;
  /** Úloha pro úroveň Začínám (jeden krok, bez úvahy): přizpůsobivý trénink ji tam dá přednostně (src/lib/adaptivni.ts). */
  zaklad?: boolean;
  zadani: string;
  odpoved: string;
  reseni_kroky: string[];
  cas_sekund: number;
  sm2_interval: number;
  /**
   * Obrázek k úloze (parametrický SVG nebo statický soubor) — vykreslí se nad
   * zadáním. Hybridní model, viz {@link TaskImage}.
   */
  image?: TaskImage;
  /** Pokud true, zadani a reseni_kroky používají LaTeX syntaxi — renderováno přes KaTeX */
  latex?: boolean;
  /** Výchozí situace („V rovině leží úsečka AB") — u konstrukčních úloh. */
  kontext?: string;
  /**
   * Interaktivní konstrukce: místo textové odpovědi žák vybírá správný postup
   * krok za krokem. Když je vyplněno, trénink místo PracticeCard vykreslí
   * ConstructionCard. Viz kapitola 7 pracovního sešitu.
   */
  kroky_volby?: ConstructionStep[];
  /**
   * Porovnávací úloha: místo psaní „<" žák klikne na znaménko. Když je
   * vyplněno, trénink místo PracticeCard vykreslí ComparisonCard.
   */
  porovnani?: Porovnani;
  /**
   * Výběr z možností (A–E) — formát těžších CERMAT úloh. Když je vyplněno,
   * trénink vykreslí MoznostiCard (klik místo psaní). Umožňuje libovolně těžké
   * zadání (i se statickým obrázkem) bez problémů s parsováním odpovědi.
   * Viz docs/KONCEPT-tezsi-ulohy.md. `spravna` = index správné možnosti (0-based).
   */
  moznosti?: string[];
  spravna?: number;
  /**
   * Rýsování: interaktivní scéna s pravítkem a kružítkem, žák označí výsledek (viz {@link ConstructionScene}).
   * Když je vyplněno, trénink vykreslí ConstructionMarkCard.
   */
  konstrukce_scena?: ConstructionScene;
  /**
   * Úloha s více výsledky (CERMAT 5. třída: 4.1, 4.2, 4.3): `zadani` je společný úvod, každá podúloha má vlastní
   * otázku a výsledek. Úloha je správně, jen když jsou správně všechny podúlohy. Vykreslí VicOdpovediCard.
   * `odpoved` úlohy = výsledky podúloh oddělené „ ; “ (pro kontroly a zobrazení).
   */
  podulohy?: Poduloha[];
  /**
   * Přiřazování (CERMAT 5. třída, úloha 13): k pravé straně se vybírá z nabídky A–F. Vykreslí VicOdpovediCard.
   * `odpoved` úlohy = např. „1–C ; 2–A ; 3–F“.
   */
  prirazeni?: Prirazeni;
  /**
   * Pravda / nepravda (CERMAT 5. třída, úloha 8): u každého tvrzení žák volí ANO / NE. Vykreslí VicOdpovediCard.
   * `odpoved` úlohy = např. „A ; N ; N ; A“.
   */
  tvrzeni?: Tvrzeni[];
}

export interface Tvrzeni {
  text: string;
  pravda: boolean;
}

export interface Poduloha {
  /** Otázka podúlohy („Kolik cm je 3 m 5 cm?“). */
  otazka: string;
  /** Správný výsledek (stejný zápis jako `odpoved` u běžné úlohy — vyhodnotí ho checkAnswer). */
  odpoved: string;
  /** Jednotka za políčkem (např. „cm“), jen jako nápověda zápisu. */
  jednotka?: string;
}

export interface Prirazeni {
  /** Nabídka odpovědí, pořadí = písmena A, B, C… (nejvýše 6). */
  nabidka: string[];
  /** Zadání k přiřazení (1., 2., 3.) a index správné položky nabídky. */
  polozky: { text: string; spravna: number }[];
}

/** Prvek scény rýsování (souřadnice v px scény, y dolů). */
export type SceneElement =
  | { t: "point"; x: number; y: number; label?: string; dx?: number; dy?: number }
  | { t: "segment"; x1: number; y1: number; x2: number; y2: number; dashed?: boolean }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; dashed?: boolean }
  | { t: "ray"; x1: number; y1: number; x2: number; y2: number; dashed?: boolean }
  | { t: "circle"; cx: number; cy: number; r: number; dashed?: boolean }
  | { t: "arc"; cx: number; cy: number; r: number; a1: number; a2: number }
  | { t: "polygon"; pts: [number, number][]; fill?: string }
  | { t: "text"; x: number; y: number; text: string; anchor?: "start" | "middle" | "end"; size?: number }
  | { t: "right"; x: number; y: number; ux: number; uy: number; vx: number; vy: number };

/**
 * Konstrukční úloha „Rýsování": žák v obrázku používá pravítko a kružítko (přichytávají se
 * k průsečíkům) a nakonec označí hledaný bod nebo body. Výsledek se ověřuje výpočtem
 * (`targets` ± `tolerance`), postup se po kontrole ukáže krok za krokem (`steps`).
 * Obrázek je ve skutečném měřítku: `cm` pixelů = 1 cm (pevné poloměry kružítka `radii`).
 */
export interface ConstructionScene {
  width: number;
  height: number;
  cm: number;
  given: SceneElement[];
  radii?: { label: string; r: number }[];
  targets: { x: number; y: number }[];
  tolerance: number;
  /**
   * Úloha „označ libovolné body na čáře" (množina bodů): místo `targets` se ověřuje, že `count` navzájem různých
   * značek leží na některém z útvarů `shapes` (přímky, kružnice). `targets` je pak prázdné pole.
   */
  locus?: { shapes: SceneElement[]; count: number };
  steps: { text: string; draw: SceneElement[] }[];
}

export interface SM2Card {
  exampleId: string;
  repetitions: number;
  easeFactor: number;
  interval: number;
  nextReview: number;
  lastQuality: number;
}

export interface UserProgress {
  xp: number;
  streak: number;
  lastActiveDate: string | null; // "YYYY-MM-DD"
  consecutiveCorrect: number;
  freezeCount?: number;
  lastFreezeEarnedAtStreak?: number;
}

// === 9 sjednocených témat (dle CERMAT testů a pracovního sešitu 2026/27) ===
// Pořadí odpovídá kapitolám sešitu. Viz docs/STRUKTURA-cermat-sesit-matemax.md
/** Třída, pro kterou žák procvičuje (přijímačky z 5. třídy na víceletá gymnázia, nebo z 9. třídy na střední školy). */
export type Trida = 5 | 9;

// === 8 okruhů pro 5. třídu (podle oficiálních testů CERMAT, viz docs/CERMAT-5-ROZBOR.md) ===
// Klíče mají předponu p5_, aby se nikdy nepromíchaly s tématy 9. třídy.
export const TEMATA_ORDER_5 = [
  "p5_pocitani", "p5_jednotky", "p5_slovni", "p5_zlomky",
  "p5_obsah", "p5_telesa", "p5_rysovani", "p5_grafy",
] as const;

export const TEMATA_PRO_TRIDU: Record<Trida, readonly string[]> = { 5: TEMATA_ORDER_5, 9: [] };

export const TEMATA_ORDER = [
  "zlomky", "vyrazy", "rovnice", "geometrie", "slovni_ulohy",
  "grafy_logika", "konstrukce", "uhly", "souhrnne",
] as const;

// POZOR: TEMA_LABELS obsahuje popisky témat 9. i 5. třídy (kvůli zobrazení štítků).
// Seznam témat pro výpis bereš vždy z TEMATA_ORDER (9. třída) nebo TEMATA_ORDER_5 (5. třída), ne z Object.keys.
export const TEMA_LABELS: Record<string, string> = {
  zlomky:       "Zlomky a číselné výpočty",
  vyrazy:       "Výrazy",
  rovnice:      "Rovnice",
  geometrie:    "Geometrie",
  slovni_ulohy: "Slovní úlohy",
  grafy_logika: "Grafy a logika",
  konstrukce:   "Konstrukční úlohy",
  uhly:         "Úhly",
  souhrnne:     "Souhrnné",
  // 5. třída
  p5_pocitani:  "Počítání s čísly",
  p5_jednotky:  "Jednotky, čas a peníze",
  p5_slovni:    "Slovní úlohy a úvaha",
  p5_zlomky:    "Zlomky a části celku",
  p5_obsah:     "Obvod a obsah",
  p5_telesa:    "Tělesa a souměrnost",
  p5_rysovani:  "Rýsování",
  p5_grafy:     "Grafy, tabulky a vzory",
};

// Stará témata (z dřívějších localStorage dat / odkazů) → label, jen pro zobrazení
const LEGACY_TEMA_LABELS: Record<string, string> = {
  procenta: "Procenta", mocniny: "Mocniny", cisselne_rady: "Číselné řady",
  kombinovane: "Souhrnné", pomer_meritko: "Poměr a měřítko",
  geometrie_rovinna: "Geometrie", geometrie_prostorova: "Geometrie",
  logicke_ulohy: "Logické úlohy",
};

/** Bezpečný label pro téma (zná i stará témata). */
export function temaLabel(tema: string): string {
  return TEMA_LABELS[tema] ?? LEGACY_TEMA_LABELS[tema] ?? tema;
}

// Podtémata slovních úloh (jako kapitola 5 v sešitu) — pořadí dle sešitu
export const PODTEMA_SLOVNI_ORDER = [
  "pomer_meritko", "pohyb", "spolecna_prace", "umera", "procenta", "finance",
] as const;

export const PODTEMA_LABELS: Record<string, string> = {
  // Slovní úlohy (kapitola 5 sešitu, 5A–5F)
  pomer_meritko:  "Poměr a měřítko",
  pohyb:          "Pohyb",
  spolecna_prace: "Společná práce",
  umera:          "Úměra",
  procenta:       "Procenta",
  finance:        "Finance",
  // Geometrie (kapitola 4 sešitu, 4A/4B)
  rovinne:        "Rovinné obrazce",
  prostorova:     "Prostorová tělesa",
  // Konstrukce (kapitola 7 sešitu)
  osa_usecky:         "Osa úsečky",
  osa_uhlu:           "Osa úhlu",
  kolmice:            "Kolmice",
  rovnobezka:         "Rovnoběžka",
  trojuhelnik_sss:    "Trojúhelník (sss)",
  trojuhelnik_sus:    "Trojúhelník (sus)",
  kruznice_opsana:    "Kružnice opsaná",
  kruznice_vepsana:   "Kružnice vepsaná",
  obdelnik_thales:    "Obdélník (Thales)",
  mnoziny_bodu:       "Množiny bodů",
  uhel_bez_uhlomeru:  "Úhel bez úhloměru",
  tecna:              "Tečna ke kružnici",
  ctverec:            "Čtverec",
  stred_kruznice:     "Střed kružnice",
  kruznice_dotyk:     "Kružnice a tečna",
  trojuhelnik_ssu:    "Trojúhelník (ssu)",
  trojuhelnik_vyska:  "Trojúhelník s výškou",
  trojuhelnik_teznice: "Trojúhelník s těžnicí",
  kosoctverec:        "Kosočtverec",

  // Zlomky — některé slugy znamenají totéž, proto sdílí popisek
  scitani:              "Sčítání",
  odcitani:             "Odčítání",
  scitani_a_odcitani:   "Sčítání a odčítání",
  scitani_odcitani:     "Sčítání a odčítání",
  nasobeni:             "Násobení",
  deleni:               "Dělení",
  nasobeni_deleni:      "Násobení a dělení",
  smisena_cisla:        "Smíšená čísla",
  smisena_cisla_operace:"Smíšená čísla",
  zkracovani:           "Krácení",
  porovnavani:          "Porovnávání",
  cast_obrazce:         "Část obrazce",
  ciselna_osa:          "Číselná osa",
  slozeny_zlomek:      "Složený zlomek",
  slovni_uloha:         "Slovní úloha",
  komplexni_vypocet:    "Složený výpočet",
  kombinovane:          "Kombinované",
  rovnice_se_zlomky:    "Rovnice se zlomky",

  // Výrazy
  dosazovani:           "Dosazování",
  umocnovani:           "Umocňování",
  mocniny:              "Mocniny",
  odmocniny:            "Odmocniny",
  zakony_mocnin:        "Zákony mocnin",
  pravidla_pro_mocniny: "Zákony mocnin",
  roznasobeni:          "Roznásobení závorek",
  vytkani:              "Vytýkání",
  zjednodusovani:       "Zjednodušování",
  uprava_vyrazu:        "Zjednodušení výrazů",
  roznasobeni_vyrazu:   "Roznásobení a umocnění",
  vytykani_vyrazu:      "Vytýkání",
  vyraz_promenna:       "Výraz s proměnnou",
  pythagorova_veta:     "Pythagorova věta",

  // Rovnice
  linearni:             "Lineární rovnice",
  linearni_rovnice:     "Lineární rovnice",
  linearni_jednoduche:  "Lineární rovnice",
  linearni_se_zavorkou: "Rovnice se závorkami",
  linearni_rovnice_se_zavorkami: "Rovnice se závorkami",
  vyjadreni_neznama:    "Vyjádření neznámé ze vzorce",
  // 5. třída
  poradi_operaci:       "Pořadí operací",
  doplnit_cislo:        "Doplň číslo",
  vyber_vyrazu:         "Který výraz",
  p5_prevody:           "Převody jednotek",
  p5_cas:               "Čas",
  p5_ceny:              "Ceny a množství",
  p5_mince:             "Mince",
  p5_dva_udaje:         "Dva údaje dohromady",
  p5_dilky:             "Úlohy na dílky",
  p5_tempo:             "Tempo a práce",
  p5_hmotnosti:         "Hmotnosti a váhy",
  p5_vek:               "Věk",
  p5_logika:            "Úvaha a logika",
  p5_velka_cisla:       "Počítání s většími čísly",
  p5_hvezdicky:         "Doplň číslici",
  p5_retezec:           "Řetězec operací",
  p5_ciselna_osa:       "Číselná osa",
  p5_zaokrouhlovani:    "Zaokrouhlování",
  p5_cast_celku:       "Část z celku",
  p5_zbytek:            "Zbytek po částech",
  p5_o_zlomek:          "O část více nebo méně",
  p5_porovnani:         "Porovnání částí",
  p5_zlomek_obrazku:    "Zlomek obrazce",
  p5_sloupcovy:        "Sloupcový graf",
  p5_tabulka:           "Tabulka",
  p5_chybi_udaj:        "Chybějící údaj",
  p5_tvrzeni:           "Pravdivé tvrzení",
  p5_vzory:             "Vzory a posloupnosti",
  p5_krychlicky:        "Stavby z krychliček",
  p5_pudorys:           "Půdorys stavby",
  p5_soumernost:        "Osová souměrnost",
  p5_kvadr:             "Kvádr a krychle",
  p5_skladani:          "Skládání z dílků",
  p5_skladani_obrazcu:  "Skládání obrazců",
  p5_doplnit_tabulku:   "Doplň tabulku",
  kruznice:             "Kružnice",
  obdelnik:             "Obdélník",
  stred_usecky:         "Střed úsečky",
  trojuhelnik:          "Trojúhelník",
  soumernost:           "Osová souměrnost",
  p5_pruseciky:         "Průsečíky",
  p5_cast_usecky:       "Část úsečky",
  p5_vzdalenost:        "Vzdálenost od přímky",
  p5_polohy:            "Vzájemná poloha přímek",
  zlomkova:            "Zlomková rovnice",
  linearni_se_zlomky:   "Zlomková rovnice",
  linearni_rovnice_se_zlomky: "Zlomková rovnice",
  soustava:             "Soustava rovnic",
  soustava_rovnic:      "Soustava rovnic",
  slovni:               "Slovní úloha",

  // Grafy a logika
  aritmeticka_posloupnost: "Aritmetická posloupnost",
  geometricka_posloupnost: "Geometrická posloupnost",
  posloupnosti:            "Další posloupnosti",
  kombinatorika:           "Kombinatorika",
  kvadraticka_posloupnost: "Kvadratická posloupnost",
  ciselna_zakonitost:      "Číselná zákonitost",
  ciselne_zakonitosti:     "Číselná zákonitost",
  ruzna_vzorec:            "Číselná zákonitost",
  figuralni:               "Obrázková posloupnost",
  logicka_dedukce:         "Logická dedukce",
  cteni_grafu:             "Čtení z grafu",
  tabulka:                 "Tabulka",

  // Úhly (kapitola 8 sešitu)
  vnejsi_uhel:              "Vnější úhel",
  vedlejsi_uhly:            "Vedlejší úhly",
  vrcholove_uhly:           "Vrcholové úhly",
  rovnobezky:               "Úhly u rovnoběžek",
  rovnobezky_trojuhelnik:   "Úhly u rovnoběžek",
  ctyruhelnik:              "Čtyřúhelník",
  rovnoramenny_trojuhelnik: "Rovnoramenný trojúhelník",
  lichobeznik:              "Lichoběžník",
  rovnobeznik:              "Rovnoběžník",
  pravidelny_mnohouhelnik:  "Pravidelný mnohoúhelník",
  doplnkove_uhly:           "Doplňkové úhly",
  osy_soumernosti:          "Osy souměrnosti",
  stupne_minuty:            "Stupně a minuty",
  hodiny:                   "Úhel hodinových ručiček",
  deltoid:                  "Deltoid",
  vyska_a_osa:              "Výška a osa úhlu",
  mnohouhelnik:             "Mnohoúhelník",
  vnitrni_uhly:             "Vnitřní úhly trojúhelníku",
  osa_uhlu_trojuhelnik:     "Osa úhlu v trojúhelníku",

  // Souhrnné
  mix:                "Mix témat",

  ostatni:            "Ostatní",
};

// Podtémata geometrie (kapitola 4 sešitu) — pořadí dle sešitu 4A/4B
export const PODTEMA_GEOMETRIE_ORDER = ["rovinne", "prostorova"] as const;

/**
 * Čitelný popisek podtématu, nebo `null` když ho neznáme.
 *
 * Databáze má u některých témat desítky jednorázových podtémat (úhly: 28
 * na 30 příkladů) — syrový slug typu „scitani_a_odcitani" vypadá jako
 * nedodělek, který se omylem dostal ven. Radši nezobrazíme nic.
 */
// Souhrnné úlohy mají podtéma složené z témat, která kombinují (např. „geometrie_procenta"). Popisek se z nich poskládá sám:
// [s velkým písmenem na začátku, uprostřed/na konci]. Neznámé slovo → žádný popisek.
const COMBO_WORDS: Record<string, [string, string]> = {
  geometrie: ["Geometrie", "geometrie"], rovnice: ["Rovnice", "rovnice"], procenta: ["Procenta", "procenta"],
  zlomky: ["Zlomky", "zlomky"], slovni: ["Slovní úloha", "slovní úloha"], slova: ["Slovní úloha", "slovní úloha"],
  kombinace: ["Kombinatorika", "kombinatorika"],
  soustava: ["Soustava rovnic", "soustava rovnic"], pytagoras: ["Pythagorova věta", "Pythagorova věta"], cisla: ["Čísla", "čísla"],
  kombinovane: ["Kombinované", "kombinované"], tabulka: ["Tabulka", "tabulka"], uhly: ["Úhly", "úhly"],
};

export function podtemaLabel(podtema: string): string | null {
  const known = PODTEMA_LABELS[podtema];
  if (known) return known;
  const parts = podtema.split("_");
  if (parts.length >= 2 && parts.every((w) => COMBO_WORDS[w])) return parts.map((w, i) => COMBO_WORDS[w][i === 0 ? 0 : 1]).join(" + ");
  return null;
}

export const TEMA_COLORS: Record<string, string> = {
  zlomky:       "bg-blue-500",
  vyrazy:       "bg-rose-500",
  rovnice:      "bg-amber-500",
  geometrie:    "bg-green-500",
  slovni_ulohy: "bg-cyan-500",
  grafy_logika: "bg-purple-500",
  konstrukce:   "bg-indigo-500",
  uhly:         "bg-orange-500",
  souhrnne:     "bg-slate-500",
};
