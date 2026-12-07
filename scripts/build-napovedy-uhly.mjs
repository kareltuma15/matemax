// Nápověda po krocích, třetí dávka: všech 139 úloh tématu Úhly pro 9. třídu (stejný postup jako zlomky a geometrie,
// plán z 4. 12. 2026 po geometrii: „ruční nápovědy k úhlům a rovnicím“).
// U každé úlohy: věta „kam se dívat“ (nesmí prozradit výsledek), co v zadání rozsvítit, „Zkus sám“ (stejné pravidlo
// na jiných číslech, možnosti spočítané programem) a tam, kde měl postup jen 1–2 kroky, nový postup ve třech krocích
// (pravidlo → dosazení → výsledek), aby úloha měla všechny čtyři stupně.
// Kontroly: rozsvícené části jsou v zadání, „kam“ neobsahuje výsledek, „Zkus sám“ nemá stejný výsledek jako úloha,
// nový postup obsahuje všechna čísla z odpovědi. Spuštění: node scripts/build-napovedy-uhly.mjs
import fs from "node:fs";

const TEMA = "uhly";
const ulohy = new Map();
for (const soubor of ["databaze", "cermat-200", "konstrukce-interaktivni", "doplnky-uhly-souhrnne"]) {
  for (const e of JSON.parse(fs.readFileSync(`src/data/${soubor}.json`, "utf8")).examples) if (e.tema === TEMA && !ulohy.has(e.id)) ulohy.set(e.id, e);
}
let chyb = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };

/** Stupně, nejvýš 2 desetinná místa s desetinnou čárkou. */
const s = (x) => { const r = Math.round(x * 100) / 100; return String(r).replace(".", ",") + "°"; };
/** Stupně a minuty: 47.5 → 47°30′. */
const dm = (x) => { const st = Math.floor(x + 1e-9); const mi = Math.round((x - st) * 60); return mi ? `${st}°${String(mi).padStart(2, "0")}′` : `${st}°`; };
const uniq = (arr) => [...new Set(arr)];
/** Název mnohoúhelníku ve 2. pádě: 6 → šestiúhelníku. */
const NAZ = { 3: "trojúhelníku", 4: "čtyřúhelníku", 5: "pětiúhelníku", 6: "šestiúhelníku", 7: "sedmiúhelníku", 8: "osmiúhelníku", 9: "devítiúhelníku", 10: "desetiúhelníku", 12: "dvanáctiúhelníku" };
const uh = (n) => NAZ[n] ?? n + "úhelníku";
const dily = (k) => k + " " + (k === 1 ? "díl" : k < 5 ? "díly" : "dílů");

/** „Zkus sám“: špatné možnosti bez nesmyslů (≤ 0°), seřazené, správná se dohledá podle textu. */
function zk(otazka, spravne, spatne, ok, chybaText) {
  const moznosti = uniq([spravne, ...spatne.filter((m) => !/^−|^-|^0°$|NaN/.test(m))]).slice(0, 3);
  if (moznosti.length < 2) chyba(`zkus „${otazka}“ má málo možností`);
  moznosti.sort((a, b) => parseFloat(a.replace(",", ".")) - parseFloat(b.replace(",", ".")) || a.localeCompare(b));
  return { otazka, moznosti, spravna: moznosti.indexOf(spravne), ok, chyba: chybaText };
}

const Z = {
  troj: (a, b) => zk(`Trojúhelník má dva úhly ${s(a)} a ${s(b)}. Jak velký je třetí úhel?`, s(180 - a - b), [s(a + b), s(180 - a)], `Ano: 180° − ${s(a)} − ${s(b)} = ${s(180 - a - b)}.`, "Všechny tři úhly trojúhelníku mají dohromady 180°. Odečti oba známé úhly od 180°."),
  pravouhly: (a) => zk(`Pravoúhlý trojúhelník má jeden ostrý úhel ${s(a)}. Jak velký je druhý ostrý úhel?`, s(90 - a), [s(180 - a), s(90 + a)], `Ano: 180° − 90° − ${s(a)} = ${s(90 - a)}.`, "Pravý úhel má 90°, na oba ostré úhly zbývá 180° − 90° = 90°."),
  vedl: (a) => zk(`Úhel má ${s(a)}. Jak velký je jeho vedlejší úhel?`, s(180 - a), [s(90 - a), s(90 + a), s(a)], `Ano: 180° − ${s(a)} = ${s(180 - a)}.`, "Vedlejší úhly leží vedle sebe na přímce, dohromady mají 180°."),
  vrch: (a) => zk(`Dvě přímky se protínají. Jeden úhel má ${s(a)}. Jak velký je úhel vrcholový k němu?`, s(a), [s(180 - a), s(2 * a)], `Ano, vrcholový úhel je stejně velký: ${s(a)}.`, "Vrcholové úhly leží proti sobě a jsou vždy stejně velké."),
  strid: (a) => zk(`Rovnoběžky protíná příčka. Jak velký je úhel střídavý k úhlu ${s(a)}?`, s(a), [s(180 - a), s(90 - a)], `Ano, střídavé úhly jsou shodné: ${s(a)}.`, "Střídavé úhly u rovnoběžek (jako písmeno Z) jsou stejně velké."),
  souhl: (a) => zk(`Rovnoběžky protíná příčka. Jak velký je úhel souhlasný s úhlem ${s(a)}?`, s(a), [s(180 - a), s(90 - a)], `Ano, souhlasné úhly jsou shodné: ${s(a)}.`, "Souhlasné úhly leží u obou rovnoběžek na stejném místě (jako písmeno F) a jsou stejně velké."),
  jednostr: (a) => zk(`Rovnoběžky protíná příčka. Úhel u první přímky má ${s(a)}. Jak velký je jednostranný úhel u druhé přímky (na téže straně příčky, mezi rovnoběžkami)?`, s(180 - a), [s(a), s(Math.abs(90 - a))], `Ano: 180° − ${s(a)} = ${s(180 - a)}.`, "Jednostranné úhly (jako písmeno U) mají dohromady 180°."),
  dopl90: (a) => zk(`Úhel má ${s(a)}. Kolik mu chybí do pravého úhlu?`, s(90 - a), [s(180 - a), s(90 + a)], `Ano: 90° − ${s(a)} = ${s(90 - a)}.`, "Pravý úhel má 90°. Odečti daný úhel od 90°."),
  primka3: (a, b) => zk(`Na přímce leží vedle sebe tři úhly. Dva mají ${s(a)} a ${s(b)}. Jak velký je třetí?`, s(180 - a - b), [s(360 - a - b), s(a + b)], `Ano: 180° − ${s(a)} − ${s(b)} = ${s(180 - a - b)}.`, "Úhly vedle sebe na přímce mají dohromady 180°."),
  pravy3: (a, b) => zk(`Pravý úhel je rozdělen na tři úhly. Dva mají ${s(a)} a ${s(b)}. Jak velký je třetí?`, s(90 - a - b), [s(180 - a - b), s(a + b)], `Ano: 90° − ${s(a)} − ${s(b)} = ${s(90 - a - b)}.`, "Všechny části pravého úhlu mají dohromady 90°."),
  rovnoramZ: (v) => zk(`Rovnoramenný trojúhelník má úhel proti základně ${s(v)}. Jak velký je každý úhel při základně?`, s((180 - v) / 2), [s(180 - v), s(90 - v)], `Ano: (180° − ${s(v)}) : 2 = ${s((180 - v) / 2)}.`, "Odečti úhel proti základně od 180° a zbytek rozděl na dva stejné úhly."),
  rovnoramV: (z) => zk(`Rovnoramenný trojúhelník má úhly při základně ${s(z)}. Jak velký je úhel proti základně?`, s(180 - 2 * z), [s(180 - z), s(2 * z)], `Ano: 180° − ${s(z)} − ${s(z)} = ${s(180 - 2 * z)}.`, "Úhly při základně jsou dva stejné. Odečti oba od 180°."),
  ctyr: (a, b, c) => zk(`Čtyřúhelník má tři úhly ${s(a)}, ${s(b)} a ${s(c)}. Jak velký je čtvrtý?`, s(360 - a - b - c), [s(360 - a - b), s(a + b + c - 180)], `Ano: 360° − ${s(a)} − ${s(b)} − ${s(c)} = ${s(360 - a - b - c)}.`, "Úhly čtyřúhelníku mají dohromady 360° (dva trojúhelníky)."),
  soucet: (n) => zk(`Jaký je součet vnitřních úhlů ${uh(n)}?`, s((n - 2) * 180), [s(n * 180), s((n - 1) * 180)], `Ano: (${n} − 2) · 180° = ${s((n - 2) * 180)}.`, `Úhlopříčky z jednoho vrcholu rozdělí ${uh(n).replace(/u$/, "")} na ${n} − 2 trojúhelníků, každý má 180°.`),
  pravid: (n) => zk(`Jak velký je vnitřní úhel pravidelného ${uh(n)}?`, s(((n - 2) * 180) / n), [s(360 / n), s(180 - 180 / n + 10)], `Ano: (${n} − 2) · 180° : ${n} = ${s(((n - 2) * 180) / n)}.`, "Spočítej součet všech vnitřních úhlů a vyděl ho počtem vrcholů."),
  vnejsiN: (n) => zk(`Jak velký je vnější úhel pravidelného ${uh(n)}?`, s(360 / n), [s(180 / n), s(180 - 360 / n)], `Ano: 360° : ${n} = ${s(360 / n)}.`, "Vnější úhly každého mnohoúhelníku mají dohromady 360°. U pravidelného jsou všechny stejné."),
  pocetZVnejsiho: (v) => zk(`Pravidelný mnohoúhelník má vnější úhel ${s(v)}. Kolik má vrcholů?`, String(360 / v), [String(180 / v), String(360 / v + 2)], `Ano: 360° : ${s(v)} = ${360 / v}.`, "Všechny vnější úhly dohromady dají 360°. Kolikrát se tam vejde jeden?"),
  vnejsiTroj: (a, b) => zk(`Trojúhelník má vnitřní úhly ${s(a)} a ${s(b)}. Jak velký je vnější úhel u třetího vrcholu?`, s(a + b), [s(180 - a - b), s(180 - a)], `Ano: ${s(a)} + ${s(b)} = ${s(a + b)} (nebo 180° − ${s(180 - a - b)}).`, "Vnější úhel je součet dvou vnitřních úhlů u ostatních vrcholů."),
  vnitrniZVnejsiho: (v) => zk(`Vnější úhel trojúhelníku u jednoho vrcholu má ${s(v)}. Jak velký je vnitřní úhel u téhož vrcholu?`, s(180 - v), [s(v - 90), s(v / 2)], `Ano: 180° − ${s(v)} = ${s(180 - v)}.`, "Vnitřní a vnější úhel u jednoho vrcholu jsou vedlejší, dohromady mají 180°."),
  osa: (a) => zk(`Osa rozdělí úhel ${s(a)}. Jak velké jsou obě části?`, s(a / 2), [s(2 * a), s(180 - a)], `Ano: ${s(a)} : 2 = ${s(a / 2)}.`, "Osa úhlu ho rozdělí přesně na dvě poloviny."),
  rovnobeznik: (a) => zk(`Rovnoběžník má úhel ${s(a)}. Jak velký je sousední úhel?`, s(180 - a), [s(a), s(Math.abs(90 - a))], `Ano: 180° − ${s(a)} = ${s(180 - a)}.`, "Sousední úhly rovnoběžníku leží u jedné strany mezi rovnoběžkami, dohromady mají 180°."),
  pomer: (casti, celek, kolikaty) => { const sum = casti.reduce((x, y) => x + y, 0); const d = celek / sum; return zk(`Úhly v poměru ${casti.join(" : ")} mají dohromady ${s(celek)}. Jak velký je úhel, který má ${dily(casti[kolikaty])}?`, s(d * casti[kolikaty]), [s(d), s(celek / casti.length)], `Ano: ${s(celek)} : ${sum} = ${s(d)} na díl, ${casti[kolikaty]} · ${s(d)} = ${s(d * casti[kolikaty])}.`, `Sečti díly (${casti.join(" + ")} = ${sum}), zjisti, kolik stupňů má jeden díl, a vynásob.`); },
  nasobek: (k, celek) => zk(`Dva úhly mají dohromady ${s(celek)} a jeden je ${k}krát větší než druhý. Jak velký je menší?`, s(celek / (k + 1)), [s(celek / k), s((celek * k) / (k + 1))], `Ano: ${k + 1} dílů je ${s(celek)}, jeden díl ${s(celek / (k + 1))}.`, `Menší úhel je jeden díl, větší ${k} díly, dohromady ${k + 1} dílů.`),
  rozdil: (r, celek) => zk(`Dva úhly mají dohromady ${s(celek)} a liší se o ${s(r)}. Jak velký je větší?`, s((celek + r) / 2), [s((celek - r) / 2), s(celek - r)], `Ano: (${s(celek)} + ${s(r)}) : 2 = ${s((celek + r) / 2)}.`, "Odečti rozdíl, zbytek rozděl napůl a k jedné polovině rozdíl zase přičti."),
  dmMinus: (celek, x) => zk(`Kolik je ${celek}° − ${dm(x)}?`, dm(celek - x), [`${celek - Math.floor(x)}°${String(Math.round((x % 1) * 60)).padStart(2, "0")}′`, dm(celek - x - 1)], `Ano: ${celek}° = ${celek - 1}°60′ a ${celek - 1}°60′ − ${dm(x)} = ${dm(celek - x)}.`, "Jeden stupeň má 60 minut. Půjč si 1° jako 60′ a odečti zvlášť minuty a zvlášť stupně."),
  dmPlus: (x, y) => zk(`Kolik je ${dm(x)} + ${dm(y)}?`, dm(x + y), [`${Math.floor(x) + Math.floor(y)}°${Math.round((x % 1) * 60) + Math.round((y % 1) * 60)}′`, dm(x + y + 1)], `Ano: ${dm(x + y)} (60′ je 1°).`, "Sečti zvlášť stupně a zvlášť minuty. Kde je 60 minut a víc, převeď 60′ na 1°."),
  hodiny: (h, m) => { const hod = 30 * h + 0.5 * m; const min = 6 * m; let u = Math.abs(hod - min); if (u > 180) u = 360 - u; let bez = Math.abs(30 * h - min); if (bez > 180) bez = 360 - bez; return zk(`Jaký menší úhel svírají ručičky v ${h}:${String(m).padStart(2, "0")}?`, s(u), [s(bez), s(360 - u)], `Ano: ${s(u)}.`, "Jedna hodina na ciferníku je 30°. Hodinová ručička se posouvá i během hodiny: o 0,5° za každou minutu."); },
  rovnice: (a, b, c, d) => { const x = (d - b) / (a - c); return zk(`Střídavé úhly mají velikost ${a}x + ${b}° a ${c}x ${d < 0 ? "− " + -d : "+ " + d}°. Kolik je x?`, String(x), [String(x + 5), String(Math.abs(x - 10))], `Ano: ${a}x + ${b} = ${c}x ${d < 0 ? "− " + -d : "+ " + d}, takže x = ${x}.`, "Střídavé úhly jsou shodné, oba výrazy se rovnají. Vyřeš rovnici."); },
  thales: () => zk("Úsečka AB je průměr kružnice, bod C leží na kružnici. Jaký je úhel ACB?", "90°", ["60°", "180°"], "Ano, úhel nad průměrem je vždy pravý.", "Thaletova věta: každý úhel nad průměrem kružnice je pravý."),
  uhlopricky: (n) => zk(`Kolik úhlopříček má ${uh(n).replace(/u$/, "")}?`, String((n * (n - 3)) / 2), [String(n * (n - 3)), String(n - 3)], `Ano: ${n} · (${n} − 3) : 2 = ${(n * (n - 3)) / 2}.`, "Z každého vrcholu vede úhlopříčka do všech kromě sebe a dvou sousedů (n − 3). Každou jsme tak počítali dvakrát."),
};

const cisla = (t) => (String(t).match(/\d[\d\s]*(?:,\d+)?/g) ?? []).map((x) => x.replace(/\s+/g, "")).filter((x) => x !== "");
const N = {};
/** Zápis nápovědy: kam, co rozsvítit (přesné části zadání), zkus, vlastní kroky. */
function n(id, kam, svit = [], zkus = null, kroky = null) {
  const e = ulohy.get(id);
  if (!e) return chyba(`${id} není v databázi`);
  if (N[id]) chyba(`${id} dvakrát`);
  for (const x of svit) if (!e.zadani.includes(x)) chyba(`${id}: rozsvícení „${x}“ v zadání není`);
  for (const a of svit) for (const b of svit) if (a !== b && a.includes(b)) chyba(`${id}: rozsvícení se překrývá (${b} je v ${a})`);
  const vZadani = new Set(cisla(e.zadani));
  const kamCisla = new Set(cisla(kam));
  for (const x of cisla(e.odpoved)) if (!vZadani.has(x) && kamCisla.has(x)) chyba(`${id}: kam prozrazuje výsledek ${x}`);
  if (zkus && zkus.moznosti[zkus.spravna] && zkus.moznosti[zkus.spravna].replace(/\s+/g, "") === String(e.odpoved).replace(/\s+/g, "")) chyba(`${id}: Zkus sám má stejný výsledek jako úloha`);
  if (kroky) {
    const spolu = kroky.join(" ").replace(/\s+/g, "");
    for (const x of cisla(e.odpoved)) if (!spolu.includes(x)) chyba(`${id}: v novém postupu chybí číslo ${x} z odpovědi „${e.odpoved}“`);
    if (kroky.length < 3) chyba(`${id}: nový postup má méně než 3 kroky`);
  }
  N[id] = { kam, ...(svit.length ? { svit } : {}), ...(zkus ? { zkus } : {}), ...(kroky ? { kroky } : {}) };
}

// ═════ Mnohoúhelníky (starší úlohy GEO) ═════
n("GEO_065", "Poměr 1 : 2 : 3 znamená, že úhly mají 1, 2 a 3 stejné díly. Kolik dílů je dohromady a kolik stupňů mají všechny úhly trojúhelníku?", ["poměru 1:2:3"], Z.pomer([2, 3, 4], 180, 2),
  ["Úhly trojúhelníku mají dohromady 180°. Poměr 1 : 2 : 3 má 1 + 2 + 3 = 6 dílů.", "Jeden díl: 180° : 6 = 30°.", "Úhly jsou 1 · 30° = 30°, 2 · 30° = 60° a 3 · 30° = 90°."]);
n("GEO_070", "Nejdřív zjisti, kolik mají dohromady všechny úhly pětiúhelníku. Pak od toho odečti čtyři známé.", ["Pětiúhelník", "110°, 120°, 95°, 130°"], Z.ctyr(100, 85, 95),
  ["Součet vnitřních úhlů pětiúhelníku: (5 − 2) · 180° = 540°.", "Známé úhly: 110° + 120° + 95° + 130° = 455°.", "x = 540° − 455° = 85°."]);
n("GEO_073", "AB je průměr a P leží na kružnici. Co říká Thaletova věta o úhlu nad průměrem?", ["AB je průměr", "Bod P leží na kružnici"], null,
  ["Úsečka AB je průměr kružnice a bod P leží na kružnici.", "Thaletova věta: každý úhel, jehož vrchol leží na kružnici a ramena jdou do krajních bodů průměru, je pravý.", "Úhel APB má 90°."]);
n("GEO_076", "Rozděl pětiúhelník úhlopříčkami z jednoho vrcholu na trojúhelníky. Kolik jich vznikne?", ["součet vnitřních úhlů pětiúhelníku"], Z.soucet(6),
  ["Úhlopříčky z jednoho vrcholu rozdělí pětiúhelník na 5 − 2 = 3 trojúhelníky.", "Úhly těch trojúhelníků dohromady tvoří všechny vnitřní úhly pětiúhelníku: 3 · 180°.", "Součet je 540°."]);
n("GEO_078", "Spočítej součet všech vnitřních úhlů osmiúhelníku a rozděl ho mezi osm stejných úhlů.", ["pravidelného osmiúhelníku"], Z.pravid(6),
  ["Součet vnitřních úhlů n-úhelníku: (n − 2) · 180°.", "Pro osmiúhelník: (8 − 2) · 180° = 1 080°.", "Pravidelný má všech 8 úhlů stejných: 1 080° : 8 = 135°."]);
n("GEO_079", "Z každého vrcholu vedou úhlopříčky do všech vrcholů kromě sebe a dvou sousedů. Pozor, každou úhlopříčku tak spočítáš dvakrát.", ["šestiúhelník"], Z.uhlopricky(5),
  ["Z každého ze 6 vrcholů vedou úhlopříčky do 6 − 3 = 3 vrcholů (ne do sebe a ne do dvou sousedů).", "To je 6 · 3 = 18, ale každá úhlopříčka spojuje dva vrcholy, takže je započítaná dvakrát.", "Počet úhlopříček: 18 : 2 = 9."]);
n("GEO_080", "Vnější úhly každého mnohoúhelníku mají dohromady 360°. U pravidelného jsou všechny stejné.", ["Vnější úhel", "dvanáctiúhelníku"], Z.vnejsiN(8),
  ["Vnější úhly mnohoúhelníku mají dohromady vždy 360°.", "Pravidelný dvanáctiúhelník má 12 stejných vnějších úhlů.", "Jeden vnější úhel: 360° : 12 = 30°."]);

// ═════ Obrázkové úlohy s rovnoběžkami a mnohoúhelníky ═════
// UHL_D1, UHL_L1_07: daný i vyznačený úhel jsou střídavé VNĚJŠÍ – písmeno Z vede přes jejich vrcholové úhly (stejně kreslí obrázek)
n("UHL_D1", "Najdi daný úhel a vyznačený úhel. Oba leží u příčky, každý u jiné rovnoběžky a na opačné straně příčky.", ["rovnoběžné", "vyznačeného úhlu (?)"], Z.strid(48),
  [
  "Naproti danému úhlu je vrcholový úhel a ten je stejně velký. Stejně tak naproti otazníku.",
  "Oba vrcholové úhly leží v rozích písmene Z. Jsou to střídavé úhly a ty jsou u rovnoběžek shodné.",
  "Vyznačený úhel má 65°."]);
n("UHL_D2", "Leží vyznačený úhel s daným úhlem vedle sebe na jedné přímce? Pak mají dohromady 180°.", ["rovnoběžné", "vyznačeného úhlu (?)"], Z.vedl(64));
n("UHL_D3", "Leží oba úhly u svých rovnoběžek na stejném místě (jako písmeno F)? Pak jsou shodné.", ["rovnoběžné", "vyznačeného úhlu (?)"], Z.souhl(128));
n("GEO_D1", "Všechny tři úhly trojúhelníku mají dohromady 180°. Dva z nich znáš.", ["α = 60°", "β = 70°"], Z.troj(45, 75));
n("GEO_D2", "Pravoúhlý trojúhelník má jeden úhel pravý. Kde je? Na zbylé dva úhly zbývá 180° − 90°.", ["Pravoúhlý", "35°"], Z.pravouhly(42));
n("UHL_M1", "Úhly čtyřúhelníku mají dohromady 360°. Sečti tři úhly z obrázku a odečti je.", ["čtyřúhelníku", "chybějícího úhlu (?)"], Z.ctyr(100, 80, 90));
n("UHL_M2", "Kolik mají dohromady úhly pětiúhelníku? Rozděl ho na trojúhelníky. Pak odečti čtyři známé úhly z obrázku.", ["pětiúhelníku", "chybějícího úhlu (?)"], Z.soucet(6));
n("UHL_T1", "Všechny tři úhly trojúhelníku mají dohromady 180°.", ["40° a 60°", "třetího úhlu (?)"], Z.troj(50, 65));
n("UHL_T2", "Oba úhly při základně znáš. Kolik zbývá do 180° na úhel u hlavního vrcholu?", ["oba úhly při základně 50°"], Z.rovnoramV(65));
n("PAP_1", "Vedlejší úhly leží vedle sebe na přímce a mají dohromady 180°. Při odčítání minut si půjč 1° = 60′.", ["vedlejšího úhlu α"], Z.dmMinus(180, 140.25));
n("PAP_2", "Vrcholové úhly leží proti sobě. Jaké pravidlo pro ně platí?", ["vrcholového úhlu α", "47°30′"], Z.vrch(52));
n("PAP_3", "Tři úhly vyplní celou přímku, tedy 180°. Jeden z nich je pravý.", ["pravý úhel", "34°30′"], Z.dmMinus(90, 25.5));

// ═════ Úhly – 1. úroveň ═════
n("UHL_L1_01", "Všechny tři úhly trojúhelníku mají dohromady 180°.", ["α = 40°", "β = 80°"], Z.troj(35, 70));
n("UHL_L1_02", "Všechny tři úhly trojúhelníku mají dohromady 180°. Odečti oba známé.", ["α = 47°", "β = 68°"], Z.troj(52, 73));
n("UHL_L1_03", "Rovnostranný trojúhelník má všechny tři úhly stejné. Kolik mají dohromady?", ["rovnostranný"], Z.rovnoramV(70));
n("UHL_L1_04", "Úhel u A je pravý. Na úhly u B a C zbývá 180° − 90°.", ["pravý úhel", "úhel 35°"], Z.pravouhly(28));
n("UHL_L1_05", "Vrcholové úhly leží proti sobě přes průsečík. Jaké jsou?", ["75°", "vrcholový úhel α"], Z.vrch(64));
n("UHL_L1_06", "Úhel 55° a α leží vedle sebe na přímce. Kolik mají dohromady?", ["úhel 55°", "vedlejší úhel α"], Z.vedl(48));
n("UHL_L1_07", "Střídavé úhly jsou u rovnoběžek shodné. Tady leží oba vně rovnoběžek, písmeno Z najdeš přes jejich vrcholové úhly.", ["rovnoběžné", "střídavého úhlu (?)"], Z.strid(62),
  [
  "Naproti danému úhlu je vrcholový úhel a ten je stejně velký. Stejně tak naproti otazníku.",
  "Oba vrcholové úhly leží v rozích písmene Z. Jsou to střídavé úhly a ty jsou u rovnoběžek shodné.",
  "Vyznačený úhel má 55°."]);
n("UHL_L1_08", "Souhlasné úhly leží u obou rovnoběžek na stejném místě (jako písmeno F).", ["rovnoběžné", "souhlasného úhlu (?)"], Z.souhl(83));

// ═════ Úhly – 2. úroveň ═════
n("UHL_L2_01", "Vnější úhel u C se rovná součtu dvou vnitřních úhlů u ostatních vrcholů, tedy α + β.", ["α = 55°", "Vnější úhel u vrcholu C má 120°"], Z.vnejsiTroj(48, 67));
n("UHL_L2_02", "Nejdřív spočítej úhly při základně (jsou dva stejné). Vnější úhel je k nim vedlejší.", ["Rovnoramenný", "hlavního vrcholu 40°", "vnější úhel"], Z.rovnoramZ(50));
n("UHL_L2_03", "Z vnějšího úhlu zjisti vnitřní úhel u hlavního vrcholu (jsou vedlejší). Pak zbytek do 180° rozděl na dva stejné.", ["vnější úhel u hlavního vrcholu 100°", "úhly při základně"], Z.vnitrniZVnejsiho(110));
n("UHL_L2_04", "Vedlejší úhly mají dohromady 180°. Úhel α je jeden díl, 4α jsou čtyři díly. Kolik dílů je celkem?", ["čtyřikrát větší", "vedlejší úhel"], Z.nasobek(3, 180));
n("UHL_L2_05", "Vedlejší úhly mají dohromady 180°. Menší označ α, větší je α + 30°.", ["vedlejší úhly", "liší o 30°"], Z.rozdil(40, 180));
n("UHL_L2_06", "Úhly čtyřúhelníku mají dohromady 360°. Co zbude po odečtení dvou známých, rozděl na dva stejné úhly.", ["85° a 75°", "shodné"], Z.ctyr(90, 100, 80));
n("UHL_L2_07", "Úhly pětiúhelníku mají dohromady (5 − 2) · 180°. Po odečtení tří známých rozděl zbytek na dva stejné.", ["120°, 110°, 100°", "dva shodné úhly (?)"], Z.soucet(5 + 1));
n("UHL_L2_08", "Poměr 2 : 3 : 4 je dohromady 9 dílů a těch 9 dílů má 180°. Kolik stupňů má jeden díl?", ["2 : 3 : 4", "největší úhel γ"], Z.pomer([1, 2, 3], 180, 2));

// ═════ Úhly – 3. úroveň ═════
n("UHL_L3_01", "Vnitřní a vnější úhel u A jsou vedlejší: α + 4α = 180°. Pak využij, že sousední úhly rovnoběžníku mají dohromady 180°.", ["vnitřní úhel α a vnější úhel 4α", "úhel δ u vrcholu D"], Z.nasobek(2, 180));
n("UHL_L3_02", "Vnitřní a vnější úhel u A jsou vedlejší: α + 5α = 180°. Úhel δ je k úhlu α sousední.", ["vnitřní úhel α a vnější úhel 5α", "úhel δ u vrcholu D"], Z.nasobek(3, 180));
n("UHL_L3_05", "Najdi na obrázku úhel u bodu R mezi příčkou p a přímkou r. Je vedlejší k úhlu z obrázku. Rovnoběžky přenesou úhel dolů k přímce s.", ["rovnoběžné", "úhel α mezi příčkou p a přímkou s"], Z.strid(70));
n("UHL_L3_06", "Úhel mezi příčkou q a přímkou r je na obrázku. Protože r ∥ s, přenese se stejný úhel k přímce s (písmeno Z).", ["rovnoběžné", "úhel β mezi příčkou q a přímkou s"], Z.strid(35));
n("UHL_L3_07", "Tři úhly u bodu R leží vedle sebe na jedné straně přímky r. Kolik mají dohromady?", ["40°, γ a 115°", "na jedné straně přímky r"], Z.primka3(30, 120));
n("UHL_L3_08", "p a q jsou kolmé, takže svírají pravý úhel. Přímka r ho rozdělí na dvě části, jedna má 36°30′.", ["kolmé", "36°30′"], Z.dmMinus(90, 41.5));
n("UHL_L3_03", "Nejdřív spočítej γ. Osa ho rozpůlí. Pak se dívej na trojúhelník ACD.", ["α = 50°", "β = 60°", "Osa úhlu γ", "úhlu ADC"], Z.osa(80));
n("UHL_L3_04", "Bodem E veď pomocnou přímku rovnoběžnou s p i q. Rozdělí úhel AEB na dvě části a každá je střídavá k jednomu danému úhlu.", ["p ∥ q", "35°", "42°"], Z.strid(38));

// ═════ Nové úhly – 1. úroveň ═════
n("UHN1_01", "Oba úhly dohromady tvoří pravý úhel, tedy 90°.", ["Pravý úhel (90°)", "38°"], Z.dopl90(41),
  ["Oba úhly dohromady vyplní pravý úhel, tedy 90°.", "Druhý úhel = 90° − 38°.", "Druhý úhel má 52°."]);
n("UHN1_02", "Úhel AVC se skládá z obou úhlů. Sečti zvlášť stupně a zvlášť minuty. Když minut vyjde víc než na jeden celý stupeň, převeď je.", ["47°30′", "12°45′", "úhel AVC"], Z.dmPlus(25.75, 33.5));
n("UHN1_03", "A, V a B leží na přímce, takže úhly AVC a BVC jsou vedlejší a mají dohromady 180°. Půjč si 1° = 60′.", ["na jedné přímce", "62°40′"], Z.dmMinus(180, 71.25));
n("UHN1_04", "Šestiúhelník rozděl úhlopříčkami z jednoho vrcholu na trojúhelníky. Součet úhlů pak rozděl mezi šest stejných úhlů.", ["pravidelný šestiúhelník", "vnitřní úhel (?)"], Z.pravid(5),
  ["Úhlopříčky z jednoho vrcholu rozdělí šestiúhelník na 4 trojúhelníky: součet vnitřních úhlů je 4 · 180° = 720°.", "Pravidelný šestiúhelník má všech 6 úhlů stejných.", "Vnitřní úhel: 720° : 6 = 120°."]);
n("UHN1_05", "Úhel u C je pravý a odvěsny jsou shodné, takže trojúhelník je rovnoramenný. Úhly u A a B jsou stejné.", ["pravoúhlý", "shodnými odvěsnami"], Z.rovnoramZ(100),
  ["Úhly trojúhelníku mají dohromady 180°. Pravý úhel u C má 90°, na úhly u A a B zbývá 90°.", "Odvěsny CA a CB jsou shodné, proto jsou shodné i úhly u A a B.", "Úhel u A: 90° : 2 = 45°."]);
n("UHN1_06", "Ciferník je kruh 360° rozdělený na 12 hodin. Kolik stupňů je mezi dvěma sousedními čísly?", ["přesně 4:00", "menší"], Z.hodiny(5, 0),
  ["Celý ciferník má 360° a 12 dílků, jeden dílek je 360° : 12 = 30°.", "V 4:00 je minutová ručička na 12 a hodinová na 4, mezi nimi jsou 4 dílky.", "Úhel: 4 · 30° = 120°."]);
n("UHN1_07", "Osa rozdělí úhel na dvě stejné poloviny.", ["osou úhlu AVB", "84°"], Z.osa(76),
  ["Osa úhlu ho dělí na dvě shodné části.", "Úhel AVO je polovina úhlu AVB: 84° : 2.", "Úhel AVO má 42°."]);
n("UHN1_08", "A a B jsou sousední vrcholy rovnoběžníku. Sousední úhly leží u jedné strany mezi rovnoběžkami a mají dohromady 180°.", ["rovnoběžník", "65°", "sousedního vrcholu B"], Z.rovnobeznik(72),
  ["Strany AD a BC jsou rovnoběžné a strana AB je jejich příčka.", "Sousední úhly rovnoběžníku (u A a u B) mají dohromady 180°.", "Úhel u B: 180° − 65° = 115°."]);

// ═════ Nové úhly – 2. úroveň ═════
n("UHN2_01", "Vnější úhly každého mnohoúhelníku mají dohromady 360°. Kolikrát se do 360° vejde jeden vnější úhel?", ["vnější úhel", "40°", "Kolik vrcholů"], Z.pocetZVnejsiho(45));
n("UHN2_02", "Nejdřív z vnitřního úhlu zjisti vnější (jsou vedlejší). Vnější úhly mají dohromady 360°.", ["vnitřní úhel", "150°", "Kolik stran"], Z.pocetZVnejsiho(36));
n("UHN2_03", "Deltoid je souměrný podle úhlopříčky AC, proto jsou úhly u B a D shodné. Úhly čtyřúhelníku mají dohromady 360°.", ["AB = AD a CB = CD", "70°", "50°"], Z.ctyr(80, 60, 110));
n("UHN2_04", "Základny AB a CD jsou rovnoběžné a rameno AD je příčka. Úhly u A a D leží na téže straně příčky.", ["základny AB a CD", "68°", "úhel u vrcholu D"], Z.jednostr(72));
n("UHN2_05", "Spočítej zvlášť, kde je každá ručička (ve stupních od dvanáctky). Hodinová se za půl hodiny posune o půl dílku.", ["2:30", "menší úhel"], Z.hodiny(4, 30));
n("UHN2_06", "Nejdřív zjisti jednu osminu pravého úhlu, pak tři osminy. Desetinnou část stupně převeď na minuty (1° = 60′).", ["osm shodných úhlů", "tři z nich"], zk("Kolik minut je 0,5°?", "30′", ["50′", "5′"], "Ano: 0,5 · 60′ = 30′.", "1° = 60′, takže 0,5° je polovina z 60′."));
n("UHN2_07", "α a β dají dohromady 90°. Když od 90° odečteš rozdíl 36°, zbude dvakrát menší úhel.", ["Pravý úhel", "o 36° větší"], Z.rozdil(20, 90));
n("UHN2_08", "Veď bodem X pomocnou přímku rovnoběžnou s p a q. Rozdělí úhel AXB na dvě části a každá je střídavá k jednomu úhlu z obrázku.", ["rovnoběžné", "úhel AXB"], Z.strid(42));
n("UHN2_09", "Spočítej γ ze součtu úhlů trojúhelníku a porovnej ho s tvrzením.", ["α = 50°", "β = 70°", "60°"], Z.troj(40, 75),
  ["Úhly trojúhelníku mají dohromady 180°.", "γ = 180° − 50° − 70° = 60°.", "Tvrzení říká 60°, to sedí: Ano."]);
n("UHN2_10", "Nejdřív spočítej γ. Osa ho rozpůlí na dva stejné úhly ACD a DCB.", ["α = 50°", "β = 70°", "osou úhlu γ", "25°"], Z.osa(70),
  ["γ = 180° − 50° − 70° = 60°.", "Osa CD rozpůlí úhel γ: úhel ACD = 60° : 2 = 30°.", "Tvrzení říká 25°, ale úhel ACD má 30°: Ne."]);
n("UHN2_11", "Spočítej γ a jeho polovinu (osa). Pak se dívej na trojúhelník ADC: znáš v něm dva úhly.", ["α = 50°", "β = 70°", "osou úhlu γ", "100°"], Z.troj(50, 35),
  ["γ = 180° − 50° − 70° = 60°, osa ho rozpůlí: úhel ACD = 30°.", "V trojúhelníku ADC znáš úhly 50° (u A) a 30° (u C).", "Úhel ADC = 180° − 50° − 30° = 100°. Tvrzení sedí: Ano."]);
n("UHN2_12", "Spočítej vnitřní úhel osmiúhelníku u vrcholu B. Trojúhelník ABC je rovnoramenný (AB = BC), takže úhly u A a C jsou stejné.", ["pravidelný osmiúhelník", "úhel BAC"], Z.rovnoramZ(120));
n("UHN2_13", "S leží na straně AB, takže AB je průměr. Co říká Thaletova věta o úhlu ACB? Pak hledej pravoúhlé trojúhelníky.", ["středem S, který leží na straně AB", "kolmo na AB", "116°"], Z.thales());
n("UHN2_14", "Úhel 125° je mezi r a q. Úhel vedle něj (na druhé straně) je vedlejší. Rovnoběžka s ho přenese k úhlu β.", ["rovnoběžná s přímkou r", "125°"], Z.souhl(55 + 10));

// ═════ Nové úhly – 3. úroveň ═════
n("UHN3_01", "Osy rozpůlí úhly α a β. V trojúhelníku ABI pak znáš dva úhly.", ["α = 52°", "β = 64°", "Osy úhlů"], Z.troj(30, 25));
n("UHN3_02", "SA, SB a SC jsou poloměry, takže trojúhelníky SAB, SBC a SCA jsou rovnoramenné. Úhly při základnách jsou stejné.", ["střed kružnice opsané", "25°", "35°"], Z.rovnoramZ(110));
n("UHN3_03", "Vnitřní úhel šestiúhelníku je 120°. Trojúhelníky ABC a AFE jsou rovnoramenné a z úhlu u A ukrojí dva stejné kousky.", ["pravidelný šestiúhelník", "úhel CAE"], Z.rovnoramZ(120));
n("UHN3_04", "Spočítej γ a jeho polovinu (osa). Výška CV dělá pravý úhel, v trojúhelníku AVC tak zjistíš úhel ACV. Rozdíl je hledaný úhel.", ["α = 48°", "β = 72°", "výška", "osa úhlu γ"], Z.pravouhly(50));
n("UHN3_05", "Úhel u A označ x. Hledej rovnoramenné trojúhelníky (AD = BD, BD = BC) a vnější úhel trojúhelníku ABD.", ["AB = AC", "AD = BD = BC"], Z.pomer([1, 3, 5], 180, 0));
n("UHN3_06", "Osa rozpůlí úhel α. AD ∥ BC, takže úhel AEB je střídavý k úhlu DAE. Úhel AEC je pak vedlejší.", ["α = 70°", "Osa úhlu při vrcholu A", "úhel AEC"], Z.osa(80));
n("UHN3_07", "Spočítej, kde je každá ručička ve stupních od dvanáctky. Hodinová se každou minutu posune o 0,5°.", ["14:40", "menší úhel"], Z.hodiny(1, 20));
n("UHN3_08", "Vnější úhly trojúhelníku mají dohromady 360°. Odečti 140° a zbytek rozděl v poměru 5 : 6. Vnitřní úhly jsou k nim vedlejší.", ["5 : 6", "140°", "největší vnitřní úhel"], Z.pomer([5, 7], 240, 0));
n("UHN3_09", "Úhly na téže straně příčky mezi rovnoběžkami mají dohromady 180°. Osy je rozpůlí, pak se dívej na trojúhelník ABO.", ["rovnoběžky", "70°", "Osy"], Z.jednostr(60));
n("UHN3_10", "AB je průměr (S leží na AB), proto je úhel ACB pravý. Z úhlu 116° zjisti úhel β, osa ho pak rozpůlí.", ["středem S, který leží na straně AB", "116°", "osa úhlu při vrcholu B"], Z.osa(30));
n("UHN3_11", "Osy se protínají ve středu pětiúhelníku, takže SA = SD a trojúhelník ASD je rovnoramenný. Úhel ASD je vedlejší k úhlu mezi osami.", ["osy souměrnosti", "36°", "ω = SAD"], Z.rovnoramZ(130));
n("UHN3_12", "q svírá s r úhel vedlejší ke 125°. t je kolmá na s, a tedy i na r. Přímky q, r a t tvoří pravoúhlý trojúhelník.", ["rovnoběžná s r", "kolmá na s", "125°"], Z.pravouhly(60));
n("UHN3_13", "Úhel při vrcholu prvního trojúhelníku je 50°. Spočítej úhly při základně. Rovnoběžky přenesou úhel mezi ramenem a základnou k přímce p.", ["rovnoramenné", "rovnoběžná se základnou", "rovnoběžné s ramenem"], Z.rovnoramZ(40));
n("UHN3_14", "Osa o₁ rozpůlí úhel BAX, osa o₂ úhel AXB. Začni trojúhelníkem, ve kterém je úhel 124° mezi osami.", ["osou úhlu BAX", "osou úhlu AXB", "124°"], Z.troj(30, 120));

// ═════ Nové úhly – 4. sada ═════
n("UHN4_01", "Úhly při základně jsou v rovnoramenném trojúhelníku stejné. Kolik na ně zbývá z 180°?", ["rovnoramenný", "40°"], Z.rovnoramZ(50),
  ["Úhly trojúhelníku mají dohromady 180°. Na dva shodné úhly při základně zbývá 180° − 40° = 140°.", "Úhly u B a C jsou shodné, každý je polovina ze 140°.", "Úhel při vrcholu B: 140° : 2 = 70°."]);
n("UHN4_02", "Oba vyznačené úhly leží vedle sebe na přímce. Jak se jim říká a kolik mají dohromady?", ["se protínají", "115°"], Z.vedl(125),
  ["Vyznačené úhly leží vedle sebe na jedné přímce, jsou vedlejší.", "Vedlejší úhly mají dohromady 180°.", "Hledaný úhel: 180° − 115° = 65°."]);
n("UHN4_03", "Všechny tři úhly dohromady vyplní pravý úhel, tedy 90°.", ["Pravý úhel", "22° a 41°"], Z.pravy3(18, 37));
n("UHN4_04", "Všechny tři úhly dohromady vyplní přímku, tedy 180°.", ["na jedné přímce", "50° a 75°"], Z.primka3(40, 80));
n("UHN4_05", "Oba úhly leží mezi rovnoběžkami, každý na jiné straně příčky (písmeno Z). Jak se jim říká?", ["rovnoběžné", "65°", "u bodu B (?)"], Z.strid(72),
  ["Vyznačené úhly leží mezi rovnoběžkami na opačných stranách příčky, jsou to střídavé úhly.", "Střídavé úhly u rovnoběžek jsou shodné.", "Hledaný úhel má 65°."]);
n("UHN4_06", "Vnější úhel u C se rovná součtu vnitřních úhlů u A a B. Nebo nejdřív spočítej vnitřní úhel u C.", ["55°", "70°", "vnější úhel při vrcholu C"], Z.vnejsiTroj(60, 45));
n("UHN4_07", "Z vnějšího úhlu u B zjisti vnitřní (jsou vedlejší). Úhly při základně jsou stejné.", ["se základnou BC", "110°", "úhel při vrcholu A"], Z.rovnoramV(65));
n("UHN4_08", "Pětiúhelník rozděl úhlopříčkami z jednoho vrcholu na trojúhelníky. Součet úhlů rozděl mezi pět stejných úhlů.", ["pravidelný pětiúhelník", "vnitřní úhel"], Z.pravid(6));
n("UHN4_09", "Oba úhly leží mezi rovnoběžkami na téže straně příčky (písmeno U). Kolik mají dohromady?", ["rovnoběžné", "115°", "u bodu B (?)"], Z.jednostr(130));
n("UHN4_10", "α a β dají dohromady 90°. β je jeden díl, α čtyři díly. Kolik dílů je celkem?", ["Pravý úhel", "čtyřikrát větší"], Z.nasobek(5, 90));

// ═════ Úhly ze sady G06 ═════
n("G06_21", "Úhel a jeho vedlejší úhel leží vedle sebe na přímce. Kolik mají dohromady?", ["65°", "vedlejší úhel"], Z.vedl(48),
  ["Vedlejší úhly leží vedle sebe na přímce a mají dohromady 180°.", "Vedlejší úhel = 180° − 65°.", "Vedlejší úhel má 115°."]);
n("G06_22", "Vrcholové úhly leží proti sobě přes průsečík přímek. Co pro ně platí?", ["42°", "vrcholový úhel"], Z.vrch(57),
  ["Vrcholové úhly leží proti sobě přes průsečík přímek.", "Vrcholové úhly jsou vždy stejně velké.", "Vrcholový úhel má 42°."]);
n("G06_23", "Pravý úhel má 90°. Kolik chybí od 28°?", ["28°", "pravého úhlu"], Z.dopl90(35),
  ["Pravý úhel má 90°.", "Chybí 90° − 28°.", "Do pravého úhlu chybí 62°."]);
n("G06_24", "Vedlejší úhly mají dohromady 180°. Úhel α je jeden díl, vedlejší úhel tři díly.", ["třikrát větší", "Vedlejší úhel"], Z.nasobek(2, 180));
n("G06_25", "Vedlejší úhly mají dohromady 180°. Napiš 180° jako 179°60′ a odečti zvlášť minuty a stupně.", ["vedlejší úhel", "112°25′"], Z.dmMinus(180, 104.75));
n("G06_26", "Souhlasné úhly leží u obou rovnoběžek na stejném místě (písmeno F).", ["Rovnoběžky", "75°", "souhlasný úhel"], Z.souhl(68),
  ["Úhel u přímky p a úhel s otazníkem u přímky q leží na stejném místě, jsou souhlasné.", "Souhlasné úhly u rovnoběžek jsou stejně velké.", "Hledaný úhel má 75°."]);
n("G06_27", "Střídavé úhly tvoří s příčkou písmeno Z. Co pro ně platí u rovnoběžek?", ["Rovnoběžky", "střídavý k úhlu 58°"], Z.strid(64),
  ["Úhel s otazníkem je střídavý k úhlu 58°.", "Střídavé úhly u rovnoběžek jsou stejně velké.", "Hledaný úhel má 58°."]);
n("G06_28", "Úhel a jeho vedlejší úhel leží vedle sebe na přímce a mají dohromady 180°.", ["110°", "vedlejší úhel"], Z.vedl(125),
  ["Vedlejší úhly leží vedle sebe na přímce a mají dohromady 180°.", "Vedlejší úhel = 180° − 110°.", "Vedlejší úhel má 70°."]);
n("G06_29", "Přenes úhel 64° k přímce q (souhlasný úhel). Úhel γ je vedle něj na přímce.", ["Rovnoběžky", "64°", "úhel γ"], Z.vedl(71));
n("G06_30", "Úhly 50° a 70° přenes k bodu P (střídavé úhly). U bodu P leží vedle sebe na přímce a tři úhly.", ["Rovnoběžky", "50°", "70°", "úhel δ"], Z.primka3(45, 65));
n("G06_31", "Střídavé úhly jsou shodné, oba výrazy se tedy rovnají. Vyřeš rovnici a x dosaď zpět.", ["2x + 10°", "3x − 20°", "střídavý"], Z.rovnice(2, 15, 3, -5));
n("G06_32", "Všechny tři úhly trojúhelníku mají dohromady 180°.", ["55° a 65°", "třetí úhel"], Z.troj(48, 62),
  ["Úhly trojúhelníku mají dohromady 180°.", "Třetí úhel = 180° − 55° − 65° = 180° − 120°.", "Třetí úhel má 60°."]);
n("G06_33", "Na oba úhly při základně zbývá 180° − 40°. Jsou stejné.", ["Rovnoramenný", "proti základně 40°"], Z.rovnoramZ(50),
  ["Úhly trojúhelníku mají dohromady 180°. Na dva úhly při základně zbývá 180° − 40° = 140°.", "Úhly při základně jsou shodné.", "Každý má 140° : 2 = 70°."]);
n("G06_34", "Vnitřní a vnější úhel u jednoho vrcholu leží vedle sebe na přímce. Kolik mají dohromady?", ["Vnější úhel", "125°"], Z.vnitrniZVnejsiho(140),
  ["Vnitřní a vnější úhel u stejného vrcholu jsou vedlejší.", "Vedlejší úhly mají dohromady 180°: vnitřní = 180° − 125°.", "Vnitřní úhel má 55°."]);
n("G06_35", "Sečti všechny tři výrazy a polož je rovné 180°. Z rovnice zjisti x a dosaď.", ["α = x", "β = 2x", "γ = x + 20°"], Z.pomer([1, 2, 3], 180, 1));
n("G06_36", "Vnější úhel u C je součet vnitřních úhlů u A a B. Oba znáš.", ["úhly při základně 75°", "vnější úhel ε"], Z.vnejsiTroj(65, 65),
  ["Vnější úhel trojúhelníku je součet vnitřních úhlů u zbylých dvou vrcholů.", "Úhly při základně u A a B mají 75° a 75°.", "ε = 75° + 75° = 150°."]);
n("G06_37", "Z vnějšího úhlu u B zjisti vnitřní β. Pak dopočítej γ a nakonec vnější úhel u C.", ["α = 48°", "vnější úhel u vrcholu B má 112°", "vnější úhel u vrcholu C"], Z.vnitrniZVnejsiho(124));
n("G06_38", "Úhlopříčka rozdělí čtyřúhelník na dva trojúhelníky.", ["čtyřúhelníku"], Z.soucet(5),
  ["Úhlopříčka rozdělí čtyřúhelník na dva trojúhelníky.", "Úhly obou trojúhelníků dohromady tvoří všechny úhly čtyřúhelníku: 2 · 180°.", "Součet je 360°."]);
n("G06_39", "Sousední úhly rovnoběžníku leží u jedné strany mezi rovnoběžkami. Kolik mají dohromady?", ["Rovnoběžník", "70°", "sousední"], Z.rovnobeznik(65),
  ["Sousední úhly rovnoběžníku leží u jedné strany mezi rovnoběžkami.", "Mají dohromady 180°: sousední úhel = 180° − 70°.", "Sousední úhel má 110°."]);
n("G06_40", "Úhlopříčky z jednoho vrcholu rozdělí pětiúhelník na trojúhelníky. Kolik jich je?", ["pětiúhelníku"], Z.soucet(6),
  ["Úhlopříčky z jednoho vrcholu rozdělí pětiúhelník na 5 − 2 = 3 trojúhelníky.", "Úhly trojúhelníků dohromady tvoří všechny úhly pětiúhelníku: 3 · 180°.", "Součet je 540°."]);
n("G06_41", "Úhly u ramene AD mají dohromady 180° (základny jsou rovnoběžné). Úhel u A označ α, úhel u D je α + 30°.", ["základnami AB a CD", "o 30° větší"], Z.rozdil(20, 180));
n("G06_42", "Spočítej součet vnitřních úhlů šestiúhelníku a rozděl ho mezi šest stejných úhlů.", ["pravidelného šestiúhelníku"], Z.pravid(8),
  ["Součet vnitřních úhlů šestiúhelníku: (6 − 2) · 180° = 720°.", "Všech šest úhlů je stejných.", "Jeden úhel: 720° : 6 = 120°."]);

// ═════ Úhly ze sady G08 ═════
n("G08_18", "Vedlejší úhly mají dohromady 180°. Když od 180° odečteš rozdíl 40°, zbudou dva stejné úhly α.", ["vedlejší", "o 40° větší"], Z.rozdil(30, 180));
n("G08_19", "Najdi vrcholový úhel k úhlu 75°. Leží mezi 40° a otazníkem. Tři úhly vedle sebe na přímce mají 180°.", ["Tři přímky", "40° a 75°"], Z.primka3(35, 85));
n("G08_20", "Daný úhel u přímky p přenes nejdřív vrcholovým úhlem na druhou stranu a pak souhlasným úhlem k přímce q.", ["Rovnoběžky", "úhel γ"], Z.souhl(47));
n("G08_21", "Veď bodem V pomocnou přímku rovnoběžnou s a i b. Rozdělí úhel δ na dvě části a každá je střídavá k jednomu úhlu z obrázku.", ["rovnoběžné", "úhel δ"], Z.strid(42));
n("G08_22", "Na rovnoběžce u vrcholu C leží vedle sebe tři úhly a vyplní přímku (180°). Prostřední je γ.", ["rovnoběžná se základnou AB", "úhel γ"], Z.primka3(50, 65));
n("G08_23", "Ostré úhly pravoúhlého trojúhelníku mají dohromady 90°. Menší je x, větší x + 24°.", ["pravoúhlém", "o 24° větší"], Z.rozdil(30, 90));
n("G08_24", "Sousední úhly rovnoběžníku mají dohromady 180°. 2x a 4x je dohromady 6x.", ["rovnoběžníku", "2x a 4x"], Z.nasobek(2, 180));
n("G08_25", "Vnější úhly mají dohromady 360°. Spočítej vnější úhel osmiúhelníku, vnitřní je k němu vedlejší.", ["pravidelného osmiúhelníku"], Z.pravid(10));
n("G08_26", "Které úhly leží u stejného ramene mezi rovnoběžnými základnami? Ty mají dohromady 180°. Úhel u C k tomu nepotřebuješ.", ["základnami AB a CD", "72°", "115°", "u vrcholu D"], Z.jednostr(78));

// ═════ Úhly ze sady t09 ═════
n("t09_01", "Vrcholové úhly leží proti sobě, vedlejší vedle sebe na přímce. Pro každý platí jiné pravidlo.", ["65°", "vrcholový", "vedlejší"], Z.vedl(58));
n("t09_02", "Všechny tři úhly trojúhelníku mají dohromady 180°.", ["α = 47°", "β = 68°"], Z.troj(53, 72),
  ["Úhly trojúhelníku mají dohromady 180°.", "γ = 180° − 47° − 68° = 180° − 115°.", "γ = 65°."]);
n("t09_03", "Úhly při základně jsou stejné. Na oba zbývá 180° − 40°.", ["Rovnoramenný", "vrcholový úhel 40°"], Z.rovnoramZ(30));
n("t09_04", "Střídavé úhly tvoří s příčkou písmeno Z. Co pro ně platí u rovnoběžek?", ["rovnoběžné", "střídavých úhlů je 73°"], Z.strid(66),
  ["Oba úhly jsou střídavé u rovnoběžných přímek.", "Střídavé úhly u rovnoběžek jsou shodné.", "Druhý střídavý úhel má 73°."]);
n("t09_05", "Souhlasné úhly leží u obou rovnoběžek na stejném místě (písmeno F).", ["p ∥ q", "Souhlasný úhel k úhlu 55°"], Z.souhl(62));
n("t09_06", "Úhly čtyřúhelníku mají dohromady 360°. Odečti tři známé.", ["Čtyřúhelník", "80°, 95° a 110°"], Z.ctyr(85, 100, 90),
  ["Úhly čtyřúhelníku mají dohromady 360°.", "Tři známé úhly: 80° + 95° + 110° = 285°.", "Čtvrtý úhel: 360° − 285° = 75°."]);
n("t09_07", "Jeden úhel je pravý. Na oba ostré úhly zbývá 180° − 90°.", ["Pravoúhlý", "37°"], Z.pravouhly(42));
n("t09_08", "Vnější úhel se rovná součtu dvou vnitřních úhlů, které s ním nesousedí.", ["Vnější úhel", "130°", "50° a β"], Z.vnejsiTroj(45, 65));
n("t09_09", "Paprsek dělí přímku na dva úhly vedle sebe. Kolik mají dohromady?", ["42°", "na druhé straně"], Z.vedl(51));
n("t09_10", "Rovnostranný trojúhelník má všechny tři úhly stejné. Kolik mají dohromady?", ["Rovnostranný"], Z.rovnoramV(50));
n("t09_11", "V rovnoběžníku jsou protější úhly stejné a sousední mají dohromady 180°.", ["Rovnoběžník", "70°"], Z.rovnobeznik(65));
n("t09_12", "U každého průsečíku vzniknou dvě dvojice vrcholových úhlů. Vedlejší mají dohromady 180°. U druhé přímky se vše zopakuje (souhlasné úhly).", ["p ∥ q", "112°"], Z.vedl(118));
n("t09_13", "Vnější úhel u C se rovná součtu vnitřních úhlů u A a B.", ["α = 50°", "β = 65°", "vnější úhel u vrcholu C"], Z.vnejsiTroj(40, 70));
n("t09_14", "Kosočtverec je rovnoběžník: protější úhly jsou stejné a sousední mají dohromady 180°.", ["Kosočtverec", "54°"], Z.rovnobeznik(62));
n("t09_15", "Střídavé úhly jsou shodné, oba výrazy se tedy rovnají. Vyřeš rovnici a x dosaď zpět.", ["(3x + 10)°", "(5x − 20)°", "střídavé"], Z.rovnice(2, 15, 3, -5));
n("t09_16", "Sečti výrazy x + 2x + 3x a polož je rovné 180°.", ["α = x, β = 2x, γ = 3x"], Z.pomer([1, 3, 5], 180, 2));
n("t09_18", "Veď bodem E pomocnou přímku rovnoběžnou s AB i CD. Rozdělí úhel AEC na dvě části a každá je střídavá k jednomu danému úhlu.", ["AB ∥ CD", "35°", "40°"], Z.strid(44));
n("t09_19", "Spočítej součet vnitřních úhlů šestiúhelníku a rozděl ho mezi šest stejných úhlů.", ["Pravidelný šestiúhelník"], Z.pravid(5));
n("t09_20", "Nejdřív spočítej úhly při základně. Osa rozpůlí úhel ABC. Pak se dívej na trojúhelník BCD.", ["AB = AC", "36°", "osu úhlu ABC"], Z.rovnoramZ(40));

// ── kontrola a zápis ──
const chybi = [...ulohy.keys()].filter((id) => !N[id]);
if (chybi.length) chyba(`bez nápovědy: ${chybi.join(", ")}`);
for (const [id, z] of Object.entries(N)) {
  if (z.zkus && (z.zkus.spravna < 0 || z.zkus.spravna >= z.zkus.moznosti.length)) chyba(`${id}: zkus bez správné možnosti`);
  const kroky = z.kroky ?? ulohy.get(id).reseni_kroky;
  if (kroky.length < 3) chyba(`${id}: postup má jen ${kroky.length} krok(y), chybí stupně`);
}
const pocty = { ulohy: Object.keys(N).length, zkus: Object.values(N).filter((z) => z.zkus).length, svit: Object.values(N).filter((z) => z.svit).length, kroky: Object.values(N).filter((z) => z.kroky).length };
console.log(`nápovědy: ${pocty.ulohy} úloh, „Zkus sám“ ${pocty.zkus}, rozsvícení ${pocty.svit}, nový postup ${pocty.kroky} | chyb: ${chyb}`);
if (chyb) process.exit(1);
fs.mkdirSync("src/data/napovedy", { recursive: true });
fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(N, null, 1) + "\n");
console.log(`zapsáno do src/data/napovedy/${TEMA}.json`);
