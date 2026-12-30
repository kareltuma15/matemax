# Předání: obsah, leden 2027

**Změna 30. 12. večer (podle zprávy hlavní konverzace):** hlavní konverzace nasazuje admin, opravuje čtení výrazů a zapisuje i nasazuje 30 úloh rovinné geometrie. Tady se proto geometrie nezapisuje, `normalize.ts` nemění a převod 18 výrazů na A–E je ze skriptu úprav odebraný. Úprav zbývá 74. Do `main` nic, dokud hlavní konverzace neohlásí hotovo, pak stáhnout nový `main`. Druhou várku a zbylé úpravy Karel zatím nepotvrdil.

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
