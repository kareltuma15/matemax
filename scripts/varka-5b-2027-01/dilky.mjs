// Slovní úlohy na dílky pro 5. třídu: krát víc, o polovinu víc, o třetinu míň, dohromady a rozdíl. Od lehkých po testové.
import { okruh, na, je, jen, T, ROZ } from "../varka-5-2027-01/spolecne.mjs";
const S = okruh("p5_slovni"), D = "p5_dilky";
/** Obrázek dílků pro náhled: řádky [jméno, počet dílků, kousek navíc?] a co je známé. */
export const pasy = {};
const pas = (id, znam, ...r) => { pasy[id] = { znam, r }; };

{ const id = "P5_DIL_01"; jen(S, id, 40, (v) => v + 3 * v === 24, [6]); pas(id, "4 dílky = 24 míčů", ["volejbalové", 1], ["fotbalové", 3]);
  S.jedna(id, 1, D, "Na hřišti je 24 míčů, jen fotbalové a volejbalové. Fotbalových je třikrát víc než volejbalových. Kolik je volejbalových míčů?", 6,
    ["Volejbalové míče nakresli jako 1 dílek. Fotbalových je třikrát víc, to jsou 3 dílky.", "Dohromady jsou to 1 + 3 = 4 dílky a to je 24 míčů.", "Jeden dílek je 24 : 4 = 6. Volejbalových míčů je 6. Zkouška: 3 · 6 = 18 a 18 + 6 = 24."]);
  na(id, "Volejbalových je méně, budou jeden dílek. Kolik dílků budou fotbalové?", ["24 míčů", "třikrát víc"], "Vlašských ořechů je čtyřikrát víc než lískových. Kolik dílků je to dohromady?", "5", ["4", "3"], "Lískové 1 dílek, vlašské 4 dílky, dohromady 5.", "Nezapomeň přičíst dílek za lískové ořechy."); }

{ const id = "P5_DIL_02"; jen(S, id, 40, (c) => 4 * c - c === 15, [5]); pas(id, "3 dílky navíc = 15 metrů", ["červená", 1], ["modrá", 4]);
  S.jedna(id, 1, D, "Modrá stuha je čtyřikrát delší než červená. Je delší o 15 metrů. Kolik metrů měří červená stuha?", 5,
    ["Červenou stuhu nakresli jako 1 dílek, modrou jako 4 dílky.", "Modrá má navíc 4 − 1 = 3 dílky a to je 15 metrů.", "Jeden dílek je 15 : 3 = 5. Červená stuha měří 5 metrů. Zkouška: modrá měří 4 · 5 = 20 a 20 − 5 = 15."]);
  na(id, "Nakresli obě stuhy pod sebe. Kolik dílků má modrá navíc?", ["čtyřikrát delší", "o 15 metrů"], "Strom je pětkrát vyšší než keř. O kolik dílků je vyšší?", "o 4 dílky", ["o 5 dílků", "o 6 dílků"], "Strom má 5 dílků, keř 1 a 5 − 1 = 4.", "Odečti dílek, který mají oba stejný."); }

{ const id = "P5_DIL_03"; je(S, id, "oba", 12 + 12 / 3, 16); pas(id, "3 dílky = 12 litrů", ["malý", 1], ["velký", 3]);
  S.jedna(id, 1, D, "Do velkého kbelíku se vejde 12 litrů vody. To je třikrát víc než do malého. Kolik litrů se vejde do obou kbelíků dohromady?", 16,
    ["Malý kbelík nakresli jako 1 dílek, velký jako 3 dílky. Těch 12 litrů patří jen k velkému.", "Jeden dílek je 12 : 3 = 4 litry. Tolik se vejde do malého kbelíku.", "Do obou se vejde 12 + 4 = 16 litrů."]);
  na(id, "Do kterého kbelíku se vejde 12 litrů? Který bude jeden dílek?", ["velkého kbelíku", "třikrát víc"], "Táta váží 80 kg, to je dvakrát víc než Ela. Kolik váží Ela?", "40 kg", ["160 kg", "78 kg"], "Táta jsou 2 dílky, 80 : 2 = 40.", "Ela je lehčí, bude jeden dílek."); }

{ const id = "P5_DIL_04"; jen(S, id, 40, (a) => a + a + 2 * a === 40, [10]); pas(id, "4 dílky = 40 kaštanů", ["Adam", 1], ["Bára", 1], ["Cyril", 2]);
  S.jedna(id, 1, D, "Adam, Bára a Cyril nasbírali dohromady 40 kaštanů. Adam a Bára jich mají stejně, Cyril má dvakrát víc než Adam. Kolik kaštanů má Cyril?", 20,
    ["Adam je 1 dílek, Bára také 1 dílek a Cyril 2 dílky.", "Dohromady jsou to 1 + 1 + 2 = 4 dílky a to je 40 kaštanů. Jeden dílek je 40 : 4 = 10.", "Cyril má 2 dílky, tedy 2 · 10 = 20 kaštanů. Zkouška: 10 + 10 + 20 = 40."]);
  na(id, "Každé dítě nakresli do jednoho řádku. Kdo má nejméně, je jeden dílek.", ["dohromady 40 kaštanů", "dvakrát víc"], "Petr a Iva mají stejně, Olda třikrát víc než Petr. Kolik dílků je to dohromady?", "5", ["4", "3"], "1 + 1 + 3 = 5.", "Petr i Iva mají každý svůj dílek."); }

{ const id = "P5_DIL_05"; jen(S, id, 40, (k) => k + 2 * k === 27, [9]); pas(id, "3 dílky = 27 metrů", ["kratší kus", 1], ["delší kus", 2]);
  S.jedna(id, 1, D, "Provaz dlouhý 27 metrů rozřízneme na dva kusy. Jeden kus je dvakrát delší než druhý. Kolik metrů měří delší kus?", 18,
    ["Kratší kus nakresli jako 1 dílek, delší jako 2 dílky.", "Celý provaz jsou 1 + 2 = 3 dílky. Jeden dílek je 27 : 3 = 9 metrů.", "Úloha se ptá na delší kus, ten má 2 dílky: 2 · 9 = 18 metrů. Zkouška: 9 + 18 = 27."]);
  na(id, "Na kolik stejných dílků se provaz rozdělí? Pak se podívej, na který kus se úloha ptá.", ["27 metrů", "dvakrát delší"], "Tyč měří 20 cm. Jeden kus je třikrát delší než druhý. Kolik měří kratší?", "5 cm", ["15 cm", "10 cm"], "Celá tyč jsou 4 dílky, 20 : 4 = 5.", "Dílky jsou 1 a 3, dohromady 4."); }

{ const id = "P5_DIL_06"; jen(S, id, 45, (o, n) => n === o + o / 2 && o + n === 45, [18, 27]); pas(id, "5 dílků = 45 známek", ["Ota", 2], ["Nela", 3]);
  S.jedna(id, 2, D, "Nela má o polovinu víc známek než Ota. Dohromady mají 45 známek. Kolik známek má Nela?", 27,
    ["Polovina se bere z Otových známek. Otu proto nakresli jako 2 dílky, aby šla polovina vyznačit.", "Nela má o jeden dílek víc, tedy 3 dílky. Dohromady je to 2 + 3 = 5 dílků.", "Jeden dílek je 45 : 5 = 9. Nela má 3 · 9 = 27 známek. Zkouška: Ota má 2 · 9 = 18 a 18 + 27 = 45."]);
  na(id, "Z čeho se bere ta polovina? Toho nakresli jako dva dílky.", ["o polovinu víc"], "Pes váží 10 kg. Druhý pes váží o polovinu víc. Kolik váží?", "15 kg", ["20 kg", "5 kg"], "Polovina z 10 je 5 a 10 + 5 = 15.", "O polovinu víc není dvakrát víc."); }

{ const id = "P5_DIL_07"; jen(S, id, 75, (a, b) => b === a - a / 3 && a + b === 75, [45, 30]); pas(id, "5 dílků = 75 lidí", ["první", 3], ["druhý", 2]);
  S.jedna(id, 2, D, "Ve druhém autobuse jede o třetinu míň lidí než v prvním. V obou autobusech jede dohromady 75 lidí. Kolik lidí jede ve druhém autobuse?", 30,
    ["Třetina se bere z prvního autobusu. Nakresli ho jako 3 dílky.", "Ve druhém je o jeden dílek míň, tedy 2 dílky. Dohromady je to 3 + 2 = 5 dílků.", "Jeden dílek je 75 : 5 = 15. Ve druhém autobuse jede 2 · 15 = 30 lidí. Zkouška: v prvním 3 · 15 = 45 a 45 + 30 = 75."]);
  na(id, "Který autobus rozdělíš na třetiny? S ním se ten druhý porovnává.", ["o třetinu míň", "než v prvním"], "Kniha stála 90 korun a zlevnila o třetinu. Kolik stojí teď?", "60 korun", ["30 korun", "87 korun"], "Třetina je 30 a 90 − 30 = 60.", "Třicet korun je sleva, ne nová cena."); }

{ const id = "P5_DIL_08"; jen(S, id, 400, (p) => p / 4 === 60, [240]); je(S, id, "sobota", 240 + 60, 300); pas(id, "1 dílek navíc = 60 lidí", ["pátek", 4], ["sobota", 5]);
  S.jedna(id, 2, D, "V sobotu přišlo do zoo o čtvrtinu víc lidí než v pátek. Bylo to o 60 lidí víc. Kolik lidí přišlo v sobotu?", 300,
    ["Čtvrtina se bere z pátku. Pátek nakresli jako 4 dílky, sobotu jako 5 dílků.", "Sobota má navíc jeden dílek a to je 60 lidí.", "V sobotu přišlo 5 · 60 = 300 lidí. Zkouška: v pátek 4 · 60 = 240 a 240 + 60 = 300."]);
  na(id, "Kolika dílkům odpovídá těch 60 lidí?", ["o čtvrtinu víc", "o 60 lidí víc"], "Vlak zpomalil a jel o pětinu déle, to bylo o 10 minut. Jak dlouho měl jet původně?", "50 minut", ["60 minut", "10 minut"], "Pětina je 10 minut, celek 5 · 10 = 50.", "Deset minut je jen jedna pětina."); }

{ const id = "P5_DIL_09"; jen(S, id, 40, (h) => h + 2 * h + 3 === 39, [12]); pas(id, "3 dílky a 3 = 39 pastelek", ["Hugo", 1], ["Tereza", 2, "3"]);
  S.jedna(id, 2, D, "Tereza má dvakrát víc pastelek než Hugo a k tomu ještě 3. Dohromady mají 39 pastelek. Kolik pastelek má Hugo?", 12,
    ["Hugo je 1 dílek. Tereza jsou 2 dílky a k nim malý kousek, 3 pastelky.", "Kousek navíc odlož stranou: 39 − 3 = 36. Zbyly 3 stejné dílky.", "Jeden dílek je 36 : 3 = 12. Hugo má 12 pastelek. Zkouška: Tereza má 2 · 12 + 3 = 27 a 12 + 27 = 39."]);
  na(id, "Které pastelky do stejných dílků nepatří? Ty nejdřív odečti.", ["dvakrát víc", "k tomu ještě 3"], "Tři stejné sáčky a 2 bonbony navíc je dohromady 17 bonbonů. Kolik je v sáčku?", "5", ["15", "6"], "17 − 2 = 15 a 15 : 3 = 5.", "Nejdřív odečti 2 bonbony navíc."); }

{ const id = "P5_DIL_10"; jen(S, id, 36, (d, l) => d + l === 36 && l + 4 === 3 * d, [10, 26]); pas(id, "4 dílky = 36 + 4 = 40", ["Dan", 1], ["Lukáš a 4 navíc", 3]);
  S.jedna(id, 2, D, "Dan a Lukáš mají dohromady 36 kuliček. Kdyby měl Lukáš o 4 kuličky víc, měl by jich přesně třikrát víc než Dan. Kolik kuliček má Dan?", 10,
    ["Představ si, že Lukáš ty 4 kuličky dostal. Oba by pak měli 36 + 4 = 40 kuliček.", "Teď má Dan 1 dílek a Lukáš 3 dílky, dohromady 1 + 3 = 4 dílky.", "Jeden dílek je 40 : 4 = 10. Dan má 10 kuliček. Zkouška: Lukáš má 36 − 10 = 26 a 26 + 4 = 30, to je třikrát 10."]);
  na(id, "Přidej Lukášovi 4 kuličky. Kolik jich pak mají oba dohromady?", ["dohromady 36 kuliček", "o 4 kuličky víc"], "Ve dvou krabicích je 18 tužek. Do druhé přidáme 2. Kolik jich je dohromady?", "20", ["16", "22"], "18 + 2 = 20.", "Přidané tužky zvětší i součet."); }

{ const id = "P5_DIL_11"; jen(S, id, 40, (d) => 3 * d - 8 === d + 8, [8]); pas(id, "1 dílek = 8 knih", ["první krabice", 3], ["druhá krabice", 1]);
  S.jedna(id, 2, D, "V první krabici je třikrát víc knih než ve druhé. Když z první přendáme 8 knih do druhé, bude v obou stejně. Kolik knih je v první krabici?", 24,
    ["Druhá krabice je 1 dílek, první 3 dílky. Dohromady 4 dílky.", "Aby bylo v obou stejně, musí mít každá 2 dílky. Z první se tedy přendal jeden dílek a to je 8 knih.", "V první krabici jsou 3 · 8 = 24 knihy. Zkouška: 24 − 8 = 16 a ve druhé 8 + 8 = 16."]);
  na(id, "Nakresli 3 dílky a 1 dílek. Kolik dílků přesuneš, aby byly řádky stejné?", ["třikrát víc", "8 knih"], "Iva má 5 dílků, Jan 1 dílek. Kolik dílků dá Iva Janovi, aby měli stejně?", "2", ["4", "3"], "Pak budou mít oba 3 dílky.", "Když dá 4, bude mít Jan víc než Iva."); }

{ const id = "P5_DIL_12"; jen(S, id, 84, (a) => a + 2 * a + 4 * a === 84, [12]); pas(id, "7 dílků = 84 cm", ["první", 1], ["druhý", 2], ["třetí", 4]);
  S.jedna(id, 2, D, "Prut jsme rozřízli na tři kusy. Druhý kus je dvakrát delší než první a třetí je dvakrát delší než druhý. Celý prut měřil 84 cm. Kolik centimetrů měří nejdelší kus?", 48,
    ["První kus je 1 dílek, druhý 2 dílky. Třetí je dvakrát delší než druhý, to jsou 4 dílky.", "Celý prut je 1 + 2 + 4 = 7 dílků. Jeden dílek je 84 : 7 = 12 cm.", "Nejdelší je třetí kus: 4 · 12 = 48 cm. Zkouška: 12 + 24 + 48 = 84."]);
  na(id, "Třetí kus porovnej s druhým, ne s prvním.", ["Druhý kus", "dvakrát delší než druhý"], "Ema má 1 dílek, Filip třikrát víc a Gita dvakrát víc než Filip. Kolik dílků má Gita?", "6", ["2", "5"], "Filip má 3 dílky a 2 · 3 = 6.", "Gitu porovnáváš s Filipem."); }

{ const id = "P5_DIL_13"; jen(S, id, 112, (v) => v + 3 * v + v + 12 === 112, [20]); pas(id, "5 dílků a 12 = 112 zákusků", ["větrníky", 1], ["laskonky", 1, "12"], ["věnečky", 3]);
  S.pu(id, 3, D, "Cukrárna prodala dohromady 112 zákusků. Věnečků bylo třikrát víc než větrníků a laskonek o 12 víc než větrníků. Jiné zákusky neměla.", [["Kolik prodala větrníků?", 20, "větrníků"], ["Kolik prodala laskonek?", 32, "laskonek"], ["O kolik víc prodala věnečků než laskonek?", 28]],
    ["Větrníky jsou 1 dílek, věnečky 3 dílky, laskonky 1 dílek a k tomu 12. Bez těch 12 zbude 112 − 12 = 100 zákusků na 5 stejných dílků. Jeden dílek je 100 : 5 = 20, větrníků bylo 20.", "Laskonek bylo 20 + 12 = 32.", "Věnečků bylo 3 · 20 = 60, to je o 60 − 32 = 28 víc než laskonek."], T);
  na(id, "Všechno se porovnává s větrníky, ty budou jeden dílek. Co do stejných dílků nepatří?", ["třikrát víc", "o 12 víc"], "Dvě stejné krabice a 5 kostek navíc je 25 kostek. Kolik je v krabici?", "10", ["15", "20"], "25 − 5 = 20 a 20 : 2 = 10.", "Nejdřív odečti kostky navíc."); }

{ const id = "P5_DIL_14", R = 24, V = 36, M = 24; jen(S, id, 84, (r, v) => v === r + r / 2 && r + v + (v - v / 3) === 84, [R, V]); je(S, id, "Medvědi", V - V / 3, M); pas(id, "7 dílků = 84 dětí", ["Rysi", 2], ["Vlci", 3], ["Medvědi", 2]);
  S.tv(id, 3, D, `Ve sportovním klubu jsou tři družstva a v nich dohromady 84 dětí. Vlků je o polovinu víc než Rysů. Medvědů je o třetinu míň než Vlků. ${ROZ}`, [["Rysů je stejně jako Medvědů.", R === M], ["Vlků je o 18 víc než Rysů.", V - R === 18], ["Rysů a Medvědů je dohromady o 12 víc než Vlků.", R + M - V === 12]],
    ["Rysi jsou 2 dílky, Vlci o polovinu víc, tedy 3 dílky. Medvědi mají o třetinu z Vlků míň, to jsou 2 dílky. První tvrzení platí.", "Dohromady je to 2 + 3 + 2 = 7 dílků a jeden je 84 : 7 = 12 dětí. Vlci mají o jeden dílek víc než Rysi, to je 12, ne 18. Druhé tvrzení neplatí.", "Rysi a Medvědi jsou dohromady 4 dílky, Vlci 3. Rozdíl je jeden dílek, 12 dětí. Třetí tvrzení platí."], T);
  na(id, "Polovina se bere z Rysů, třetina z Vlků. Kolik dílků bude mít každé družstvo?", ["o polovinu víc", "o třetinu míň"], "Kočka má 2 dílky, pes o polovinu víc. Kolik dílků má pes?", "3", ["4", "1"], "Polovina ze 2 dílků je 1 dílek a 2 + 1 = 3.", "Čtyři dílky by bylo dvakrát víc."); }

{ const id = "P5_DIL_15"; jen(S, id, 200, (k) => 5 * k - 60 === k + 60, [30]); je(S, id, "třetina", (150 + 30) / 3, 60); je(S, id, "dá", 150 - 60, 90); pas(id, "2 dílky = 60 korun", ["Karla", 1], ["Šimon", 5]);
  S.pu(id, 3, D, "Šimon má pětkrát víc korun než Karla. Kdyby jí dal 60 korun, měli by oba stejně.", [["O kolik korun má Šimon víc než Karla?", 120, "korun"], ["Kolik korun má Karla?", 30, "korun"], ["Kolik korun by musel Šimon Karle dát, aby měla ona dvakrát víc než on?", 90, "korun"]],
    ["Když dá Šimon 60 korun, jemu ubude 60 a Karle 60 přibude. Rozdíl mezi nimi je tedy 2 · 60 = 120 korun.", "Karla je 1 dílek, Šimon 5 dílků. Rozdíl 4 dílky je 120 korun, jeden dílek je 120 : 4 = 30. Karla má 30 korun.", "Šimon má 5 · 30 = 150, dohromady mají 150 + 30 = 180 korun. Aby měla Karla dvakrát víc, rozdělí se to na 3 dílky po 180 : 3 = 60. Šimonovi zůstane 60, dá jí 150 − 60 = 90 korun."], T);
  na(id, "Když jeden dá a druhý dostane, o kolik se změní rozdíl mezi nimi?", ["pětkrát víc", "60 korun"], "Ota dal Janě 5 kuliček a mají stejně. O kolik jich měl Ota původně víc?", "o 10", ["o 5", "o 15"], "Otovi 5 ubylo a Janě 5 přibylo, 5 + 5 = 10.", "Kuličky Otovi ubyly a Janě přibyly."); }

{ const id = "P5_DIL_16"; jen(S, id, 400, (n) => Math.abs((n / 3) * 1.5 + 90 - n) < 1e-9, [180]); je(S, id, "Břeťa", 60 + 30, 90); pas(id, "3 dílky = 90 stran", ["Adéla", 2], ["Břeťa", 3], ["celá kniha", 6]);
  S.ae(id, 3, D, "Tři kamarádi čtou stejnou knihu. Adéla přečetla třetinu knihy a Břeťa o polovinu víc stran než Adéla. Cyril přečetl o 90 stran víc než Břeťa a tím knihu dočetl. Kolik stran má celá kniha?", "180 stran", ["120 stran", "150 stran", "270 stran", "360 stran"],
    ["Celou knihu nakresli jako 6 dílků. Třetina jsou 2 dílky, ty přečetla Adéla.", "Břeťa přečetl o polovinu víc, tedy 3 dílky. Do konce knihy mu chybí 6 − 3 = 3 dílky.", "Cyril dočetl knihu a má o 90 stran víc než Břeťa. Ty 3 dílky jsou tedy 90 stran, jeden dílek je 90 : 3 = 30 a celá kniha 6 · 30 = 180 stran."], T);
  na(id, "Cyril knihu dočetl. Kolik dílků knihy je těch 90 stran, které má navíc?", ["třetinu knihy", "o polovinu víc"], "Pásek má 6 dílků. Kolik dílků je třetina pásku?", "2", ["3", "4"], "6 : 3 = 2.", "Tři dílky by byla polovina."); }

{ const id = "P5_DIL_17"; jen(S, id, 40, (z) => 3 * (2 * z) - z === 10, [2]); pas(id, "5 dílků navíc = 10 kg", ["králík", 1], ["kočka", 2], ["pes", 6]);
  S.pu(id, 3, D, "Kočka váží dvakrát víc než králík. Pes váží třikrát víc než kočka. Pes je o 10 kg těžší než králík.", [["Kolik kilogramů váží králík?", 2, "kg"], ["Kolik kilogramů váží pes?", 12, "kg"], ["Kolik kilogramů váží všechna tři zvířata dohromady?", 18, "kg"]],
    ["Králík je 1 dílek, kočka 2 dílky a pes třikrát víc než kočka, to je 6 dílků. Pes má proti králíkovi navíc 6 − 1 = 5 dílků a to je 10 kg. Jeden dílek je 10 : 5 = 2 kg.", "Pes váží 6 · 2 = 12 kg.", "Kočka váží 2 · 2 = 4 kg. Dohromady je to 2 + 4 + 12 = 18 kg."], T);
  na(id, "Kdo je nejlehčí, je jeden dílek. Psa porovnej s kočkou.", ["dvakrát víc než králík", "třikrát víc než kočka"], "Myš má 1 dílek, krysa 3 dílky a morče dvakrát víc než krysa. Kolik dílků má morče?", "6", ["5", "2"], "2 · 3 = 6.", "Morče porovnáváš s krysou, ne s myší."); }

{ const id = "P5_DIL_18"; jen(S, id, 100, (o, k, z) => k === o - o / 4 && z === o / 2 && k - z === 5, [20, 15, 10]); je(S, id, "přibude", 20 + 20 / 4 - 15, 10); pas(id, "1 dílek = 5 zvířat", ["ovce", 4], ["krávy", 3], ["kozy", 2]);
  S.pu(id, 3, D, "Na louce se pasou ovce, krávy a kozy. Krav je o čtvrtinu míň než ovcí. Koz je polovina z počtu ovcí. Krav je o 5 víc než koz.", [["Kolik je na louce ovcí?", 20, "ovcí"], ["Kolik zvířat se pase dohromady?", 45, "zvířat"], ["Kolik krav by muselo přibýt, aby jich bylo o čtvrtinu víc než ovcí?", 10, "krav"]],
    ["Ovce nakresli jako 4 dílky. Krav je o čtvrtinu míň, tedy 3 dílky, a koz polovina, tedy 2 dílky. Krav je o jeden dílek víc než koz a to je 5. Ovcí je 4 · 5 = 20.", "Krav je 3 · 5 = 15 a koz 2 · 5 = 10. Dohromady 20 + 15 + 10 = 45 zvířat.", "O čtvrtinu víc než ovcí je 5 dílků, 5 · 5 = 25 krav. Teď jich je 15, musí přibýt 25 − 15 = 10."], T);
  na(id, "Čtvrtina i polovina se berou z ovcí. Na kolik dílků je nakreslíš?", ["o čtvrtinu míň", "polovina z počtu ovcí"], "Ovce jsou 4 dílky. Kolik dílků je o čtvrtinu víc?", "5", ["8", "6"], "Čtvrtina ze 4 dílků je 1 dílek a 4 + 1 = 5.", "Přidej jen jednu čtvrtinu, ne čtyři."); }

{ const id = "P5_DIL_19"; jen(S, id, 300, (d) => 2 * (2 * d) + 3 * d === 560, [80]); jen(S, id, 20, (p) => p * (80 + 160) === 720, [3]); pas(id, "7 dílků = 560 korun", ["3 děti", 3], ["2 dospělí", 4]);
  S.pu(id, 3, D, "Vstupenka pro dospělého stojí dvakrát víc než pro dítě. Rodina koupila 2 vstupenky pro dospělé a 3 pro děti a zaplatila 560 korun.", [["Kolik korun stojí vstupenka pro dítě?", 80, "korun"], ["Kolik korun stojí vstupenka pro dospělého?", 160, "korun"], ["Ve skupině je stejně dospělých jako dětí. Za vstupenky zaplatili 720 korun. Kolik lidí je ve skupině?", 6, "lidí"]],
    ["Dětská vstupenka je 1 dílek, dospělá 2 dílky. Rodina zaplatila 2 · 2 + 3 = 7 dílků. Jeden dílek je 560 : 7 = 80 korun.", "Dospělý zaplatí 2 · 80 = 160 korun.", "Jeden dospělý a jedno dítě zaplatí 160 + 80 = 240 korun. Tři takové dvojice zaplatí 3 · 240 = 720 korun. Ve skupině je 3 · 2 = 6 lidí."], T);
  na(id, "Vstupenku pro dospělého si vyměň za dvě dětské. Kolik dětských by to bylo celkem?", ["dvakrát víc", "560 korun"], "Velký džus stojí jako 2 malé. Kolik malých džusů stojí stejně jako 3 velké?", "6", ["5", "3"], "3 · 2 = 6.", "Každý velký vyměň za dva malé."); }

{ const id = "P5_DIL_20"; jen(S, id, 200, (d) => d >= 40 && d - 10 === 3 * (d - 40), [55]); je(S, id, "zbytek", 55 - 40, 15); je(S, id, "jinak", 55 - 2 * 15, 25); pas(id, "2 dílky navíc = 40 − 10 = 30 cm", ["zbytek druhého", 1], ["zbytek prvního", 3]);
  S.pu(id, 3, D, "Dva pásky papíru jsou stejně dlouhé. Z prvního odstřihneme 10 cm a z druhého 40 cm. Zbytek prvního pásku je potom třikrát delší než zbytek druhého.", [["Kolik centimetrů měří zbytek druhého pásku?", 15, "cm"], ["Kolik centimetrů měřil každý pásek na začátku?", 55, "cm"], ["Kolik centimetrů bychom museli odstřihnout z prvního pásku, aby byl jeho zbytek jen dvakrát delší než zbytek druhého?", 25, "cm"]],
    ["Pásky byly stejné, zbytky se tedy liší o 40 − 10 = 30 cm. Zbytek druhého je 1 dílek, zbytek prvního 3 dílky, rozdíl jsou 2 dílky. Jeden dílek je 30 : 2 = 15 cm.", "Druhý pásek měřil 15 + 40 = 55 cm. Zkouška u prvního: 3 · 15 + 10 = 55.", "Dvakrát delší zbytek měří 2 · 15 = 30 cm. Odstřihnout musíme 55 − 30 = 25 cm."], T);
  na(id, "O kolik centimetrů se liší zbytky, když byly pásky na začátku stejné?", ["stejně dlouhé", "třikrát delší"], "Dvě stejné svíčky. Z jedné ubylo 3 cm, z druhé 8 cm. O kolik se teď liší?", "o 5 cm", ["o 11 cm", "o 8 cm"], "8 − 3 = 5.", "Na začátku byly stejné, liší se jen tím, kolik ubylo."); }
