# Zadání pro Gemini 04: scénáře dalších vysvětlení s Hexíkem

Spolupráce: Gemini napíše scénáře → Karel pošle výstup Claudovi → Claude zkontroluje matematiku a návaznost kroků,
nakreslí obrázky ke krokům (ze souřadnic, aby seděla čísla) a zapojí vysvětlení do tréninku → Karel napíše „nasaď“.
Hlas zatím ne: text v bublině (Karel rozhodl 30. 11.). Každý krok má vlastní označení, nahrávka se k němu přidá později.

Od 30. 11. běží 3 vysvětlení: lichoběžník s Pythagorovou větou, objem kvádru z krychliček a sčítání zlomků.
Tohle zadání přidá dalších 7 do dovedností, kde děti u přijímaček chybují nejčastěji. Pořadí dalších dávek
upravíme podle dat z adminu (Učení → Trénink: kolikrát se vysvětlení otevře, dokončí a jak dopadne „zkus sám“).

---

## Text ke zkopírování do Gemini

Napiš scénáře 7 krátkých vysvětlení matematiky pro žáky, kteří se připravují na přijímací zkoušky (CERMAT). Vysvětlení běží v aplikaci: obrázek se kreslí po krocích a maskot Hexík (přátelský šestiúhelník) ke každému kroku napíše jednu větu do bubliny.

Vysvětlení:
1. 5. třída – Obvod schodovitého obrazce (trik: vodorovné úseky dají dohromady spodní stranu, svislé levou stranu)
2. 5. třída – Číselná osa: jak zjistit, kolik je jeden dílek
3. 5. třída – Plán stavby shora: číslo v políčku je počet krychliček na sobě
4. 5. třída – Část celku: třetina, čtvrtina z počtu (obrázek s předměty rozdělenými do skupin)
5. 9. třída – Procenta: sleva a zdražení (100 % je původní cena)
6. 9. třída – Lineární rovnice jako váhy (co udělám na jedné straně, udělám i na druhé)
7. 9. třída – Úhly v trojúhelníku a vedlejší úhly (součet 180°)

Každé vysvětlení:
- 5 nebo 6 kroků. Jeden krok je „Zkus sám“: krátká otázka se 3 možnostmi, jedna správná. Ke správné odpovědi věta, proč je správně. Ke špatné věta, která napoví, kde je chyba (ne jen „špatně“).
- Každý krok = jedna věta do bubliny, nejvýš 25 slov, oslovení „ty“, přátelsky a jasně. Klíčové slovo nebo číslo označ hvězdičkami, například *12 dílků*.
- Ke každému kroku napiš, co se má v obrázku nově objevit (tvar, čísla, barva, šipka). Obrázek se kreslí postupně: co se objevilo v jednom kroku, zůstává i v dalších.
- Konkrétní čísla, která vyjdou celá. Pro 5. třídu: žádné desetinné výsledky, žádné zbytky po dělení.
- Poslední krok shrne pravidlo jednou větou, kterou si žák zapamatuje.
- Žádné příběhy navíc, žádné vtipy, které zdržují. Cílem je, aby žák za minutu pochopil postup.

Výstup pošli jako text nebo PDF, pro každé vysvětlení tabulku se sloupci:
krok | věta do bubliny | co se objeví v obrázku | zkus sám (otázka, 3 možnosti, správná, věta ke správné, věta ke špatné) nebo „–“

---

## Po vložení (Claude)

- Přepočítat všechna čísla a zkontrolovat, že kroky na sebe navazují a „zkus sám“ má jedinou správnou odpověď.
- Nakreslit obrázky po krocích ze souřadnic (jako `src/lib/vysvetleni.ts`), přidat do `VYSVETLENI` s mapováním na dovednosti.
- Testy `e2e/vysvetleni.spec.ts` (čísla v obrázcích, kroky, zkus sám), mobil 320 a 375 px, pak „nasaď“.
