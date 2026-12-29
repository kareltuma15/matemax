/**
 * Špatná odpověď žáka pro nápovědu od umělé inteligence. Odpovědi v tréninku jsou krátké (číslo, zlomek, výraz,
 * poměr, jednotka). Cokoli delšího nebo s větami se neposílá, aby se přes ni nedal podstrčit vlastní pokyn.
 */
export function ocistiOdpoved(vstup: unknown): string {
  if (typeof vstup !== "string" && typeof vstup !== "number") return "";
  const t = String(vstup).replace(/\s+/g, " ").trim();
  if (!t || t.length > 40) return "";
  if (!/^[\p{L}\d\s.,:;/*+\-−–·×÷=<>()[\]{}^√π°%²³|\\]+$/u.test(t)) return "";
  // Nejvýš dvě slova o třech a víc písmenech („nemá řešení“), delší text je věta
  if ((t.match(/\p{L}{3,}/gu) ?? []).length > 2) return "";
  return t;
}
