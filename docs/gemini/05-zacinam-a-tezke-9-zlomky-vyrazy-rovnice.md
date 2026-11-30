# Zadání pro Gemini 05: úrovně Začínám a Těžká pro 9. třídu (zlomky, výrazy, rovnice)

Spolupráce: Gemini navrhne úlohy → Karel pošle výstup Claudovi (stačí PDF nebo text) → Claude přepočítá výsledky,
zkontroluje úrovně a formát odpovědí, nakreslí obrázky podle popisu, doplní postup a vloží úlohy do appky → Karel napíše „nasaď“.

Proč právě tohle: 5. třída má po dávkách 01–03 úlohy na Začínám ve všech dovednostech kromě slovních úloh a rýsování.
9. třída nemá úlohy na Začínám **vůbec**. Volba „Začínám“ a pokles po dvou chybách proto berou jen nejkratší lehké úlohy.
Začínáme zlomky, výrazy a rovnicemi: jsou zdarma, takže je trénuje nejvíc dětí. Další dávky: 06 geometrie a úhly + slovní úlohy 9. třídy,
07 slovní úlohy a rýsování 5. třídy (u rýsování nejdřív vyjasnit formát, rýsuje se v appce).

Počty dnes (dovednost: Lehká / Střední / Těžká; úlohy na Začínám nemá žádná):
- Zlomky: Sčítání a odčítání 21/6/0, Násobení a dělení 12/5/0, Krácení, porovnávání, smíšená čísla 18/6/3, Delší výpočty 0/1/19, Zlomky ve slovních úlohách 5/2/6
- Výrazy: Mocniny 15/10/17, Odmocniny 12/3/8, Dosazování 16/23/22, Úpravy výrazů 6/5/6
- Rovnice: Klasické 31/14/1, Se zlomky 6/8/7, Soustavy 1/12/4, Slovní úlohy na rovnice 2/6/4

Co chceme (65 úloh): u každé dovednosti úlohy na Začínám, těžké tam, kde chybí, a pár středních u Delších výpočtů, slovních úloh se zlomky, odmocnin a úprav výrazů.

---

## Text ke zkopírování do Gemini

Připrav 65 úloh z matematiky pro žáky 9. třídy, kteří se připravují na jednotné přijímací zkoušky na střední školu (CERMAT). Úlohy budou v aplikaci, kde žák napíše výsledek nebo vybere jednu z možností A–E.

Úlohy jsou pro 13 dovedností. Počet úloh v každé:

| č. | dovednost | Začínám | Střední | Těžká |
|---|---|---|---|---|
| 1 | Zlomky – Sčítání a odčítání (společný jmenovatel, rozšiřování) | 3 | 0 | 4 |
| 2 | Zlomky – Násobení a dělení (krácení, převrácený zlomek) | 3 | 0 | 4 |
| 3 | Zlomky – Krácení, porovnávání, smíšená čísla (základní tvar, který zlomek je větší, zlomek na číselné ose) | 3 | 0 | 3 |
| 4 | Zlomky – Delší výpočty (přednost operací, závorky, složený zlomek) | 2 | 3 | 0 |
| 5 | Zlomky – Zlomky ve slovních úlohách (část z celku, kolik zbylo) | 3 | 2 | 0 |
| 6 | Výrazy – Mocniny (druhá a třetí mocnina, pravidla pro mocniny) | 3 | 0 | 0 |
| 7 | Výrazy – Odmocniny (druhá odmocnina, částečné odmocnění) | 3 | 2 | 0 |
| 8 | Výrazy – Dosazování do výrazů (hodnota výrazu pro dané číslo, i záporné) | 3 | 0 | 0 |
| 9 | Výrazy – Úpravy výrazů (sčítání členů, roznásobení, vytýkání, (a + b)²) | 3 | 2 | 0 |
| 10 | Rovnice – Klasické rovnice (lineární, i se závorkami) | 3 | 0 | 4 |
| 11 | Rovnice – Rovnice se zlomky (odstranění zlomků) | 3 | 0 | 0 |
| 12 | Rovnice – Soustavy dvou rovnic o dvou neznámých | 3 | 0 | 1 |
| 13 | Rovnice – Slovní úlohy na rovnice (sestav rovnici ze zadání) | 3 | 0 | 2 |

Úrovně:
- **Začínám:** pro žáka, který téma vůbec nezná. Jeden krok, žádná úvaha, jen pochopit pojem nebo pravidlo. Například „Kolik je 1/5 + 2/5?“, „Zkrať zlomek 6/8 na základní tvar.“, „Kolik je 3²?“, „Dosaď x = 2 do výrazu x + 5.“, „Vyřeš rovnici x + 4 = 10.“, „Je dvojice x = 2, y = 1 řešením soustavy x + y = 3, x − y = 1? (ANO/NE jako A/B)“. Malá čísla (do 20, jmenovatele do 10), krátké zadání, nejvýš 2 věty. U zlomků často pomůže obrázek (pruh nebo obdélník rozdělený na díly).
- **Střední:** dva až tři kroky, čísla a kontext blízko přijímaček.
- **Těžká:** úroveň skutečných přijímaček CERMAT, ale jen v jedné dovednosti. Tři a více kroků nebo jeden „trik“, na který musí žák přijít. Například zlomky s různými jmenovateli a smíšenými čísly, kde je výhodné nejdřív zkrátit; rovnice se závorkami na obou stranách; soustava, kde je potřeba nejdřív rovnici upravit; slovní úloha, kde neznámá není to, na co se ptá otázka. Ne jen větší čísla nebo delší zadání.
- U každé dovednosti, která má těžké úlohy, ať je aspoň 1 těžká úloha jako výběr z pěti možností A–E (jedna správná, ostatní jsou typické chyby žáků, například sečtené čitatele i jmenovatele nebo zapomenuté znaménko).

Formát výsledku (čísla a zlomky aplikace porovnává podle hodnoty, výrazy a soustavy podle textu, proto přesně takhle):
- Číslo: celé nebo desetinné s desetinnou čárkou (například 2,5), záporné se znaménkem minus (−3).
- Zlomek: v základním tvaru jako 3/4, záporný −3/4. Nepravý zlomek nech jako zlomek (7/4), pokud zadání neříká „zapiš jako smíšené číslo“; smíšené číslo piš 1 3/4.
- Výraz: v nejjednodušším tvaru, členy seřazené od nejvyšší mocniny, například 3x² − 2x + 5.
- Soustava: x = 3, y = 2.
- Odmocnina při částečném odmocnění: 3√2.
- Rovnice má jedno řešení. Žádné rovnice bez řešení nebo s nekonečně mnoha řešeními.

Obrázky:
- U Začínám ve zlomcích (dovednosti 1–3 a 5) ať má obrázek aspoň polovina úloh. Jinde jen když pomůže.
- Obrázek nekresli. **Přesně ho popiš**, ať ho jde nakreslit a ať sedí s čísly: tvar (pruh, obdélník, kruh rozdělený na výseče), na kolik stejných dílů je rozdělený, kolik dílů je vybarvených a jakou barvou. Číselná osa: od kolika do kolika, po kolika jsou značky, co je popsané a kde je bod.

Pravidla:
- Každá úloha má jen jednu otázku a jednoznačnou odpověď.
- Realistický český kontext u slovních úloh (koruny, škola, sport, výlety, kuchyně), různá jména dívek i chlapců.
- Krátké a srozumitelné zadání, nejvýš tři věty, u Začínám nejvýš dvě.
- Úlohy se nesmí opakovat ani lišit jen čísly. Střídej typ otázky (vypočítej / porovnej / doplň chybějící číslo / najdi chybu / vyber správný zápis).
- Zkontroluj si, že každá úloha jde vyřešit jen z toho, co je v zadání a na obrázku, a že vyjde jen jedna odpověď.

Výstup pošli jako text nebo PDF, jednu tabulku se sloupci:
č. | dovednost (číslo 1–13) | úroveň (Začínám / Střední / Těžká) | zadání | obrázek (přesný popis, nebo „bez“) | možnosti A–E (nebo „bez“) | výsledek | postup (2–4 krátké kroky s výpočty)

---

## Po vložení (Claude)

- Přepočítat výsledky a mezivýsledky programem (zlomky přesně, rovnice dosazením zpět, soustavy obě rovnice).
- Hlídat typické chyby Gemini z minula: dvojznačné zadání, dvě stejné hodnoty mezi možnostmi A–E, „těžké“ úlohy jen na dva kroky (přeřadit níž a říct Karlovi), výsledek, který není v základním tvaru.
- Zkontrolovat formát odpovědi proti tomu, co appka u 9. třídy uznává (zlomky, výrazy, „x = 3, y = 2“).
- Matematiku zapsat do LaTeXu bez prózy v math módu (`node scripts/audit-katex.mjs`).
- Nakreslit obrázky ze souřadnic (SVG), aby přesně seděly s čísly.
- Začínám = `obtiznost: 1` a `zaklad: true`, Těžká = `obtiznost: 3`, `dovednost` podle podtématu.
- Vložit do `src/data/databaze.json` generátorem podle `scripts/build-5-gemini03.mjs`, `npm run audit:odpovedi`, zápis do kroniky (`priklady9`), testy obsahu a dovedností.
