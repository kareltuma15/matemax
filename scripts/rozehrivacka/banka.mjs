/**
 * Otázky do rozehřívačky. Jeden řádek = otázka | správně | špatně | špatně | špatně | proč | kontrola
 * {3/4} a {1 1/2} jsou zlomky, $…$ je matematika. Kontrola: výraz se stejnou hodnotou jako správná odpověď
 * (a jinou než špatné), „0=…“ výraz nulový jen pro správnou odpověď (x = odpověď), „text“ = slovní odpověď (čte člověk),
 * „~“ na začátku = některá špatná odpověď má stejnou hodnotu záměrně (není v základním tvaru).
 */
const r = String.raw;
export const BANKA = {
  zlomky: r`
{3/4} z 20 | 15 | 12 | 16 | 18 | Čtvrtina z 20 je 5, tři čtvrtiny jsou 15. | 3/4*20
Nejmenší společný jmenovatel čísel 4 a 6 | 12 | 2 | 10 | 24 | 12 je první číslo, které je v násobcích 4 i 6. | nsn(4,6)
{12/18} v základním tvaru | {2/3} | {3/4} | {6/9} | {4/9} | Čitatele i jmenovatele vydělíš šesti. | ~12/18
2 : {1/2} | 4 | 1 | 2 | {1/4} | Dělit polovinou je stejné jako násobit dvěma. | 2/(1/2)
{1 1/2} jako zlomek | {3/2} | {1/2} | {2/3} | {5/2} | Jeden celek jsou dvě poloviny a k tomu ještě jedna. | 1+1/2
{1/2} + {1/4} | {3/4} | {2/6} | {1/6} | {2/4} | {1/2} jsou {2/4} a k tomu {1/4}. | 1/2+1/4
{2/3} · {3/4} | {1/2} | {5/7} | {6/7} | {8/9} | Vyjde {6/12} a to zkrátíš na {1/2}. | 2/3*3/4
1 − {2/5} | {3/5} | {1/5} | {2/5} | {7/5} | Celek je {5/5}, ubereš {2/5}. | 1-2/5
{3/4} : 3 | {1/4} | {9/4} | {1/3} | {3/7} | Tři čtvrtiny rozdělíš na tři díly, jeden díl je čtvrtina. | 3/4/3
0,25 jako zlomek | {1/4} | {2/5} | {1/25} | {5/2} | 0,25 je {25/100}, po zkrácení {1/4}. | 0.25
{3/5} jako desetinné číslo | 0,6 | 0,35 | 3,5 | 0,3 | {3/5} je {6/10}, tedy 0,6. | 3/5
Převrácené číslo k {2/7} | {7/2} | {5/7} | {1/7} | {2/9} | Prohodíš čitatele a jmenovatele. | 1/(2/7)
{5/6} − {1/3} | {1/2} | {4/3} | {4/6} | {1/6} | {1/3} je {2/6}. Zbudou {3/6}, tedy {1/2}. | 5/6-1/3
{7/3} jako smíšené číslo | {2 1/3} | {1 2/3} | {3 1/2} | {2 2/3} | Do 7 se trojka vejde dvakrát a zbude 1. | 7/3
7² | 49 | 14 | 72 | 42 | 7² je 7 · 7. | 7*7
√81 | 9 | 8 | 18 | 27 | 9 · 9 = 81. | Math.sqrt(81)
(−3)² | 9 | −9 | 6 | −6 | Minus krát minus je plus: (−3) · (−3) = 9. | (-3)*(-3)
{1/2} + {1/3} | {5/6} | {2/5} | {1/5} | {1/6} | {3/6} + {2/6} = {5/6}. | 1/2+1/3
2 + 3 · 4 | 14 | 20 | 24 | 9 | Násobení má přednost: 3 · 4 = 12, pak přičteš 2. | 2+3*4
−5 + 8 | 3 | −3 | 13 | −13 | Od 8 odečteš 5. | -5+8`,
  vyrazy: r`
$3x + 2x$ | $5x$ | $6x$ | $5x^2$ | $6x^2$ | Sečteš čísla před x: 3 + 2 = 5. | 3*x+2*x
$5a - a$ | $4a$ | 5 | 4 | $6a$ | Samotné a je jedno a: 5 − 1 = 4. | 5*a-a
$2 \cdot (x + 3)$ | $2x + 6$ | $2x + 3$ | $x + 6$ | $2x + 5$ | Dvojkou násobíš oba členy v závorce. | 2*(x+3)
$-(x - 4)$ | $-x + 4$ | $-x - 4$ | $x - 4$ | $x + 4$ | Minus před závorkou otočí obě znaménka. | -(x-4)
$x \cdot x$ | $x^2$ | $2x$ | $x$ | $2x^2$ | Číslo krát totéž číslo je druhá mocnina. | x*x
Kolik je $2x$ pro $x = 5$? | 10 | 25 | 7 | 52 | 2x znamená 2 · x, tedy 2 · 5. | 2*5
Kolik je $x^2$ pro $x = -2$? | 4 | −4 | 2 | −2 | (−2) · (−2) = 4. | (-2)*(-2)
$(3x)^2$ | $9x^2$ | $3x^2$ | $6x$ | $6x^2$ | Umocníš trojku i x: 3² = 9. | (3*x)**2
$4x + 3 - x$ | $3x + 3$ | $4x + 2$ | $6x$ | $3x + 4$ | Sečteš jen členy s x: 4x − x = 3x. | 4*x+3-x
$(x + 1)^2$ | $x^2 + 2x + 1$ | $x^2 + 1$ | $x^2 + x + 1$ | $2x + 2$ | V (x + 1) · (x + 1) je x krát 1 dvakrát. | (x+1)**2
$(x + 5)(x - 5)$ | $x^2 - 25$ | $x^2 + 25$ | $x^2 - 10$ | $x^2 - 10x$ | Členy 5x a −5x se vyruší. | (x+5)*(x-5)
Jaké největší číslo vytkneš z $6x + 9$? | 3 | 6 | 9 | 2 | Trojkou jde vydělit 6 i 9. | nsd(6,9)
Co patří do závorky? $x^2 + 3x = x \cdot (\;?\;)$ | $x + 3$ | $x^2 + 3$ | $4x$ | $3x$ | Každý člen vydělíš x. | (x*x+3*x)/x
$3a \cdot 2a$ | $6a^2$ | $5a^2$ | $6a$ | $5a$ | 3 · 2 = 6 a z a · a je a². | 3*a*2*a
$8x : 2$ | $4x$ | $6x$ | 4 | $16x$ | Vydělíš číslo před x: 8 : 2 = 4. | 8*x/2
$x + x + x$ | $3x$ | $x^3$ | $x + 3$ | $2x$ | Třikrát x je 3x. | x+x+x
$5 - (2 + x)$ | $3 - x$ | $3 + x$ | $7 - x$ | $7 + x$ | Minus platí pro 2 i pro x: 5 − 2 − x. | 5-(2+x)
Kolik je $3x - 1$ pro $x = 4$? | 11 | 9 | 33 | 12 | 3 · 4 = 12 a 12 − 1 = 11. | 3*4-1
Prostřední člen v $(x - 3)^2$ | $-6x$ | $-3x$ | $6x$ | $-9x$ | Dvakrát x krát −3 je −6x. | (x-3)**2-x*x-9
$2x^2 + 3x^2$ | $5x^2$ | $5x^4$ | $6x^2$ | $5x$ | 2 + 3 = 5 a x² zůstane. | 2*x*x+3*x*x`,
  rovnice: r`
$x + 7 = 12$ | 5 | 19 | 6 | 7 | Od obou stran odečteš 7. | 0=x+7-12
$3x = 18$ | 6 | 15 | 21 | 54 | Obě strany vydělíš třemi. | 0=3*x-18
$x : 4 = 5$ | 20 | 1 | 9 | 5 | Obě strany vynásobíš čtyřmi. | 0=x/4-5
$2x + 1 = 9$ | 4 | 5 | 10 | 8 | Odečteš 1, zbude 2x = 8. | 0=2*x+1-9
$10 - x = 3$ | 7 | 13 | −7 | 3 | Od deseti musíš odečíst 7, aby zbyly 3. | 0=10-x-3
$-x = 4$ | −4 | 4 | {1/4} | 0 | Obě strany vynásobíš minus jednou. | 0=-x-4
$5x = 3x + 8$ | 4 | 1 | 8 | 2 | Odečteš 3x, zbude 2x = 8. | 0=5*x-3*x-8
$\frac{x}{2} = 6$ | 12 | 3 | 8 | 4 | Obě strany vynásobíš dvěma. | 0=x/2-6
$2 \cdot (x + 1) = 10$ | 4 | 5 | 6 | 9 | Vydělíš dvěma: x + 1 = 5. | 0=2*(x+1)-10
$x - 3 = -5$ | −2 | −8 | 2 | 8 | Přičteš 3: −5 + 3 = −2. | 0=x-3+5
$4x = 2$ | {1/2} | 2 | −2 | 8 | Vydělíš čtyřmi: {2/4} je {1/2}. | 0=4*x-2
Nejmenší číslo, kterým z rovnice odstraníš zlomky: $\frac{x}{3} + \frac{x}{4} = 7$ | 12 | 7 | 3 | 4 | 12 jde vydělit třemi i čtyřmi. | nsn(3,4)
$x + y = 10$ a $x = 7$. Kolik je $y$? | 3 | 17 | 7 | −3 | Za x dosadíš 7: 7 + y = 10. | 10-7
$x + y = 8$ a $x - y = 2$. Kolik je $x$? | 5 | 6 | 4 | 3 | Rovnice sečteš: 2x = 10. | (8+2)/2
Dvojnásobek čísla je 14. Které číslo to je? | 7 | 28 | 12 | 16 | 2x = 14, takže x = 7. | 0=2*x-14
Které číslo zvětšené o 5 dá 12? | 7 | 17 | 6 | 8 | x + 5 = 12, takže x = 7. | 0=x+5-12
Kolik řešení má rovnice $0 \cdot x = 5$? | žádné | jedno | dvě | nekonečně | Nula krát cokoli je nula, nikdy 5. | text
$3x - 6 = 0$ | 2 | −2 | 6 | 3 | Přičteš 6: 3x = 6. | 0=3*x-6
$7 = x - 2$ | 9 | 5 | −9 | 14 | Přičteš 2 k oběma stranám. | 0=x-2-7
$\frac{x}{3} + 1 = 5$ | 12 | 18 | 2 | 15 | Odečteš 1, pak vynásobíš třemi: 4 · 3. | 0=x/3+1-5`,
  geometrie: r`
Obsah obdélníku se stranami 6 cm a 4 cm | 24 cm² | 20 cm² | 10 cm² | 12 cm² | Strana krát strana: 6 · 4. | 6*4
Obvod čtverce se stranou 7 cm | 28 cm | 49 cm | 14 cm | 21 cm | Čtyři stejné strany: 4 · 7. | 4*7
Trojúhelník má základnu 10 cm a výšku 4 cm. Obsah? | 20 cm² | 40 cm² | 14 cm² | 28 cm² | Základna krát výška a z toho polovina. | 10*4/2
Poloměr kruhu je 5 cm. Jaký je průměr? | 10 cm | 2,5 cm | 25 cm | 15 cm | Průměr jsou dva poloměry. | 2*5
Objem krychle s hranou 3 cm | 27 cm³ | 9 cm³ | 18 cm³ | 54 cm³ | 3 · 3 · 3 = 27. | 3**3
Odvěsny měří 3 cm a 4 cm. Kolik měří přepona? | 5 cm | 7 cm | 6 cm | 25 cm | 9 + 16 = 25 a √25 = 5. | Math.hypot(3,4)
Obvod kruhu s průměrem 10 cm (π ≐ 3,14) | 31,4 cm | 78,5 cm | 62,8 cm | 15,7 cm | Obvod je π krát průměr. | 3.14*10
Čtverec má obsah 64 cm². Kolik měří strana? | 8 cm | 16 cm | 32 cm | 6 cm | 8 · 8 = 64. | Math.sqrt(64)
Kolik dm² má 1 m²? | 100 | 10 | 1 000 | 10 000 | Metr má 10 dm, takže 10 · 10. | 10*10
Kolika dm³ se rovná 1 litr? | 1 | 10 | 100 | 1 000 | Do krychle s hranou 1 dm se vejde přesně litr. | 1
Objem kvádru s hranami 2 cm, 3 cm a 5 cm | 30 cm³ | 10 cm³ | 62 cm³ | 15 cm³ | 2 · 3 · 5 = 30. | 2*3*5
Povrch krychle s hranou 2 cm | 24 cm² | 8 cm² | 16 cm² | 12 cm² | Šest stěn a každá má 4 cm². | 6*2*2
Rovnoběžník má stranu 8 cm a výšku k ní 5 cm. Obsah? | 40 cm² | 20 cm² | 26 cm² | 13 cm² | Strana krát výška: 8 · 5. | 8*5
Lichoběžník má základny 6 cm a 10 cm a výšku 4 cm. Obsah? | 32 cm² | 64 cm² | 240 cm² | 20 cm² | Průměr základen je 8 cm a 8 · 4 = 32. | (6+10)/2*4
Obsah kruhu s poloměrem 10 cm (π ≐ 3,14) | 314 cm² | 62,8 cm² | 31,4 cm² | 628 cm² | π krát poloměr na druhou: 3,14 · 100. | 3.14*100
Obdélník má obvod 20 cm a jednu stranu 6 cm. Druhá strana? | 4 cm | 14 cm | 7 cm | 8 cm | Obě strany dají polovinu obvodu, tedy 10 cm. | 20/2-6
Kolik stěn má kvádr? | 6 | 4 | 8 | 12 | Dole, nahoře a čtyři kolem. | 6
Přepona měří 10 cm, odvěsna 6 cm. Druhá odvěsna? | 8 cm | 4 cm | 16 cm | 2 cm | 100 − 36 = 64 a √64 = 8. | Math.sqrt(100-36)
Strana čtverce se zdvojnásobí. Kolikrát se zvětší obsah? | 4krát | 2krát | 8krát | 3krát | Dvakrát delší i dvakrát širší: 2 · 2. | 2*2
Rovnostranný trojúhelník má obvod 24 cm. Strana? | 8 cm | 6 cm | 12 cm | 72 cm | Tři stejné strany: 24 : 3. | 24/3`,
  slovni_ulohy: r`
10 % z 250 | 25 | 2,5 | 50 | 40 | Deset procent je desetina. | 0.1*250
50 % z 36 | 18 | 12 | 72 | 24 | Padesát procent je polovina. | 36/2
20 % z 80 | 16 | 20 | 40 | 4 | Dvacet procent je pětina: 80 : 5. | 80/5
Jaká část je 25 %? | {1/4} | {1/25} | {2/5} | {1/2} | 25 ze 100 je čtvrtina. | 25/100
Mikina stojí 400 Kč, sleva je 10 %. Nová cena? | 360 Kč | 390 Kč | 40 Kč | 440 Kč | Sleva je 40 Kč a 400 − 40 = 360. | 400*0.9
1 % ze 700 | 7 | 70 | 0,7 | 17 | Jedno procento je setina. | 700/100
Auto jede 60 km/h. Kolik ujede za půl hodiny? | 30 km | 120 km | 20 km | 60 km | Za polovinu času polovinu cesty. | 60/2
150 km za 2 hodiny. Jaká je průměrná rychlost? | 75 km/h | 300 km/h | 148 km/h | 50 km/h | Dráha děleno čas: 150 : 2. | 150/2
Poměr 12 : 8 v základním tvaru | 3 : 2 | 6 : 4 | 4 : 3 | 2 : 3 | Obě čísla vydělíš čtyřmi. | ~12/8
Rozděl 30 v poměru 1 : 2. Kolik je menší část? | 10 | 15 | 20 | 5 | Jsou to 3 stejné díly po 10. | 30/3
Měřítko mapy je 1 : 1 000. Kolik metrů je 5 cm na mapě? | 50 m | 5 m | 500 m | 5 000 m | 5 · 1 000 = 5 000 cm, to je 50 m. | 5*1000/100
3 sešity stojí 45 Kč. Kolik stojí 5 sešitů? | 75 Kč | 60 Kč | 225 Kč | 90 Kč | Jeden stojí 15 Kč. | 45/3*5
Dva dělníci to udělají za 6 dní. Za kolik dní čtyři? | 3 | 12 | 4 | 8 | Dvakrát víc lidí, poloviční čas. | 2*6/4
2 h 15 min v minutách | 135 | 215 | 125 | 75 | 2 · 60 + 15 = 135. | 2*60+15
Cena stoupla z 200 Kč na 250 Kč. O kolik procent? | 25 % | 50 % | 20 % | 80 % | Přibylo 50 a to je čtvrtina z 200. | (250-200)/200*100
20 % čísla je 8. Kolik je celé číslo? | 40 | 16 | 160 | 28 | Pětina je 8, celek je 5 · 8. | 8*5
0,5 hodiny v minutách | 30 | 50 | 5 | 15 | Polovina z 60 minut. | 0.5*60
5 % z 200 | 10 | 40 | 100 | 5 | 1 % jsou 2, takže 5 % je 10. | 0.05*200
36 km/h v metrech za sekundu | 10 m/s | 36 m/s | 6 m/s | 100 m/s | 36 000 metrů děleno 3 600 sekund. | 36000/3600
Petrovi je dvakrát víc než Janě, dohromady mají 18 let. Kolik je Janě? | 6 | 9 | 12 | 3 | Jsou to 3 stejné díly po 6. | 18/3`,
  grafy_logika: r`
Průměr čísel 4, 6 a 8 | 6 | 18 | 5 | 9 | Součet 18 vydělíš třemi. | (4+6+8)/3
2, 5, 8, 11, … Co je další? | 14 | 13 | 15 | 12 | Pokaždé přibydou 3. | 11+3
3, 6, 12, 24, … Co je další? | 48 | 36 | 30 | 27 | Pokaždé dvakrát víc. | 24*2
1, 4, 9, 16, … Co je další? | 25 | 20 | 23 | 24 | Jsou to druhé mocniny, další je 5². | 5*5
20, 17, 14, … Co je další? | 11 | 12 | 10 | 13 | Pokaždé ubydou 3. | 14-3
45 z 90 žáků jezdí autobusem. Kolik je to procent? | 50 % | 45 % | 90 % | 25 % | 45 je polovina z 90. | 45/90*100
Výseč kruhového grafu má 90°. Jaká je to část? | {1/4} | {1/9} | {1/2} | {1/3} | Celý kruh má 360° a 360 : 90 = 4. | 90/360
Kolik stupňů má celý kruhový graf? | 360° | 180° | 100° | 90° | Celý kruh má 360°. | 360
Kolik stupňů má v kruhovém grafu výseč pro 10 %? | 36° | 10° | 90° | 18° | Desetina z 360°. | 360/10
Průměr dvou čísel je 10, jedno je 7. Jaké je druhé? | 13 | 3 | 17 | 10 | Součet musí být 20. | 2*10-7
V pondělí přišlo 12 lidí, v úterý 18. O kolik procent víc? | 50 % | 6 % | 30 % | 150 % | Přibylo 6 a to je polovina z 12. | 6/12*100
Kolik různých dvojic jde vybrat ze tří lidí? | 3 | 6 | 2 | 9 | AB, AC a BC. | 3*2/2
100, 50, 25, … Co je další? | 12,5 | 0 | 10 | 15 | Pokaždé polovina. | 25/2
5 dětí dostalo 1 bod a 5 dětí 3 body. Jaký je průměr? | 2 | 4 | 1,5 | 3 | Dohromady 20 bodů na 10 dětí. | (5*1+5*3)/10
Průměr čísel 10 a 20 | 15 | 30 | 10 | 12 | Leží přesně uprostřed. | (10+20)/2
1, 1, 2, 3, 5, 8, … Co je další? | 13 | 11 | 10 | 16 | Sečteš poslední dvě čísla: 5 + 8. | 5+8
4, 8, 12, … Jaké číslo je na pátém místě? | 20 | 16 | 24 | 15 | Páté je 5 · 4. | 5*4
Z 25 žáků chybí 5. Kolik je to procent? | 20 % | 5 % | 25 % | 80 % | 5 z 25 je pětina. | 5/25*100
Ze 40 žáků má kolo 75 %. Kolik žáků to je? | 30 | 10 | 35 | 25 | Tři čtvrtiny ze 40. | 0.75*40
Součet tří čísel jdoucích po sobě je 15. Jaké je prostřední? | 5 | 4 | 6 | 3 | Prostřední je třetina součtu. | 15/3`,
  konstrukce: r`
Jaká je osa úsečky k té úsečce? | kolmá | rovnoběžná | stejně dlouhá | šikmá | Prochází středem a je kolmá. | text
Kde leží střed kružnice opsané trojúhelníku? | na osách stran | na osách úhlů | na výškách | na těžnicích | Musí být stejně daleko od všech vrcholů. | text
Kde leží střed kružnice vepsané trojúhelníku? | na osách úhlů | na osách stran | na výškách | na těžnicích | Musí být stejně daleko od všech stran. | text
Trojúhelník má všechny vrcholy na kružnici a jedna strana je její průměr. Jaký úhel leží proti ní? | 90° | 60° | 180° | 45° | To je Thaletova věta. | 90
Jaký úhel svírá tečna s poloměrem v bodě dotyku? | 90° | 0° | 45° | 180° | Tečna je na poloměr vždy kolmá. | 90
Co tvoří všechny body, které jsou od bodu S přesně 3 cm? | kružnici | přímku | úsečku | čtverec | Kružnici se středem S a poloměrem 3 cm. | text
Kde leží body stejně daleko od A i od B? | na ose úsečky AB | na úsečce AB | na kružnici kolem A | na přímce AB | Osa úsečky má od obou krajů stejně daleko. | text
Kde leží body stejně daleko od obou ramen úhlu? | na ose úhlu | na jednom rameni | na kružnici | na kolmici k rameni | Osa úhlu ho dělí na dvě stejné části. | text
Jde sestrojit trojúhelník se stranami 3 cm, 4 cm a 8 cm? | ne | ano, jeden | ano, dva | jen pravoúhlý | 3 + 4 je jen 7, strany by se nepotkaly. | text
Jaký úhel svírají úhlopříčky čtverce? | 90° | 45° | 60° | 120° | Úhlopříčky čtverce jsou na sebe kolmé. | 90
Jaké jsou úhlopříčky každého kosočtverce? | na sebe kolmé | stejně dlouhé | rovnoběžné | dlouhé jako strana | Kolmé jsou vždy, stejně dlouhé jen ve čtverci. | text
Po čem měříš vzdálenost bodu od přímky? | po kolmici | po rovnoběžce | po ose úhlu | po kružnici | Nejkratší cesta k přímce je kolmá. | text
Který útvar pomůže narýsovat úhel 60° kružítkem? | rovnostranný trojúhelník | čtverec | obdélník | pravoúhlý trojúhelník | Všechny jeho úhly mají 60°. | text
Osa rozdělí úhel 80°. Kolik má každá část? | 40° | 80° | 160° | 20° | Osa dělí úhel na dvě stejné části. | 80/2
Jaký úhel svírá výška trojúhelníku se stranou, na kterou vede? | 90° | 60° | 45° | 30° | Výška je na stranu kolmá. | 90
Úsečka měří 7 cm. Jak daleko od kraje je střed? | 3,5 cm | 3 cm | 4 cm | 7 cm | Polovina ze 7 cm. | 7/2
Kružnice má poloměr 4 cm. Kolik měří nejdelší tětiva? | 8 cm | 4 cm | 16 cm | 12 cm | Nejdelší tětiva je průměr. | 2*4
Kolik os souměrnosti má čtverec? | 4 | 2 | 1 | 8 | Dvě přes středy stran a dvě úhlopříčky. | 4
Kolik os souměrnosti má rovnostranný trojúhelník? | 3 | 1 | 6 | 2 | Z každého vrcholu jedna. | 3
Který úhel rozpůlíš, když chceš 45°? | 90° | 60° | 180° | 30° | Polovina pravého úhlu je 45°. | 2*45`,
  uhly: r`
Součet úhlů v trojúhelníku | 180° | 360° | 90° | 270° | Platí pro každý trojúhelník. | 180
Součet úhlů ve čtyřúhelníku | 360° | 180° | 540° | 270° | Čtyřúhelník se skládá ze dvou trojúhelníků. | 2*180
Vedlejší úhel k úhlu 70° | 110° | 20° | 70° | 290° | Dohromady mají 180°. | 180-70
Vrcholový úhel k úhlu 35° | 35° | 145° | 55° | 325° | Vrcholové úhly jsou stejné. | 35
Trojúhelník má úhly 50° a 60°. Jaký je třetí? | 70° | 110° | 80° | 250° | 180 − 50 − 60 = 70. | 180-50-60
Úhel v rovnostranném trojúhelníku | 60° | 90° | 45° | 180° | Tři stejné úhly: 180 : 3. | 180/3
Rovnoramenný trojúhelník má u základny úhly 40°. Jaký je třetí? | 100° | 140° | 80° | 60° | 180 − 40 − 40 = 100. | 180-40-40
Pravoúhlý trojúhelník má úhel 30°. Jaký je druhý ostrý? | 60° | 90° | 150° | 45° | Ostré úhly dají dohromady 90°. | 90-30
Kolik úhlových minut má 1°? | 60 | 100 | 30 | 360 | Jako hodina má 60 minut. | 60
2 · 30° 30′ | 61° | 60° | 60° 30′ | 61° 30′ | 60° a 60′, tedy 61°. | 2*30.5
O kolik stupňů se pootočí minutová ručička za 15 minut? | 90° | 15° | 60° | 45° | Čtvrt hodiny je čtvrtina z 360°. | 360/4
Jaký úhel svírají ručičky ve 3:00? | 90° | 30° | 60° | 120° | Tři hodiny po 30°. | 3*30
Souhlasný úhel u rovnoběžek k úhlu 65° | 65° | 115° | 25° | 130° | Souhlasné úhly jsou u rovnoběžek stejné. | 65
Rovnoběžník má úhel 70°. Jaký je sousední? | 110° | 70° | 20° | 90° | Sousední úhly dají dohromady 180°. | 180-70
Polovina úhlu 75° | 37° 30′ | 37° | 35° 30′ | 38° | 37 a půl stupně je 37° 30′. | 75/2
Vnitřní úhel trojúhelníku má 120°. Jaký je vnější u stejného vrcholu? | 60° | 120° | 240° | 30° | Vnitřní a vnější dají dohromady 180°. | 180-120
Kolik stupňů má přímý úhel? | 180° | 90° | 360° | 100° | Jeho ramena tvoří přímku. | 180
90° − 25° 30′ | 64° 30′ | 65° 30′ | 64° | 74° 30′ | 90° je 89° 60′. | 90-25.5
Vnitřní úhel pravidelného šestiúhelníku | 120° | 60° | 90° | 108° | Skládá se ze dvou úhlů po 60°. | 4*180/6
Rovnoramenný trojúhelník má proti základně úhel 80°. Jaký je úhel u základny? | 50° | 100° | 80° | 40° | Zbývá 100° na dva stejné úhly. | (180-80)/2`,
  p5_pocitani: r`
7 · 8 | 56 | 54 | 48 | 63 | Pomůže 7 · 7 = 49 a ještě 7. | 7*8
36 : 4 | 9 | 8 | 6 | 12 | 4 · 9 = 36. | 36/4
2 + 3 · 4 | 14 | 20 | 24 | 9 | Nejdřív násobíš: 3 · 4 = 12. | 2+3*4
600 : 3 | 200 | 20 | 300 | 180 | 6 : 3 = 2, takže 6 stovek : 3 jsou 2 stovky. | 600/3
45 + 38 | 83 | 73 | 82 | 87 | 45 + 40 = 85 a dvě ubereš. | 45+38
100 − 37 | 63 | 73 | 67 | 77 | 100 − 30 = 70 a ještě 7 ubereš. | 100-37
8 · 9 | 72 | 63 | 81 | 64 | 8 · 10 = 80 a jednu osmičku ubereš. | 8*9
(10 − 4) · 5 | 30 | 25 | 35 | 20 | Nejdřív závorka: 6 · 5. | (10-4)*5
20 − 12 : 4 | 17 | 2 | 8 | 16 | Nejdřív dělíš: 12 : 4 = 3. | 20-12/4
25 · 4 | 100 | 80 | 120 | 90 | Dvakrát 25 je 50, čtyřikrát 100. | 25*4
Doplň číslo: ☐ + 15 = 40 | 25 | 55 | 35 | 15 | 40 − 15 = 25. | 0=x+15-40
Doplň číslo: ☐ · 6 = 42 | 7 | 8 | 36 | 6 | 42 : 6 = 7. | 0=x*6-42
Doplň číslo: 56 : ☐ = 8 | 7 | 6 | 9 | 48 | 7 · 8 = 56. | 0=56/x-8
320 · 10 | 3 200 | 32 000 | 330 | 3 020 | Přidáš jednu nulu. | 320*10
Polovina z 90 | 45 | 40 | 50 | 180 | 45 + 45 = 90. | 90/2
Trojnásobek čísla 12 | 36 | 15 | 24 | 32 | 3 · 12 = 36. | 3*12
480 : 8 | 60 | 6 | 50 | 80 | 48 : 8 = 6, takže 480 : 8 = 60. | 480/8
0 · 15 + 5 | 5 | 0 | 20 | 15 | Nula krát cokoli je nula. | 0*15+5
1 000 − 250 | 750 | 850 | 650 | 1 250 | 1 000 − 200 = 800 a ještě 50 ubereš. | 1000-250
54 : 9 + 4 | 10 | 6 | 9 | 13 | Nejdřív dělíš: 54 : 9 = 6. | 54/9+4`,
  p5_jednotky: r`
3 m v centimetrech | 300 cm | 30 cm | 3 000 cm | 103 cm | Jeden metr má 100 cm. | 3*100
1 h 20 min v minutách | 80 | 120 | 100 | 60 | Hodina má 60 minut a k tomu 20. | 60+20
2 kg v gramech | 2 000 g | 200 g | 20 000 g | 20 g | Kilogram má 1 000 g. | 2*1000
1 m 20 cm v centimetrech | 120 cm | 1 020 cm | 102 cm | 12 cm | Metr má 100 cm a k tomu 20. | 100+20
Kolik minut je půl hodiny? | 30 | 50 | 15 | 20 | Polovina ze 60 minut. | 60/2
Kolik minut je čtvrt hodiny? | 15 | 25 | 20 | 45 | 60 : 4 = 15. | 60/4
5 km v metrech | 5 000 m | 500 m | 50 m | 50 000 m | Kilometr má 1 000 m. | 5*1000
Film začal v 17:30 a trval 40 minut. Kdy skončil? | 18:10 | 18:20 | 18:00 | 17:50 | Do 18:00 je 30 minut a ještě 10. | 17*60+30+40
4 l v decilitrech | 40 dl | 4 dl | 400 dl | 14 dl | Litr má 10 dl. | 4*10
Rohlík stojí 4 Kč. Kolik stojí 7 rohlíků? | 28 Kč | 24 Kč | 11 Kč | 32 Kč | 7 · 4 = 28. | 7*4
Nákup stojí 64 Kč, platíš stokorunou. Kolik ti vrátí? | 36 Kč | 46 Kč | 34 Kč | 44 Kč | 100 − 64 = 36. | 100-64
60 mm v centimetrech | 6 cm | 600 cm | 60 cm | 16 cm | Centimetr má 10 mm. | 60/10
Kolik hodin mají 2 dny? | 48 | 24 | 12 | 20 | Den má 24 hodin. | 2*24
Kolik sekund jsou 3 minuty? | 180 | 90 | 300 | 30 | Minuta má 60 sekund. | 3*60
Kilogram jablek stojí 30 Kč. Kolik stojí půl kilogramu? | 15 Kč | 60 Kč | 10 Kč | 20 Kč | Polovina z 30. | 30/2
700 cm v metrech | 7 m | 70 m | 17 m | 5 m | Každých 100 cm je 1 m. | 700/100
Je 9:10 a vlak jede v 9:45. Za kolik minut? | 35 | 55 | 45 | 25 | 45 − 10 = 35. | 45-10
Kolik dní mají 3 týdny? | 21 | 15 | 30 | 18 | 3 · 7 = 21. | 3*7
Máš dvě dvacetikoruny a jednu pětikorunu. Kolik je to? | 45 Kč | 25 Kč | 40 Kč | 50 Kč | 20 + 20 + 5 = 45. | 2*20+5
3 t v kilogramech | 3 000 kg | 300 kg | 30 kg | 30 000 kg | Tuna má 1 000 kg. | 3*1000`,
  p5_slovni: r`
Petr má 12 kuliček, Jana o 5 víc. Kolik má Jana? | 17 | 7 | 60 | 29 | O 5 víc znamená přičíst: 12 + 5. | 12+5
Eva má 8 známek, Adam dvakrát víc. Kolik mají dohromady? | 24 | 16 | 10 | 18 | Adam má 16 a k tomu 8. | 8+16
Kolik bonbonů je v 5 pytlících po 6? | 30 | 11 | 25 | 36 | 5 · 6 = 30. | 5*6
28 dětí se rozdělí do 4 stejných skupin. Kolik je v jedné? | 7 | 6 | 8 | 24 | 28 : 4 = 7. | 28/4
Robot vyrobí 4 kostky za minutu. Za kolik minut jich vyrobí 20? | 5 | 80 | 16 | 24 | 20 : 4 = 5. | 20/4
Tomášovi je 10 let, sestra je o 3 roky mladší. Kolik jí bude za 2 roky? | 9 | 7 | 5 | 15 | Teď je jí 7 a za dva roky 9. | 10-3+2
Myslím si číslo. Když přičtu 6, mám 20. Které to je? | 14 | 26 | 12 | 16 | 20 − 6 = 14. | 0=x+6-20
Kolik je třikrát víc než 9? | 27 | 12 | 3 | 18 | 3 · 9 = 27. | 3*9
Ve třídě je 24 dětí, dívek o 4 víc než chlapců. Kolik je chlapců? | 10 | 14 | 12 | 20 | 24 − 4 = 20 a z toho polovina. | (24-4)/2
4 stejná závaží váží 200 g. Kolik váží jedno? | 50 g | 800 g | 40 g | 196 g | 200 : 4 = 50. | 200/4
Pekař upeče za 3 hodiny 60 housek. Kolik za hodinu? | 20 | 180 | 30 | 57 | 60 : 3 = 20. | 60/3
3 sešity stojí 36 Kč. Kolik stojí jeden? | 12 Kč | 9 Kč | 33 Kč | 18 Kč | 36 : 3 = 12. | 36/3
Dvě stejná čísla dají dohromady 50. Jaké je jedno z nich? | 25 | 100 | 20 | 10 | Polovina z 50. | 50/2
V řadě stojí 5 stromů. Kolik je mezi nimi mezer? | 4 | 5 | 6 | 10 | Mezer je vždy o jednu míň než stromů. | 5-1
Dnes je středa. Který den bude za 3 dny? | sobota | pátek | neděle | čtvrtek | Čtvrtek, pátek, sobota. | text
Kolik dvojciferných čísel složíš z číslic 1 a 2, když každou použiješ jednou? | 2 | 1 | 4 | 3 | Jen 12 a 21. | 2
Kniha má 80 stran, přečteno je 35. Kolik stran zbývá? | 45 | 55 | 115 | 50 | 80 − 35 = 45. | 80-35
Babičce je 63 let, maminka je o 25 let mladší. Kolik je mamince? | 38 | 42 | 48 | 88 | 63 − 25 = 38. | 63-25
6 dětí dalo každé 10 Kč, dárek stál 45 Kč. Kolik zbylo? | 15 Kč | 5 Kč | 25 Kč | 60 Kč | Vybralo se 60 Kč a 60 − 45 = 15. | 6*10-45
Polovina čísla je 9. Jaké je to číslo? | 18 | 3 | 11 | 12 | 2 · 9 = 18. | 2*9`,
  p5_zlomky: r`
Polovina ze 48 | 24 | 12 | 26 | 96 | 24 + 24 = 48. | 48/2
Třetina ze 30 | 10 | 15 | 27 | 3 | 30 : 3 = 10. | 30/3
Čtvrtina z 20 | 5 | 4 | 16 | 10 | 20 : 4 = 5. | 20/4
{3/4} z 8 | 6 | 2 | 4 | 5 | Čtvrtina jsou 2 a tři čtvrtiny 6. | 3/4*8
{2/3} z 12 | 8 | 4 | 6 | 9 | Třetina jsou 4 a dvě třetiny 8. | 2/3*12
Čtvrtina čísla je 5. Jaké je celé číslo? | 20 | 25 | 9 | 10 | Celek jsou čtyři čtvrtiny: 4 · 5. | 4*5
Pizza měla 8 stejných dílků, 3 jsou snědené. Jaká část zbyla? | {5/8} | {3/8} | {8/5} | {5/3} | Zbylo 5 dílků z 8. | 5/8
Kolik čtvrtin má celek? | 4 | 1 | 2 | 8 | Proto se jim říká čtvrtiny. | 4
Kolik osmin je polovina? | 4 | 2 | 8 | 6 | Celek má osm osmin, polovina čtyři. | 8/2
{1/5} ze 100 | 20 | 5 | 25 | 50 | 100 : 5 = 20. | 100/5
Kolik je o čtvrtinu víc než 12? | 15 | 16 | 3 | 9 | Čtvrtina z 12 jsou 3 a 12 + 3 = 15. | 12+12/4
Kolik je o třetinu míň než 9? | 6 | 3 | 12 | 5 | Třetina z 9 jsou 3 a 9 − 3 = 6. | 9-9/3
Co je polovina z poloviny? | čtvrtina | třetina | osmina | celek | Celek se tak rozdělí na čtyři díly. | text
{2/5} z 10 | 4 | 2 | 5 | 6 | Pětina jsou 2 a dvě pětiny 4. | 2/5*10
Vybarvené jsou 2 dílky ze 6. Jaká je to část? | {2/6} | {6/2} | {2/4} | {4/6} | Dole je, kolik je dílků celkem. | 2/6
Třetina dětí ve skupině jsou 4 děti. Kolik je všech? | 12 | 7 | 16 | 8 | Tři třetiny: 3 · 4. | 3*4
Z 20 bonbonů je čtvrtina snědená. Kolik jich zbylo? | 15 | 5 | 16 | 10 | Čtvrtina je 5 a 20 − 5 = 15. | 20-20/4
{1/10} ze 200 | 20 | 10 | 2 | 190 | 200 : 10 = 20. | 200/10
Kolik minut jsou {3/4} hodiny? | 45 | 30 | 34 | 40 | Čtvrthodina má 15 minut, třikrát je to 45. | 3/4*60
Dvě třetiny čísla jsou 10. Kolik je jedna třetina? | 5 | 20 | 15 | 30 | Polovina z 10. | 10/2`,
  p5_obsah: r`
Obvod čtverce se stranou 5 cm | 20 cm | 10 cm | 25 cm | 15 cm | Čtyři stejné strany: 4 · 5. | 4*5
Obsah čtverce se stranou 6 cm | 36 cm² | 24 cm² | 12 cm² | 30 cm² | Strana krát strana: 6 · 6. | 6*6
Obvod obdélníku se stranami 3 cm a 7 cm | 20 cm | 10 cm | 21 cm | 14 cm | 3 + 7 = 10 a to dvakrát. | 2*(3+7)
Obsah obdélníku se stranami 4 cm a 8 cm | 32 cm² | 24 cm² | 12 cm² | 16 cm² | 4 · 8 = 32. | 4*8
Čtverec má obvod 36 cm. Kolik měří strana? | 9 cm | 6 cm | 18 cm | 12 cm | 36 : 4 = 9. | 36/4
Čtverec má obsah 49 cm². Kolik měří strana? | 7 cm | 14 cm | 8 cm | 9 cm | 7 · 7 = 49. | Math.sqrt(49)
Obdélník má obsah 24 cm² a jednu stranu 4 cm. Druhá strana? | 6 cm | 20 cm | 8 cm | 12 cm | 24 : 4 = 6. | 24/4
Trojúhelník má všechny strany 8 cm. Jaký má obvod? | 24 cm | 16 cm | 64 cm | 32 cm | 3 · 8 = 24. | 3*8
Trojúhelník se třemi stejnými stranami má obvod 30 cm. Strana? | 10 cm | 15 cm | 6 cm | 90 cm | 30 : 3 = 10. | 30/3
Obdélník má obvod 18 cm a jednu stranu 5 cm. Druhá strana? | 4 cm | 13 cm | 8 cm | 9 cm | Obě strany dají polovinu obvodu, tedy 9 cm. | 18/2-5
Kolik čtverečků 1 cm × 1 cm se vejde do obdélníku 5 cm × 3 cm? | 15 | 8 | 16 | 12 | Tři řady po pěti. | 5*3
Dva čtverce se stranou 3 cm dáš těsně vedle sebe. Obvod obdélníku? | 18 cm | 24 cm | 12 cm | 15 cm | Má strany 6 cm a 3 cm. | 2*(6+3)
Čtverec má stranu 10 cm. Jaký má obvod? | 40 cm | 100 cm | 20 cm | 30 cm | 4 · 10 = 40. | 4*10
Čtverec má obsah 9 cm². Jaký má obvod? | 12 cm | 9 cm | 36 cm | 18 cm | Strana je 3 cm a 4 · 3 = 12. | 4*Math.sqrt(9)
Čtverec má obsah 16 cm². Jaký obsah má jeho polovina? | 8 cm² | 4 cm² | 32 cm² | 12 cm² | 16 : 2 = 8. | 16/2
Ze čtverce se stranou 4 cm vystřihneš v rohu čtvereček se stranou 1 cm. Kolik zbude? | 15 cm² | 16 cm² | 12 cm² | 14 cm² | 16 − 1 = 15. | 4*4-1
Ze čtverce se stranou 4 cm vystřihneš v rohu čtvereček se stranou 1 cm. Jaký má zbytek obvod? | 16 cm | 12 cm | 14 cm | 15 cm | Hrana jen zahne dovnitř, délka zůstane stejná. | 4*4
V jakých jednotkách se měří obsah? | cm² | cm | kg | l | Počítáš čtverečky, proto centimetry čtvereční. | text
Záhon má strany 10 m a 2 m. Kolik metrů plotu je kolem? | 24 m | 20 m | 12 m | 22 m | 10 + 2 = 12 a to dvakrát. | 2*(10+2)
Obdélník má strany 9 cm a 1 cm. Čtverec má stejný obsah. Jakou má stranu? | 3 cm | 5 cm | 9 cm | 4 cm | Obsah je 9 cm² a 3 · 3 = 9. | Math.sqrt(9*1)`,
  p5_telesa: r`
Kolik hran má krychle? | 12 | 8 | 6 | 4 | 4 dole, 4 nahoře a 4 svislé. | 4+4+4
Kolik vrcholů má krychle? | 8 | 6 | 12 | 4 | 4 dole a 4 nahoře. | 4+4
Kolik stěn má kvádr? | 6 | 4 | 8 | 12 | Dole, nahoře a čtyři kolem. | 6
Z kolika krychliček 1 cm postavíš krychli s hranou 2 cm? | 8 | 4 | 6 | 2 | Dvě vrstvy po čtyřech. | 2*2*2
Kvádr má 3 vrstvy a v každé 4 krychličky. Kolik jich je? | 12 | 7 | 16 | 24 | 3 · 4 = 12. | 3*4
Kolik os souměrnosti má čtverec? | 4 | 2 | 1 | 8 | Dvě přes středy stran a dvě úhlopříčky. | 4
Kolik os souměrnosti má obdélník, který není čtverec? | 2 | 4 | 1 | 3 | Jen přes středy stran, úhlopříčky ne. | 2
Kolik os souměrnosti má kruh? | nekonečně mnoho | jednu | čtyři | žádnou | Každá přímka přes střed je osa. | text
Kolik os souměrnosti má trojúhelník se třemi stejnými stranami? | 3 | 1 | 2 | 6 | Z každého vrcholu jedna. | 3
Krychle má hranu 5 cm. Kolik měří všechny hrany dohromady? | 60 cm | 30 cm | 25 cm | 40 cm | 12 hran po 5 cm. | 12*5
Jaký tvar má stěna krychle? | čtverec | trojúhelník | kruh | šestiúhelník | Všechny hrany krychle jsou stejné. | text
Postavíš 5 kostek na sebe. Kolik čtverečků vidíš shora? | 1 | 5 | 4 | 6 | Shora vidíš jen tu horní. | 1
Které písmeno má svislou osu souměrnosti? | A | F | L | G | Levá půlka A je zrcadlo pravé. | text
Které písmeno má vodorovnou osu souměrnosti? | E | A | L | F | Horní půlka E je zrcadlo dolní. | text
Krychle je ze 27 krychliček (3 × 3 × 3). Kolik jich je ve spodní vrstvě? | 9 | 3 | 27 | 6 | 3 · 3 = 9. | 3*3
Kolik krychliček má krychle 3 × 3 × 3? | 27 | 9 | 18 | 12 | Tři vrstvy po devíti. | 3**3
Máš 5 krychliček. Kolik jich chybí do krychle 2 × 2 × 2? | 3 | 5 | 8 | 4 | Potřebuješ 8 a 8 − 5 = 3. | 8-5
Kvádr je dlouhý 4, široký 2 a vysoký 3 krychličky. Kolik jich má? | 24 | 9 | 14 | 12 | Vrstva má 8 krychliček a vrstvy jsou tři. | 4*2*3
Kvádr je dlouhý 4, široký 2 a vysoký 1 krychličku. Kolik jich má? | 8 | 7 | 6 | 10 | 4 · 2 = 8. | 4*2*1
Protější stěny hrací kostky dávají dohromady 7. Co je naproti dvojce? | 5 | 4 | 6 | 3 | 7 − 2 = 5. | 7-2`,
  p5_rysovani: r`
Jaký úhel svírají dvě kolmé přímky? | pravý | ostrý | tupý | přímý | Kolmé přímky tvoří pravý úhel. | text
Kolikrát se protnou dvě různé rovnoběžky? | ani jednou | jednou | dvakrát | třikrát | Jsou od sebe všude stejně daleko. | text
Kružnice má poloměr 3 cm. Jaký má průměr? | 6 cm | 3 cm | 9 cm | 12 cm | Průměr jsou dva poloměry. | 2*3
Kružnice má mít průměr 10 cm. Na kolik rozevřeš kružítko? | 5 cm | 10 cm | 20 cm | 15 cm | Kružítko se rozevírá na poloměr. | 10/2
Úsečka měří 8 cm. Jak daleko od kraje je její střed? | 4 cm | 8 cm | 2 cm | 6 cm | Polovina z 8 cm. | 8/2
Jak se označují body? | velkým písmenem | malým písmenem | číslem | šipkou | Třeba A, B nebo S. | text
Jak se označují přímky? | malým písmenem | velkým písmenem | číslem | tečkou | Třeba p nebo q. | text
Jaké jsou k sobě sousední strany čtverce? | kolmé | rovnoběžné | různě dlouhé | šikmé | V každém rohu je pravý úhel. | text
Jaké jsou k sobě protější strany obdélníku? | rovnoběžné | kolmé | různě dlouhé | šikmé | Jsou stejně dlouhé a nikdy se neprotnou. | text
Kolik úhlopříček má čtverec? | 2 | 4 | 1 | 3 | Z A do C a z B do D. | 2
Kolik pravých úhlů má obdélník? | 4 | 2 | 1 | 3 | V každém rohu jeden. | 4
Kolik krajních bodů má přímka? | 0 | 1 | 2 | 3 | Pokračuje na obě strany bez konce. | 0
Kolik krajních bodů má polopřímka? | 1 | 2 | 0 | 3 | Má začátek, ale nemá konec. | 1
Jde narýsovat trojúhelník se stranami 2 cm, 3 cm a 6 cm? | ne | ano, jeden | ano, dva | jen pravoúhlý | 2 + 3 je jen 5, strany by se nepotkaly. | text
Čím narýsuješ pravý úhel nejpřesněji? | trojúhelníkem s ryskou | volnou rukou | mincí | gumou | Rysku přiložíš na přímku. | text
Jak daleko od středu jsou body na kružnici? | všechny stejně | každý jinak | horní nejdál | dolní nejdál | Té vzdálenosti se říká poloměr. | text
Obdélník ABCD. Která strana je naproti AB? | CD | BC | AD | AC | AB a CD jsou protější strany. | text
Čtverec ABCD. Do kterého bodu vede úhlopříčka z A? | C | B | D | S | Do protějšího vrcholu, ne do sousedního. | text
Bod B leží mezi A a C. AB měří 6 cm, BC 4 cm. Kolik měří AC? | 10 cm | 2 cm | 5 cm | 24 cm | Úsečky na sebe navazují: 6 + 4. | 6+4
Dvě kružnice mají stejný střed a poloměry 2 cm a 5 cm. Jak daleko jsou od sebe? | 3 cm | 7 cm | 10 cm | 2 cm | 5 − 2 = 3. | 5-2`,
  p5_grafy: r`
2, 5, 8, 11, … Co je další? | 14 | 13 | 12 | 15 | Pokaždé přibydou 3. | 11+3
5, 10, 20, 40, … Co je další? | 80 | 50 | 60 | 45 | Pokaždé dvakrát víc. | 40*2
30, 26, 22, … Co je další? | 18 | 20 | 16 | 19 | Pokaždé ubydou 4. | 22-4
Jeden obrázek v grafu znamená 5 dětí. Kolik dětí jsou 4 obrázky? | 20 | 9 | 4 | 25 | 4 · 5 = 20. | 4*5
Jeden dílek na ose je 10. Sloupec má tři a půl dílku. Kolik ukazuje? | 35 | 30 | 40 | 13 | Tři dílky jsou 30 a půlka 5. | 3.5*10
V pondělí přišlo 14 dětí, v úterý 9. O kolik víc v pondělí? | 5 | 23 | 6 | 4 | 14 − 9 = 5. | 14-9
Z 30 dětí 12 plave, 10 hraje fotbal a ostatní tančí. Kolik tančí? | 8 | 22 | 18 | 20 | 30 − 12 − 10 = 8. | 30-12-10
1, 2, 4, 7, 11, … Co je další? | 16 | 15 | 14 | 18 | Přibývá 1, 2, 3, 4 a teď 5. | 11+5
Korálky se střídají: červený, modrý, červený, modrý… Jaký je sedmý? | červený | modrý | žlutý | zelený | Každý lichý je červený. | text
Řádek tabulky má součet 40. Vidíš v něm 15 a 10. Co chybí? | 15 | 25 | 35 | 65 | 40 − 25 = 15. | 40-15-10
Nejvyšší sloupec ukazuje 18, nejnižší 7. Jaký je rozdíl? | 11 | 25 | 12 | 10 | 18 − 7 = 11. | 18-7
Celý obrázek znamená 10 dětí. Co znamená půlka obrázku? | 5 dětí | 10 dětí | 20 dětí | 2 děti | Polovina z 10. | 10/2
Jeden čtverec ze sirek má 4 sirky, dva vedle sebe 7. Kolik mají tři? | 10 | 12 | 11 | 8 | Každý další čtverec přidá 3 sirky. | 7+3
3, 6, 9, … Jaké číslo je na desátém místě? | 30 | 27 | 33 | 13 | Desáté je 10 · 3. | 10*3
3 lístky po 50 Kč a 2 lístky po 30 Kč. Kolik stojí všechny? | 210 Kč | 80 Kč | 160 Kč | 180 Kč | 150 + 60 = 210. | 3*50+2*30
1, 3, 6, 10, … Co je další? | 15 | 14 | 13 | 16 | Přibývá 2, 3, 4 a teď 5. | 10+5
100, 90, 70, 40, … Co je další? | 0 | 10 | 20 | 30 | Ubývá 10, 20, 30 a teď 40. | 40-40
Sloupec končí přesně mezi 40 a 60. Kolik ukazuje? | 50 | 45 | 55 | 100 | Uprostřed je 50. | (40+60)/2
Za tři dny přišlo 10, 12 a 8 lidí. Kolik dohromady? | 30 | 28 | 32 | 20 | 10 + 12 + 8 = 30. | 10+12+8
Eva má v grafu 8 bodů, Jan dvakrát víc. Kolik má Jan? | 16 | 10 | 4 | 24 | 2 · 8 = 16. | 2*8`,
};
