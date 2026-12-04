# MateMax: jak appka nakládá s osobními údaji (podklad k zásadám)

Stav k 4. 12. 2026, sepsal Claude Code podle kódu appky. U každého bodu je napsané, jestli už běží, nebo se teprve nasadí. Celá dávka se má nasadit do pátku 11. 12. 2026. Teprve potom Karel zveřejní zásady.

## 1. Věk a souhlasy
- Appka se na věk neptá. Všechny žáky bere jako **mladší 15 let**. *(běží od 4. 12.)*
- **Tipy a novinky e-mailem** (marketing) může žákovi zapnout jen **rodič**. Udělá to zaškrtnutím při potvrzení týdenního reportu. Souhlas se ukládá jako souhlas rodiče s verzí textu. Souhlasy, které žáci dali dřív sami, appka nepoužívá. *(běží od 4. 12.)*
- Appka teď žádné hromadné tipy ani novinky nerozesílá. Souhlas se jen eviduje.
- Souhlas s podmínkami se ukládá při registraci, také s verzí textu.

## 2. E-maily a upozornění (součást služby)
- **Připomínky tréninku** chodí všem žákům a jsou součástí služby. Jde o uvítání, „Ještě jsi nezačal(a)“, „Plán“, „Stýská se mi“ a „Hexík usnul“. Texty jsme zkontrolovali: není v nich nabídka Premium ani jiný prodej.
- **Upozornění v telefonu nebo prohlížeči (push)** jsou součástí služby. Žák si je zapne sám na konkrétním zařízení.
- **Profil → „E-maily a upozornění“** má tři přepínače: Tipy a novinky, Připomínky tréninku a Upozornění na tomto zařízení. *(nasadí se do 11. 12.)*
  - Vypnutím upozornění se **smaže adresa tohoto zařízení z databáze**. Ostatní zařízení žáka zůstanou.
- **Týdenní report rodičům**: rodič si vybere týdně, měsíčně nebo neposílat. *(běží)*

## 3. Jak dlouho údaje držíme
Úklid běží jednou měsíčně. *(nasadí se do 11. 12.)*

| Údaje | Co se s nimi stane |
|---|---|
| Události v appce (měření používání) | smažou se po **12 měsících** |
| Spárování návštěv zařízení s účtem | smaže se po **12 měsících** |
| Odpovědi na úlohy | po **12 měsících** se **odpojí od účtu**, zůstanou jen anonymně pro statistiku úloh |
| Souhrn pokroku na účtu (opakování, Sbírka, plán) | zůstává, dokud existuje účet |
| Záznamy chyb appky | smažou se po **90 dnech** |
| Účet, kde se 3 roky nikdo nepřihlásil | **30 dní předem** přijde e-mail, pak se účet smaže celý stejně jako smazání v adminu. Stačí se přihlásit a nic se nesmaže. *(běží od 4. 12.)* |

- Poslední aktivitu účtu (kvůli pravidlu 3 let) appka zapisuje od 4. 12. 2026. Spárování návštěv s účtem běží od 1. 12. 2026.
- Úklid zatím nebude mít co mazat. Nejstarší měření používání je z května 2026, odpovědi a záznamy chyb jsou z konce listopadu 2026.

## 4. Online test nanečisto (papír a fotky archu)
- Žák nahraje fotky vyplněného záznamového archu. MateMax je pošle do appky **Vyhodnocení testů** (vysledky.matematika-snadno.cz) jako odkazy platné 72 hodin. Pošle také oslovení dítěte, e-mail rodiče a čas souhlasu.
- **72 hodin po úspěšném odeslání MateMax fotky smaže** ze svého úložiště. *(nasadí se do 11. 12.)*
  - Dokud se odeslání nepovede, fotky zůstávají, aby šlo odeslání zopakovat.
  - Po smazání zůstane jen záznam, že arch byl odevzdaný, a počet stran.
- MateMax test neboduje, hodnocení dělá Vyhodnocení testů.

## 5. Smazání účtu
- Žák si může účet smazat sám v Profilu. Musí napsat SMAZAT. *(běží)*
- Smaže se účet a data ve všech tabulkách. Předplatné se předtím zruší ve Stripe.

## 6. Loops (bývalý nástroj na e-maily)
- Appka do Loops od 4. 12. 2026 **neposílá žádné kontakty ani události**. E-maily posílá sama přes Resend.
- Stávající kontakty v Loops smaže Karel ručně.
- Do té doby appka při smazání účtu požádá Loops i o smazání kontaktu.

## 7. Služby, přes které údaje jdou
- **Supabase**: databáze a přihlášení, server v EU.
- **Vercel**: běh appky (funkce ve Frankfurtu) a měření návštěvnosti Vercel Web Analytics.
- **Resend**: odesílání e-mailů.
- **Stripe**: platby.
- **Vyhodnocení testů**: vlastní appka Matematiky Snadno, jen u online testu.
- **Přihlášení přes Google**: když ho žák zvolí.

## Na co si dát pozor v textu zásad
- Nepsat, že se appka ptá na věk. Neptá.
- Push a připomínky tréninku nepopisovat jako marketing. Jsou součástí služby a dají se vypnout.
- U fotek archu psát „72 hodin po odeslání do Vyhodnocení testů“, ne „hned“.
