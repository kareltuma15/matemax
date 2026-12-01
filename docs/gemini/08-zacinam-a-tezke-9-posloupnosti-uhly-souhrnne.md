# Zadání pro Gemini 08: 9. třída – zbylé mezery (posloupnosti a logika, těžké úhly, souhrnné úlohy)

Spolupráce: Gemini navrhne úlohy → Karel pošle výstup Claudovi (PDF nebo text) → Claude přepočítá výsledky, zkontroluje úrovně,
nakreslí obrázky ze souřadnic a vloží úlohy do appky → Karel napíše „nasaď“.

Proč právě tohle (počty 1. 12. 2026, Začínám / Lehká / Střední / Těžká):
- Posloupnosti 0/21/18/16 a Zákonitosti a logika 0/2/9/4: chybí úroveň Začínám, zákonitostí je celkově málo.
- Úhly mají po dávce 06 jen 2–3 těžké úlohy v každé dovednosti (mnohoúhelníky 2, rovnoběžky 3, trojúhelník 3, vedlejší 3).
- Kruh 3 těžké, Slovní úlohy na rovnice 2 na Začínám, Delší výpočty se zlomky 2 na Začínám.
- Souhrnné: Procenta, zlomky a čísla nemají žádnou těžkou úlohu, Rovnice v úlohách jen 2.
Konstrukce (rýsování) sem nepatří: rýsuje se přímo v appce, formát se řeší zvlášť.

---

## Text ke zkopírování do Gemini

Připrav 35 úloh z matematiky pro žáky 9. třídy, kteří se připravují na jednotné přijímací zkoušky na střední školu (CERMAT). Úlohy budou v aplikaci, kde žák napíše výsledek nebo vybere jednu z možností A–E.

Úlohy jsou pro 11 dovedností. Počet úloh v každé:

| č. | dovednost | Začínám | Lehká | Těžká |
|---|---|---|---|---|
| 1 | Grafy a logika – Posloupnosti (další člen, n-tý člen, pravidlo řady) | 3 | 0 | 0 |
| 2 | Grafy a logika – Zákonitosti a logika (obrázkové řady, číselné vzorce, úvaha) | 3 | 4 | 3 |
| 3 | Rovnice – Slovní úlohy na rovnice (sestav rovnici ze zadání) | 2 | 0 | 0 |
| 4 | Zlomky – Delší výpočty a složené zlomky | 2 | 0 | 0 |
| 5 | Úhly – Vedlejší a vrcholové úhly | 0 | 0 | 2 |
| 6 | Úhly – Úhly u rovnoběžek | 0 | 0 | 2 |
| 7 | Úhly – Úhly v trojúhelníku | 0 | 0 | 2 |
| 8 | Úhly – Úhly ve čtyřúhelnících a mnohoúhelnících | 0 | 0 | 3 |
| 9 | Geometrie – Kruh a kružnice | 0 | 0 | 2 |
| 10 | Souhrnné – Procenta, zlomky a čísla v jedné úloze | 0 | 0 | 4 |
| 11 | Souhrnné – Rovnice v úlohách (geometrie, pohyb, peníze řešené rovnicí) | 0 | 0 | 3 |

Úrovně:
- Začínám: pro žáka, který téma vůbec nezná. Jeden krok, žádná úvaha, jen pochopit pojem nebo pravidlo. Například „Jaké číslo následuje v řadě 2, 4, 6, 8, …?“, „Každý obrazec má o 2 čtverečky víc než předchozí, první má 3. Kolik čtverečků má třetí?“, „Číslo zvětšené o 5 je 12. Které číslo to je?“, „Kolik je ½ + ¼?“. Malá a hezká čísla, krátké zadání, nejvýš 2 věty.
- Lehká: jeden až dva kroky.
- Těžká: úroveň skutečných přijímaček CERMAT. Tři a více kroků nebo jeden „trik“, na který musí žák přijít: obrázková řada a daleký člen (kolik zápalek má 20. obrazec), úhel přes dva jiné úhly (rovnoběžky a trojúhelník v jednom obrázku), úhly zadané výrazy, pravidelný mnohoúhelník a vnější úhel, obvod nebo obsah obrazce z kruhových oblouků, procento z procenta (zlevnění a pak zdražení), část ze zbytku („třetinu utratil, z rozdílu čtvrtinu…“), slovní úloha, kde je potřeba sestavit rovnici. Ne jen větší čísla nebo delší zadání.
- U každé dovednosti s těžkými úlohami ať je aspoň 1 těžká úloha jako výběr z pěti možností A–E (jedna správná, ostatní typické chyby žáků).

Formát výsledku (aplikace porovnává hodnotu čísla, jednotka může být za číslem):
- Číslo s jednotkou: 24 cm, 12,5 cm², 65°, 120 Kč. Desetinná čárka. Úhel ve stupních a minutách jako 22°30′. Zlomek jako 3/4 v základním tvaru.
- π počítej jako 3,14 a napiš to do zadání („π ≈ 3,14“). Zaokrouhli, jen když to zadání řekne.
- Každá úloha má jedno číselné řešení nebo jednu správnou možnost A–E.

Obrázky:
- U úhlů, kruhu a obrázkových řad (dovednosti 2, 5–9) ať má obrázek většina úloh.
- Obrázek nekresli. Přesně ho popiš, ať ho jde nakreslit a ať sedí s čísly: tvar, délky, které úhly jsou vyznačené a jakou hodnotou, co je rovnoběžné, kde je pravý úhel, kde jsou popisky. Úhly v popisu musí dávat správný součet (v trojúhelníku 180°, na přímce 180°) a odpovídat tvaru.
- Obrázková řada: první 3 obrazce, z čeho jsou (čtverečky, zápalky, tečky) a kolik dílků má každý.
- Hledaná hodnota je v obrázku otazník nebo písmeno, nikdy číslo.
- Grafy jen sloupcové, kruhové a tabulky. Žádné grafy v soustavě souřadnic.

Pravidla:
- Každá úloha má jen jednu otázku a jednoznačnou odpověď.
- Realistický český kontext (koruny, škola, sport, výlety, zahrada, kuchyně), různá jména dívek i chlapců.
- Krátké zadání, nejvýš tři věty, u Začínám nejvýš dvě.
- Úlohy se nesmí opakovat ani lišit jen čísly. Střídej typ otázky.
- Zkontroluj si, že každá úloha jde vyřešit jen z toho, co je v zadání a na obrázku, a že vyjde jen jedna odpověď. U těžkých úloh si výsledek spočítej dvakrát dvěma různými cestami. Když ti něco nevychází, změň zadání, nepiš „oprava“ do postupu.

Výstup pošli jako text nebo PDF, jednu tabulku se sloupci:
č. | dovednost (číslo 1–11) | úroveň (Začínám / Lehká / Těžká) | zadání | obrázek (přesný popis, nebo „bez“) | možnosti A–E (nebo „bez“) | výsledek | postup (2–4 krátké kroky s výpočty)

---

## Po vložení (Claude)

- Přepočítat výsledky programem (zlomky přesně, úhly sečíst v každém trojúhelníku a na přímce, π = 3,14).
- Obrázky ze souřadnic s kontrolou úhlů (vzor scripts/build-9-gemini06.mjs), obrázkové řady jako SVG (vzor build-5-gemini03 „vzory“).
- Hlídat typické chyby Gemini: „oprava“ v postupu (úloha nevychází), těžké na dva kroky (přestavět nebo přeřadit a říct Karlovi), úhly s nesprávným součtem.
- Začínám = `obtiznost: 1` + `zaklad: true`, Těžká = `obtiznost: 3`; souhrnné úlohy = téma `souhrnne` s podtématem podle dovednosti (src/lib/dovednosti.ts).
- `npm run audit:odpovedi`, `node scripts/audit-katex.mjs`, kronika (`priklady9`), testy obsahu a dovedností.
