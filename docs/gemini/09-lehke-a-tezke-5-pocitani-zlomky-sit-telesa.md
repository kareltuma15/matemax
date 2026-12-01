# Zadání pro Gemini 09: 5. třída – dovednosti s nejmenším počtem úloh

Spolupráce: Gemini navrhne úlohy → Karel pošle výstup Claudovi (PDF nebo text) → Claude přepočítá výsledky, zkontroluje úrovně,
nakreslí obrázky ze souřadnic a vloží úlohy do appky (včetně nápovědy po krocích) → Karel napíše „nasaď“.

Proč právě tohle (počty 1. 12. 2026 po nasazení Gemini 08, Začínám / Lehká / Střední / Těžká):
- Deset dovedností 5. třídy má mimo Začínám jen 11–14 úloh: Doplň chybějící číslo 4/4/6, Číselná osa 5/2/6, Peníze a ceny 4/3/5,
  Část celku 6/4/4, O zlomek víc 2/7/5, Obrazce ve čtvercové síti 5/5/4, Obsah 3/4/5, Krychle a kvádr 4/3/4,
  Osová souměrnost 4/4/4, Chybějící údaj a tvrzení 3/6/4. Žák, který trénuje denně, je za pár dní všechny vidí.
- Začínám má každá z nich 3 úlohy, to zatím stačí. Rýsování sem nepatří (rýsuje se přímo v appce).
- 9. třída: chybí hlavně těžké úlohy ve zlomcích (sčítání a násobení po 3), přijde v Gemini 10.

---

## Text ke zkopírování do Gemini

Připrav 40 úloh z matematiky pro žáky 5. třídy, kteří se připravují na přijímací zkoušky na víceleté gymnázium (CERMAT). Úlohy budou v aplikaci, kde žák napíše číslo nebo vybere jednu z možností A–E.

Úlohy jsou pro 10 dovedností, v každé 2 lehké a 2 těžké:

| č. | dovednost | Lehká | Těžká |
|---|---|---|---|
| 1 | Počítání – Doplň chybějící číslo (□ v příkladu, obrácený postup: „myslím si číslo…“) | 2 | 2 |
| 2 | Počítání – Číselná osa (které číslo je na značce, kolik dílků je mezi čísly, osa nezačíná nulou) | 2 | 2 |
| 3 | Jednotky – Peníze a ceny (nákup, vrácení, sleva v korunách, porovnání dvou nabídek) | 2 | 2 |
| 4 | Zlomky – Část celku (kolik je polovina, třetina, tři čtvrtiny z čísla; jaká část obrázku je vybarvená) | 2 | 2 |
| 5 | Zlomky – O zlomek víc, o zlomek míň (cena se zvýšila o čtvrtinu, ze zbytku se vzala polovina) | 2 | 2 |
| 6 | Obsah a obvod – Obrazce ve čtvercové síti (počet čtverečků, obvod obrazce v síti, poloviny čtverečků) | 2 | 2 |
| 7 | Obsah a obvod – Obsah (obdélník a čtverec, složený obrazec, kolik dlaždic se vejde) | 2 | 2 |
| 8 | Tělesa – Krychle a kvádr (stavby z krychliček, kolik krychliček chybí do kvádru, síť krychle) | 2 | 2 |
| 9 | Tělesa – Osová souměrnost (dokreslit souměrný obrazec ve čtvercové síti, kolik os souměrnosti má obrazec) | 2 | 2 |
| 10 | Grafy – Chybějící údaj a tvrzení (dopočítat chybějící sloupec nebo řádek tabulky ze součtu, které tvrzení o grafu platí) | 2 | 2 |

Úrovně:
- Lehká: jeden až dva kroky, jednoduchý výpočet nebo čtení z obrázku.
- Těžká: úroveň skutečných přijímaček CERMAT na víceleté gymnázium. Tři a více kroků nebo jeden „trik“, na který musí žák přijít: obrácený postup od výsledku, porovnání dvou nabídek, obrazec složený z celých a půlek čtverečků, údaj z grafu dopočítaný ze součtu, krychličky schované vzadu ve stavbě, část ze zbytku. Ne jen větší čísla nebo delší zadání.
- U každé dovednosti ať je aspoň 1 těžká úloha jako výběr z pěti možností A–E (jedna správná, ostatní jsou typické chyby žáků).

Obrázky:
- U dovedností 2, 4, 6, 7, 8, 9 a 10 má obrázek většina úloh. U ostatních jen když pomůže.
- Obrázek nekresli. Přesně ho popiš, ať ho jde nakreslit a ať sedí s čísly:
  - Čtvercová síť: počet sloupců × řádků, které čtverečky jsou celé vybarvené (řádek, sloupec) a které jsou vybarvené jen napůl (kterou úhlopříčkou). Délka strany čtverečku v cm. U osové souměrnosti, kde vede osa (svisle nebo vodorovně, mezi kterými sloupci nebo řádky).
  - Číselná osa: od kterého čísla do kterého, po kolika jsou značky, která čísla jsou popsaná a kde je bod nebo otazník.
  - Stavba z krychliček: kolik krychliček leží v každém sloupečku při pohledu shora (plán stavby jako tabulka čísel), nebo rozměry kvádru a kolik krychliček chybí kde.
  - Sloupcový nebo obrázkový graf: nadpis, popisky, hodnota každého sloupce, u obrázkového grafu kolik znamená jeden obrázek. Tabulka: všechny řádky a sloupce s čísly. Hledaná hodnota je otazník.
- Žádné kruhové (koláčové) diagramy a žádné grafy v soustavě souřadnic.

Pravidla 5. třídy:
- Odpověď je jedno celé nezáporné číslo (s jednotkou, když je potřeba), nebo písmeno A–E.
- Žádné desetinné výsledky, žádné zbytky po dělení, žádná dělitelnost (nepoužívej „je dělitelné“, „zbytek“, „prvočíslo“).
- Mezivýsledky také celá nezáporná čísla. Zlomky jen jako část z celku (polovina, třetina, čtvrtina, tři čtvrtiny, dvě pětiny…), výsledek vždy celé číslo.
- Dělení dvojciferným číslem a převody přes víc jednotek jen když vyjdou beze zbytku.
- Čísla nejvýš do milionu.
- Každá úloha má jen jednu otázku a jednoznačnou odpověď.
- Realistický český kontext (koruny, škola, sport, výlety, kuchyně, zvířata), různá jména dívek i chlapců.
- Krátké a srozumitelné zadání pro 11letého žáka, nejvýš tři věty.
- Úlohy se nesmí opakovat ani lišit jen čísly. Střídej kontexty a typ otázky.
- Zkontroluj si, že každá úloha jde vyřešit jen z toho, co je v zadání a na obrázku, a že vyjde jen jedna odpověď. U těžkých úloh si výsledek spočítej dvakrát dvěma různými cestami. Když ti něco nevychází, změň zadání, nepiš „oprava“ do postupu.

Výstup pošli jako text nebo PDF, jednu tabulku se sloupci:
č. | dovednost (číslo 1–10) | úroveň (Lehká / Těžká) | zadání | obrázek (přesný popis, nebo „bez“) | možnosti A–E (nebo „bez“) | výsledek | postup (3–4 krátké kroky s výpočty, první krok jen naznačí, čeho si všimnout)

---

## Po vložení (Claude)

- Přepočítat výsledky programem, zkontrolovat pravidla 5. třídy (celá čísla, žádné zbytky, žádné kruhové diagramy).
- Obrázky: čtvercová síť, číselná osa a stavby z krychliček jako SVG (vzor scripts/build-5-gemini07.mjs), sloupcové grafy a tabulky kreslí appka.
- Hlídat typické chyby Gemini: „oprava“ v postupu, těžké na dva kroky (přestavět nebo přeřadit do Střední a říct Karlovi), obrázek, který prozrazuje výsledek.
- Nápověda po krocích: ke každé úloze věta „kam se dívat“ a „Zkus sám“ (vzor scripts/build-napovedy-zlomky.mjs, data src/data/napovedy/<téma>.json).
- `npm run audit:odpovedi`, `node scripts/audit-katex.mjs`, `node scripts/audit-napovedy.mjs`, kronika (`priklady5`), testy obsahu a dovedností.
