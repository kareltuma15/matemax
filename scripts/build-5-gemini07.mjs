// 5. třída, zadání pro Gemini 07 (docs/gemini/07-zacinam-a-tezke-5-slovni-sit-grafy-osa.md): Začínám ve slovních úlohách
// a těžké úlohy tam, kde chybí (P5_G07_01–41). Úlohy navrhla Gemini 1. 12. 2026, Claude přepočítal výsledky a opravil:
// - č. 13 (240 Kč v padesátikorunách nevycházelo) → kohoutek a kbelík, č. 18 (věkový rozdíl 27 se nedal rozdělit) → maminka 37 let,
// - č. 20 (výsledek 5,5 cm², desetinné číslo) → dvě poloviny čtverečku, č. 21 (obvod vycházel 20 cm, ne 28 cm),
// - těžké úlohy jen na dva kroky přestavěl na víc kroků (č. 6, 12, 24, 25, 32, 33, 34, 38, 39),
// - č. 19, 30 a 40 přeřadil do Střední.
// Obrázky: čtvercová síť, číselná osa a obrázkový graf jako SVG, sloupcové grafy a tabulky kreslí appka. Začínám = obtiznost 1 + zaklad.
// Spuštění: node scripts/build-5-gemini07.mjs
import fs from "node:fs";
import { NAVY, BLUE, text, line, makeWriter } from "./lib/svg.mjs";

const { write } = makeWriter("p5");
const FILL = "#9AC2EA", RED = "#C0392B";
const f = (n) => Math.round(n * 100) / 100;
let fail = 0;
const ok = (co, podminka) => { if (!podminka) { fail++; console.log("CHYBA:", co); } };
const bg = (w, h) => `  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>\n`;
const T = (x, y, s, o = {}) => text(x, y, s, { size: 13, fill: NAVY, ...o }) + "\n";
const L = (x1, y1, x2, y2, o = {}) => line(x1, y1, x2, y2, o) + "\n";
const img = (name, w, h, alt) => ({ kind: "static", url: `/obrazky/p5/${name}`, width: Math.round(w), height: Math.round(h), alt });

/** Čtvercová síť: plne = [[řádek, sloupec]], pul = [[řádek, sloupec, "lh"|"pd"]] (lh = levá horní polovina, pd = pravá dolní). */
function sit(name, sloupcu, radku, plne, pul, popis, alt) {
  const c = 40, m = 18, w = sloupcu * c + 2 * m, h = radku * c + 2 * m + (popis ? 22 : 0);
  let b = bg(w, h);
  for (const [r, s] of plne) b += `  <rect x="${m + (s - 1) * c}" y="${m + (r - 1) * c}" width="${c}" height="${c}" fill="${FILL}"/>\n`;
  for (const [r, s, k] of pul) { const x = m + (s - 1) * c, y = m + (r - 1) * c; const pts = k === "lh" ? `${x},${y} ${x + c},${y} ${x},${y + c}` : `${x + c},${y} ${x + c},${y + c} ${x},${y + c}`; b += `  <polygon points="${pts}" fill="${FILL}"/>\n`; }
  for (let i = 0; i <= sloupcu; i++) b += L(m + i * c, m, m + i * c, m + radku * c, { stroke: "#9aa5b8", w: 1 });
  for (let j = 0; j <= radku; j++) b += L(m, m + j * c, m + sloupcu * c, m + j * c, { stroke: "#9aa5b8", w: 1 });
  for (const [r, s, k] of pul) { const x = m + (s - 1) * c, y = m + (r - 1) * c; b += k === "lh" ? L(x + c, y, x, y + c, { w: 1.6 }) : L(x + c, y, x, y + c, { w: 1.6 }); }
  if (popis) b += T(w / 2, h - 10, popis, { size: 12, fill: "#475569" });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
/** Číselná osa: dilku značek, popisky [[k, text]], bod na značce (může být k.5), znak otazníku nebo bodu. */
function osa(name, { dilku, popisky, bod, znak = "?", sirka = 380 }, alt) {
  const w = sirka, h = 96, x0 = 28, x1 = w - 30, y = 46, X = (k) => x0 + (k / dilku) * (x1 - x0);
  let b = bg(w, h) + L(x0 - 12, y, x1 + 12, y, { w: 2 }) + `  <polygon points="${x1 + 18},${y} ${x1 + 9},${y - 5} ${x1 + 9},${y + 5}" fill="${NAVY}"/>\n`;
  for (let k = 0; k <= dilku; k++) b += L(X(k), y - 7, X(k), y + 7, { w: 1.6 });
  for (const [k, s] of popisky) b += L(X(k), y - 9, X(k), y + 9, { w: 2.4 }) + T(X(k), y + 28, s, { size: 14, weight: 800 });
  if (bod !== undefined) b += `  <circle cx="${f(X(bod))}" cy="${y}" r="6" fill="${RED}"/>\n` + T(X(bod), y - 15, znak, { size: 16, fill: RED, weight: 800 });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
/** Obrázkový graf: řádky [popisek, počet symbolů], symbol = kniha. */
function pikto(name, nazev, radky, legenda, alt) {
  const w = 340, rh = 36, top = 40, h = top + radky.length * rh + 34;
  let b = bg(w, h) + T(w / 2, 22, nazev, { size: 14, weight: 800 });
  radky.forEach(([lab, n], i) => {
    const y = top + i * rh;
    b += T(70, y + 22, lab, { size: 13, anchor: "end" });
    for (let k = 0; k < n; k++) { const x = 84 + k * 30; b += `  <rect x="${x}" y="${y + 6}" width="22" height="26" rx="3" fill="${FILL}" stroke="${NAVY}" stroke-width="1.6"/>\n` + L(x + 5, y + 6, x + 5, y + 32, { w: 1.4 }); }
  });
  b += T(w / 2, h - 10, legenda, { size: 12, fill: "#475569" });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
/** Obvod útvaru ze čtverečků (počet jednotkových hran na hranici). */
function obvodBunek(bunky) { const s = new Set(bunky.map(([r, c]) => `${r},${c}`)); let n = 0; for (const [r, c] of bunky) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!s.has(`${r + dr},${c + dc}`)) n++; return n; }

const U = [];
const put = (u) => U.push(u);
const ZAC = { obtiznost: 1, zaklad: true, cas_sekund: 45 };
const L1 = { obtiznost: 1, cas_sekund: 75 };
const S2 = (cas = 150) => ({ obtiznost: 2, cas_sekund: cas });
const L3 = (cas = 240) => ({ obtiznost: 3, cas_sekund: cas });
const AE = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });
const X = (tema, podtema, dovednost) => ({ tema, podtema, ...(dovednost ? { dovednost } : {}) });
const tis = (n) => n.toLocaleString("cs-CZ").replace(/ /g, " ");

// ── 1 Kolik dohromady, kolik víc ──
const d1 = X("p5_slovni", "p5_dva_udaje");
put({ n: 1, ...d1, ...ZAC, zadani: "Anička má 34 samolepek a Honza 19. O kolik samolepek má Anička víc než Honza?", odpoved: `${34 - 19}`, reseni_kroky: ["O kolik víc zjistíme odčítáním.", "34 − 19 = 15 samolepek."] });
put({ n: 2, ...d1, ...ZAC, zadani: "Na výlet jelo 28 žáků z 5. A a 24 žáků z 5. B. Kolik žáků jelo na výlet dohromady?", odpoved: `${28 + 24}`, reseni_kroky: ["Dohromady znamená sečíst.", "28 + 24 = 52 žáků."] });
put({ n: 3, ...d1, ...ZAC, zadani: "V košíku bylo 45 hrušek a 17 jablek. O kolik méně bylo jablek než hrušek?", odpoved: `${45 - 17}`, reseni_kroky: ["O kolik méně zjistíme odčítáním.", "45 − 17 = 28."] });
put({ n: 4, ...d1, ...ZAC, zadani: "Tereza našetřila 65 Kč a její bratr Filip o 18 Kč víc. Kolik korun našetřil Filip?", odpoved: `${65 + 18} Kč`, reseni_kroky: ["O 18 Kč víc znamená přičíst 18.", "65 + 18 = 83 Kč."] });
{ const druhy = (84 + 16) / 2; ok("5", druhy === 50 && druhy + (druhy - 16) === 84);
  put({ n: 5, ...d1, ...L3(), ...AE(["34", "42", "50", "68", "100"], 2), zadani: "Tým nastřílel za zápas 84 bodů. V prvním poločase dal o 16 bodů méně než ve druhém. Kolik bodů dal ve druhém poločase?", reseni_kroky: ["Kdyby v prvním poločase dal o 16 bodů víc, byly by oba poločasy stejné: 84 + 16 = 100 bodů.", "Druhý poločas: 100 : 2 = 50 bodů.", "Zkouška: 50 + 34 = 84. Správně je C)."] }); }
{ const hra = (450 - 185 - 25) / 2; ok("6", hra === 120);
  put({ n: 6, ...d1, ...L3(), zadani: "Lukáš měl 450 Kč. Koupil si knihu za 185 Kč a dvě stejné hry. Zbylo mu 25 Kč. Kolik korun stála jedna hra?", odpoved: `${hra} Kč`, reseni_kroky: ["Utratil celkem 450 − 25 = 425 Kč.", "Za hry dal 425 − 185 = 240 Kč.", "Jedna hra stála 240 : 2 = 120 Kč."] }); }
put({ n: 40, ...d1, ...S2(), zadani: "Na výletě šli žáci 4 km pěšky, pak jeli 15 km autobusem a nakonec šli 3 km pěšky. O kolik kilometrů víc jeli autobusem, než ušli pěšky?", odpoved: `${15 - (4 + 3)} km`, reseni_kroky: ["Pěšky ušli 4 + 3 = 7 km.", "Autobusem jeli o 15 − 7 = 8 km víc."] });

// ── 2 Kolik za hodinu, za den ──
const d2 = X("p5_slovni", "p5_tempo");
put({ n: 7, ...d2, ...ZAC, zadani: "Babička upeče každý den 6 rohlíků. Kolik rohlíků upeče za 5 dní?", odpoved: `${6 * 5}`, reseni_kroky: ["Každý den 6 rohlíků, 5 dní.", "6 · 5 = 30 rohlíků."] });
put({ n: 8, ...d2, ...ZAC, zadani: "24 pastelek je rozdělených stejně do 4 kelímků. Kolik pastelek je v jednom kelímku?", odpoved: `${24 / 4}`, reseni_kroky: ["Rozdělit stejně znamená dělit.", "24 : 4 = 6 pastelek."] });
put({ n: 9, ...d2, ...ZAC, zadani: "Pes sní každý den 2 konzervy. Na kolik dní mu vystačí 14 konzerv?", odpoved: `${14 / 2}`, reseni_kroky: ["Každý den ubudou 2 konzervy.", "14 : 2 = 7 dní."] });
put({ n: 10, ...d2, ...ZAC, zadani: "Martin přečte za hodinu 12 stran. Kolik stran přečte za 4 hodiny?", odpoved: `${12 * 4}`, reseni_kroky: ["Každou hodinu 12 stran, 4 hodiny.", "12 · 4 = 48 stran."] });
{ ok("11", 180 / (15 + 3) === 10);
  put({ n: 11, ...d2, ...L3(), ...AE(["10", "12", "15", "60", "9"], 0), zadani: "Balík má 180 bonbonů. Karolína každý den sní 15 bonbonů a další 3 dá kamarádce. Na kolik dní balík vystačí?", reseni_kroky: ["Za jeden den ubude 15 + 3 = 18 bonbonů.", "180 : 18 = 10 dní.", "Správně je A). Možnost B) 12 vyjde, když zapomeneš na bonbony pro kamarádku."] }); }
{ const tyden = 25 * 8 * 5; ok("12", tyden === 1000 && 3000 / tyden === 3);
  put({ n: 12, ...d2, ...L3(), zadani: "Stroj vyrobí za hodinu 25 součástek. Pracuje 8 hodin denně a 5 dní v týdnu. Za kolik týdnů vyrobí 3 000 součástek?", odpoved: "3", reseni_kroky: ["Za den vyrobí 25 · 8 = 200 součástek.", "Za týden 200 · 5 = 1 000 součástek.", "3 000 : 1 000 = 3 týdny."] }); }
{ ok("13", 3000 / 30 === 100);
  put({ n: 13, ...d2, ...L3(), zadani: "Z kohoutku nakape za minutu 30 ml vody. Za kolik minut naplní kbelík, do kterého se vejdou 3 litry?", odpoved: "100", reseni_kroky: ["3 litry = 3 000 ml.", "Každou minutu přibude 30 ml: 3 000 : 30 = 100 minut."] }); }

// ── 3 Věk a hmotnost ──
put({ n: 14, ...X("p5_slovni", "p5_vek"), ...ZAC, zadani: "Kláře je 11 let a její sestře 7 let. O kolik let je Klára starší?", odpoved: `${11 - 7}`, reseni_kroky: ["O kolik starší zjistíme odčítáním.", "11 − 7 = 4 roky."] });
put({ n: 15, ...X("p5_slovni", "p5_hmotnosti"), ...ZAC, zadani: "Dýně váží 18 kg a meloun 6 kg. Kolik kilogramů váží dohromady?", odpoved: `${18 + 6} kg`, reseni_kroky: ["Dohromady znamená sečíst.", "18 + 6 = 24 kg."] });
put({ n: 16, ...X("p5_slovni", "p5_vek"), ...ZAC, zadani: "Davidovi je 10 let. Kolik let mu bude za 6 let?", odpoved: `${10 + 6}`, reseni_kroky: ["Za 6 let bude o 6 let starší.", "10 + 6 = 16 let."] });
put({ n: 17, ...X("p5_slovni", "p5_hmotnosti"), ...ZAC, zadani: "Kocour váží 5 kg a pes 23 kg. O kolik kilogramů je pes těžší?", odpoved: `${23 - 5} kg`, reseni_kroky: ["O kolik těžší zjistíme odčítáním.", "23 − 5 = 18 kg."] });
{ let za = -1; for (let k = 0; k < 20; k++) if (37 + k === 3 * (11 + k)) za = k; ok("18", za === 2);
  put({ n: 18, ...X("p5_slovni", "p5_vek"), ...L3(), ...AE(["1", "2", "3", "4", "5"], 1), zadani: "Mamince je 37 let a dceři 11 let. Za kolik let bude mamince přesně třikrát tolik let co dceři?", reseni_kroky: ["Rozdíl věku je 37 − 11 = 26 let a nemění se.", "Když je maminka 3× starší, je rozdíl 2× věk dcery: dceři bude 26 : 2 = 13 let.", "To bude za 13 − 11 = 2 roky (mamince 39 = 3 · 13). Správně je B)."] }); }
put({ n: 19, ...X("p5_slovni", "p5_hmotnosti"), ...S2(), zadani: "Prázdný batoh váží 1 kg. Jsou v něm 3 učebnice, každá po 2 kg, a penál, který váží 1 kg. Kolik kilogramů váží batoh i s obsahem?", odpoved: `${1 + 3 * 2 + 1} kg`, reseni_kroky: ["Tři učebnice: 3 · 2 = 6 kg.", "Celkem: 1 + 6 + 1 = 8 kg."] });
{ let pred = -1; for (let k = 0; k < 12; k++) if (72 - k === 7 * (12 - k)) pred = k; ok("41", pred === 2);
  put({ n: 41, ...X("p5_slovni", "p5_vek"), ...L3(), zadani: "Dědečkovi je 72 let a vnoučkovi 12 let. Před kolika lety byl dědeček sedmkrát starší než vnouček?", odpoved: "2", reseni_kroky: ["Rozdíl věku je 72 − 12 = 60 let a nemění se.", "Když je dědeček 7× starší, je rozdíl 6× věk vnoučka: vnoučkovi bylo 60 : 6 = 10 let.", "To bylo před 12 − 10 = 2 lety (dědečkovi 70 = 7 · 10)."] }); }

// ── 4 Obrazce ve čtvercové síti ──
const d4 = X("p5_obsah", "p5_obsah", "sit");
{ const plne = [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2]], pul = [[2, 3, "lh"], [3, 1, "lh"]]; ok("20", plne.length + pul.length / 2 === 6);
  put({ n: 20, ...d4, ...L3(), image: sit("g07-sit-pulky.svg", 4, 3, plne, pul, "jeden čtvereček: strana 1 cm", "Čtvercová síť 4 × 3, vybarvené jsou celé tři čtverečky v horní řadě, dva čtverečky v prostřední řadě a dvě poloviny čtverečků rozdělených úhlopříčkou"), ...AE(["5 cm²", "6 cm²", "7 cm²", "8 cm²", "4 cm²"], 1), zadani: "Každý čtvereček v síti má stranu 1 cm. Jaký je obsah vybarveného obrazce?", reseni_kroky: ["Celých čtverečků je 3 + 2 = 5, to je 5 cm².", "Dvě poloviny čtverečku dají dohromady jeden celý čtvereček, 1 cm².", "Obsah: 5 + 1 = 6 cm². Správně je B)."] }); }
{ const bunky = [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1]]; const o = obvodBunek(bunky); ok("21", o === 10);
  put({ n: 21, ...d4, ...L3(), image: sit("g07-sit-l.svg", 4, 3, bunky, [], "jeden čtvereček: strana 2 cm", "Čtvercová síť 4 × 3, vybarvený obrazec tvaru L: čtverec 2 × 2 čtverečky vlevo nahoře a pod ním jeden čtvereček vlevo"), zadani: "Každý čtvereček v síti má stranu 2 cm. Jaký je obvod vybarveného obrazce?", odpoved: `${o * 2} cm`, reseni_kroky: ["Spočítáme strany čtverečků po obvodu obrazce: je jich 10.", "Každá strana měří 2 cm.", "Obvod: 10 · 2 = 20 cm."] }); }
{ const plne = [[1, 2], [2, 2]], pul = [[1, 1, "pd"], [2, 1, "lh"]]; ok("22", plne.length + pul.length / 2 === 3);
  put({ n: 22, ...d4, ...L3(), image: sit("g07-sit-trojuhelniky.svg", 4, 2, plne, pul, "jeden čtvereček: strana 1 cm", "Čtvercová síť 4 × 2, vybarvené jsou dva celé čtverečky ve druhém sloupci a v prvním sloupci dvě poloviny čtverečků (trojúhelníky)"), zadani: "Každý čtvereček v síti má stranu 1 cm. Kolik čtverečních centimetrů má vybarvený obrazec?", odpoved: "3 cm²", reseni_kroky: ["Dva trojúhelníky jsou poloviny čtverečků, dohromady jeden čtvereček: 1 cm².", "Celé čtverečky: 2 cm².", "Obsah: 1 + 2 = 3 cm²."] }); }

// ── 5 Čtení z grafu a tabulky ──
{ const s = [2, 3, 1, 4]; ok("23", s.reduce((a, b) => a + b) * 4 === 40);
  put({ n: 23, ...X("p5_grafy", "p5_sloupcovy"), ...L3(), image: pikto("g07-pikto-knihy.svg", "Přečtené knihy", [["Pondělí", 2], ["Úterý", 3], ["Středa", 1], ["Čtvrtek", 4]], "1 obrázek = 4 knihy", "Obrázkový graf Přečtené knihy: pondělí 2 obrázky, úterý 3, středa 1, čtvrtek 4; jeden obrázek znamená 4 knihy"), ...AE(["10", "16", "32", "40", "44"], 3), zadani: "Kolik knih přečetli žáci od pondělí do čtvrtka celkem? Jeden obrázek znamená 4 knihy.", reseni_kroky: ["Obrázků je 2 + 3 + 1 + 4 = 10.", "Každý znamená 4 knihy: 10 · 4 = 40 knih.", "Správně je D). Možnost A) 10 je jen počet obrázků."] }); }
{ ok("24", (35 + 20) - (15 + 25) === 15);
  put({ n: 24, ...X("p5_grafy", "p5_sloupcovy"), ...L3(), image: { kind: "parametric", diagram: { typ: "sloupce", nazev: "Ondrovy body v soutěži", jednotka: "body", sloupce: [{ label: "1. kolo", hodnota: 15 }, { label: "2. kolo", hodnota: 25 }, { label: "3. kolo", hodnota: 35 }, { label: "4. kolo", hodnota: 20 }] } }, zadani: "O kolik bodů víc získal Ondra ve 3. a 4. kole dohromady než v 1. a 2. kole dohromady?", odpoved: "15", reseni_kroky: ["3. a 4. kolo: 35 + 20 = 55 bodů.", "1. a 2. kolo: 15 + 25 = 40 bodů.", "Rozdíl: 55 − 40 = 15 bodů."] }); }
{ ok("25", 18 + 24 + 14 + 12 - 6 === 62);
  put({ n: 25, ...X("p5_grafy", "p5_tabulka"), ...L3(), image: { kind: "tabulka", nazev: "Školní kroužky", hlavicka: ["Kroužek", "Počet žáků"], radky: [["Plavání", 18], ["Basketbal", 24], ["Keramika", 14], ["Šachy", 12]] }, zadani: "Tabulka ukazuje, kolik žáků chodí do kroužků. 6 žáků chodí do dvou kroužků najednou, ostatní jen do jednoho. Kolik různých žáků chodí do kroužků?", odpoved: "62", reseni_kroky: ["Součet v tabulce: 18 + 24 + 14 + 12 = 68.", "6 žáků je v součtu dvakrát.", "Různých žáků je 68 − 6 = 62."] }); }

// ── 6 Chybějící údaj a tvrzení ──
put({ n: 26, ...X("p5_grafy", "p5_chybi_udaj"), ...L1, image: { kind: "parametric", diagram: { typ: "sloupce", nazev: "Prodej rohlíků", jednotka: "ks", sloupce: [{ label: "Po", hodnota: 20 }, { label: "Út", hodnota: 30 }, { label: "St", hodnota: 25 }, { label: "Čt", hodnota: 25, skryta: true }] } }, zadani: "Za čtyři dny prodali v bufetu celkem 100 rohlíků. Kolik rohlíků prodali ve čtvrtek?", odpoved: `${100 - 20 - 30 - 25}`, reseni_kroky: ["Pondělí až středa: 20 + 30 + 25 = 75 rohlíků.", "Čtvrtek: 100 − 75 = 25 rohlíků."] });
put({ n: 27, ...X("p5_grafy", "p5_tvrzeni"), ...L1, image: { kind: "tabulka", nazev: "Počet míčů ve škole", hlavicka: ["Míč", "Počet"], radky: [["Fotbal", 12], ["Basketbal", 8], ["Házená", 10], ["Volejbal", 6]] }, ...AE(["Volejbalových míčů je víc než fotbalových.", "Basketbalových míčů je o 4 méně než fotbalových.", "Házenkářských míčů je nejvíc.", "Celkem je 40 míčů.", "Fotbalových a volejbalových je dohromady 20."], 1), zadani: "Které tvrzení o tabulce je pravdivé?", reseni_kroky: ["Fotbal 12, basketbal 8: 12 − 8 = 4, tvrzení B platí.", "Ostatní neplatí: volejbal 6 < 12, nejvíc je fotbal, celkem 36 míčů, fotbal a volejbal 18. Správně je B)."] });
ok("27 jen B", 12 + 8 + 10 + 6 === 36 && 12 + 6 === 18);
put({ n: 28, ...X("p5_grafy", "p5_chybi_udaj"), ...L1, image: { kind: "tabulka", nazev: "Sběr kaštanů", hlavicka: ["Den", "Počet kaštanů"], radky: [["Pondělí", 15], ["Úterý", 20], ["Středa", 10], ["Čtvrtek", 25], ["Pátek", "?"]] }, zadani: "Za pět dní nasbírali žáci celkem 90 kaštanů. Kolik kaštanů nasbírali v pátek?", odpoved: `${90 - 15 - 20 - 10 - 25}`, reseni_kroky: ["Pondělí až čtvrtek: 15 + 20 + 10 + 25 = 70 kaštanů.", "Pátek: 90 − 70 = 20 kaštanů."] });

// ── 7 Převody jednotek ──
const d7 = X("p5_jednotky", "p5_prevody");
{ ok("29", (2000 + 35) * 100 === 203500);
  put({ n: 29, ...d7, ...L3(), ...AE(["2 035 cm", "23 500 cm", "203 500 cm", "2 350 cm", "200 350 cm"], 2), zadani: "Kolik centimetrů je 2 km a 35 m?", reseni_kroky: ["2 km = 2 000 m, s 35 m je to 2 035 m.", "1 m = 100 cm: 2 035 · 100 = 203 500 cm.", "Správně je C)."] }); }
put({ n: 30, ...d7, ...S2(), zadani: "V konvici je 1 l vody. Kolik mililitrů zbude, když nalijeme 3 hrnky po 250 ml?", odpoved: `${1000 - 3 * 250} ml`, reseni_kroky: ["1 l = 1 000 ml, tři hrnky jsou 3 · 250 = 750 ml.", "Zbude 1 000 − 750 = 250 ml."] });
{ ok("31", (11 * 60 + 10) - (8 * 60 + 45) === 145);
  put({ n: 31, ...d7, ...L3(), zadani: "Vlak vyjel v 8:45 a přijel v 11:10. Kolik minut trvala jízda?", odpoved: "145", reseni_kroky: ["Od 8:45 do 10:45 jsou 2 hodiny, to je 120 minut.", "Od 10:45 do 11:10 je 25 minut.", "Celkem 120 + 25 = 145 minut."] }); }

// ── 8 Velká čísla a zaokrouhlování ──
const zt = (n) => Math.round(n / 1000) * 1000, zs = (n) => Math.round(n / 100) * 100;
{ const moz = [48652, 48752, 48449, 49652, 48600]; const dobre = moz.filter((n) => zt(n) === 49000 && zs(n) === 48700); ok("32", dobre.length === 1 && dobre[0] === 48652);
  put({ n: 32, ...X("p5_pocitani", "p5_zaokrouhlovani"), ...L3(), ...AE(moz.map(tis), 0), zadani: "Které číslo dá po zaokrouhlení na tisíce 49 000 a po zaokrouhlení na stovky 48 700?", reseni_kroky: ["Na tisíce dá 49 000: 48 652, 48 752 i 48 600 (48 449 dá 48 000, 49 652 dá 50 000).", "Na stovky dá 48 700 jen 48 652 (48 752 dá 48 800, 48 600 zůstane 48 600).", "Správně je A)."] }); }
{ const n = 305070; ok("33", String(n).split("").filter((c) => c === "0").length === 3);
  put({ n: 33, ...X("p5_pocitani", "p5_velka_cisla"), ...L3(), zadani: "Zapiš číslicemi číslo tři sta pět tisíc sedmdesát. Kolik nul je v jeho zápisu?", odpoved: "3", reseni_kroky: ["Tři sta pět tisíc je 305 000, se sedmdesáti 305 070.", "V zápisu 305 070 jsou tři nuly."] }); }
{ let min = -1; for (let k = 3000; k < 4000; k++) if (zs(k) === 3500) { min = k; break; } ok("34", min === 3450);
  put({ n: 34, ...X("p5_pocitani", "p5_zaokrouhlovani"), ...L3(), zadani: "Petr zaokrouhlil celé číslo na stovky a vyšlo mu 3 500. Jaké nejmenší číslo mohl zaokrouhlovat?", odpoved: tis(min), reseni_kroky: ["Na 3 500 se zaokrouhlí čísla, která jsou blíž k 3 500 než k 3 400 nebo 3 600.", "Na stovky se zaokrouhluje nahoru, když jsou desítky 5 a víc: 3 450 → 3 500, ale 3 449 → 3 400.", "Nejmenší je 3 450."] }); }

// ── 9 Číselná osa ──
const d9 = X("p5_pocitani", "p5_ciselna_osa");
put({ n: 35, ...d9, ...L1, image: osa("g07-osa-0-100.svg", { dilku: 10, popisky: [[0, "0"], [10, "100"]], bod: 4 }, "Číselná osa od 0 do 100 rozdělená na 10 stejných dílků, otazník na čtvrté značce za nulou"), zadani: "Které číslo patří na číselné ose k otazníku?", odpoved: "40", reseni_kroky: ["Od 0 do 100 je 10 dílků, jeden dílek je 100 : 10 = 10.", "Otazník je 4 dílky za nulou: 4 · 10 = 40."] });
put({ n: 36, ...d9, ...L1, image: osa("g07-osa-0-80.svg", { dilku: 8, popisky: [[0, "0"], [2, "20"], [6, "60"], [8, "80"]] }, "Číselná osa od 0 do 80 se značkami po 10, popsaná čísla 0, 20, 60 a 80"), zadani: "Kolik dílků je na číselné ose mezi čísly 20 a 60?", odpoved: "4", reseni_kroky: ["Jeden dílek je 10 (od 0 do 20 jsou 2 dílky).", "Mezi 20 a 60 je 40, to je 40 : 10 = 4 dílky."] });
put({ n: 37, ...d9, ...L1, image: osa("g07-osa-200-300.svg", { dilku: 5, popisky: [[0, "200"], [5, "300"]], bod: 2, znak: "A" }, "Číselná osa od 200 do 300 rozdělená na 5 stejných dílků, bod A na druhé značce za číslem 200"), zadani: "Jaké číslo označuje na číselné ose bod A?", odpoved: "240", reseni_kroky: ["Od 200 do 300 je 100 a 5 dílků: jeden dílek je 100 : 5 = 20.", "Bod A je 2 dílky za 200: 200 + 2 · 20 = 240."] });
{ ok("38", 1000 + 6.5 * 100 === 1650);
  put({ n: 38, ...d9, ...L3(), image: osa("g07-osa-1000-2000.svg", { dilku: 10, popisky: [[0, "1 000"], [5, "1 500"], [10, "2 000"]], bod: 6.5 }, "Číselná osa od 1 000 do 2 000 rozdělená na 10 stejných dílků, popsaná čísla 1 000, 1 500 a 2 000, otazník přesně uprostřed mezi šestou a sedmou značkou za 1 000"), ...AE(["1 600", "1 650", "1 700", "1 750", "6 500"], 1), zadani: "Otazník je přesně uprostřed mezi dvěma značkami. Které číslo k němu patří?", reseni_kroky: ["Jeden dílek je 1 000 : 10 = 100.", "Otazník je mezi 6. a 7. značkou za 1 000, tedy mezi 1 600 a 1 700.", "Přesně uprostřed je 1 650. Správně je B)."] }); }
{ ok("39", 500 + 4 * ((800 - 500) / 6) === 700);
  put({ n: 39, ...d9, ...L3(), image: osa("g07-osa-500-800.svg", { dilku: 6, popisky: [[0, "500"], [6, "800"]], bod: 4 }, "Číselná osa od 500 do 800 rozdělená na 6 stejných dílků, otazník na čtvrté značce za číslem 500"), zadani: "Úsek od 500 do 800 je rozdělený na 6 stejných dílků. Které číslo patří k otazníku?", odpoved: "700", reseni_kroky: ["Od 500 do 800 je 300, jeden dílek je 300 : 6 = 50.", "Otazník je 4 dílky za 500: 500 + 4 · 50 = 700."] }); }

// ── Kontroly a zápis ──
ok("41 úloh", U.length === 41 && new Set(U.map((u) => u.n)).size === 41);
for (const u of U) {
  ok(`${u.n} odpověď`, typeof u.odpoved === "string" && u.odpoved.length > 0 && !/NaN|undefined|,\d/.test(u.odpoved));
  if (u.moznosti) ok(`${u.n} A–E`, u.moznosti.length === 5 && new Set(u.moznosti).size === 5 && u.moznosti[u.spravna] === u.odpoved);
}
const ex = U.sort((a, b) => a.n - b.n).map((u) => {
  const e = { id: `P5_G07_${String(u.n).padStart(2, "0")}`, tema: u.tema, podtema: u.podtema, obtiznost: u.obtiznost };
  if (u.zaklad) e.zaklad = true;
  if (u.dovednost) e.dovednost = u.dovednost;
  if (u.image) e.image = u.image;
  if (u.moznosti) { e.moznosti = u.moznosti; e.spravna = u.spravna; }
  Object.assign(e, { zadani: u.zadani, odpoved: u.odpoved, reseni_kroky: u.reseni_kroky, cas_sekund: u.cas_sekund, sm2_interval: 1 });
  return e;
});
const lv = (n, z) => ex.filter((e) => e.obtiznost === n && !!e.zaklad === z).length;
console.log(`úloh ${ex.length}: Začínám ${lv(1, true)}, Lehká ${lv(1, false)}, Střední ${lv(2, false)}, Těžká ${lv(3, false)}; A–E ${ex.filter((e) => e.moznosti).length}; obrázky ${ex.filter((e) => e.image).length} | chyb: ${fail}`);
if (fail) process.exit(1);
const P = "src/data/databaze-5.json";
const surovy = fs.readFileSync(P, "utf8");
const db = JSON.parse(surovy);
db.examples = [...db.examples.filter((e) => !e.id.startsWith("P5_G07_")), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
fs.writeFileSync(P, out);
console.log("zapsáno do", P);
void BLUE;
