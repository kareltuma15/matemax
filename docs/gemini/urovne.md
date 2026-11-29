# Úrovně úloh v MateMaxu (platí pro trénink, přeřazování obsahu i zadání pro Gemini)

Schváleno s Karlem 29. 11. 2026 (návrh nového tréninku). Pět úrovní: 0 Začínám, 1 Lehká, 2 Střední, 3 Těžká, Testové.
Úroveň se pozná podle toho, **kolik kroků a jakou úvahu** úloha chce, ne podle velikosti čísel.

| Úroveň | Komu | Kroky | Úvaha | Čas (9. tř. / 5. tř.) | Kontext |
|---|---|---|---|---|---|
| **0 Začínám** | kdo téma vůbec nezná | 1 | žádná, jen pojem nebo vzorec | do 30 s | holé zadání, často s obrázkem |
| **1 Lehká** | kdo základ zná | 1–2 | dosadit do jednoho vzorce, jedna jednotka | 30–90 s | krátké zadání |
| **2 Střední** | kdo počítá jistě | 2–3 | spojit dva vzorce, převést jednotky, obrácená úloha | 1,5–3 min | reálný kontext jako u přijímaček |
| **3 Těžká** | kdo chce na přijímačky | 3+ | jeden „trik“ jako u CERMAT, v jedné dovednosti | 3–5 min | styl CERMAT, často obrázek |
| **Testové** | generálka | víc dovedností | celá úloha z přijímaček | jako u testu | přesně formát CERMAT (A–E, ANO/NE, víc částí) |

Pravidla navíc:
- Úroveň 0 se nikdy nenabízí sama na začátku. Jen při volbě „Začínám“ nebo po 2 chybách po sobě na úrovni 1.
- 5. třída: dělení dvojciferným číslem až od úrovně 2. Bez zbytků a dělitelnosti. Bez kruhových diagramů.
- V jedné úrovni dovednosti nesmí být víc než 2 úlohy se stejným zadáním, které se liší jen čísly. Střídat tělesa, kontexty, typ otázky (vypočítej / urči rozměr / porovnej / kolik litrů).
- Geometrie: aspoň třetina úloh v každé úrovni s obrázkem. Gemini obrázek nekreslí, ale **popíše** ho (tvar, rozměry, popisky, co je vyznačené). Obrázek podle popisu nakreslí Claude.

## Ukázka: Objem a povrch těles (9. třída)

**0 Začínám:** „Na obrázku je kvádr složený z krychliček o hraně 1 cm: 4 krychličky dlouhý, 3 široký, 2 vysoký. Kolik krychliček obsahuje?“ → 24
- Proč: jeden krok a vidí se to na obrázku. Žák pochopí, co objem je (kolik krychliček se vejde), dřív než se učí vzorec.

**1 Lehká:** „Kvádr má rozměry 6 cm, 4 cm a 3 cm. Urči jeho objem.“ (s obrázkem) → 72 cm³
- Proč: jeden vzorec V = a · b · c a dosazení. Dnes takových úloh máme moc a jsou rozházené i v úrovni 2 (GEO_017–022 jsou čistě dosazení, patří sem).

**2 Střední:** „Akvárium tvaru kvádru má dno 60 cm × 30 cm. Kolik litrů vody v něm je, když voda sahá do výšky 25 cm?“ → 45 l
- Proč: dva kroky (objem a převod cm³ na litry) a reálný kontext jako u přijímaček. Varianta obrácené úlohy: „Kvádr má objem 120 cm³ a dno 5 cm × 4 cm. Jak je vysoký?“

**3 Těžká:** „Z krychle o hraně 10 cm vyřízneme v jednom rohu krychličku o hraně 2 cm (obrázek). Jak se změní povrch tělesa?“ → nezmění se (600 cm²)
- Proč: počítat skoro nic, ale chce to úvahu. Tři stěny zmizí a tři stejné se objeví uvnitř. Přesně takový trik CERMAT dává, a pořád jen v jedné dovednosti (povrch).

**Testové:** „Tělesa A, B a C se skládají ze shodných krychliček (obrázek). O kolik procent je objem tělesa B větší než objem tělesa A?“ → o 25 %
- Proč: spojuje dvě dovednosti (objem z krychliček a procenta) a je ve formátu přijímaček. To je GEOB3_04 z naší databáze.

Co dnes nesedí: v objemu a povrchu máme 14 úloh úrovně 1, 22 úrovně 2 a 7 úrovně 3. Úroveň 2 je z velké části jen dosazení do vzorce. Úroveň 3 nemá ani jeden obrázek a místo úvahy je to často jen těžší vzorec (koule, kužel). Úloh s obrázkem je v úrovni 1 jen 4 ze 14, v úrovni 2 jen 6 ze 22.

## Ukázka: Pořadí počítání (5. třída)

- **0 Začínám:** „Je výpočet 7 · 8 = 54 správně? ANO / NE“ (jedna operace zpaměti).
- **1 Lehká:** „18 + 6 · 4“ (dvě operace, násobení přednost).
- **2 Střední:** „(72 : 4 + 27) : 9 + 14 · 3“ (závorka, víc kroků, větší čísla).
- **3 Těžká:** „[(108 : 9 + 18) : 5 + 14] · (72 : 12 − 6)“ (vnořené závorky a past s nulou: kdo si všimne, že druhá závorka je 0, nemusí první počítat).
- **Testové:** úloha z přijímaček, kde se pořadí počítání kombinuje s doplněním čísla do rámečku nebo se slovní úlohou.
