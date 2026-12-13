// Úlohy ANO/NE a přiřazování pro 9. třídu (Karel 13. 12. 2026: simulace přijímaček, po deseti od každého druhu).
// Formát úloh 15 a 16 u přijímaček. Vlastní zadání; pravdivost i výsledky se tady počítají, nejsou opsané.
// Spuštění: node scripts/build-simulace-9.mjs → přepíše SIM_* v databaze.json a nápovědy k nim.
import fs from "node:fs";
let chyb = 0;
const ok = (n, p) => { if (!p) { chyb++; console.log("CHYBA:", n); } };
const bl = (a, b) => Math.abs(a - b) < 1e-9;
const L = ["A", "B", "C", "D", "E", "F"];
const U = [], NAP = {};
const zk = (otazka, moznosti, spravna, dobre, chyba) => ({ otazka, moznosti, spravna, ok: dobre, chyba });
function pridej(tema, podtema, obtiznost, zadani, zbytek, reseni_kroky, cas_sekund, kam, svit, zkus) {
  const id = `SIM_${String(U.length + 1).padStart(2, "0")}`;
  const { odpoved, ...ost } = zbytek;
  U.push({ id, tema, podtema, obtiznost, dovednost: "testove", ...ost, zadani, odpoved, reseni_kroky, cas_sekund, sm2_interval: 1 });
  (NAP[tema] ??= {})[id] = { kam, svit, zkus };
}
/** Tvrzení = [text, vypočtená pravdivost]. */
const an = (image, t) => ({ ...(image ? { image } : {}), tvrzeni: t.map(([text, pravda]) => ({ text, pravda })), odpoved: t.map(([, p]) => (p ? "A" : "N")).join(" ; ") });
/** Přiřazování: nabídka čísel s jednotkou a položky [text, vypočtený výsledek]. */
const af = (image, cisla, jednotka, polozky) => {
  const i = polozky.map(([t, v]) => { const k = cisla.findIndex((c) => bl(c, v)); ok(`${t}: ${v} není v nabídce`, k >= 0); return k; });
  ok("různé výsledky", new Set(i).size === 3 && cisla.length === 6 && cisla.every((c, k) => !k || c > cisla[k - 1]));
  const tis = (n) => String(n).replace("-", "−").replace(/\B(?=(\d{3})+$)/g, " ");
  return { ...(image ? { image } : {}), prirazeni: { nabidka: cisla.map((c) => `${tis(c)}${jednotka}`), polozky: polozky.map(([text], k) => ({ text, spravna: i[k] })) }, odpoved: i.map((s, k) => `${k + 1}–${L[s]}`).join(" ; ") };
};
const par = (diagram) => ({ kind: "parametric", diagram });
const ROZ = "Rozhodni o každém tvrzení, zda je pravdivé.", PRI = "Přiřaď ke každé otázce odpovídající výsledek (A–F).";

// ═══ Pravda, nebo nepravda ═══
{ const n = 360, g = { pesky: 40, bus: 35, kolo: 10, auto: 15 };
  ok("100 %", g.pesky + g.bus + g.kolo + g.auto === 100);
  pridej("slovni_ulohy", "procenta", 2, `Ve škole je 360 žáků. Graf ukazuje, jak se dopravují do školy. ${ROZ}`,
    an(par({ typ: "kolac", nazev: "Doprava do školy", casti: [{ label: "pěšky", procenta: g.pesky }, { label: "autobusem", procenta: g.bus }, { label: "autem", procenta: g.auto }, { label: "na kole", procenta: g.kolo }] }), [
      ["Pěšky chodí o 18 žáků více, než kolik jich jezdí autobusem.", bl((g.pesky - g.bus) / 100 * n, 18)],
      ["Autem jezdí do školy 54 žáků.", bl(g.auto / 100 * n, 54)],
      ["Na kole jezdí čtvrtina počtu žáků, kteří chodí pěšky.", bl(g.kolo * 4, g.pesky)]]),
    ["Rozdíl je 40 − 35 = 5 %. Z 360 žáků je 5 % rovno 360 : 100 · 5 = 18. První tvrzení platí.", "15 % z 360 je 3,6 · 15 = 54. Druhé tvrzení platí.", "Na kole jezdí 10 %, pěšky chodí 40 %. Protože 40 : 4 = 10, třetí tvrzení platí."], 150,
    "Celek je 360 žáků, graf ukazuje procenta. Začni tím, kolik žáků je 1 %.", ["360 žáků"],
    zk("Kolik je 5 % z 200?", ["5", "10", "40"], 1, "Ano: 1 % je 2, takže 5 % je 10.", "Nejdřív spočítej 1 %: 200 : 100 = 2. Pak vynásob pěti.")); }
{ const d = [120, 90, 150, 90, 250], s = d.reduce((a, b) => a + b, 0);
  pridej("grafy_logika", "cteni_grafu", 3, `Graf ukazuje, kolik návštěvníků přišlo do muzea v jednotlivých dnech jednoho týdne. V neděli a v pondělí bylo zavřeno. ${ROZ}`,
    an(par({ typ: "sloupce", nazev: "Návštěvníci muzea", sloupce: ["Út", "St", "Čt", "Pá", "So"].map((label, i) => ({ label, hodnota: d[i] })) }), [
      ["Ve čtvrtek přišlo o 60 % více návštěvníků než ve středu.", bl(d[2], d[1] * 1.6)],
      ["V sobotu přišla více než třetina všech návštěvníků týdne.", d[4] > s / 3],
      ["Ve dnech, kdy bylo otevřeno, přišlo průměrně 140 návštěvníků denně.", bl(s / 5, 140)]]),
    ["Ve čtvrtek jich bylo o 150 − 90 = 60 více. To je 60 : 90 = dvě třetiny, asi 67 %, ne 60 %. První tvrzení neplatí.", "Za týden přišlo 120 + 90 + 150 + 90 + 250 = 700 lidí. Třetina je asi 233 a v sobotu přišlo 250. Druhé tvrzení platí.", "Průměr je 700 : 5 = 140. Třetí tvrzení platí."], 180,
    "Pozor na rozdíl mezi „o 60 lidí“ a „o 60 %“. U procent je základ ten den, se kterým srovnáváš.", ["jednotlivých dnech", "V neděli a v pondělí bylo zavřeno"],
    zk("Z 50 lidí se počet zvýšil na 75. O kolik procent?", ["o 25 %", "o 50 %", "o 75 %"], 1, "Ano: přibylo 25 a to je polovina z 50.", "Přibylo 25. Zjisti, jaká část z původních 50 to je.")); }
{ const p = 2000, z = p * 1.2, k = z * 0.8;
  pridej("slovni_ulohy", "finance", 3, `Bunda stála 2 000 Kč. Nejdřív ji zdražili o 20 %, později novou cenu snížili o 20 %. ${ROZ}`,
    an(null, [["Po zdražení stála bunda 2 400 Kč.", bl(z, 2400)], ["Nakonec stála bunda stejně jako na začátku.", bl(k, p)], ["Konečná cena je o 4 % nižší než původní.", bl(1 - k / p, 0.04)]]),
    ["20 % z 2 000 Kč je 400 Kč, po zdražení stála 2 400 Kč. První tvrzení platí.", "Sleva se počítá z nové ceny: 20 % z 2 400 Kč je 480 Kč. Konečná cena je 2 400 − 480 = 1 920 Kč. Druhé tvrzení neplatí.", "Cena klesla o 2 000 − 1 920 = 80 Kč a 80 : 2 000 = 0,04 = 4 %. Třetí tvrzení platí."], 150,
    "Druhých 20 % se počítá z jiného základu než prvních 20 %.", ["zdražili o 20 %", "novou cenu snížili o 20 %"],
    zk("Z jaké ceny se počítá sleva po zdražení?", ["z původní", "ze zdražené", "z průměru obou"], 1, "Ano, základem je cena těsně před slevou.", "V zadání je „novou cenu snížili“. Která cena je nová?")); }
{ const V = 6 * 4 * 3, Vk = 4 ** 3, S = 2 * (6 * 4 + 6 * 3 + 4 * 3), Sk = 6 * 16;
  pridej("geometrie", "prostorova", 3, `Kvádr má rozměry 6 cm, 4 cm a 3 cm. Krychle má hranu dlouhou 4 cm. ${ROZ}`,
    an(null, [
      ["Když všechny rozměry kvádru zdvojnásobíme, jeho objem se zvětší čtyřikrát.", bl(12 * 8 * 6, 4 * V)],
      ["Objem kvádru je o 8 cm³ větší než objem krychle.", bl(V - Vk, 8)],
      ["Povrch kvádru je větší než povrch krychle.", S > Sk]]),
    ["Nový objem je 12 · 8 · 6 = 576 cm³, původní 6 · 4 · 3 = 72 cm³. Protože 576 : 72 = 8, objem se zvětší osmkrát. První tvrzení neplatí.", "Objem krychle je 4 · 4 · 4 = 64 cm³ a 72 − 64 = 8. Druhé tvrzení platí.", "Povrch kvádru je 2 · (24 + 18 + 12) = 108 cm², povrch krychle 6 · 16 = 96 cm². Třetí tvrzení platí."], 180,
    "Spočítej si zvlášť objem a zvlášť povrch obou těles. U zdvojnásobení přepočítej všechny tři rozměry.", ["6 cm, 4 cm a 3 cm", "hranu dlouhou 4 cm"],
    zk("Krychle má hranu 1 cm. Zdvojnásobíme ji na 2 cm. Kolik malých krychlí se do nové vejde?", ["2", "4", "8"], 2, "Ano: 2 · 2 · 2 = 8.", "Zdvojnásobí se délka, šířka i výška.")); }
{ const cas = 110, jizda = cas - 20, v = 150 / (jizda / 60);
  pridej("slovni_ulohy", "pohyb", 3, `Vlak vyjel z města A v 9:20 a do města B vzdáleného 150 km přijel v 11:10. Během cesty stál ve stanicích celkem 20 minut. ${ROZ}`,
    an(null, [["Bez zastávek by vlak při stejné rychlosti jízdy přijel do města B v 10:40.", 9 * 60 + 20 + jizda === 10 * 60 + 40], ["Cesta trvala i se zastávkami 1 hodinu a 50 minut.", cas === 60 + 50], ["V době, kdy vlak jel, byla jeho průměrná rychlost 100 km/h.", bl(v, 100)]]),
    ["Od 9:20 do 11:10 uplyne 110 minut, bez 20 minut stání vlak jel 90 minut. Bez zastávek by přijel v 10:50, ne v 10:40. První tvrzení neplatí.", "110 minut je 1 hodina a 50 minut. Druhé tvrzení platí.", "Vlak jel 90 minut = 1,5 hodiny. Rychlost 150 : 1,5 = 100 km/h. Třetí tvrzení platí."], 150,
    "Rozliš dobu celé cesty a dobu, kdy vlak opravdu jel.", ["v 9:20", "v 11:10", "stál ve stanicích celkem 20 minut"],
    zk("Kolik minut uplyne od 8:45 do 10:05?", ["60 minut", "80 minut", "100 minut"], 1, "Ano: 15 minut do devíti, hodina do deseti a 5 minut.", "Počítej po částech: do 9:00, do 10:00 a zbytek.")); }
{ const C = 40, z = (180 - C) / 2, pul = z / 2, ADB = 180 - z - pul, ADC = 180 - ADB;
  pridej("uhly", "rovnoramenny_trojuhelnik", 3, `Rovnoramenný trojúhelník ABC má základnu AB. Úhel při vrcholu C měří 40°. Osa úhlu při vrcholu A protíná stranu BC v bodě D. ${ROZ}`,
    an(null, [["Úhel při vrcholu B měří 70°.", z === 70], ["Úhel ADB měří 105°.", ADB === 105], ["Trojúhelník ADC je rovnoramenný.", new Set([pul, C, ADC]).size < 3]]),
    ["Na úhly při základně zbývá 180° − 40° = 140°, každý měří 70°. První tvrzení platí.", "Osa půlí úhel při vrcholu A na 35° a 35°. V trojúhelníku ABD je úhel ADB = 180° − 70° − 35° = 75°. Druhé tvrzení neplatí.", "Trojúhelník ADC má úhly 35°, 40° a 180° − 75° = 105°. Žádné dva nejsou stejné, třetí tvrzení neplatí."], 180,
    "Načrtni si trojúhelník a zapiš do něj všechny úhly, které znáš. Začni úhly při základně.", ["základnu AB", "Úhel při vrcholu C měří 40°", "Osa úhlu při vrcholu A"],
    zk("Rovnoramenný trojúhelník má při hlavním vrcholu úhel 100°. Kolik měří každý úhel při základně?", ["40°", "50°", "80°"], 0, "Ano: zbývá 80° a ty se rozdělí napůl.", "Odečti 100° od 180° a zbytek rozděl na dva stejné úhly.")); }
{ const prace = 4 * 15;
  pridej("slovni_ulohy", "spolecna_prace", 3, `Čtyři stejně výkonní malíři vymalují školu za 15 dní. ${ROZ}`,
    an(null, [["Šest takových malířů by školu vymalovalo za 10 dní.", prace / 6 === 10], ["Aby byla škola hotová za 5 dní, stačilo by 8 malířů.", prace / 8 <= 5], ["Osm malířů vymaluje za 3 dny polovinu školy.", bl(8 * 3, prace / 2)]]),
    ["Celá práce zabere 4 · 15 = 60 dní práce jednoho malíře. Šest malířů: 60 : 6 = 10 dní. První tvrzení platí.", "Za 5 dní by muselo malovat 60 : 5 = 12 malířů. Osm nestačí, druhé tvrzení neplatí.", "Osm malířů udělá za 3 dny 8 · 3 = 24 dílů ze 60, polovina je 30. Třetí tvrzení neplatí."], 150,
    "Spočítej, kolik dní by školu maloval jeden malíř sám.", ["Čtyři stejně výkonní malíři", "za 15 dní"],
    zk("Tři dělníci postaví zeď za 4 dny. Za kolik dní ji postaví jeden?", ["za 7 dní", "za 12 dní", "za 1 den"], 1, "Ano: 3 · 4 = 12.", "Méně dělníků znamená víc dní: 3krát méně lidí, 3krát déle.")); }
{ const t = [[18, 6], [5, 15], [22, 14]], s = t.map((r) => r[0] + r[1]), vse = s.reduce((a, b) => a + b, 0), divky = t.reduce((a, r) => a + r[1], 0);
  pridej("grafy_logika", "tabulka", 2, `Tabulka ukazuje počty dětí v kroužcích. Každé dítě chodí právě do jednoho kroužku. ${ROZ}`,
    an({ kind: "tabulka", nazev: "Děti v kroužcích", hlavicka: ["Kroužek", "Chlapci", "Dívky"], radky: [["Šachový", ...t[0]], ["Výtvarný", ...t[1]], ["Florbalový", ...t[2]]] }, [
      ["Do šachového kroužku chodí dvakrát více chlapců než dívek.", t[0][0] === 2 * t[0][1]], ["Dívky tvoří 45 % všech dětí v kroužcích.", bl(divky / vse, 0.45)], ["Do výtvarného kroužku chodí čtvrtina všech dětí.", bl(s[1] * 4, vse)]]),
    ["V šachovém kroužku je 18 chlapců a 6 dívek, 18 : 6 = 3. Chlapců je třikrát více, první tvrzení neplatí.", "Všech dětí je 24 + 20 + 36 = 80, dívek 6 + 15 + 14 = 35. 45 % z 80 je 36, druhé tvrzení neplatí.", "Do výtvarného kroužku chodí 5 + 15 = 20 dětí a 80 : 4 = 20. Třetí tvrzení platí."], 150,
    "Doplň si k tabulce součty: kolik dětí je v každém kroužku a kolik jich je celkem.", ["právě do jednoho kroužku"],
    zk("Ve skupině je 12 dívek a 8 chlapců. Kolik procent tvoří dívky?", ["12 %", "40 %", "60 %"], 2, "Ano: 12 z 20 je 60 %.", "Základ je počet všech dětí, tedy 12 + 8.")); }
{ const km = 7 * 50000 / 100000;
  pridej("slovni_ulohy", "pomer_meritko", 2, `Na turistické mapě s měřítkem 1 : 50 000 je cesta od hradu k rybníku dlouhá 7 cm. ${ROZ}`,
    an(null, [["Ve skutečnosti je cesta delší než 4 km.", km > 4], ["Na mapě s měřítkem 1 : 25 000 by stejná cesta měřila 14 cm.", bl(km * 100000 / 25000, 14)], ["Kdo jde rychlostí 5 km/h, ujde cestu za 45 minut.", bl(km / 5 * 60, 45)]]),
    ["1 cm na mapě je 50 000 cm = 0,5 km. Cesta měří 7 · 0,5 = 3,5 km, první tvrzení neplatí.", "V měřítku 1 : 25 000 je 1 cm jen 0,25 km, takže 3,5 : 0,25 = 14 cm. Druhé tvrzení platí.", "Rychlostí 5 km/h trvá 3,5 km 3,5 : 5 = 0,7 hodiny = 42 minut. Třetí tvrzení neplatí."], 150,
    "Převeď 1 cm na mapě na kilometry ve skutečnosti.", ["1 : 50 000", "7 cm"],
    zk("Měřítko je 1 : 100 000. Kolik kilometrů je 1 cm na mapě?", ["0,1 km", "1 km", "10 km"], 1, "Ano: 100 000 cm = 1 000 m = 1 km.", "100 000 cm převeď nejdřív na metry, potom na kilometry.")); }
{ const x = 75 / 3, a = x - 2, c = x + 2;
  pridej("rovnice", "slovni", 3, `Součet tří po sobě jdoucích lichých čísel je 75. ${ROZ}`,
    an(null, [["Nejmenší z těchto čísel je 21.", a === 21], ["Největší z těchto čísel je dělitelné devíti.", c % 9 === 0], ["Součin nejmenšího a největšího čísla je o 4 menší než druhá mocnina prostředního čísla.", x * x - a * c === 4]]),
    ["Prostřední číslo označíme x, sousední lichá čísla jsou x − 2 a x + 2. Rovnice: (x − 2) + x + (x + 2) = 75, tedy 3x = 75 a x = 25. Čísla jsou 23, 25 a 27. První tvrzení neplatí.", "Největší je 27 a 27 : 9 = 3. Druhé tvrzení platí.", "23 · 27 = 621 a 25² = 625. Rozdíl je 4, třetí tvrzení platí."], 180,
    "Označ prostřední číslo x. Jak zapíšeš liché číslo těsně před ním a za ním?", ["po sobě jdoucích lichých čísel", "je 75"],
    zk("Které číslo následuje po lichém čísle n jako nejbližší další liché?", ["n + 1", "n + 2", "2n"], 1, "Ano, mezi dvěma lichými je vždycky jedno sudé.", "Zkus to na čísle 5: další liché je 7.")); }

// ═══ Přiřazování ═══
pridej("slovni_ulohy", "procenta", 2, PRI, af(null, [12, 15, 20, 24, 30, 80], " %", [
  ["Cena knihy klesla z 800 Kč na 680 Kč. O kolik procent klesla?", (800 - 680) / 800 * 100], ["Ze 60 žáků jelo na výlet 48. Kolik procent žáků na výlet nejelo?", (60 - 48) / 60 * 100], ["Počet členů klubu vzrostl z 80 na 104. O kolik procent vzrostl?", (104 - 80) / 80 * 100]]),
  ["Cena klesla o 120 Kč a 120 : 800 = 0,15. Pokles je 15 % (B).", "Nejelo 60 − 48 = 12 žáků a 12 : 60 = 0,2, tedy 20 % (C).", "Přibylo 24 členů a 24 : 80 = 0,3, tedy 30 % (E)."], 180,
  "U každé otázky najdi základ: číslo, ze kterého se procenta počítají.", ["každé otázce"],
  zk("Cena stoupla z 50 Kč na 60 Kč. Co je základ?", ["10 Kč", "50 Kč", "60 Kč"], 1, "Ano, počítá se z původní ceny.", "Základ je hodnota před změnou."));
{ const r = (f, x) => { ok(`kořen ${x}`, bl(f(x), 0) && !bl(f(x + 1), 0)); return x; };
  pridej("rovnice", "linearni_se_zavorkou", 2, "Přiřaď ke každé rovnici její řešení (A–F).", af(null, [-3, 3, 5, 6, 10, 12], "", [
    ["$3(x - 2) = x + 4$", r((x) => 3 * (x - 2) - x - 4, 5)], ["$\\dfrac{x}{2} + \\dfrac{x}{3} = 10$", r((x) => x / 2 + x / 3 - 10, 12)], ["$2x - (5 - x) = 4$", r((x) => 2 * x - (5 - x) - 4, 3)]]),
    ["$3x - 6 = x + 4$, tedy $2x = 10$ a $x = 5$ (C).", "Vynásobíme šesti: $3x + 2x = 60$, tedy $5x = 60$ a $x = 12$ (F).", "Minus před závorkou změní znaménka: $2x - 5 + x = 4$, tedy $3x = 9$ a $x = 3$ (B)."], 180,
    "Nejdřív odstraň závorky a zlomky. Řešení pak ověř dosazením.", ["každé rovnici"],
    zk("Jak bude vypadat $7 - (x - 2)$ bez závorky?", ["$7 - x - 2$", "$7 - x + 2$", "$7 + x - 2$"], 1, "Ano, minus před závorkou obrátí obě znaménka.", "Minus před závorkou mění znaménko u obou členů.")); }
{ const odv = Math.sqrt(100 - 36);
  pridej("geometrie", "rovinne", 2, "Přiřaď ke každému útvaru jeho obsah (A–F).", af(null, [24, 30, 36, 40, 48, 60], " cm²", [
    ["čtverec, který má obvod 24 cm", (24 / 4) ** 2], ["pravoúhlý trojúhelník s přeponou 10 cm a jednou odvěsnou 6 cm", 6 * odv / 2], ["obdélník, který má délku 10 cm a obvod 28 cm", 10 * (28 / 2 - 10)]]),
    ["Strana čtverce je 24 : 4 = 6 cm, obsah 6 · 6 = 36 cm² (C).", "Druhá odvěsna: √(100 − 36) = √64 = 8 cm. Obsah je 6 · 8 : 2 = 24 cm² (A).", "Délka a šířka mají dohromady 28 : 2 = 14 cm, šířka je 4 cm. Obsah je 10 · 4 = 40 cm² (D)."], 180,
    "U každého útvaru nejdřív dopočítej délku, která chybí. Teprve potom počítej obsah.", ["každému útvaru"],
    zk("Čtverec má obvod 20 cm. Jaký má obsah?", ["20 cm²", "25 cm²", "80 cm²"], 1, "Ano: strana je 5 cm a 5 · 5 = 25.", "Obvod vyděl čtyřmi, dostaneš stranu.")); }
pridej("uhly", "vnitrni_uhly", 3, "Přiřaď ke každému popisu velikost úhlu (A–F).", af(null, [40, 50, 60, 65, 108, 120], "°", [
  ["vnitřní úhel pravidelného šestiúhelníku", (6 - 2) * 180 / 6], ["nejmenší úhel trojúhelníku, jehož úhly jsou v poměru 2 : 3 : 4", 180 / 9 * 2], ["úhel při základně rovnoramenného trojúhelníku, který má při hlavním vrcholu vnější úhel 130°", (180 - 50) / 2]]),
  ["Součet úhlů v šestiúhelníku je (6 − 2) · 180° = 720°, jeden úhel je 720° : 6 = 120° (F).", "Poměr má 2 + 3 + 4 = 9 dílů, jeden díl je 180° : 9 = 20°. Nejmenší úhel je 2 · 20° = 40° (A).", "Vnitřní úhel při hlavním vrcholu je 180° − 130° = 50°. Na základnu zbývá 130°, každý úhel měří 65° (D)."], 180,
  "Ve všech třech popisech využij součet vnitřních úhlů. V trojúhelníku je to 180°.", ["každému popisu"],
  zk("Vnější úhel trojúhelníku je 110°. Kolik měří vnitřní úhel u téhož vrcholu?", ["70°", "110°", "250°"], 0, "Ano, dohromady dávají přímý úhel 180°.", "Vnější a vnitřní úhel leží vedle sebe na přímce."));
pridej("slovni_ulohy", "pohyb", 3, "Přiřaď ke každé cestě dobu, kterou trvá (A–F).", af(null, [45, 48, 70, 75, 80, 90], " minut", [
  ["Auto ujede 120 km průměrnou rychlostí 80 km/h.", 120 / 80 * 60], ["Chodec ujde 4 km průměrnou rychlostí 5 km/h.", 4 / 5 * 60], ["Cyklista ujede 18 km: prvních 6 km rychlostí 12 km/h, zbytek rychlostí 18 km/h.", (6 / 12 + 12 / 18) * 60]]),
  ["120 : 80 = 1,5 hodiny = 90 minut (F).", "4 : 5 = 0,8 hodiny = 48 minut (B).", "Prvních 6 km: 6 : 12 = 0,5 hodiny = 30 minut. Zbylých 12 km: 12 : 18 = dvě třetiny hodiny = 40 minut. Dohromady 70 minut (C)."], 180,
  "Doba je dráha dělená rychlostí. Vyjde v hodinách, proto ji ještě převeď na minuty.", ["dobu, kterou trvá"],
  zk("Kolik minut je 0,6 hodiny?", ["6 minut", "36 minut", "60 minut"], 1, "Ano: 0,6 · 60 = 36.", "Hodina má 60 minut, proto násob šedesáti."));
{ const n2 = (n) => Array.from({ length: n }, (_, i) => 2 * i + 1).reduce((a, b) => a + b, 0);
  pridej("grafy_logika", "figuralni", 3, `Obrazce se skládají z řad čtverečků. První obrazec je jeden čtvereček. Každý další obrazec má dole o jednu řadu víc a ta je vždy o 2 čtverečky delší než řada nad ní. Na obrázku je 3. obrazec. ${PRI}`,
    af(par({ typ: "figuralni", rady: [1, 3, 5], popisek: "3. obrazec" }), [23, 24, 25, 46, 48, 144], "", [
      ["Kolik čtverečků má 12. obrazec?", n2(12)], ["Kolik čtverečků je ve spodní řadě 12. obrazce?", 2 * 12 - 1], ["O kolik čtverečků má 13. obrazec více než 11. obrazec?", n2(13) - n2(11)]]),
    ["Obrazce mají 1, 4, 9… čtverečků, n-tý má n · n. Dvanáctý má 12 · 12 = 144 (F).", "Spodní řady mají 1, 3, 5… čtverečků, v n-tém obrazci 2 · n − 1. Ve dvanáctém 2 · 12 − 1 = 23 (A).", "13. obrazec má 169 a 11. obrazec 121 čtverečků. Rozdíl je 169 − 121 = 48 (E)."], 210,
    "Vypiš si počty čtverečků v 1., 2., 3. a 4. obrazci. Jsou to známá čísla.", ["o jednu řadu víc", "o 2 čtverečky delší"],
    zk("Kolik je 1 + 3 + 5 + 7?", ["15", "16", "17"], 1, "Ano, a 16 je 4 · 4.", "Sečti po dvojicích: 1 + 7 a 3 + 5.")); }
pridej("geometrie", "prostorova", 3, "Přiřaď ke každému tělesu jeho objem (A–F).", af(null, [27, 36, 48, 54, 64, 96], " cm³", [
  ["krychle, která má povrch 54 cm²", Math.sqrt(54 / 6) ** 3], ["kvádr se čtvercovou podstavou o straně 3 cm a s výškou 4 cm", 9 * 4], ["hranol vysoký 8 cm, jehož podstavou je pravoúhlý trojúhelník s odvěsnami 3 cm a 4 cm", 3 * 4 / 2 * 8]]),
  ["Jedna stěna krychle má 54 : 6 = 9 cm², hrana je 3 cm. Objem je 3 · 3 · 3 = 27 cm³ (A).", "Podstava má 3 · 3 = 9 cm², objem je 9 · 4 = 36 cm³ (B).", "Podstava má 3 · 4 : 2 = 6 cm², objem je 6 · 8 = 48 cm³ (C)."], 180,
  "Objem hranolu je obsah podstavy krát výška. U krychle zjisti nejdřív délku hrany.", ["každému tělesu"],
  zk("Krychle má povrch 24 cm². Jak dlouhou má hranu?", ["2 cm", "4 cm", "6 cm"], 0, "Ano: jedna stěna má 4 cm² a 2 · 2 = 4.", "Krychle má 6 stejných stěn. Vyděl povrch šesti."));
pridej("slovni_ulohy", "pomer_meritko", 2, "Adam, Bára a Cyril si rozdělí 1 800 Kč. Přiřaď ke každému způsobu dělení hledanou částku (A–F).", af(null, [300, 400, 600, 800, 900, 1000], " Kč", [
  ["Dělí se v poměru 2 : 3 : 4 (Adam : Bára : Cyril). Kolik dostane Cyril?", 1800 / 9 * 4], ["Adam dostane třetinu peněz a Bára polovinu zbytku. Kolik dostane Cyril?", 1800 * (2 / 3) / 2], ["Bára dostane dvakrát víc než Adam a Cyril třikrát víc než Adam. Kolik dostane Adam?", 1800 / 6]]),
  ["Poměr má 9 dílů, jeden díl je 1 800 : 9 = 200 Kč. Cyril dostane 4 · 200 = 800 Kč (D).", "Adam dostane 600 Kč, zbývá 1 200 Kč. Polovina připadne Báře, na Cyrila zbude 600 Kč (C).", "Adam má 1 díl, Bára 2, Cyril 3, dohromady 6 dílů. Jeden díl je 1 800 : 6 = 300 Kč (A)."], 180,
  "U každého způsobu si řekni, na kolik stejných dílů se peníze dělí.", ["1 800 Kč"],
  zk("Částku 500 Kč dělíme v poměru 2 : 3. Kolik je jeden díl?", ["50 Kč", "100 Kč", "250 Kč"], 1, "Ano: dílů je 5 a 500 : 5 = 100.", "Sečti díly: 2 + 3."));
pridej("zlomky", "slovni_uloha", 2, PRI, af(null, [10, 12, 15, 20, 24, 30], "", [
  ["Kolik jsou dvě třetiny z pěti osmin čísla 48?", 48 * 5 / 8 * 2 / 3], ["Od čísla 36 odečteme jeho čtvrtinu a potom jeho třetinu. Kolik zbude?", 36 - 36 / 4 - 36 / 3], ["Tři pětiny neznámého čísla jsou 18. Jaké je to číslo?", 18 / 3 * 5]]),
  ["Pět osmin ze 48 je 48 : 8 · 5 = 30. Dvě třetiny ze 30 jsou 30 : 3 · 2 = 20 (D).", "Čtvrtina z 36 je 9, třetina 12. Zbude 36 − 9 − 12 = 15 (C).", "Jedna pětina je 18 : 3 = 6, celé číslo je 5 · 6 = 30 (F)."], 180,
  "Část z čísla: vyděl jmenovatelem a vynásob čitatelem. Když znáš část a hledáš celek, jdi obráceně.", ["každé otázce"],
  zk("Dvě třetiny čísla jsou 10. Jaké je to číslo?", ["5", "15", "20"], 1, "Ano: třetina je 5 a tři třetiny jsou 15.", "Nejdřív zjisti jednu třetinu: 10 : 2."));
{ const n = 240, g = { fotbal: 35, plavani: 25, kolo: 10, jine: 15 }, tanec = 100 - 85;
  ok("součet", g.fotbal + g.plavani + g.kolo + g.jine === 85);
  pridej("grafy_logika", "cteni_grafu", 3, `Každé z 240 dětí si vybralo jeden oblíbený sport. U tance v grafu chybí údaj. ${PRI}`,
    af(par({ typ: "kolac", nazev: "Oblíbený sport", casti: [{ label: "fotbal", procenta: g.fotbal }, { label: "plavání", procenta: g.plavani }, { label: "cyklistika", procenta: g.kolo }, { label: "tanec", procenta: tanec, skryta: true }, { label: "jiný sport", procenta: g.jine }] }), [15, 20, 24, 36, 60, 84], " dětí", [
      ["Kolik dětí si vybralo tanec?", n * tanec / 100], ["O kolik více dětí si vybralo fotbal než cyklistiku?", n * (g.fotbal - g.kolo) / 100], ["O kolik více dětí by si muselo vybrat plavání, aby ho měla třetina všech dětí?", n / 3 - n * g.plavani / 100]]),
    ["Na tanec zbývá 100 − 35 − 25 − 10 − 15 = 15 %. 15 % z 240 je 2,4 · 15 = 36 dětí (D).", "Rozdíl je 35 − 10 = 25 %, tedy čtvrtina: 240 : 4 = 60 dětí (E).", "Třetina z 240 je 80 dětí. Plavání si vybralo 25 % = 60 dětí, chybí 80 − 60 = 20 dětí (B)."], 210,
    "Všechny části grafu dávají dohromady 100 %. Odtud zjistíš, kolik procent má tanec.", ["240 dětí", "U tance v grafu chybí údaj"],
    zk("V grafu jsou tři části: 50 %, 30 % a jedna chybí. Kolik procent chybí?", ["20 %", "30 %", "80 %"], 0, "Ano: 100 − 50 − 30 = 20.", "Sečti známé části a odečti je od 100 %.")); }

// ═══ Kontroly a zápis ═══
ok("20 úloh", U.length === 20 && U.filter((e) => e.tvrzeni).length === 10);
for (const e of U) {
  ok(`${e.id} kroky`, e.reseni_kroky.length === 3 && !/NaN|undefined/.test(JSON.stringify(e)));
  const h = NAP[e.tema][e.id];
  for (const s of h.svit) ok(`${e.id} rozsvítit „${s}“`, e.zadani.includes(s));
  ok(`${e.id} zkus`, h.zkus.moznosti.length === 3 && h.zkus.spravna < 3 && new Set(h.zkus.moznosti).size === 3);
  // řešení musí říkat totéž, co výpočet
  if (e.tvrzeni) e.tvrzeni.forEach((t, i) => ok(`${e.id}.${i + 1} řešení`, t.pravda === !/neplatí\.$/.test(e.reseni_kroky[i])));
  else e.prirazeni.polozky.forEach((p, i) => ok(`${e.id}.${i + 1} řešení`, e.reseni_kroky[i].includes(`(${L[p.spravna]})`)));
  console.log(e.id, e.tema, e.odpoved);
}
console.log(`úloh ${U.length} | chyb: ${chyb}`);
if (chyb) process.exit(1);
const zapis = (soubor, uprav) => {
  const surovy = fs.readFileSync(soubor, "utf8");
  const odsad = /^\{\r?\n( +)/.exec(surovy)?.[1].length ?? 0;
  let out = JSON.stringify(uprav(JSON.parse(surovy)), null, odsad);
  if (surovy.endsWith("\n")) out += "\n";
  fs.writeFileSync(soubor, surovy.includes("\r\n") ? out.replace(/\n/g, "\r\n") : out);
};
zapis("src/data/databaze.json", (x) => ({ ...x, examples: [...x.examples.filter((e) => !e.id.startsWith("SIM_")), ...U] }));
for (const [tema, n] of Object.entries(NAP)) zapis(`src/data/napovedy/${tema}.json`, (x) => ({ ...Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith("SIM_"))), ...n }));
zapis("src/data/kronika-obsahu.json", (x) => {
  const popis = "20 testových úloh pro simulaci přijímaček: 10× pravda, nebo nepravda a 10× přiřazování A–F";
  return x.zapisy.some((z) => z.popis === popis) ? x : { ...x, stav: { ...x.stav, priklady9: x.stav.priklady9 + U.length }, zapisy: [{ datum: null, oblast: "priklady9", popis }, ...x.zapisy] };
});
console.log("zapsáno");
