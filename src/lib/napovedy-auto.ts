/**
 * Automatický 1. stupeň nápovědy („kam se dívat“) pro úlohy bez ručního zápisu (Karel 2. 12. 2026: u lichoběžníku
 * nápověda radila Pythagorovu větu, protože se brala první obecná rada k tématu).
 *
 * Věta se skládá jen z toho, co v úloze opravdu je:
 *  1. pojem ze zadání (obsah lichoběžníku, vedlejší úhly, sleva v procentech…) → připomenutí vzorce nebo postupu,
 *  2. údaje ze zadání (čísla s jednotkou) → „V zadání máš: …“ a v zadání se rozsvítí.
 * Když se žádný pojem nepozná, zůstane jen obecné „co znáš a co hledáš“ s údaji. Radu, která s úlohou nesouvisí,
 * tak nápověda nikdy nedá. Výsledek úlohy v textu být nemůže (jen vzorce a údaje ze zadání).
 * Pravidla se kontrolují skriptem scripts/audit-napovedy-auto.mjs (pokrytí po tématech a ukázky).
 */

interface Pravidlo { klic: string; test: (t: string) => boolean; text: string; svit?: RegExp; /** Jen pro 9. třídu (páťáci tyto pojmy nemají). */ jen9?: boolean }

const W = "a-zá-žA-ZÁ-Ž0-9";
/** Celé slovo nebo začátek slova (české znaky, \b s nimi nefunguje). */
const s = (koren: string) => new RegExp(`(^|[^${W}])${koren}`, "i");
const ma = (t: string, ...korene: string[]) => korene.every((k) => s(k).test(t));
const nema = (t: string, ...korene: string[]) => korene.every((k) => !s(k).test(t));
const kruhovyGraf = (t: string) => /kruhov[a-zá-žA-ZÁ-Ž]*\s+(diagram|graf)|koláčov/i.test(t);
/** Kolo (jízdní kolo, kolo vozu), ne „kolik“ ani „kolem“. */
const kolo = (t: string) => new RegExp(`(^|[^${W}])kol(o|a|u|em|ech)([^${W}]|$)`, "i").test(t);
/** Text uvnitř vzorců $…$ (pro pravidla o počítání). */
const vzorec = (t: string) => (t.match(/\$[^$]*\$/g) ?? []).join(" ") || (/[\\^{}]/.test(t) ? t : "");

const PRAVIDLA: Pravidlo[] = [
  // ── rovinné obrazce ──
  { klic: "lichobeznik-obsah", test: (t) => ma(t, "lichoběžník", "obsah"), text: "Obsah lichoběžníku: S = (a + c) · v : 2, kde a a c jsou základny a v výška. Máš obě základny i výšku, nebo něco z toho musíš nejdřív dopočítat?", svit: /lichoběžník[a-zá-žA-ZÁ-Ž]*|obsah[a-zá-žA-ZÁ-Ž]*|výšk[a-zá-žA-ZÁ-Ž]*|základn[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "lichobeznik-obvod", test: (t) => ma(t, "lichoběžník", "obvod"), text: "Obvod je součet délek všech čtyř stran lichoběžníku. Které strany znáš a kterou musíš dopočítat?", svit: /lichoběžník[a-zá-žA-ZÁ-Ž]*|obvod[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "kosoctverec-uhlopricky", test: (t) => ma(t, "kosočtver", "úhlopříčk"), text: "Obsah kosočtverce z úhlopříček: S = e · f : 2 (úhlopříčky krát sebe a polovina). Úhlopříčky kosočtverce jsou na sebe kolmé a navzájem se půlí.", svit: /kosočtver[a-zá-žA-ZÁ-Ž]*|úhlopříčk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "rovnobeznik-obsah", test: (t) => (ma(t, "rovnoběžník", "obsah") || ma(t, "kosočtverec", "obsah")) && nema(t, "úhel"), text: "Obsah rovnoběžníku: S = a · v, strana krát výška k této straně. Pozor, výška není šikmá strana.", svit: /rovnoběžník[a-zá-žA-ZÁ-Ž]*|kosočtver[a-zá-žA-ZÁ-Ž]*|obsah[a-zá-žA-ZÁ-Ž]*|výšk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "thales", test: (t) => ma(t, "thalet") || (ma(t, "průměr") && ma(t, "kružnic") && ma(t, "úh")), text: "Úhel, jehož vrchol leží na kružnici a ramena jdou do krajních bodů průměru, je vždy pravý (Thaletova věta).", svit: /thalet[a-zá-žA-ZÁ-Ž]*|průměr[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "pythagoras", test: (t) => ma(t, "přepon") || ma(t, "odvěsn") || ma(t, "pythagor") || ma(t, "žebřík") || (ma(t, "úhlopříčk") && (ma(t, "obdélník") || ma(t, "čtver"))) || (ma(t, "pravoúhl") && ma(t, "trojúhelník") && nema(t, "úhel", "obsah")), text: "Hledej pravoúhlý trojúhelník. Pro něj platí Pythagorova věta: c² = a² + b², kde c je přepona naproti pravému úhlu. Které dvě strany znáš?", svit: /pravoúhl[a-zá-žA-ZÁ-Ž]*|přepon[a-zá-žA-ZÁ-Ž]*|odvěsn[a-zá-žA-ZÁ-Ž]*|úhlopříčk[a-zá-žA-ZÁ-Ž]*|žebřík[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "trojuhelnik-obsah", test: (t) => ma(t, "trojúhelník", "obsah"), text: "Obsah trojúhelníku: S = a · v : 2. Výška musí patřit ke straně, kterou do vzorce dáváš.", svit: /trojúhelník[a-zá-žA-ZÁ-Ž]*|obsah[a-zá-žA-ZÁ-Ž]*|výšk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "vysec", test: (t) => ma(t, "výseč") || ma(t, "půlkruh") || ma(t, "čtvrtkruh") || ma(t, "oblouk"), text: "Výseč, půlkruh nebo oblouk je část celého kruhu. Spočítej celý kruh (obsah π · r², obvod 2 · π · r) a vezmi z něj správný díl.", svit: /výseč[a-zá-žA-ZÁ-Ž]*|půlkruh[a-zá-žA-ZÁ-Ž]*|čtvrtkruh[a-zá-žA-ZÁ-Ž]*|oblouk[a-zá-žA-ZÁ-Ž]*|poloměr[a-zá-žA-ZÁ-Ž]*|průměr[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "kruh-obsah", test: (t) => (ma(t, "kruh") || ma(t, "kružnic") || kolo(t)) && ma(t, "obsah") && !kruhovyGraf(t), text: "Obsah kruhu: S = π · r². Pozor, jestli máš poloměr r, nebo průměr d (r = d : 2).", svit: /kruh[a-zá-žA-ZÁ-Ž]*|poloměr[a-zá-žA-ZÁ-Ž]*|průměr[a-zá-žA-ZÁ-Ž]*|obsah[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "kruh-obvod", test: (t) => (ma(t, "kruh") || ma(t, "kružnic") || kolo(t) || ma(t, "obruč")) && (ma(t, "obvod") || ma(t, "délk")) && !kruhovyGraf(t), text: "Obvod kruhu (délka kružnice): o = 2 · π · r = π · d. Máš poloměr, nebo průměr?", svit: /kruh[a-zá-žA-ZÁ-Ž]*|kružnic[a-zá-žA-ZÁ-Ž]*|poloměr[a-zá-žA-ZÁ-Ž]*|průměr[a-zá-žA-ZÁ-Ž]*|obvod[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "slozeny", test: (t) => ma(t, "vyříz") || ma(t, "vystřih") || ma(t, "složen") && ma(t, "obrazec"), text: "Složený obrazec rozděl na jednoduché části (obdélníky, trojúhelníky, kruhy). Nebo spočítej celek a odečti, co chybí.", svit: /vyříz[a-zá-žA-ZÁ-Ž]*|vystřih[a-zá-žA-ZÁ-Ž]*|obrazec[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "obdelnik-obsah", test: (t) => (ma(t, "obdélník") || ma(t, "pozemek") || ma(t, "zahrad")) && ma(t, "obsah"), text: "Obsah obdélníku: S = a · b (délka krát šířka). Jsou obě strany ve stejných jednotkách?", svit: /obdélník[a-zá-žA-ZÁ-Ž]*|obsah[a-zá-žA-ZÁ-Ž]*|délk[a-zá-žA-ZÁ-Ž]*|šířk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "obvod", test: (t) => (ma(t, "obvod") && (ma(t, "obdélník") || ma(t, "čtver") || ma(t, "trojúhelník") || ma(t, "pozemek") || ma(t, "zahrad") || ma(t, "plot"))) || ((ma(t, "plot") || ma(t, "oploc") || ma(t, "pletiv") || ma(t, "lemov")) && (ma(t, "pozem") || ma(t, "zahrad") || ma(t, "hřišt") || /ds?[×x]s?d/.test(t))), text: "Obvod je součet délek všech stran. U obdélníku o = 2 · (a + b), u čtverce o = 4 · a.", svit: /obvod[a-zá-žA-ZÁ-Ž]*|plot[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "ctverec-obsah", test: (t) => ma(t, "čtver") && ma(t, "obsah") && nema(t, "síť"), text: "Obsah čtverce: S = a · a. Když znáš obsah a hledáš stranu, hledej číslo, které krát samo sebe dá obsah.", svit: /čtver[a-zá-žA-ZÁ-Ž]*|obsah[a-zá-žA-ZÁ-Ž]*/gi },
  // ── tělesa ──
  { klic: "krychle", test: (t) => ma(t, "krychl") && (ma(t, "objem") || ma(t, "povrch") || ma(t, "hran")) && nema(t, "krychličk"), text: "Krychle má 6 stejných čtvercových stěn a 12 stejných hran. Objem V = a · a · a, povrch S = 6 · a · a.", svit: /krychl[a-zá-žA-ZÁ-Ž]*|objem[a-zá-žA-ZÁ-Ž]*|povrch[a-zá-žA-ZÁ-Ž]*|hran[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "kvadr", test: (t) => (ma(t, "kvádr") || ma(t, "akvári") || ma(t, "bazén") || ma(t, "krabic")) && (ma(t, "objem") || ma(t, "povrch") || ma(t, "litr") || ma(t, "vody")), text: "Kvádr: objem V = a · b · c, povrch S = 2 · (ab + bc + ac). U vody si pamatuj: 1 litr = 1 dm³.", svit: /kvádr[a-zá-žA-ZÁ-Ž]*|akvári[a-zá-žA-ZÁ-Ž]*|bazén[a-zá-žA-ZÁ-Ž]*|objem[a-zá-žA-ZÁ-Ž]*|povrch[a-zá-žA-ZÁ-Ž]*|litr[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "valec", test: (t) => ma(t, "válc") || ma(t, "válec") || ma(t, "plechovk") || ma(t, "sud"), text: "Válec: objem V = π · r² · v (podstava krát výška), plášť je obdélník o délce 2 · π · r. Máš poloměr, nebo průměr?", svit: /válc[a-zá-žA-ZÁ-Ž]*|válec|poloměr[a-zá-žA-ZÁ-Ž]*|průměr[a-zá-žA-ZÁ-Ž]*|výšk[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "hranol", test: (t) => ma(t, "hranol"), text: "Hranol: objem V = obsah podstavy · výška hranolu. Nejdřív spočítej obsah podstavy.", svit: /hranol[a-zá-žA-ZÁ-Ž]*|podstav[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "jehlan-kuzel", test: (t) => ma(t, "jehlan") || ma(t, "kužel"), text: "Jehlan a kužel: objem V = obsah podstavy · výška : 3.", svit: /jehlan[a-zá-žA-ZÁ-Ž]*|kužel[a-zá-žA-ZÁ-Ž]*|podstav[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "koule", test: (t) => ma(t, "koul"), text: "Koule: objem V = 4/3 · π · r³, povrch S = 4 · π · r².", svit: /koul[a-zá-žA-ZÁ-Ž]*|poloměr[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "krychlicky", test: (t) => ma(t, "krychličk"), text: "Počítej krychličky po vrstvách nebo po sloupečcích. Nezapomeň na ty, které jsou schované vzadu nebo dole.", svit: /krychličk[a-zá-žA-ZÁ-Ž]*/gi },
  // ── úhly ──
  { klic: "hodiny", test: (t) => ma(t, "ručičk") || (ma(t, "hodin") && ma(t, "úhel")), text: "Celý ciferník je 360°. Velká ručička se za minutu otočí o 6°, malá za hodinu o 30° (a za minutu o půl stupně).", svit: /ručičk[a-zá-žA-ZÁ-Ž]*|hodin[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "vedlejsi", test: (t) => ma(t, "vedlejš"), text: "Vedlejší úhly leží vedle sebe na přímce a mají dohromady 180°.", svit: /vedlejš[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "vrcholove", test: (t) => ma(t, "vrcholov"), text: "Vrcholové úhly leží naproti sobě u průsečíku dvou přímek a jsou stejně velké.", svit: /vrcholov[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "rovnobezky", test: (t) => ma(t, "rovnoběž") && (ma(t, "úh") || ma(t, "příčk")), text: "U rovnoběžek protnutých příčkou hledej souhlasné a střídavé úhly: jsou stejně velké. Úhly vedle sebe na přímce mají 180°.", svit: /rovnoběž[a-zá-žA-ZÁ-Ž]*|příčk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "rovnoramenny", test: (t) => ma(t, "rovnoramenn") && ma(t, "úh"), text: "V rovnoramenném trojúhelníku jsou oba úhly u základny stejně velké a všechny tři úhly mají dohromady 180°.", svit: /rovnoramenn[a-zá-žA-ZÁ-Ž]*|základn[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "vnejsi", test: (t) => ma(t, "vnější") && ma(t, "úh"), text: "Vnější úhel je vedlejší k vnitřnímu úhlu, dohromady mají 180°. U trojúhelníku je vnější úhel roven součtu dvou vnitřních úhlů, které u něj neleží.", svit: /vnější[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "mnohouhelnik", test: (t) => /(pěti|šesti|sedmi|osmi|devíti|deseti|dvanácti|n-?)úhelník/i.test(t) && !/úhlopříč/i.test(t) && /úh(el|l)/i.test(t.replace(/[a-zá-žA-ZÁ-Ž]*úhelník[a-zá-žA-ZÁ-Ž]*/gi, "")), text: "Součet vnitřních úhlů n-úhelníku je (n − 2) · 180°. U pravidelného mnohoúhelníku jsou všechny úhly stejné, vnější úhel je 360° : n.", svit: /[a-zá-žA-ZÁ-Ž]*úhelník[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "uhloprickyN", test: (t) => /úhlopříč/i.test(t) && /úhelník/i.test(t) && ma(t, "kolik"), text: "Z každého vrcholu n-úhelníku vedou úhlopříčky do všech vrcholů kromě sebe a dvou sousedů, tedy n − 3. Každou úhlopříčku tak počítáš dvakrát.", svit: /úhlopříč[a-zá-žA-ZÁ-Ž]*|[a-zá-žA-ZÁ-Ž]*úhelník[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "pravy", test: (t) => /pravý úhel|90\s?°/i.test(t) && ma(t, "rozděl"), text: "Pravý úhel má 90°. Když je rozdělený na části, části mají dohromady 90°.", svit: /pravý úhel|rozděl[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "ctyruhelnik-uhly", test: (t) => (ma(t, "čtyřúhelník") || ma(t, "lichoběžník") || ma(t, "rovnoběžník") || ma(t, "kosočtver") || ma(t, "deltoid")) && ma(t, "úh"), text: "Součet úhlů ve čtyřúhelníku je 360°. Úhly u jednoho ramene mezi rovnoběžnými stranami mají dohromady 180°.", svit: /čtyřúhelník[a-zá-žA-ZÁ-Ž]*|lichoběžník[a-zá-žA-ZÁ-Ž]*|rovnoběžník[a-zá-žA-ZÁ-Ž]*|kosočtver[a-zá-žA-ZÁ-Ž]*|deltoid[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "trojuhelnik-uhly", test: (t) => ma(t, "trojúhelník") && ma(t, "úh"), text: "Součet všech tří úhlů v trojúhelníku je 180°. Které úhly už znáš?", svit: /trojúhelník[a-zá-žA-ZÁ-Ž]*|úh[a-zá-ž]*/gi },
  { klic: "primka", test: (t) => ma(t, "přímk") && ma(t, "úh") && nema(t, "rovnoběž"), text: "Úhly, které leží vedle sebe na jedné straně přímky, mají dohromady 180°.", svit: /přímk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "minuty", test: (t) => /\d+\s*°\s*\d+\s*′|minut/.test(t) && ma(t, "úh"), text: "1° = 60′. Při sčítání a odčítání úhlů počítej zvlášť stupně a zvlášť minuty, 60 minut převeď na 1 stupeň.", svit: /\d+\s*°\s*\d+\s*′/g },
  // ── čísla, procenta, slovní úlohy ──
  { klic: "procenta-zmena", test: (t) => /%|procent/i.test(t) && (ma(t, "zdraž") || ma(t, "zlevn") || ma(t, "slev") || ma(t, "zvýš") || ma(t, "sníž") || ma(t, "úrok") || ma(t, "dph")), text: "Nejdřív zjisti, z čeho se procenta počítají (původní, nebo už změněná cena?). 1 % je setina tohoto celku. Při dvou změnách po sobě počítej každou z nové hodnoty.", svit: /\d+(?:[,.]\d+)?\s?%|zdraž[a-zá-žA-ZÁ-Ž]*|zlevn[a-zá-žA-ZÁ-Ž]*|slev[a-zá-žA-ZÁ-Ž]*|zvýš[a-zá-žA-ZÁ-Ž]*|sníž[a-zá-žA-ZÁ-Ž]*|úrok[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "procenta", test: (t) => /%|procent/i.test(t), text: "Celek je 100 %. Nejdřív zjisti, kolik je 1 % (celek : 100), pak vezmi tolik procent, kolik potřebuješ. Je v úloze známý celek, nebo jen část?", svit: /\d+(?:[,.]\d+)?\s?%|procent[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "pomer", test: (t) => ma(t, "poměr") && nema(t, "měřítk"), text: "Poměr si představ jako díly: sečti čísla poměru, zjisti, kolik je jeden díl, a pak vezmi tolik dílů, kolik potřebuješ.", svit: /poměr[a-zá-žA-ZÁ-Ž]*|\d+\s?:\s?\d+/gi },
  { klic: "meritko", test: (t) => ma(t, "měřítk") || /1\s?:\s?\d{3,}/.test(t), text: "Měřítko 1 : n znamená, že 1 cm na mapě je n cm ve skutečnosti. Vynásob nebo vyděl číslem měřítka a nakonec převeď jednotky (100 000 cm = 1 km).", svit: /měřítk[a-zá-žA-ZÁ-Ž]*|1\s?:\s?\d[\d\s]*/gi },
  { klic: "smes", test: (t) => /(mích|směs|smíchá|slitin)/i.test(t), text: "Směs: cena (nebo množství látky) celé směsi je součet cen jejích částí. Označ množství jedné složky x a druhou dopočítej z celkového množství.", svit: /\d+\s?Kč\/\S+|směs[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "prace", test: (t) => /(naplní|napustí|plní|vyprázdní|dokončí|udělá|zvládn|postav|posek|poseč|práci|čerpadl|dělník|stroj)/i.test(t) && /za\s+\d+\s*(hodin|h\b|minut|dn|dní)/i.test(t), text: "Zjisti, jakou část celé práce udělá každý za 1 hodinu (za 6 hodin celá práce → za hodinu šestina). Části za hodinu pak sečti.", svit: /za\s+\d+\s*(?:hodin[a-zá-žA-ZÁ-Ž]*|h|minut[a-zá-žA-ZÁ-Ž]*|dn[a-zá-žA-ZÁ-Ž]*)/gi },
  { klic: "pohyb", test: (t) => /km\/h|m\/s/i.test(t) || (ma(t, "rychlost") && nema(t, "graf")) || (/\d\s?(km|m)\b/.test(t) && /(minut|hodin|\bh\b)/.test(t) && /(ujde|ujel|jede|jel|běží|běžel|letí|letěl|plave|plaval|dorazí|vyjel|vyšel|dojede|ujet)/i.test(t)), text: "Dráha, rychlost a čas: s = v · t (a z toho t = s : v, v = s : t). Ujasni si jednotky: kilometry a hodiny, nebo metry a sekundy?", svit: /\d+(?:[,.]\d+)?\s?(?:km\/h|m\/s)|rychlost[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "prumer", test: (t) => ma(t, "průměr") && nema(t, "kruh", "kružnic", "válc", "válec", "poloměr", "kol") , text: "Aritmetický průměr = součet všech hodnot děleno jejich počtem. Když průměr znáš, součet je průměr krát počet.", svit: /průměr[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "vek", test: (t) => ma(t, "let") && (ma(t, "starší") || ma(t, "mladší") || ma(t, "věk") || /před kolika lety|za kolik let|je\s+\d+\s+let/i.test(t)), text: "Neznámý věk označ x a zapiš vztahy ze zadání. Za n let (nebo před n lety) se změní věk každého o stejných n let.", svit: /starší|mladší|věk[a-zá-žA-ZÁ-Ž]*|\d+\s?let/gi },
  { klic: "jednotky", test: (t) => ((ma(t, "převeď") || ma(t, "vyjádři v")) && /(^|[^a-zá-ž])(mm|cm|dm|m|km|g|kg|t|ml|dl|l|hl|s|min|h|ar|ha)([^a-zá-ž]|$)/.test(t)) || /\bv\s+(cm|mm|dm|m|km|g|kg|t|ml|l|hl|s|min|h)\b\?/i.test(t), text: "Ujasni si, kolikrát je větší jednotka větší než menší: 1 m = 10 dm = 100 cm = 1 000 mm, 1 kg = 1 000 g, 1 l = 10 dl = 1 000 ml, 1 h = 60 min.", svit: /převeď[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "cas", test: (t) => /\d{1,2}[:.]\d{2}/.test(t) && /(hodin|minut|trval|skončil|začal|odjel|přijel|v kolik)/i.test(t), text: "S časem počítej zvlášť hodiny a zvlášť minuty. 60 minut je 1 hodina, takže při přechodu přes celou hodinu přičti (nebo uber) jednu hodinu.", svit: /\d{1,2}[:.]\d{2}|\d+\s?(?:hodin[a-zá-žA-ZÁ-Ž]*|minut[a-zá-žA-ZÁ-Ž]*)/gi },
  { klic: "jednotky2", test: (t) => nema(t, "graf", "diagram", "tabulk", "plot", "oploc", "pletiv") && /kolik\s+(milimetr|centimetr|decimetr|metr|kilometr|gram|dekagram|kilogram|tun|mililitr|decilitr|litr|hektolitr|sekund|minut|hodin|dn)/i.test(t) || /(hmotnost|délk|objem)[a-zá-žA-ZÁ-Ž]*\s+je\s+(největší|nejmenší)|která z (hmotností|délek)/i.test(t), text: "Převeď všechno na stejnou jednotku: 1 km = 1 000 m, 1 m = 100 cm, 1 kg = 1 000 g, 1 l = 1 000 ml, 1 h = 60 min. Velkou jednotku na malou násobíš, malou na velkou dělíš.", svit: /\d+\s?(?:km|m|cm|mm|kg|dag|g|t|l|dl|ml|h|min|s)(?![a-zá-ž])/gi },
  { klic: "cena", test: (t) => /Kč/.test(t) && /(za\s+\d+|kus|každ|stojí|zaplat|vrát)/i.test(t), text: "Cena za víc kusů je cena jednoho kusu krát počet kusů. Když platíš víc, než stojí nákup, vrátí ti rozdíl.", svit: /\d+(?:[  ]\d{3})*\s?Kč/g },
  { klic: "rada", test: (t) => /\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*\d+/.test(t) && /(_{2,}|\?|doplň|další)/i.test(t), text: "Porovnej sousední čísla: o kolik se zvětšují (nebo zmenšují)? Nebo kolikrát? Když to nesedí, zkus rozdíly rozdílů nebo druhé mocniny.", svit: /\d+\s*,\s*\d+\s*,\s*\d+[\d\s,]*/g },
  { klic: "mocnina-cisla", test: (t) => /\d\^\{?\d|\d[²³]/.test(vzorec(t)) && !/[a-z]\^/.test(vzorec(t).replace(/\\[a-z]+/g, "")), text: "Druhá mocnina je číslo vynásobené samo sebou (a² = a · a), třetí mocnina třikrát (a³ = a · a · a). Záporný exponent znamená převrácené číslo.", jen9: true },
  { klic: "prednost", test: (t) => { if (ma(t, "dosaď")) return false; const v = vzorec(t); return /(\\cdot|·|:|\\div)/.test(v) && /[+−-]/.test(v); }, text: "Pozor na pořadí: nejdřív závorky, potom násobení a dělení, nakonec sčítání a odčítání (zleva doprava)." },
  { klic: "pisemne", test: (t) => { const v = vzorec(t); return /\d{3,}\s*[+−-]\s*\d{3,}/.test(v) && !/(\\cdot|·|:|\\div)/.test(v); }, text: "Sčítej nebo odčítej pod sebou: jednotky pod jednotky, desítky pod desítky. Nezapomeň na přechod přes desítku." },
  { klic: "chybejici", test: (t) => /□|\\square|_{2,}/.test(t) && !/\d+\s*,\s*\d+\s*,\s*\d+/.test(t), text: "Chybějící číslo najdeš opačnou operací: ke sčítání patří odčítání, k násobení dělení. Dosazením pak ověř, že to sedí." },
  { klic: "zaokrouhli", test: (t) => ma(t, "zaokrouhl"), text: "Podívej se na číslici hned za místem, na které zaokrouhluješ: 0 až 4 zaokrouhli dolů, 5 až 9 nahoru.", svit: /zaokrouhl[a-zá-žA-ZÁ-Ž]*(?:\s+na\s+\S+)?/gi },
  // ── rovnice a výrazy ──
  { klic: "dosad", test: (t) => ma(t, "dosaď") || ma(t, "hodnot") && ma(t, "výraz"), text: "Místo písmene dosaď dané číslo. Záporné číslo dej do závorky a dodrž pořadí: mocniny, pak násobení a dělení, nakonec sčítání a odčítání." },
  { klic: "soustava", test: (t) => /\\begin\{cases\}|soustav/i.test(t) || (t.match(/=/g) ?? []).length >= 2 && /[xy]/.test(t) && /y/.test(t) && /x/.test(t), text: "Soustava dvou rovnic: z jedné rovnice vyjádři jednu neznámou a dosaď ji do druhé. Nebo rovnice vynásob a sečti tak, aby jedna neznámá zmizela.", jen9: true },
  { klic: "rovnice-zlomky", test: (t) => /=/.test(t) && /\\frac\{[^}]*x|\\frac\{[^}]*\}\{[^}]*x|x\s*\/|\/\s*\(?x/.test(t), text: "Nejdřív se zbav zlomků: vynásob obě strany rovnice společným jmenovatelem. Pak uprav jako obvykle.", jen9: true },
  { klic: "rovnice", test: (t) => ma(t, "vyřeš") || ma(t, "řeš") && /=/.test(t) || /rovnic/i.test(t) && /=/.test(t), text: "Uprav rovnici tak, aby neznámá zůstala na jedné straně sama. Co uděláš na jedné straně, udělej i na druhé. Nejdřív odstraň závorky." },
  { klic: "slovni-rovnice", test: (t) => ma(t, "o") && /o\s+\d+\s+(víc|méně|více|větší|menší)|krát\s+(víc|více|méně)|dvojnásob|trojnásob|polovin/i.test(t) && (t.match(/\d+/g) ?? []).length >= 2, text: "Neznámé číslo označ x. Každou větu zadání přepiš do matematiky (o 5 víc → + 5, dvakrát víc → · 2) a sestav rovnici." },
  { klic: "vytkni", test: (t) => ma(t, "vytkn") || ma(t, "rozlož"), text: "Hledej, co mají všechny členy společné (číslo i písmena), a to vytkni před závorku. Pak zkontroluj roznásobením.", svit: /vytkn[a-zá-žA-ZÁ-Ž]*|rozlož[a-zá-žA-ZÁ-Ž]*/gi, jen9: true },
  { klic: "vzorce", test: (t) => /\([^()]*[+−-][^()]*\)\s*\^\s*\{?2|\([^()]*[+−-][^()]*\)²/.test(t), text: "Druhá mocnina dvojčlenu: (a + b)² = a² + 2ab + b², (a − b)² = a² − 2ab + b². Nezapomeň na prostřední člen 2ab.", jen9: true },
  { klic: "roznasob", test: (t) => ma(t, "roznásob") || ma(t, "zjednoduš") || ma(t, "uprav") && !/=/.test(t), text: "Odstraň závorky: každý člen v závorce vynásob tím, co je před ní. Minus před závorkou změní znaménka uvnitř. Pak sečti stejné členy.", svit: /roznásob[a-zá-žA-ZÁ-Ž]*|zjednoduš[a-zá-žA-ZÁ-Ž]*|uprav[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "mocniny", test: (t) => /\^|²|³/.test(t) && (ma(t, "mocnin") || /[a-z]\^\{?\d/.test(t)), text: "Mocniny se stejným základem: při násobení se exponenty sčítají, při dělení odčítají, mocnina mocniny se násobí." },
  { klic: "odmocniny", test: (t) => /√|\\sqrt|odmocn/i.test(t), text: "Pod odmocninou hledej druhou mocninu celého čísla (4, 9, 16, 25, 36, 49, 64, 81, 100…). √(a · b) = √a · √b.", jen9: true },
  // ── grafy, logika ──
  { klic: "posloupnost", test: (t) => ma(t, "posloupnost") || ma(t, "řad") && /\d+\s*,\s*\d+\s*,\s*\d+/.test(t) || ma(t, "obrazec") && ma(t, "další"), text: "Podívej se, o kolik (nebo kolikrát) se mění každé další číslo či obrazec. Pravidlo si zapiš a ověř na prvních členech.", svit: /\d+\s*,\s*\d+\s*,\s*\d+[^.?]*/g },
  { klic: "graf", test: (t) => ma(t, "graf") || ma(t, "diagram") || (ma(t, "tabulk") && nema(t, "čokolád")), text: "Přečti z grafu nebo tabulky přesně ta čísla, na která se otázka ptá. Pozor na popisky os a jednotky (tisíce, procenta).", svit: /graf[a-zá-žA-ZÁ-Ž]*|diagram[a-zá-žA-ZÁ-Ž]*|tabulk[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "osa", test: (t) => ma(t, "číseln") && ma(t, "os"), text: "Zjisti, kolik znamená jeden dílek: rozdíl dvou popsaných čísel vyděl počtem dílků mezi nimi.", svit: /číseln[a-zá-žA-ZÁ-Ž]*\s+os[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "sit", test: (t) => (ma(t, "síť") || ma(t, "sít") || (ma(t, "čtvereč") && (ma(t, "vybarven") || ma(t, "šed") || ma(t, "obsah") || ma(t, "obvod")))) && nema(t, "zápal"), text: "Počítej čtverečky: celé zvlášť, poloviny zvlášť (dvě poloviny dají jeden celý). U obvodu počítej strany čtverečků po okraji.", svit: /čtvereč[a-zá-žA-ZÁ-Ž]*|síť[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "soumernost", test: (t) => ma(t, "souměr"), text: "Osová souměrnost: každý bod má obraz na druhé straně osy ve stejné vzdálenosti. Překlop obrazec přes osu jako v zrcadle.", svit: /souměr[a-zá-žA-ZÁ-Ž]*|os[ay]\b/gi },
  { klic: "zlomek-cast", test: (t) => /polovin|třetin|čtvrtin|pětin|šestin|osmin|desetin|\d\s*\/\s*\d|\\frac/i.test(t) && (ma(t, "zbyl") || ma(t, "zbytk") || ma(t, "část") || ma(t, "z ")), text: "Část z celku: celek vyděl jmenovatelem a vynásob čitatelem (tři čtvrtiny z 20: 20 : 4 · 3). Pozor, jestli se část bere z celku, nebo ze zbytku.", svit: /polovin[a-zá-žA-ZÁ-Ž]*|třetin[a-zá-žA-ZÁ-Ž]*|čtvrtin[a-zá-žA-ZÁ-Ž]*|pětin[a-zá-žA-ZÁ-Ž]*|zbyt[a-zá-žA-ZÁ-Ž]*|zbyl[a-zá-žA-ZÁ-Ž]*/gi },
  { klic: "konstrukce", test: (t) => ma(t, "sestroj") || ma(t, "narýsuj"), text: "Nejdřív si úlohu načrtni od ruky a vyznač, co znáš. Rozmysli, který bod nebo úsečku umíš sestrojit jako první.", svit: /sestroj[a-zá-žA-ZÁ-Ž]*|narýsuj[a-zá-žA-ZÁ-Ž]*/gi },
];

const JEDNOTKY = "cm²|dm²|mm²|m²|km²|ha|cm³|dm³|mm³|m³|km\\/h|m\\/s|mm|cm|dm|km|m|kg|g|t|ml|dl|hl|l|Kč|%|°|let|roky?|hodin[ay]?|h|minut[ay]?|min|s|ks|kusů|žáků|dětí|stran";
const UDAJ = new RegExp(`(?<![${W},.])\\d{1,3}(?:[  ]\\d{3})*(?:,\\d+)?\\s?(?:${JEDNOTKY})(?![${W}])`, "g");

/** Čísla s jednotkou ze zadání (nejvýš 5, bez opakování). LaTeXové zadání: jen texty mimo $…$. */
export function udajeZeZadani(zadani: string): string[] {
  const text = zadani.replace(/\$[^$]*\$/g, " ");
  const vse = text.match(UDAJ) ?? [];
  return [...new Set(vse.map((x) => x.replace(/\s+/g, " ").trim()))].slice(0, 5);
}

export interface AutoKam { klic: string; text: string; svit: string[] }

/** 1. stupeň nápovědy z úlohy samotné: pojem ze zadání + údaje, které má žák k dispozici. */
export function kamAutomaticky(ex: { zadani: string; latex?: boolean; tema?: string }): AutoKam {
  const t = ex.zadani;
  const p5 = !!ex.tema?.startsWith("p5_");
  const p = PRAVIDLA.find((r) => (!p5 || !r.jen9) && r.test(t));
  const udaje = udajeZeZadani(t);
  const sUdaji = udaje.length >= 2 ? ` V zadání máš: ${udaje.join(", ")}.` : "";
  // Rozsvítit jen v textu mimo vzorce (LaTeXové zadání se rozsvěcuje jen u ručních zápisů)
  const prostyText = !ex.latex;
  const svit = new Set<string>();
  if (prostyText) {
    for (const u of udaje) svit.add(u);
    if (p?.svit) for (const m of t.replace(/\$[^$]*\$/g, (x) => " ".repeat(x.length)).matchAll(p.svit)) { const v = m[0].trim(); if (v.length >= 2) svit.add(v); }
  }
  // Rozsvícení se nesmí překrývat (kratší, které je uvnitř delšího, vypadne)
  const seznam = [...svit].sort((a, b) => b.length - a.length).filter((v, i, arr) => !arr.slice(0, i).some((d) => d.includes(v))).slice(0, 6);
  if (p) return { klic: p.klic, text: p.text + sUdaji, svit: seznam };
  return {
    klic: "obecne",
    text: udaje.length >= 2
      ? `Co znáš a co hledáš? V zadání máš: ${udaje.join(", ")}. Rozmysli, jak spolu tyto údaje souvisí, a teprve pak počítej.`
      : "Přečti si zadání ještě jednou a rozděl ho: co znáš, co hledáš a jaký je mezi tím vztah. Zkus si to napsat nebo nakreslit.",
    svit: seznam,
  };
}
