/**
 * Seznam všech zpráv, které appka posílá sama (návrh schválený 1. 1. 2027, docs/admin-emaily-2027-01): komu, kdy, za jaké
 * podmínky a pod jakými klíči jsou v logu zpráv. Když přibude nebo se změní automatická zpráva, patří sem; že seznam
 * obsahuje každou šablonu připomínek a stav z logu, hlídá e2e/admin-co-kdy.spec.ts.
 */
export type Komu = "zak" | "rodic" | "ty";
export interface AutomatickaZprava {
  id: string; komu: Komu; nazev: string; kdy: string; podminka: string;
  /** Jak často a kdo ji nedostane (detail zprávy). */
  casto: string; kdoNe: string;
  kanal: "email" | "push";
  /** Klíče v logu zpráv; prázdné = do logu se nezapisuje. */
  sablony: string[];
  /** Má náhled skutečné podoby (src/lib/emaily/nahledy.ts). */
  nahled: boolean;
}

export const KOMU: Record<Komu, { nazev: string; trida: string }> = {
  zak: { nazev: "žák", trida: "" }, rodic: { nazev: "rodič", trida: "pozor" }, ty: { nazev: "ty", trida: "modra" },
};

const PRIPOMINKA_NE = "odhlášení, nepotvrzený e-mail, testovací účty a kdo ten den trénoval";
const z = (id: string, komu: Komu, nazev: string, kdy: string, podminka: string, casto: string, kdoNe: string, x: Partial<AutomatickaZprava> = {}): AutomatickaZprava =>
  ({ id, komu, nazev, kdy, podminka, casto, kdoNe, kanal: "email", sablony: [id], nahled: true, ...x });

export const AUTOMATICKE_ZPRAVY: AutomatickaZprava[] = [
  z("uvitani", "zak", "Uvítání od Hexíka", "hned po registraci", "každý nový účet", "jednou", "nikdo, přijde každému"),
  z("nezacal", "zak", "Hexík pořád čeká", "16:00, 3. až 7. den po registraci", "nemá diagnostiku ani trénink", "jednou", PRIPOMINKA_NE),
  z("plan", "zak", "Plán je hotový", "16:00, 1. až 7. den po diagnostice", "ještě netrénoval", "jednou", PRIPOMINKA_NE),
  z("plan_test", "zak", "Plán z testu nanečisto", "16:00 v den, kdy dorazí výsledek", "testy od 9. 1. 2027, z plánu ještě nic neřešil", "jednou za test", PRIPOMINKA_NE),
  z("styska", "zak", "Stýská se mi", "16:00, 3. až 6. den bez tréninku", "dřív už trénoval", "jednou za pauzu", PRIPOMINKA_NE),
  z("spi", "zak", "Hexík usnul", "16:00, 7. až 13. den bez tréninku", "poslední připomínka, potom ticho", "jednou za pauzu", PRIPOMINKA_NE),
  z("sto_dni", "zak", "Zbývá 100 dní", "jednou v 16:00: 9. třída 2. 1., 5. třída 4. 1.", "trénoval nebo má diagnostiku a Hexík mu nespí", "jednou", "odhlášení, testovací účty a komu Hexík usnul"),
  z("advent", "zak", "Adventní kalendář", "1. prosince v 16:00", "trénoval v posledních 30 dnech", "jednou za sezónu", "odhlášení a testovací účty"),
  z("push_zak", "zak", "Upozornění do telefonu", "každý den v 16:00", "zapnutá upozornění a ten den ještě netrénoval", "nejvýš jednou denně", "kdo nemá upozornění zapnutá nebo ten den trénoval", { kanal: "push", sablony: ["push_pripominka", "push_serie"], nahled: false }),
  z("smazani", "zak", "Účet bude smazán", "30 dní předem, kontrola každé pondělí", "tři roky bez aktivity", "jednou", "kdo se za poslední tři roky přihlásil", { sablony: ["smazani_upozorneni"] }),
  z("pozvanka", "rodic", "Potvrzení odběru přehledu", "hned, když dítě zadá e-mail rodiče", "bez potvrzení přehled nechodí", "jednou za zadání", "nikdo"),
  z("report", "rodic", "Přehled o dítěti", "pondělí 7:00", "dítě s Premium; rodič si volí týdně, měsíčně nebo vůbec", "podle volby rodiče", "odhlášení, nepotvrzený odběr a rodiče dětí bez Premium"),
  z("sto_dni_rodic", "rodic", "Zbývá 100 dní", "stejný den jako dítěti", "dítě s Premium a ten den ještě nepřišel přehled", "jednou", "odhlášení a rodiče dětí bez Premium"),
  z("premium", "rodic", "Pas nebo Premium aktivní a doklad", "hned po zaplacení", "každý nákup", "po každém nákupu", "nikdo"),
  z("obnoveni", "rodic", "Doklad za další měsíc", "při každém obnovení", "měsíční Premium", "jednou měsíčně", "kdo má Pas, neobnovuje se"),
  z("platba", "rodic", "Platba se nepovedla", "hned", "banka odmítla obnovení", "při prvním odmítnutí", "komu platba prošla"),
  z("test_prihlaska", "rodic", "Online test: přihláška potvrzena", "hned po zaplacení", "každá přihláška", "jednou za přihlášku", "nikdo", { sablony: ["online_test_papir_prihlaska"] }),
  z("test_den", "rodic", "Online test: dnes píšeme", "v den testu od 8:00", "přihlášení na ten den", "jednou za test", "kdo přihlášku nezaplatil", { sablony: ["online_test_papir_den"] }),
  z("nakup_admin", "ty", "Nový nákup", "hned po zaplacení", "každý nákup i obnovení", "po každém nákupu", "chodí jen tobě"),
  z("nedokoncena", "ty", "Nedokončená platba", "hodinu po otevření platby, do telefonu", "nikdo nezaplatil; v tichých hodinách až ráno", "jednou za platbu", "chodí jen tobě", { kanal: "push", sablony: [], nahled: false }),
  z("souhrn", "ty", "Denní souhrn", "v hodinu, kterou sis nastavil, do telefonu", "zapnuto v Systém, Upozornění", "jednou denně", "chodí jen tobě", { kanal: "push", sablony: [], nahled: false }),
];

export const automatickaZprava = (id: string) => AUTOMATICKE_ZPRAVY.find((x) => x.id === id) ?? null;
/** Zpráva podle klíče v logu (odeslaná „push_serie“ patří k „push_zak“). */
export const zpravaPodleSablony = (s: string) => AUTOMATICKE_ZPRAVY.find((x) => x.sablony.includes(s)) ?? null;
