# Zadání pro Gemini 03: úrovně Začínám a Těžká pro 5. třídu (počítání, tělesa, grafy)

Spolupráce: Gemini navrhne úlohy → Karel pošle výstup Claudovi (stačí PDF nebo text) → Claude přepočítá výsledky,
zkontroluje pravidla 5. třídy a úrovně, nakreslí obrázky podle popisu, doplní postup a vloží úlohy do appky → Karel napíše „nasaď“.

Navazuje na zadání 02 (jednotky, zlomky, obsah a obvod, nasazeno 30. 11.). Definice úrovní jsou v `docs/gemini/urovne.md`.
Počty dnes (dovednost: Lehká / Střední / Těžká; úlohy na Začínám nemá žádná):
- Počítání: Pořadí počítání 17/36/15, Doplň chybějící číslo 4/4/4, Číselná osa 2/2/0, Velká čísla a zaokrouhlování 6/4/0
- Tělesa: Stavby z krychliček 6/6/5, Krychle a kvádr 4/1/0, Osová souměrnost 4/4/0
- Grafy: Čtení z grafu a tabulky 7/5/0, Chybějící údaj a tvrzení 0/6/0, Vzory a řady 5/4/3

Co chceme (64 úloh): u každé dovednosti 3 úlohy na Začínám a Těžké podle toho, kolik jich chybí. U Krychle a kvádru navíc 2 střední.

---

## Text ke zkopírování do Gemini

Připrav 64 úloh z matematiky pro žáky 5. třídy, kteří se připravují na přijímací zkoušky na víceleté gymnázium (CERMAT). Úlohy budou v aplikaci, kde žák napíše číslo nebo vybere jednu z možností A–E.

Úlohy jsou pro 10 dovedností. Počet úloh v každé:

| č. | dovednost | Začínám | Střední | Těžká |
|---|---|---|---|---|
| 1 | Počítání – Pořadí počítání (přednost násobení a dělení, závorky) | 3 | 0 | 0 |
| 2 | Počítání – Doplň chybějící číslo (□ v rovnosti, hvězdičky za číslice, šipky s operacemi) | 3 | 0 | 2 |
| 3 | Počítání – Číselná osa (které číslo je na značce, kolik dílků je mezi čísly) | 3 | 0 | 4 |
| 4 | Počítání – Velká čísla a zaokrouhlování (zápis čísla, zaokrouhlení na desítky až tisíce, odhad) | 3 | 0 | 4 |
| 5 | Tělesa – Stavby z krychliček (kolik krychliček, pohled shora, kolik chybí do kvádru) | 3 | 0 | 3 |
| 6 | Tělesa – Krychle a kvádr (hrany, stěny, vrcholy, síť, kolik krychliček se vejde) | 3 | 2 | 4 |
| 7 | Tělesa – Osová souměrnost (je obrázek souměrný, kolik os má, dokresli druhou půlku ve čtvercové síti) | 3 | 0 | 4 |
| 8 | Grafy – Čtení z grafu a tabulky (sloupcový graf, obrázkový graf, tabulka) | 3 | 0 | 4 |
| 9 | Grafy – Chybějící údaj a tvrzení (dopočítat chybějící sloupec, které tvrzení o grafu platí) | 3 | 0 | 4 |
| 10 | Grafy – Vzory a řady (číselné řady, obrazce ze čtverečků nebo zápalek, pravidlo v tabulce) | 3 | 0 | 3 |

Úrovně:
- **Začínám:** pro žáka, který téma vůbec nezná. Jeden krok, žádná úvaha, jen pochopit pojem (například „Kolik je 3 + 4 · 2?“, „Kolik stěn má krychle?“, „Které číslo je na číselné ose na značce mezi 10 a 20 přesně uprostřed?“). Malá čísla, krátké zadání, nejvýš 2 věty. Často pomůže obrázek.
- **Střední:** dva až tři kroky, čísla a kontext blízko přijímaček.
- **Těžká:** úroveň skutečných přijímaček CERMAT, ale jen v jedné dovednosti. Tři a více kroků nebo jeden „trik“, na který musí žák přijít (například obrácený postup od výsledku, najít pravidlo řady a dopočítat daleký člen, obarvená stavba a kolik krychliček má barvu na kolika stěnách, z grafu dopočítat chybějící údaj ze součtu). Ne jen větší čísla nebo delší zadání.
- U každé dovednosti, která má těžké úlohy, ať je aspoň 1 těžká úloha jako výběr z pěti možností A–E (jedna správná, ostatní jsou typické chyby žáků).

Obrázky:
- U dovedností 3, 5, 6, 7, 8 a 9 ať má obrázek aspoň polovina úloh. U ostatních jen když pomůže.
- Obrázek nekresli. **Přesně ho popiš**, ať ho jde nakreslit a ať sedí s čísly:
  - **Číselná osa:** od kterého čísla do kterého, po kolika jsou značky, která čísla jsou popsaná a kde je vyznačený bod nebo otazník.
  - **Stavba z krychliček:** plán shora jako tabulka čísel, kolik krychliček stojí na každém políčku (například „řada 1: 2 1 1, řada 2: 1 0 1“). Žádná krychlička nevisí ve vzduchu.
  - **Krychle a kvádr:** rozměry v cm nebo v krychličkách, co je vyznačené.
  - **Osová souměrnost:** čtvercová síť (počet sloupců × řádků), které čtverečky jsou vybarvené (řádek, sloupec) a kudy vede osa (svislá, vodorovná nebo šikmá a přes které body).
  - **Sloupcový nebo obrázkový graf:** nadpis, popisky na ose, hodnota každého sloupce, u obrázkového grafu kolik znamená jeden obrázek. Tabulka: všechny řádky a sloupce s čísly.
  - **Vzory:** první 3 obrazce řady, z čeho jsou a kolik dílků má každý.
- Žádné kruhové (koláčové) diagramy.

Pravidla 5. třídy:
- Odpověď je jedno celé nezáporné číslo (s jednotkou, když je potřeba), nebo písmeno A–E.
- Žádné desetinné výsledky, žádné zbytky po dělení, žádná dělitelnost (nepoužívej „je dělitelné“, „zbytek“, „prvočíslo“).
- Mezivýsledky také celá nezáporná čísla.
- Dělení dvojciferným číslem jen u těžkých úloh a jen když vyjde beze zbytku.
- Čísla nejvýš do milionu, u úloh na Začínám do sta.
- Každá úloha má jen jednu otázku a jednoznačnou odpověď. Žádné „přibližně“ (u zaokrouhlování vždy napiš, na co se zaokrouhluje).
- Realistický český kontext (koruny, škola, sport, výlety, kuchyně), různá jména dívek i chlapců.
- Krátké a srozumitelné zadání pro 11letého žáka, nejvýš tři věty.
- Úlohy se nesmí opakovat ani lišit jen čísly. Střídej kontexty a typ otázky.
- Zkontroluj si, že každá úloha jde vyřešit jen z toho, co je v zadání a na obrázku, a že vyjde jen jedna odpověď.

Výstup pošli jako text nebo PDF, jednu tabulku se sloupci:
č. | dovednost (číslo 1–10) | úroveň (Začínám / Střední / Těžká) | zadání | obrázek (přesný popis, nebo „bez“) | možnosti A–E (nebo „bez“) | výsledek | postup (2–4 krátké kroky s výpočty)

---

## Po vložení (Claude)

- Přepočítat výsledky a mezivýsledky programem, u staveb z krychliček a grafů přepočítat z popisu obrázku.
- Hlídat typické chyby Gemini z minula: dvojznačné zadání, částky, které nejdou složit z daných mincí, dvě stejné hodnoty mezi možnostmi A–E, „těžké“ úlohy, které jsou jen na dva kroky (přeřadit níž a říct Karlovi).
- Zkontrolovat pravidla 5. třídy (`feedback_5_trida_rozsah_ucivo`, bez kruhových diagramů).
- Nakreslit obrázky ze souřadnic (SVG), aby přesně seděly s čísly.
- Začínám = `obtiznost: 1` a `zaklad: true`, Těžká = `obtiznost: 3`.
- Vložit do `src/data/databaze-5.json` generátorem podle `scripts/build-5-gemini02.mjs`, `npm run audit:odpovedi`, `node scripts/audit-katex.mjs`, zápis do kroniky, testy obsahu.
