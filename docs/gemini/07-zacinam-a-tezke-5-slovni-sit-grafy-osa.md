# Zadání pro Gemini 07: 5. třída – Začínám ve slovních úlohách a těžké úlohy tam, kde chybí

Spolupráce: Gemini navrhne úlohy → Karel pošle výstup Claudovi (stačí PDF nebo text) → Claude přepočítá výsledky,
zkontroluje úrovně a formát odpovědí, nakreslí obrázky a vloží úlohy do appky → Karel napíše „nasaď“.

Proč právě tohle: slovní úlohy 5. třídy nemají vůbec úroveň Začínám (volba „Začínám“ a pokles po dvou chybách tam berou
jen lehké úlohy). Těžkých úloh je nejmíň u obrazců ve čtvercové síti (1), čtení z grafu (2), převodů jednotek (3),
velkých čísel (3), tempa (3) a číselné osy (4). Číselná osa a chybějící údaj v grafu mají málo lehkých úloh (2 a 0).
Rýsování zatím ne: rýsuje se přímo v appce a formát úloh je potřeba vyjasnit zvlášť.

Počty 30. 11. 2026 (dovednost: Začínám / Lehká / Střední / Těžká):
- Slovní úlohy: Kolik dohromady, kolik víc 0/8/12/5, Kolik za hodinu, za den 0/8/10/3, Věk a hmotnost 0/11/13/5
- Obsah a obvod: Obrazce ve čtvercové síti 3/5/5/1
- Grafy: Čtení z grafu a tabulky 3/7/7/2, Chybějící údaj a tvrzení 3/0/6/4
- Jednotky: Převody jednotek 3/9/7/3
- Počítání: Velká čísla a zaokrouhlování 3/6/5/3, Číselná osa 3/2/2/4

---

## Text ke zkopírování do Gemini

Připrav 41 úloh z matematiky pro žáky 5. třídy, kteří se připravují na přijímací zkoušky na víceleté gymnázium (CERMAT). Úlohy budou v aplikaci, kde žák napíše číslo nebo vybere jednu z možností A–E.

Úlohy jsou pro 9 dovedností. Počet úloh v každé:

| č. | dovednost | Začínám | Lehká | Těžká |
|---|---|---|---|---|
| 1 | Slovní úlohy – Kolik dohromady, kolik víc (sčítání a odčítání ve slovní úloze, o kolik víc, o kolik méně) | 4 | 0 | 2 |
| 2 | Slovní úlohy – Kolik za hodinu, za den (stejné množství opakovaně, kolik za týden, kolik dní to vydrží) | 4 | 0 | 3 |
| 3 | Slovní úlohy – Věk a hmotnost (o kolik je starší, kolik bude za pár let, kolik váží dohromady) | 4 | 0 | 2 |
| 4 | Obsah a obvod – Obrazce ve čtvercové síti (počítání čtverečků, obvod obrazce v síti, poloviny čtverečků) | 0 | 0 | 3 |
| 5 | Grafy – Čtení z grafu a tabulky (sloupcový graf, obrázkový graf, tabulka) | 0 | 0 | 3 |
| 6 | Grafy – Chybějící údaj a tvrzení (dopočítat chybějící sloupec ze součtu, které tvrzení o grafu platí) | 0 | 3 | 0 |
| 7 | Jednotky – Převody jednotek (délka, hmotnost, objem, čas) | 0 | 0 | 3 |
| 8 | Počítání – Velká čísla a zaokrouhlování (zápis čísla, zaokrouhlení, odhad, porovnání) | 0 | 0 | 3 |
| 9 | Počítání – Číselná osa (které číslo je na značce, kolik dílků je mezi čísly) | 0 | 3 | 2 |

Úrovně:
- Začínám: pro žáka, který téma vůbec nezná. Jeden krok, žádná úvaha, jen pochopit, co se počítá. Například „Petr má 12 kuliček a Eva 5. O kolik kuliček má Petr víc?“, „Babička upeče každý den 4 koláče. Kolik koláčů upeče za 3 dny?“, „Tomášovi je 9 let. Kolik mu bude za 2 roky?“. Malá čísla do sta, krátké zadání, nejvýš 2 věty.
- Lehká: jeden až dva kroky, jednoduchý výpočet nebo čtení.
- Těžká: úroveň skutečných přijímaček CERMAT na víceleté gymnázium, ale jen v jedné dovednosti. Tři a více kroků nebo jeden „trik“, na který musí žák přijít (například obrácený postup od výsledku, porovnání dvou nabídek, obrazec ve čtvercové síti složený z celých a půlek čtverečků, údaj z grafu dopočítaný ze součtu, převod přes víc jednotek). Ne jen větší čísla nebo delší zadání.
- U každé dovednosti, která má těžké úlohy, ať je aspoň 1 těžká úloha jako výběr z pěti možností A–E (jedna správná, ostatní jsou typické chyby žáků).

Obrázky:
- U dovedností 4, 5, 6 a 9 má obrázek každá úloha. U slovních úloh jen když pomůže.
- Obrázek nekresli. Přesně ho popiš, ať ho jde nakreslit a ať sedí s čísly:
  - Čtvercová síť: počet sloupců × řádků, které čtverečky jsou celé vybarvené (řádek, sloupec) a které jsou vybarvené jen napůl (kterou úhlopříčkou). Délka strany čtverečku v cm.
  - Číselná osa: od kterého čísla do kterého, po kolika jsou značky, která čísla jsou popsaná a kde je bod nebo otazník.
  - Sloupcový nebo obrázkový graf: nadpis, popisky, hodnota každého sloupce, u obrázkového grafu kolik znamená jeden obrázek. Tabulka: všechny řádky a sloupce s čísly. Hledaná hodnota je otazník.
- Žádné kruhové (koláčové) diagramy a žádné grafy v soustavě souřadnic.

Pravidla 5. třídy:
- Odpověď je jedno celé nezáporné číslo (s jednotkou, když je potřeba), nebo písmeno A–E.
- Žádné desetinné výsledky, žádné zbytky po dělení, žádná dělitelnost (nepoužívej „je dělitelné“, „zbytek“, „prvočíslo“).
- Mezivýsledky také celá nezáporná čísla.
- Dělení dvojciferným číslem a převody přes víc jednotek (například km → m → cm) jen u lehkých a těžkých úloh, nikdy u Začínám, a jen když vyjde beze zbytku.
- Čísla nejvýš do milionu, u úloh na Začínám do sta.
- Každá úloha má jen jednu otázku a jednoznačnou odpověď. U zaokrouhlování vždy napiš, na co se zaokrouhluje.
- Realistický český kontext (koruny, škola, sport, výlety, kuchyně, zvířata), různá jména dívek i chlapců.
- Krátké a srozumitelné zadání pro 11letého žáka, nejvýš tři věty, u Začínám nejvýš dvě.
- Úlohy se nesmí opakovat ani lišit jen čísly. Střídej kontexty a typ otázky.
- Zkontroluj si, že každá úloha jde vyřešit jen z toho, co je v zadání a na obrázku, a že vyjde jen jedna odpověď. U těžkých úloh si výsledek spočítej dvakrát dvěma různými cestami.

Výstup pošli jako text nebo PDF, jednu tabulku se sloupci:
č. | dovednost (číslo 1–9) | úroveň (Začínám / Lehká / Těžká) | zadání | obrázek (přesný popis, nebo „bez“) | možnosti A–E (nebo „bez“) | výsledek | postup (2–4 krátké kroky s výpočty)

---

## Po vložení (Claude)

- Přepočítat výsledky programem, hlídat celá čísla bez zbytku a pravidla 5. třídy (feedback: převody přes víc jednotek a dělení dvojciferným jen L2/L3).
- Obrázky: čtvercová síť a číselná osa jako SVG ze souřadnic (vzor scripts/build-5-gemini03.mjs), grafy a tabulky parametricky (sloupce, kind „tabulka“), nikdy koláč.
- Hlídat typické chyby Gemini: „těžké“ na dva kroky (přeřadit a říct Karlovi), dvě stejné možnosti A–E, nevycházející čísla.
- Začínám = `obtiznost: 1` a `zaklad: true`, Těžká = `obtiznost: 3`, podtéma podle dovednosti (src/lib/dovednosti.ts, témata p5_*).
- Vložit do `src/data/databaze-5.json`, `npm run audit:odpovedi`, `node scripts/audit-katex.mjs`, zápis do kroniky (`priklady5`), testy obsahu, dovedností a tříd (e2e/trida.spec.ts).
