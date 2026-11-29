# Zadání pro Gemini 02: úrovně Začínám a Těžká pro 5. třídu (jednotky, zlomky, obsah a obvod)

Spolupráce: Gemini navrhne úlohy → Karel pošle výstup Claudovi (jako text, ne obrázek) → Claude přepočítá výsledky,
zkontroluje pravidla 5. třídy a úrovně, nakreslí obrázky podle popisu, doplní postup a vloží úlohy do appky → Karel napíše „nasaď“.

Proč tyhle: od 29. 11. se trénink přizpůsobuje úrovni žáka (Začínám, Lehká, Střední, Těžká). V 5. třídě ale
**úroveň Těžká v dovednostech skoro chybí** (mají ji jen pořadí počítání a slovní úlohy) a **úroveň Začínám nemá vlastní úlohy vůbec**.
Žák, který zvládá Střední, tak nemá kam postoupit, a kdo začíná, dostává jen nejkratší lehké úlohy.
Definice úrovní jsou v `docs/gemini/urovne.md`.

Počty dnes (dovednost: Lehká / Střední / Těžká):
- Jednotky: Čas a hodiny 4/7/0, Peníze a ceny 4/4/0, Převody jednotek 8/7/0
- Zlomky: Část celku 6/4/0, O zlomek víc, o zlomek míň 2/8/0, Zlomek z obrázku 5/6/0
- Obsah a obvod: Obsah 3/5/0, Obvod 5/10/0, Obrazce ve čtvercové síti 4/3/0

Další okruhy (počítání, tělesa, grafy, rýsování) přijdou v zadání 03.

---

## Text ke zkopírování do Gemini

Připrav 63 úloh z matematiky pro žáky 5. třídy, kteří se připravují na přijímací zkoušky na víceleté gymnázium (CERMAT). Úlohy budou v aplikaci, kde žák napíše číslo nebo vybere jednu z možností A–E.

Úlohy jsou pro 9 dovedností. U každé dovednosti připrav 3 úlohy na úroveň „Začínám“ a 4 úlohy na úroveň „Těžká“ (celkem 7 na dovednost):

1. Jednotky – Čas a hodiny (kolik je hodin, za jak dlouho, minuty a hodiny, jízdní řád)
2. Jednotky – Peníze a ceny (nákup, vrácení, cena za kus, sleva v korunách)
3. Jednotky – Převody jednotek (délka, hmotnost, objem, čas)
4. Zlomky – Část celku (polovina, třetina, čtvrtina… z počtu)
5. Zlomky – O zlomek víc, o zlomek míň (o čtvrtinu dražší, o třetinu méně)
6. Zlomky – Zlomek z obrázku (jaká část obrazce je vybarvená)
7. Obsah a obvod – Obsah (obdélník, čtverec, složené obrazce z obdélníků)
8. Obsah a obvod – Obvod (obdélník, čtverec, složené obrazce, plot, rám)
9. Obsah a obvod – Obrazce ve čtvercové síti (obrazec nakreslený ve čtvercové síti, počítání čtverečků)

Úrovně:
- **Začínám:** pro žáka, který téma vůbec nezná. Jeden krok, žádná úvaha, jen pochopit pojem (například „Kolik minut má půl hodiny?“, „Kolik je polovina z 8 jablek?“, „Obdélník je složený ze 3 řad po 4 čtverečcích. Kolik čtverečků má?“). Malá čísla, krátké zadání, nejvýš 2 věty. Často pomůže obrázek.
- **Těžká:** úroveň skutečných přijímaček CERMAT, ale jen v jedné dovednosti. Tři a více kroků nebo jeden „trik“, na který musí žák přijít (například obrácený postup od výsledku, porovnání dvou možností, složený obrazec, kde je potřeba si domyslet chybějící délku, „o čtvrtinu víc“ a pak „o čtvrtinu míň“, které nevrátí původní číslo). Ne jen větší čísla nebo delší zadání.
- U každé dovednosti ať je aspoň 1 těžká úloha jako výběr z pěti možností A–E (jedna správná, ostatní jsou typické chyby žáků).

Obrázky:
- U dovedností 6, 7, 8 a 9 ať má obrázek aspoň polovina úloh. U ostatních jen když pomůže.
- Obrázek nekresli. **Přesně ho popiš**, ať ho jde nakreslit: tvar, rozměry (v cm nebo ve čtverečcích sítě), popisky stran, co je vybarvené, kde jsou pravé úhly. Například: „Čtvercová síť 6 × 4. Obrazec tvaru L: spodní obdélník 6 × 2 čtverečky, nad jeho levou částí obdélník 2 × 2. Vybarvené jsou 4 čtverečky vpravo dole.“
- Obrázek musí odpovídat číslům v zadání.

Pravidla 5. třídy:
- Odpověď je jedno celé nezáporné číslo s jednotkou, nebo písmeno A–E. U času může být odpověď ve tvaru hodiny a minuty (například 14:35 nebo 2 h 15 min).
- Žádné desetinné výsledky, žádné zbytky po dělení, žádná dělitelnost (nepoužívej „je dělitelné“, „zbytek“).
- Mezivýsledky také celá nezáporná čísla.
- Dělení dvojciferným číslem jen u těžkých úloh a jen když vyjde beze zbytku.
- Převody přes více jednotek (například t → kg → g) jen u těžkých úloh.
- Žádné kruhové (koláčové) diagramy.
- Zlomky jen se jmenovatelem do 12, výsledek části celku vždy celé číslo.
- Každá úloha má jen jednu otázku a jednoznačnou odpověď. Žádné „přibližně“.
- Realistický český kontext (koruny, škola, sport, výlety, kuchyně), různá jména dívek i chlapců.
- Krátké a srozumitelné zadání pro 11letého žáka, nejvýš tři věty.
- Úlohy se nesmí opakovat ani lišit jen čísly. Střídej kontexty a typ otázky (vypočítej, urči chybějící údaj, porovnej, kolik zbude).

Výstup pošli jako text (ne obrázek), jednu tabulku se sloupci:
č. | dovednost (číslo 1–9) | úroveň (Začínám / Těžká) | zadání | obrázek (přesný popis, nebo „bez“) | možnosti A–E (nebo „bez“) | výsledek | postup (2–4 krátké kroky s výpočty)

---

## Po vložení (Claude)

- Přepočítat všech 63 výsledků a mezivýsledků programem, zkontrolovat pravidla 5. třídy (`feedback_5_trida_rozsah_ucivo`, bez kruhových diagramů).
- Zkontrolovat úroveň: Začínám = jeden krok bez úvahy, Těžká = 3+ kroky nebo trik. Co nesedí, přeřadit (a říct Karlovi).
- Nakreslit obrázky podle popisu ze souřadnic (SVG), aby přesně seděly s čísly.
- Úrovně v databázi: Těžká = `obtiznost: 3`; Začínám = `obtiznost: 1` a příznak `zaklad: true` (přizpůsobivý trénink je dá na úroveň Začínám přednostně před nejkratšími lehkými úlohami).
- Zařadit do `src/data/databaze-5.json` k dovednostem, `npm run audit:odpovedi`, `node scripts/audit-katex.mjs`, zápis do kroniky, testy obsahu.
