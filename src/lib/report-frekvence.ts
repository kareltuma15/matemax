/**
 * Jak často chodí rodiči report (parent_settings.report_frequency). Čistá logika bez serveru:
 * používá ji pondělní cron, API nastavení i stránka /rodice/nastaveni, ať všechny tři říkají totéž.
 *
 * Cron běží jednou týdně (pondělí 6:00 UTC, vercel.json), proto:
 *  - weekly  = každé pondělí ráno,
 *  - monthly = první pondělí v měsíci ráno,
 *  - vypnuto = nic (odhlášení jedním klikem z patičky nebo volba „Neposílat“).
 * „twice“ (Dvakrát týdně) stránka dřív nabízela, ale s týdenním cronem nikdy nefungovalo. Staré řádky
 * s touto hodnotou se berou jako weekly (dostávaly ve skutečnosti týdenní report, nic se jim nemění).
 */

export type FrekvenceReportu = "weekly" | "monthly" | "vypnuto";

export const MOZNOSTI_FREKVENCE: readonly { value: FrekvenceReportu; label: string; popis: string }[] = [
  { value: "weekly", label: "Týdně", popis: "každé pondělí ráno" },
  { value: "monthly", label: "Měsíčně", popis: "první pondělí v měsíci ráno, shrnutí za 4 týdny" },
  { value: "vypnuto", label: "Neposílat", popis: "rodičovský přehled v MateMaxu můžete používat dál" },
];

export function jePlatnaFrekvence(v: unknown): v is FrekvenceReportu {
  return v === "weekly" || v === "monthly" || v === "vypnuto";
}

/** Uložená hodnota → to, co cron opravdu dělá. Chybějící řádek, „twice“ i cokoli neznámého = týdně. */
export function normalizujFrekvenci(v: unknown): FrekvenceReportu {
  return jePlatnaFrekvence(v) ? v : "weekly";
}

/** Pondělí týdne (Po–Ne), do kterého patří kalendářní den `den` (YYYY-MM-DD, pražské datum). */
export function pondeliTydneDne(den: string): string {
  const [r, m, d] = den.split("-").map(Number);
  const t = new Date(Date.UTC(r, m - 1, d));
  const posun = (t.getUTCDay() + 6) % 7; // Po = 0 … Ne = 6
  t.setUTCDate(t.getUTCDate() - posun);
  return t.toISOString().slice(0, 10); // čistě kalendářní počty v UTC, žádné časové pásmo
}

/**
 * Patří týden dne `dnes` k „prvnímu pondělí v měsíci“? Rozhoduje pondělí toho týdne (1.–7. den měsíce),
 * takže ruční opakování cronu v úterý po výpadku pošle měsíční report stejně jako pondělní běh.
 */
export function jePrvniPondeliMesice(dnes: string): boolean {
  return Number(pondeliTydneDne(dnes).slice(8, 10)) <= 7;
}

/** Má rodič s danou frekvencí dostat report v běhu cronu dne `dnes` (pražské datum)? */
export function posilatReport(frekvence: unknown, dnes: string): boolean {
  const f = normalizujFrekvenci(frekvence);
  if (f === "vypnuto") return false;
  if (f === "monthly") return jePrvniPondeliMesice(dnes);
  return true;
}

/** Za jaké období report shrnuje: týdenní za 7 dní, měsíční za 4 týdny (28 dní). */
export function obdobiReportu(frekvence: unknown): "tyden" | "mesic" {
  return normalizujFrekvenci(frekvence) === "monthly" ? "mesic" : "tyden";
}

export const DNI_OBDOBI = { tyden: 7, mesic: 28 } as const;

/** Den YYYY-MM-DD posunutý o `dni` (záporné = do minulosti), čistě kalendářně. */
export function posunDen(den: string, dni: number): string {
  const [r, m, d] = den.split("-").map(Number);
  return new Date(Date.UTC(r, m - 1, d + dni)).toISOString().slice(0, 10);
}

/**
 * Změna odhadu bodů za měsíc: proti poslednímu pondělnímu záznamu starému aspoň 28 dní.
 * Když tak stará historie není (dítě začalo nedávno), změnu neukazujeme (null), ať e-mail netvrdí „za měsíc“.
 */
export function zmenaZaMesic(tydny: { d: string; b: number }[], celkem: number, dnes: string): number | null {
  const hranice = posunDen(dnes, -DNI_OBDOBI.mesic);
  const starsi = tydny.filter((z) => z.d <= hranice);
  const z = starsi[starsi.length - 1];
  return z ? celkem - z.b : null;
}
