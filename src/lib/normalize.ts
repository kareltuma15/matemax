import { jeVyraz, stejnyVyraz } from "./vyraz";

export function normalize(raw: string): string {
  // „−“ (U+2212), „–“ a „—“ z jiných klávesnic berou jako obyčejné mínus
  const s = raw.trim().replace(/[−–—]/g, "-").replace(/\s/g, "").toLowerCase();

  // Extract value after "=" — handles "x=7" → "7", "x = 1/2" → "1/2"
  const eqIdx = s.indexOf("=");
  const value = eqIdx >= 0 ? s.slice(eqIdx + 1) : s;

  const fractionMatch = value.match(/^(-?\d+)\/(-?\d+)$/);
  if (fractionMatch) {
    const num = parseInt(fractionMatch[1]);
    const den = parseInt(fractionMatch[2]);
    if (den === 0) return value;
    const g = gcd(Math.abs(num), Math.abs(den));
    const sign = den < 0 ? -1 : 1;
    return `${(sign * num) / g}/${(sign * den) / g}`;
  }

  if (/^-?\d+$/.test(value)) return value;

  // Decimal with comma or dot
  const decMatch = value.match(/^(-?\d+)[.,](\d+)$/);
  if (decMatch) return value.replace(",", ".");

  // Number + unit suffix ("3roky" → "3", "160km" → "160", "1,5hodiny" → "1.5", "15km/h" → "15")
  // Only strips when followed by a letter — colons/slashes (times like "11:00") are kept as-is
  const unitMatch = value.match(/^(-?\d+(?:[.,]\d+)?(?:\/\d+)?)[a-záčďéěíňóřšťúůýž%°²³]/);
  if (unitMatch) return normalize(unitMatch[1]);

  return value;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Číselná hodnota odpovědi, nebo null když ji nelze určit.
 *
 * Zvládne: 7 · 3,5 · 3.5 · 7/2 · „3 1/2" · „3 a 1/2" (smíšené číslo, jak ho
 * píše sešit) · „10 cm". Díky tomu se porovnává HODNOTA, ne zápis — žák, který
 * napíše 47/12 místo 3 11/12, má pravdu a nesmí dostat křížek.
 *
 * Pozor na pořadí: mezery se zahazují až po rozpoznání smíšeného čísla,
 * jinak by se z „3 11/12" stalo „311/12".
 */
export function toValue(raw: string): number | null {
  if (!raw) return null;
  let s = raw.trim().toLowerCase().replace(/[−–—]/g, "-").replace(/\s+/g, " ");

  // „x = 1/2" → „1/2"
  const eqIdx = s.indexOf("=");
  if (eqIdx >= 0) s = s.slice(eqIdx + 1).trim();

  s = s.replace(",", ".");

  // Jednotka na konci („10 cm", „15 %") — jen když před ní zbude samotné číslo
  const unit = s.match(/^([-\d\s./]+?)\s*[a-záčďéěíňóřšťúůýž%°²³]+(?:\/[a-záčďéěíňóřšťúůýž]+)?$/);
  if (unit) s = unit[1].trim();

  // Oddělovač tisíců mezerou: „1 200" → „1200" (žák i databáze píšou „12 000 Kč" i „12000 Kč")
  if (/^-?\d{1,3}(?: \d{3})+(?:\.\d+)?$/.test(s)) s = s.replace(/ /g, "");

  // Smíšené číslo: „3 1/2" i „3 a 1/2". Oddělovač (mezera nebo „a") je POVINNÝ,
  // jinak by se „47/12" rozpadlo na 4 + 7/12.
  const mixed = s.match(/^(-?\d+)(?:\s+|\s*a\s*)(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const whole = parseInt(mixed[1]);
    const num = parseInt(mixed[2]);
    const den = parseInt(mixed[3]);
    if (den === 0) return null;
    const sign = whole < 0 ? -1 : 1;
    return whole + sign * (num / den);
  }

  // Zlomek
  const frac = s.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (frac) {
    const den = parseInt(frac[2]);
    return den === 0 ? null : parseInt(frac[1]) / den;
  }

  // Celé nebo desetinné číslo
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return parseFloat(s);

  return null;
}

/**
 * Úhel ve stupních a minutách → celkem minut, nebo null. Zvládne „22°30′", „22°30'", „22° 30",
 * „22 30", „22 st 30 min" i desetinné stupně „22,5" / „22,5°". Minuty musí být 0–59.
 * Žáci na mobilu ° a ′ většinou nenajdou, proto stačí i samotná mezera mezi čísly.
 */
export function toAngleMinutes(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/,/g, ".").replace(/\s+/g, " ");
  const deg = "(?:°|º|˚|stupn\\p{L}*|st\\.?)";
  const min = "(?:['′’´`]|min\\p{L}*)";
  const dm = s.match(new RegExp(`^(\\d+)(?:\\s*${deg}\\s*|\\s+)(\\d+)\\s*${min}?$`, "u"));
  if (dm) {
    const minutes = parseInt(dm[2]);
    return minutes < 60 ? parseInt(dm[1]) * 60 + minutes : null;
  }
  const dec = s.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${deg}?$`, "u"));
  return dec ? Math.round(parseFloat(dec[1]) * 60) : null;
}

/** Čas „hodiny:minuty" (např. 20:35) v minutách od půlnoci, nebo null. Žák smí psát 20:35, 20.35, 20,35 i „20 35". */
export function toClockMinutes(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2})\s*[:.,\s]\s*(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1]), min = parseInt(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

export function checkAnswer(userAnswer: string, correct: string): boolean {
  // Údaj o čase („20:35"): porovnáváme čas, ne text — žák může psát i 20.35 nebo 20 35.
  if (/^\d{1,2}:\d{2}$/.test(correct.trim())) {
    const c = toClockMinutes(correct);
    const u = toClockMinutes(userAnswer);
    return c !== null && u !== null && c === u;
  }

  // Úhel ve stupních a minutách („22°30′"): porovnáváme celkový počet minut, ne text.
  // (Bez toho by se „22°30′" i „22°45′" zjednodušilo na „22".)
  if (/\d\s*°\s*\d+\s*['′]/.test(correct)) {
    const c = toAngleMinutes(correct);
    const u = toAngleMinutes(userAnswer);
    return c !== null && u !== null && c === u;
  }

  // Výraz s proměnnou („10x − 5“): porovnává se celý, ne jen první číslo
  if (toValue(correct) === null && jeVyraz(correct)) return stejnyVyraz(userAnswer, correct);

  // Když jde obojí převést na číslo, rozhoduje hodnota — 47/12 = 3 11/12 = 3,9166…
  const u = toValue(userAnswer);
  const c = toValue(correct);
  if (u !== null && c !== null) return Math.abs(u - c) < 1e-9;

  // Popisné odpovědi („2 řešení", „α = 65°, β = 115°") dál porovnáváme textem
  return normalize(userAnswer) === normalize(correct);
}

/**
 * Odpověď je správná, ale žák ji zapsal jinak než databáze (47/12 vs 3 11/12).
 * Používá se k pochvale s ukázkou druhého tvaru — z rozdílu se stane mikrolekce
 * místo křížku.
 */
export function isDifferentForm(userAnswer: string, correct: string): boolean {
  if (!checkAnswer(userAnswer, correct)) return false;
  return normalize(userAnswer) !== normalize(correct);
}
