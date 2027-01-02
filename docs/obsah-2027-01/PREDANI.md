# Předání: obsah, leden 2027

**Stav 30. 12. pozdě večer**

- NASAZENO 30. 12. (commit 8e2cd72): 80 testových úloh pro 5. třídu a schválená 9. třída (30 slovních, úpravy 74 odpovědí, vyřazení). Úloh v tréninku: 9. třída 1419, 5. třída 807. Celá e2e: 1557 prošlo, 11 selhalo při vytíženém počítači, samostatně prošlo všech 11.
- NASAZENO 31. 12.: 40 úloh na dílky a čtvercovou síť, podtéma Úlohy na dílky. 5. třída má v tréninku 847 úloh.
- Úloha s více výsledky nedostává automatické plátno (`src/lib/platno/index.ts`): počítalo s jedním číslem a vypsalo i odpovědi na další otázky. Hlídá to `e2e/platno-slovni-zlomky.spec.ts`.

## Nasazeno 31. 12.: 40 úloh na dílky a čtvercovou síť (5. třída)

- Karel schválil 30. 12. úlohy i podtéma. Zapsáno: databáze 5. třídy 895 úloh (v tréninku 847), nápovědy, dovednost `dilky` (30 úloh: 12 nových, 18 starších s polem `dovednost: "dilky"`, podtéma jim zůstalo), do Vyhodnocení testů jde jen okruh.
- Kreslená nápověda k 18 z 20 nových úloh (`src/lib/platno/slovni-dilky.ts`); u úloh s více otázkami vede k první z nich (`viceOtazek`). Bez kreslení: úloha s tvrzeními a úloha, která začíná rozdílem.
- Ověřeno 31. 12. po sloučení s tréninkem po pěti příkladech: admin 250/250, zbytek 1327 prošlo, spadly 3 různé testy. Dva byla moc široká pravidla (upravená), combo na mobilu je citlivé na zátěž, samostatně 5/5.
- Dev server pro celou sadu pouštět s `NODE_OPTIONS=--max-old-space-size=8192`, jinak se po asi 1 100 testech zhroutí.

## Nasazeno 31. 12.: revize starších úloh 5. třídy

- Karel schválil a řekl „Nasaď, až testy projdou“. 77 úprav, 7 mimo trénink, 2 přesuny, 21 nápověd, přepracovaná kreslená nápověda úlohy s plechovkami. V tréninku 840 úloh. Ověřeno v ostré verzi.
- Testy: admin 250/250. Zbytek: 1328 prošlo, spadl test počtu scén s dílky (hranice snížena ze 45 na 44, jedna scéna patřila vyřazené úloze) a na mobilu dvakrát načtení obrázku při třech sadách najednou; samostatně prošly všechny. Nepouštět tři sady zároveň.
- `ADMIN2_E2E=1` musí mít i dev server, jinak padá test uvítání na /vitej.

## NASAZENO 1. 1. 2027: 36 úloh pro 5. třídu (typy ze skutečných testů)
- Náhled `docs/obsah-2027-01/nahled-7-typy.html`, zdroj `scripts/varka-5d-2027-01/`, skripty `build-5-typy-2027-01.mjs` (kontrola, `nahled`, `zapis`) a `nahled-5-typy-2027-01.mjs`.
- Vybráno po přečtení všech 18 čitelných testů 2022–2026: diagramy se stejnými písmeny 3, závorky 1, tabulky, číslice a mince 4, výměny a balení 3, rozestupy a proužky 4, hry o body 3, den po dni 3, dvojice a skupiny 4, váhy, směsi a nákupy 4, grafy 4, tečky na kostkách 3. Střední 10, testových 26, obrázků 14.
- Ověřeno: 38 nezávislých kontrol, všech 36 vyřešeno v appce na 320 px, světlý i tmavý režim.
- Zapsáno: databáze 957 úloh (v tréninku 902), nápovědy, seznam úloh, kronika s `datum: null`. Testy 1. 1.: 765 + 597 prošlo, admin 252/252, žádný pád; sestavení v pořádku.
- Nasazeno po Karlově „nasaď“. Před nasazením sestavení a testy obsahu (147 prošlo), potom všech 36 úloh vyřešeno přímo v ostré verzi. V tréninku 902 úloh.
- Testy na pozadí Karlovi sekají hru: předem říct, že poběží, a na požádání hned vypnout.

## NASAZENO 1. 1. 2027: 26 úloh pro 5. třídu

- **Pravidlo (Karel 1. 1.): do 5. třídy jen to, co je ve skutečných testech CERMAT. Požadavky 2027 samy nestačí.** První náhled s 50 úlohami proto neplatí. Vyřazeno bez zápisu: záporná a desetinná čísla, sčítání a odčítání zlomků, km², křivá čára, rozvinutý zápis a řády, hrany jehlanu.
- Obsah: číselná osa 12 (Karel 1. 1. chtěl rozšířit; 4 střední, 8 testových podle testů 2022, 2023, 2024 a 2026; v appce bylo 18 úloh, z toho 2 střední a 2 testové), lomená čára 6, hádanky s číslicemi 3, přímky, tělesa a útvary 5.
- Úlohy `scripts/varka-5c-2027-01/`, kontrola `node scripts/build-5-chybi-2027-01.mjs`, náhled `node scripts/nahled-5-chybi-2027-01.mjs` → `docs/obsah-2027-01/nahled-6-chybi.html`, obrázky `public/obrazky/chybi5/`. Všechny vyzkoušené v appce na 320 px.
- Zapsáno: databáze 921 úloh (v tréninku 866), nápovědy (nově i `p5_rysovani.json`), podtéma `p5_polohy` v dovednosti zaklad, seznam úloh, kronika s `datum: null`.
- Testy 1. 1.: 750 + 582 prošlo, admin 250/250, žádný pád; sestavení v pořádku. Dvě skupiny po 2 workerech, admin až po nich.
- Nasazeno po Karlově „nasaď“, spojeno s doklady o zaplacení a online testem. Všech 26 úloh vyřešeno přímo v ostré verzi.

## Várka pro 5. třídu

- Náhled: `docs/obsah-2027-01/nahled-3-paty.html` (vytváří `node scripts/nahled-5-html-2027-01.mjs`), v appce `/nahled`.
- Úlohy: `scripts/varka-5-2027-01/`, obrázky `public/obrazky/testove5/`.
- Kontrola: `node scripts/build-5-testove-2027-01.mjs`, dávka na /nahled: totéž s `nahled`, zápis do databáze: totéž s `zapis`.
- **Oprava 30. 12. (Karel: „Oprav a pošli náhled“):** po porovnání s oficiálními požadavky 2027 a s celými texty 18 skutečných testů je 33 úloh z 80 změněných: 6 opravených (mimo požadavky 2027), 27 nových (mimo požadavky, bez obdoby v testech nebo moc podobné konkrétní úloze). Seznam s důvody je v `ZMENY` ve skriptu náhledu, v náhledu jsou první.
- Stejný typ jako konkrétní skutečná úloha, ale jiný příběh a čísla (záměrně ponecháno): SLT_01, SLT_14, SLT_16, POT_07, JET_01, JET_09, OBT_06, TET_01, GRT_02, RYT_08.
- Počty: slovní 18, počítání 10, jednotky 10, zlomky 12, obsah 10, tělesa 6, grafy a řady 6, rýsování 8.

### Po schválení (hotovo 30. 12.)

1. `node scripts/build-5-testove-2027-01.mjs zapis` (úlohy i nápovědy).
2. Nápovědy pro p5_slovni, p5_zlomky, p5_obsah, p5_telesa a p5_grafy jsou nové soubory. Doplnit je do `SOUBORY` v `src/lib/napovedy.ts`, jinak se neukážou.
3. `node scripts/build-seznam-uloh.mjs`, zápis do `src/data/kronika-obsahu.json`, vyprázdnit `src/data/nahled-batch.json`.
4. Audity odpovědí, KaTeXu a nápověd, `tsc`, `eslint`, e2e, `npm run build`.

### Co je ověřené

- Várka pro 5. třídu: 134 kontrol v generátoru, změněné počítané úlohy (27) přepočítané druhým způsobem, všech 33 změněných karet v prohlížeči na 320 px světle i tmavě (správná odpověď uznána, u počítaných i špatná odmítnuta, nic nepřetéká). Šest změněných rýsovacích úloh se v kartě opravdu vyrýsovalo nástroji. Nezměněných 47 prošlo stejnou kontrolou karet dřív, u dvou rýsovacích jen zobrazení. Zápis do databáze se zkouší až po schválení.
- 9. třída (zapsaný stav): audity, `tsc`, `eslint`, build. Celá e2e: 1 492 prošlo, 19 selhalo, 7 se nespustilo, 224 přeskočeno. Opakování těch 26 na čerstvém serveru: 25 prošlo, combo (pozdní bublina Hexíka) prošlo až samostatně, 5× z 5.
- Pozor: během běhu celé sady nepouštět druhý Playwright bez vlastního `--output`, smaže první sadě záznamy. E2E nepouštět proti `next start`: v ostrém režimu appka zapisuje návštěvy do databáze.

---

# Starší stav (před schválením 30. 12. večer, jen pro historii)

**Tehdejší stav:** v ostré appce je 30 úloh rovinné geometrie, nové čtení výrazů (`src/lib/vyraz.ts`) a admin. 9. třída má 1398 úloh. Geometrii znovu nezapisovat, převod 18 výrazů na A–E odpadl, úprav odpovědí zbývá 74. Na Karla čeká druhá várka (30 slovních úloh), úpravy 74 úloh, vyřazení 5 úloh, konstrukce mimo test 2027 a pořadí várek. S druhou várkou bude úloh 1428, vyřazení počet sníží.

Větev `obsah-2027-01`, založená z `origin/main` 30. 12. 2026. V databázi úloh ani v ostré appce se nic nezměnilo.

## Co je hotové (čeká na schválení)

1. **30 testových úloh z rovinné geometrie pro 9. třídu**: Pythagorova věta, kruh, obvod a obsah, po deseti. 24 těžkých, 6 středních. 26 má vlastní obrázek. Ke všem je postup a nápověda.
2. **Návrh úprav 101 úloh 9. třídy**, u kterých appka nečte odpověď spolehlivě: 92 upravit, 5 vyřadit z tréninku, 4 nechat. V 5. třídě taková úloha není.
3. **Přehled mezer** a pořadí dalších várek.
4. **Druhá várka: 30 testových slovních úloh pro 9. třídu** (výraz s proměnnou, rovnice, část celku, po deseti). 23 těžkých, 7 středních, 7 obrázků, ke všem postup a nápověda. Žádná odpověď není psaný výraz, várka tedy nezávisí na rozhodnutí o čtení výrazů.

## Kde jsou náhledy

- `docs/obsah-2027-01/nahled.html`: všechno v jednom souboru, funguje i v telefonu.
- `docs/obsah-2027-01/nahled-2-slovni.html`: druhá várka.
- Stránka `/nahled` (spuštěná z této větve): všech 60 nových úloh přesně jako v tréninku.

## Co má rozhodnout Karel

1. Schvaluje 30 nových úloh, nebo chce některé změnit?
2. Schvaluje úpravy 92 úloh? Hlavní volba je u 18 výrazů: dnes appka uzná i špatné znaménko (10x + 5 místo 10x − 5). Návrh je výběr A–E. Druhá cesta je opravit čtení výrazů v appce (`src/lib/normalize.ts`), pak by žák výraz dál psal.
3. Souhlasí s vyřazením 5 úloh? Tři jsou dvojníci, dvě jsou mimo učivo.
4. V tréninku zůstaly konstrukce, které podle faktu o změnách pro rok 2027 nemají v testu být: Thaletova kružnice (KO9_05, KO9_19) a tečna v bodě (KO9_11). Sporné jsou KO9_06 a KO9_10. Vyřadit?
   Návrh: vyřadit čtyři (oba pravoúhlé trojúhelníky, tečnu v bodě a tečny z vnějšího bodu, KO9_10). Obdélník z úhlopříčky (KO9_06) nechat a postup přepsat bez Thaletovy kružnice, stačí, že úhlopříčky jsou stejně dlouhé a půlí se.
5. Platí pořadí dalších várek?
6. Schvaluje druhou várku?
7. Úloha o otci a synovi (ROV_049) má nesmyslný výsledek: syn 3 roky, otec 12 let. Návrh: „Otec je 5× starší než syn, za 9 let bude 3× starší“, vyjde 9 a 45 let. Změnit zadání, postup i nápovědu.

## Zjištění ke čtení výrazů

`normalize` v `src/lib/normalize.ts` bere u „10x − 5“ písmeno x jako jednotku a zbytek zahodí. Uzná proto 10x + 5, ale i samotné 10. Naopak neuzná −5 + 10x. Doporučení: opravit čtení, ve skutečném testu žák výraz píše. Hlavní konverzace má stejnou opravu v plánu, dělat ji jen na jednom místě.

## Jak to po schválení zapsat

1. `node scripts/build-9-rovinna-2027-01.mjs zapis` (úlohy i nápovědy)
   Druhá várka: `node scripts/build-9-slovni-2027-01.mjs zapis`
2. `node scripts/uprav-odpovedi-2027-01.mjs zapis` (úpravy odpovědí)
3. Pět vyřazených úloh dopsat ručně do `src/data/mimo-trenink.ts`: SLO_070, t05_20, t09_16, KOM_058, KOM_060.
4. `node scripts/build-seznam-uloh.mjs`
5. Zápis do `src/data/kronika-obsahu.json` a nový „stav“. Bez vyřazení je 9. třída 1398 úloh, s druhou várkou 1428, s vyřazením se počet sníží.
6. Vyprázdnit `src/data/nahled-batch.json`.
7. Audity, `tsc`, `eslint`, e2e, `npm run build`. Do `main` až po Karlově „nasaď“.

Úpravy se týkají i úloh o pohybu a společné práci, pro které hlavní konverzace chystala nápovědu s plátnem (SLO_009, SLO_012, SLO_033, t08_*). Plátno porovnává uloženou odpověď, proto pořadí změn sladit. Žádná úloha plátno úpravou neztratí.

## Co je ověřené

Úlohy i úpravy byly zkušebně zapsané do databáze, otestované a zase vrácené.

- 63 výsledků nových úloh přepočtených ze souřadnic obrázků, řešení soustav dosazením, výrazy dosazením čísel.
- 1 290 zkoušek čtení odpovědí bez chyby. V prohlížeči (320 px, tmavý režim) všech 122 úloh uznalo správnou odpověď a neuznalo špatnou.
- Audit odpovědí, audit KaTeXu, `tsc` bez chyb. `eslint` bez chyb na skriptech úloh a úprav.
- E2E obsah, nápovědy, dovednosti, třída, rychlost, více odpovědí, mimo trénink, mobil, plátno, obrázky: 468 prošlo, 206 přeskočeno, 6 selhalo. Dvě selhání jsou kronika (přepisuje se až při nasazení). Dvě u plátna způsobil zápis dvou výrazů, ten je opravený. Dvě u rychlosti byly časový limit. Plátno úprav výrazů a rychlost po opravě prošly samostatně, celá sada se znovu nepouštěla.

Druhá várka: 56 nezávislých kontrol výsledků, 250 zkoušek čtení odpovědí a 60 zkoušek karet v prohlížeči (320 px, světlý i tmavý režim) bez chyby. Zápis i s nápovědami vyzkoušený na kopii mimo projekt, audity odpovědí, KaTeXu a nápověd čisté. `tsc`, `eslint` a e2e obsah a více odpovědí prošly (s nezměněnou databází).

## Co se nepustilo

- `npm run build` a zbytek e2e.
- Test se zapsaným vyřazením pěti úloh.
- Test, který příště nepustí úlohu s nejednoznačnou odpovědí. Není napsaný.

## Známá drobnost

Na úzkém displeji se jednotka „cm²“ může zalomit mezi c a m². Chyba je v `src/components/MathText.tsx`, týká se i starších úloh.

## Pořadí dalších várek

1. 9. třída: výraz s proměnnou, slovní úlohy na rovnice a na část celku. (připraveno ke schválení)
2. 5. třída: slovní úlohy (tempo, věk, hmotnost) a pořadí počítání.
3. 9. třída: zlomky a konstrukce.
4. 5. třída: rýsování, hlavně kružnice.

## ZAPSÁNO 2. 1. 2027, ČEKÁ NA „NASAĎ“: nové znění 7 starších úloh 5. třídy

- Karel: dvě číselné osy (P5_POC_59, P5_OSA_05) nechat v původním znění, „je to přesně tak v CERMATu“. Ostatních sedm zapsáno, kronika s `datum: null` (doplnit při nasazení).
- Testy obsahu na spojené verzi: 333 prošlo, 2 různé spadly: text na kartě Úlohy dne (opraveno v `src/data/uloha-dne/5.json`; při změně zadání vždy zkontrolovat) a nápověda s dílky na mobilu při zátěži (samostatně 3/3).

- Dosavadní znění bylo slovy i čísly moc blízko skutečným testům. Id, okruh a obtížnost zůstávají, zadání, čísla, obrázky, postupy a nápovědy jsou nové. Počet úloh se nemění (942 v tréninku).
- Náhled: `docs/obsah-2027-01/nahled-9-zneni.html` (skript `scripts/nahled-5-zneni-2027-01.mjs`), zdroj `scripts/varka-5f-2027-01`, sestavení `scripts/build-5-zneni-2027-01.mjs` (kontrola / `nahled` / `zapis`).
- Ověřeno: výpočty, geometrie, podobnost s testy (zbývají jen běžné geometrické obraty), všech 9 vyřešeno v appce na 320 px ve světlém i tmavém režimu. Stránka `/nahled` bere u existujících id verzi z databáze, pro zkoušku je potřeba dočasné jiné id.
- Náhled ukazuje ještě všech devět, obrázky původních úloh zůstaly v repu.

## NASAZENO 1. 1. 2027 večer: 40 úloh pro 5. třídu (rýsování a další typy)
- Náhled `docs/obsah-2027-01/nahled-8-rysovani.html`, zdroj `scripts/varka-5e-2027-01/`, skripty `build-5-dalsi-2027-01.mjs` (kontrola, `nahled`, `zapis`) a `nahled-5-dalsi-2027-01.mjs`.
- Zapsáno: databáze 997 úloh (v tréninku 942), nápovědy, seznam úloh, kronika. Testy: 778 + 609 prošlo, admin 252/252; combo na mobilu spadlo při zátěži, samostatně 3/3. Kontroly obsahu a sestavení v pořádku.
- Po nasazení všech 40 úloh vyřešeno v ostré verzi (zápisy blokované). Před nasazením sloučeno s nápovědami s plátnem pro slovní úlohy 5. třídy; jejich 107 úloh chybělo ve výjimce testu `e2e/platno-slovni-zlomky.spec.ts`, doplněno.
- Rýsování 10, tělesa 4, obvody 4, grafy 4, vzory 4, slovní úlohy 8, části „o čtvrtinu“ 3, převody a čas 3. Testových 35, středních 5, obrázků 17.
- Ověřeno: 45 nezávislých kontrol, geometrie všech konstrukcí, všech 40 vyřešeno v appce na 320 px (světlý i tmavý režim), konstrukce skutečnými nástroji karty.
- První verze náhledu byla moc blízko skutečným testům (stejná stavba příběhu, značení konstrukcí), přepracováno 35 úloh. PŘED každým náhledem porovnat znění po pěticích slov s texty skutečných testů a přečíst předlohu, ze které typ vychází.
- Stejné porovnání nasazených úloh 5. třídy ukázalo 9 úloh se zněním blízkým testům (2 na číselné ose, 2 písmena z krychliček, 2 rýsování, součin 240, graf oddílů na táboře, osa s 8 dílky): P5_POC_41, P5_POC_59, P5_POC_60, P5_RYS_19, P5_RYS_26, P5_GRA_26, P5_TEL_21, P5_TEL_22, P5_OSA_05. Přeformulovat po Karlově souhlasu. Porovnání hledá jen shodná slova, podobný příběh jinými slovy nenajde.
