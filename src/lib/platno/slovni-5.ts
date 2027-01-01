import type { Scenar } from "./typy";
import { cesky, sestavDilky, type Dil, type KrokDilku, type Stav } from "./dilky";
import { obrazPasku } from "./procenta";

/**
 * Slovní úlohy 5. třídy na pásky: dva údaje, tempo, věk a hmotnosti. Počítá se s čísly ze zadání, bez x a bez zlomků.
 * Výsledky, rovnosti, čísla ze zadání i čitelnost hlídá e2e/platno-slovni5.spec.ts.
 *
 * Obrázek je zapsaný textem: řádky dělí „|“, kousky mezera. `35` kousek s číslem, `+12` navíc, `-6` škrtnutý, `?47` zatím neznámý
 * (po výpočtu se číslo ukáže), `_47` bez popisku, `3*18` tři stejné, `400:med` vlastní popisek. „=>“ odděluje stav před výpočtem a po něm.
 */
type Otazka = NonNullable<KrokDilku["otazka"]>;
/** [text, otázka, obrázek, řádky] nebo [text, výpočet, výsledek, poznámka, obrázek] */
type K = [string, Otazka, string, [string, string][]?] | [string, string, number | string, string, string];
interface Uloha { jm: string[]; start: string; kroky: K[]; ptaSe: string; odpoved: string; zk: string[]; rada: string; pozor: string; vice?: boolean; vyber?: boolean }

const KOUSEK = /^(?:(\d+)\*)?([+-]?)([?_]?)(\d+)(?::(.+))?$/;
const radky = (s: string): Dil[][] => s.split("|").map((r) => r.trim().split(/\s+/).filter(Boolean).flatMap((k) => {
  const m = k.match(KOUSEK);
  if (!m) throw new Error(`kousek ${k}`);
  const t = m[3] === "?" ? "?" : m[3] === "_" ? undefined : m[5]?.replace(/_/g, " ") ?? cesky(Number(m[4]));
  return Array.from({ length: Number(m[1] ?? 1) }, () => ({ w: Number(m[4]), ...(t ? { t } : {}), ...(m[2] === "+" ? { navic: true } : {}), ...(m[2] === "-" ? { navic: true, pryc: true } : {}) }));
}));
const po = (s: string) => s.replace(/\?(\d+)/g, "$1");

function slozit(u: Uloha): Scenar {
  const delka = (r: Dil[]) => r.reduce((a, d) => a + (d.w ?? 1), 0);
  const vsechny = [u.start, ...u.kroky.map((k) => (Array.isArray(k[1]) ? k[2] : k[4]) as string)].flatMap((s) => s.split("=>")), W = Math.max(...vsechny.flatMap(radky).map(delka));
  // popisek se musí vejít, proto má krátký kousek nejmenší šířku (i otazník už podle čísla, které ho vystřídá)
  const sirky = (s: string): Dil[][] => { const cisla = radky(po(s)); return radky(s).map((r, i) => r.map((d, j) => ({ ...d, w: Math.max(d.w ?? 1, d.t ? W * (0.055 + 0.045 * (cisla[i][j].t ?? "").length) : W * 0.03) }))); };
  const sirka = Math.max(...vsechny.flatMap(sirky).map(delka)), stav = (s: string): Stav => ({ rady: sirky(s) });
  const kroky: KrokDilku[] = u.kroky.map((k, i) => {
    const pred = i === 0 ? { pred: stav(u.start) } : {};
    if (Array.isArray(k[1])) return { text: k[0], otazka: k[1], ...pred, stavy: [stav(k[2] as string)], radky: (k[3] as [string, string][] | undefined)?.map(([vypocet, poznamka]) => ({ vypocet, poznamka })) };
    const [pred2, po2] = (k[4] as string).split("=>");
    return { text: k[0], pocet: { l: k[1] as string, v: k[2] as number, poznamka: (k[3] as string) || undefined, kde: stav(pred2), po: stav(po(po2 ?? pred2)) } };
  });
  return sestavDilky({
    nazev: "Slovní úloha", plan: { jmena: u.jm, sirka }, obraz: obrazPasku, kroky, ptaSe: u.ptaSe, odpoved: u.odpoved, viceOtazek: u.vice, vyber: u.vyber,
    zkouska: u.zk.map((vypocet) => ({ vypocet, poznamka: "sedí" })), rada: u.rada, pozor: u.pozor,
  });
}

// ───── opakující se typy ─────
interface Slova { jm: [string, string]; text: string; proc: string; ptaSe: string; odpoved: string; pozor?: string; vyber?: boolean }
/** „Za minutu 6, kolik za 8 minut?“ */
const krat = (n: number, a: number, u: Slova): Uloha => ({
  jm: u.jm, start: `${a} |`, ptaSe: u.ptaSe, odpoved: u.odpoved, zk: [`${cesky(n * a)} : ${n} = ${a}`], rada: "Nakresli si, kolikrát se stejné množství opakuje.", pozor: u.pozor ?? "Čísla ze zadání nesčítej. Stejné množství se opakuje, proto se násobí.",
  kroky: [[u.text, ["Jak zjistíš, kolik to bude celkem?", [`${n} · ${a}`, `${n} + ${a}`, `${Math.max(n, a)} − ${Math.min(n, a)}`], u.proc, `Sčítat ani odčítat tahle dvě čísla nejde. ${u.proc}`], `${a} | ${n}*${a}`], ["V obrázku je stejný kousek pořád dokola.", `${n} · ${a}`, n * a, "", `${a} | ${n}*${a}`]],
});
/** „Za hodinu 8, za kolik hodin 56?“ */
const vejde = (c: number, a: number, u: Slova): Uloha => ({
  jm: u.jm, start: `${a} | ${c}`, ptaSe: u.ptaSe, odpoved: u.odpoved, zk: [`${c / a} · ${a} = ${cesky(c)}`], rada: "Zjisti, kolikrát se menší číslo vejde do většího.", pozor: u.pozor ?? "Tady se nenásobí. Celek už znáš a hledáš, kolikrát se do něj kousek vejde.",
  kroky: [[u.text, ["Co potřebuješ zjistit?", [`kolikrát se ${a} vejde do ${c}`, `o kolik je ${c} víc než ${a}`, `kolik je ${c} krát ${a}`], u.proc, `Celek je ${c}. Postupně z něj ubíráš po ${a}.`], `${a} | ${a} _${c - a}`], ["Celý pásek rozděl na stejné kousky.", `${cesky(c)} : ${a}`, c / a, "", `${a} | ${c} => ${a} | ${c / a}*${a}`]],
});
/** „Tři stejné váží 450, kolik jeden?“ */
const casti = (c: number, n: number, slovy: string, u: Slova): Uloha => ({
  jm: u.jm, start: `${c} |`, ptaSe: u.ptaSe, odpoved: u.odpoved, zk: [`${n} · ${c / n} = ${cesky(c)}`], rada: "Celek rozděl na stejné části.", pozor: u.pozor ?? "Jedna část musí vyjít menší než celek.",
  kroky: [[u.text, ["Co uděláš s celkem?", [`rozdělím ho na ${slovy}`, `vynásobím ho číslem ${n}`, `odečtu od něj ${n}`], u.proc, `Části jsou stejné a dohromady dají celek. ${u.proc}`], `${c} | ${n}*?${c / n}`], ["Spočítej jednu část.", `${cesky(c)} : ${n}`, c / n, "", `${c} | ${n}*?${c / n}`]],
});
/** „Přibude 1 dívka a 2 chlapci, tím o osminu víc“ (přiřazování, plátno dovede k první otázce). */
const castTridy = (a: [number, string], b: [number, string], n: number, slovy: string, o: { kde: string; odejde?: boolean }): Uloha => {
  const m = a[0] + b[0], c = n * m, zmena = o.odejde ? "odejde" : "přibude";
  return {
    jm: ["teď", "potom"], start: `${c}:všechny_děti |`, vyber: true, ptaSe: `Kolik dětí je teď ${o.kde}?`, odpoved: `Teď je ${o.kde} ${c} dětí. Další otázky spočítáš z toho.`, zk: [`${c} : ${n} = ${m}`],
    rada: `Zjisti, kolik dětí ${zmena}. Je to přesně jedna ${slovy}.`, pozor: `${slovy[0].toUpperCase()}${slovy.slice(1)} se počítá z počtu dětí teď, ne až po změně.`,
    kroky: [
      [`Nejdřív spočítej děti, které ${o.odejde ? "odejdou" : "přibudou"}: ${a[1]} a ${b[1]}.`, ["Jaká část počtu dětí to je?", [`jedna ${slovy}`, "polovina", `${n} dětí`], `Tak je to v zadání: počet se ${o.odejde ? "sníží" : "zvýší"} právě o ni.`, "Podívej se na poslední větu zadání před otázkami."], `${n}*_${m} | ${o.odejde ? `${n - 1}*_${m} -?${m}` : `${n}*_${m} +?${m}`}`],
      [`Spočítej, kolik dětí ${zmena}.`, `${a[0]} + ${b[0]}`, m, `to je ${slovy}`, `${n}*_${m} | ${o.odejde ? `${n - 1}*_${m} -?${m}` : `${n}*_${m} +?${m}`} => ${n}*${m} | ${o.odejde ? `${n - 1}*_${m} -${m}` : `${n}*_${m} +${m}`}`],
      [`Všechny děti teď jsou ${n} takových částí.`, `${n} · ${m}`, c, "", `${n}*${m} | ${o.odejde ? `${n - 1}*_${m} -${m}` : `${n}*_${m} +${m}`}`],
    ],
  };
};
const plus = (a: number, b: number): string[] => [`${a} + ${b}`, `${Math.max(a, b)} − ${Math.min(a, b)}`, `${a} · ${b}`];
const minus = (a: number, b: number): string[] => [`${a} − ${b}`, `${a} + ${b}`, `${a} : ${b}`];
const VIC = (o: number): [string, string] => [`O ${o} víc znamená přičíst.`, `O ${o} víc není ${o}krát víc ani míň. Přičítá se.`];
const MIN = (o: number): [string, string] => [`O ${o} méně znamená odečíst.`, `Má toho být méně, proto se ${o} odečítá.`];
const DALSI = "Další otázky spočítáš z toho.";

const ULOHY: Record<string, Uloha> = {
  // ───── dva údaje ─────
  P5_SLO_01: { jm: ["Anička", "Petr"], start: "35 |", kroky: [
    ["Anička má 35 korun. Petr má o 12 korun víc.", ["Jak zjistíš, kolik má Petr?", plus(35, 12), ...VIC(12)], "35 | _35 +12"],
    ["Spočítej, kolik má Petr.", "35 + 12", 47, "Petr", "35 | ?47"], ["Otázka je, kolik mají oba dohromady.", "35 + 47", 82, "", "35 | 47"]],
  ptaSe: "Kolik korun to je?", odpoved: "Dohromady mají 82 korun.", zk: ["82 − 47 = 35"], rada: "Nejdřív zjisti, kolik má Petr. Pak obě částky sečti.", pozor: "Nestačí 35 + 12, to má jen Petr." },
  P5_SLO_05: { jm: ["uloženo", "po nákupu"], start: "40 |", kroky: [
    ["Eva ukládá každý týden 40 korun a trvá to osm týdnů.", ["Kolik korun uložila celkem?", ["8 · 40", "8 + 40", "40"], "Osmkrát po 40 korunách.", "40 korun uložila každý týden, tedy osmkrát."], "8*40 |"],
    ["Spočítej všechny úspory.", "8 · 40", 320, "úspory", "?320 |"], ["Za knihu zaplatila 250 korun.", "320 − 250", 70, "", "320 | ?70 -250"]],
  ptaSe: "Kolik korun zbylo?", odpoved: "Zbylo 70 korun.", zk: ["250 + 70 = 320"], rada: "Spočítej, kolik je v pokladničce po 8 týdnech, a pak odečti knihu.", pozor: "Kniha se odečítá od všech úspor, ne od jednoho týdne." },
  P5_SLO_10: { jm: ["auta", "kola"], start: "4 |", kroky: [
    ["Jelo 6 aut a v každém seděly 4 děti.", ["Kolik dětí jelo v autech?", ["6 · 4", "6 + 4", "6 − 4"], "Šestkrát po čtyřech dětech.", "4 děti byly v každém autě. To je šestkrát po čtyřech."], "6*4 |"],
    ["Spočítej děti v autech.", "6 · 4", 24, "v autech", "?24 |"], ["Další 3 děti jely na kole.", "24 + 3", 27, "", "24 | +3"]],
  ptaSe: "Kolik dětí bylo na výletě?", odpoved: "Na výletě bylo 27 dětí.", zk: ["27 − 3 = 24"], rada: "Nejdřív spočítej děti v autech, pak přidej ty na kole.", pozor: "Nezapomeň na 3 děti, které jely na kole.", vyber: true },
  P5_SLO_16: { jm: ["předtím", "vystoupí", "nastoupí"], start: "28 | |", kroky: [
    ["V autobuse je 28 lidí a 9 jich vystoupí.", ["Jak se počet změní?", ["zmenší se o 9", "zvětší se o 9", "nezmění se"], "Kdo vystoupí, v autobuse už není.", "Lidé, kteří vystoupí, už v autobuse nejsou."], "28 | _19 -9 |"],
    ["Spočítej, kolik lidí zůstalo.", "28 − 9", 19, "zůstalo", "28 | ?19 -9 |"], ["Potom 14 lidí nastoupilo.", "19 + 14", 33, "", "28 | 19 -9 | 19 +14"]],
  ptaSe: "Kolik lidí jede teď?", odpoved: "V autobuse jede 33 lidí.", zk: ["33 − 14 + 9 = 28"], rada: "Jdi postupně: kdo vystoupil, odečti, kdo nastoupil, přičti.", pozor: "Nastoupit znamená přičíst, vystoupit odečíst." },
  P5_SLO_20: { jm: ["sešity", "nákup", "stokoruna"], start: "18 | |", kroky: [
    ["Jeden sešit stojí 18 korun a sešity jsou 3.", ["Kolik stojí všechny sešity?", ["3 · 18", "3 + 18", "18"], "Třikrát po 18 korunách.", "18 korun stojí jen jeden. Sešity jsou tři."], "3*18 | |"],
    ["Spočítej sešity.", "3 · 18", 54, "sešity", "?54 | |"], ["Přidej pastelky za 25 korun.", "54 + 25", 79, "celý nákup", "54 | 54 +25 |"], ["Platí se stokorunou, tedy 100 korunami.", "100 − 79", 21, "", "54 | 54 +25 | 79 +?21"]],
  ptaSe: "Kolik korun vrátili?", odpoved: "Vrátili 21 korun.", zk: ["79 + 21 = 100"], rada: "Spočítej celý nákup a odečti ho od 100 korun.", pozor: "79 korun je cena nákupu, otázka je na vrácené peníze." },
  P5_SLO_29: { jm: ["Pavel", "Jirka"], start: "40:stejně +30 | 40:stejně", kroky: [
    ["Pavel má o 30 korun víc. Teď dá Jirkovi 20 korun.", ["Co se stane?", ["Pavlovi ubude a Jirkovi přibude", "jen Pavlovi ubude", "jen Jirkovi přibude"], "Změní se obě částky, každá o 20 korun.", "Koruny, které Pavel dá, dostane Jirka. Změní se proto obě částky."], "40:stejně +?10 -20 | 40:stejně +20"],
    ["Zjisti, kolik Pavlovi zůstane navíc.", "30 − 20", 10, "Pavel navíc", "40:stejně +?10 -20 | 40:stejně +20"], ["Jirka má teď navíc 20 korun, Pavel jen 10.", "20 − 10", 10, "", "40:stejně +10 | 40:stejně +20"]],
  ptaSe: "O kolik korun má Jirka víc?", odpoved: "Jirka má teď o 10 korun víc.", zk: ["30 − 20 − 20 + 10 = 0"], rada: "Nakresli, co mají oba stejné, a sleduj jen koruny navíc.", pozor: "Když 20 korun přejde od jednoho k druhému, rozdíl se změní o 40." },
  P5_SLO_31: krat(6, 15, { jm: ["1 police", "6 polic"], text: "Na každé polici je 15 knih a polic je 6.", proc: "Na každé ze šesti polic je stejně knih.", ptaSe: "Kolik knih to je?", odpoved: "V knihovně je 90 knih." }),
  P5_SLO_39: { jm: ["nákup", "rozdělení"], start: "29 |", kroky: [
    ["Celý nákup stál 29 korun. Byly v něm 3 housky po 7 korunách a 2 rohlíky.", ["Co z toho spočítáš nejdřív?", ["cenu housek", "cenu jednoho rohlíku", "cenu dvou rohlíků"], "O houskách víš všechno: kolik jich je i kolik stojí jedna.", "O rohlících zatím cenu neznáš. U housek znáš počet i cenu."], "29 | 3*7 _8"],
    ["Spočítej všechny housky.", "3 · 7", 21, "housky", "29 | ?21 _8"], ["Zbytek stály rohlíky.", "29 − 21", 8, "oba rohlíky", "29 | 21 +?8"], ["Rohlíky jsou 2 a stojí stejně.", "8 : 2", 4, "", "29 | 21 +8 => 29 | 21 +4 +4"]],
  ptaSe: "Kolik stojí jeden rohlík?", odpoved: "Jeden rohlík stojí 4 koruny.", zk: ["3 · 7 + 2 · 4 = 29"], rada: "Spočítej housky a odečti je od celého nákupu.", pozor: "8 korun stojí oba rohlíky dohromady.", vyber: true },
  P5_SLO_40: { jm: ["pondělí", "úterý", "středa"], start: "35 | |", kroky: [
    ["V pondělí to bylo 35 korun, v úterý o 15 korun víc.", ["Jak zjistíš úterý?", plus(35, 15), ...VIC(15)], "35 | _35 +15 |"],
    ["Spočítej úterý.", "35 + 15", 50, "úterý", "35 | ?50 |"], ["Ve středu to byla polovina toho, co v úterý.", "50 : 2", 25, "středa", "35 | 25 25 | ?25"], ["Sečti všechny tři dny.", "35 + 50 + 25", 110, "", "35 | 50 | 25"]],
  ptaSe: "Kolik korun Karel uložil?", odpoved: "Za tři dny to bylo 110 korun.", zk: ["110 − 25 − 50 = 35"], rada: "Spočítej postupně úterý a středu, pak všechny dny sečti.", pozor: "Polovina se bere z úterý, ne z pondělí." },
  P5_VIC_03: { jm: ["Kuba", "Eva"], start: "24 |", vice: true, kroky: [
    ["Kuba má 24 kuliček a Eva jich má o 9 víc.", ["Jak zjistíš, kolik má Eva?", plus(24, 9), ...VIC(9)], "24 | _24 +9"], ["Evin pásek je stejný jako Kubův a k tomu 9.", "24 + 9", 33, "", "24 | 24 +9"]],
  ptaSe: "Kolik kuliček má Eva?", odpoved: `Eva má 33 kuliček. Tom jich má o 6 méně než Kuba.`, zk: ["33 − 9 = 24"], rada: "Porovnávej vždy s Kubou, toho znáš přesně.", pozor: "Tom se porovnává s Kubou, ne s Evou." },
  P5_VIC_14: { jm: ["Cyril", "Bára"], start: "21 |", vyber: true, kroky: [
    ["Cyril našel 21 hub. Bára jich našla o 5 méně.", ["Jak zjistíš, kolik jich má Bára?", minus(21, 5).slice(0, 2).concat("21 · 5"), ...MIN(5)], "21 | _16 -5"], ["Bářin pásek je o 5 kratší.", "21 − 5", 16, "", "21 | ?16 -5"]],
  ptaSe: "Kolik hub našla Bára?", odpoved: "Bára našla 16 hub. Anna jich má o 8 více než Bára.", zk: ["16 + 5 = 21"], rada: "Začni u Cyrila, toho znáš přesně.", pozor: "Anna se porovnává s Bárou, ne s Cyrilem." },
  P5_SLV_16: { jm: ["rohlíky", "jogurt"], start: "4 |", kroky: [
    ["Rohlíky jsou 4 a každý stojí 4 koruny.", ["Kolik stojí všechny rohlíky?", ["4 · 4", "4 + 4", "4"], "Čtyřikrát po 4 korunách.", "4 koruny stojí jeden. Rohlíky jsou čtyři."], "4*4 |"],
    ["Spočítej rohlíky.", "4 · 4", 16, "rohlíky", "?16 |"], ["Přidej jogurt za 23 korun.", "16 + 23", 39, "", "16 | +23"]],
  ptaSe: "Kolik korun stál celý nákup?", odpoved: "Vítek zaplatil 39 korun.", zk: ["39 − 23 = 16"], rada: "Nejdřív všechny rohlíky, pak jogurt.", pozor: "Jogurt je jen jeden, ten se nenásobí." },
  P5_SLV_17: { jm: ["Zuzka", "Nela"], start: "21 |", kroky: [
    ["Zuzka získala 21 bodů, Nela o 6 bodů méně.", ["Jak zjistíš body Nely?", ["21 − 6", "21 + 6", "21 · 6"], ...MIN(6)], "21 | _15 -6"],
    ["Spočítej body Nely.", "21 − 6", 15, "Nela", "21 | ?15 -6"], ["Otázka je na obě dohromady.", "21 + 15", 36, "", "21 | 15"]],
  ptaSe: "Kolik bodů to je?", odpoved: "Dohromady získaly 36 bodů.", zk: ["36 − 15 = 21"], rada: "Nejdřív zjisti, kolik bodů má Nela. Pak sčítej.", pozor: "15 bodů má jen Nela, otázka je na obě." },
  P5_SLV_18: { jm: ["chlapci", "dívky"], start: "16 |", kroky: [
    ["Chlapců je 16, dívek o 4 více.", ["Jak zjistíš počet dívek?", plus(16, 4), ...VIC(4)], "16 | _16 +4"],
    ["Spočítej dívky.", "16 + 4", 20, "dívky", "16 | ?20"], ["Otázka je na všechny děti.", "16 + 20", 36, "", "16 | 20"]],
  ptaSe: "Kolik dětí chodí na kroužek?", odpoved: "Na kroužek chodí 36 dětí.", zk: ["36 − 20 = 16"], rada: "Nejdřív zjisti počet dívek, pak sečti všechny děti.", pozor: "Dívek nejsou 4. Je jich o 4 více než chlapců." },
  P5_SLV_19: { jm: ["pátek", "sobota"], start: "7 |", kroky: [
    ["V pátek to bylo 7 km, v sobotu třikrát tolik.", ["Kolik kilometrů to bylo v sobotu?", ["3 · 7", "3 + 7", "7 : 3"], "Třikrát tolik jsou tři stejné kousky.", "Třikrát tolik znamená násobit třemi."], "7 | 3*7"],
    ["Spočítej sobotu.", "3 · 7", 21, "sobota", "7 | ?21"], ["Otázka je, o kolik víc to bylo v sobotu.", "21 − 7", 14, "", "7 | 7 +?14"]],
  ptaSe: "O kolik kilometrů to je?", odpoved: "V sobotu Kuba ujel o 14 km více.", zk: ["7 + 14 = 21"], rada: "Zjisti sobotu a pak oba dny porovnej.", pozor: "21 km je celá sobota, otázka je na rozdíl." },
  P5_SLV_20: { jm: ["na začátku", "zmrzlina", "za pomoc"], start: "80 | |", kroky: [
    ["Na začátku má Karolína 80 korun a zmrzlina stojí 35 korun.", ["Co se stane s penězi?", ["ubude 35 korun", "přibude 35 korun", "nic"], "Za zmrzlinu se platí.", "Zmrzlina se musí zaplatit, peněz ubude."], "80 | _45 -35 |"],
    ["Spočítej, kolik zbylo.", "80 − 35", 45, "po zmrzlině", "80 | ?45 -35 |"], ["Za pomoc doma dostala 50 korun.", "45 + 50", 95, "", "80 | 45 -35 | 45 +50"]],
  ptaSe: "Kolik korun má teď?", odpoved: "Karolína má 95 korun.", zk: ["95 − 50 + 35 = 80"], rada: "Jdi po řadě: nejdřív útrata, potom odměna.", pozor: "Utratit je odečíst, dostat je přičíst." },
  P5_SLV_21: { jm: ["pizzy", "džusy", "celkem"], start: "220 | |", kroky: [
    ["Pizzy jsou 3 po 220 korunách, džusy 4 po 45 korunách.", ["Co spočítáš nejdřív?", ["pizzy zvlášť a džusy zvlášť", "220 + 45", "3 + 4"], "Pizza a džus mají jinou cenu, proto každé zvlášť.", "Ceny ani počty se nedají jen tak sečíst. Každého druhu je jiný počet."], "3*220 | 4*_45 |"],
    ["Spočítej pizzy.", "3 · 220", 660, "pizzy", "?660 | 4*_45 |"], ["Spočítej džusy.", "4 · 45", 180, "džusy", "660 | ?180 |"], ["Dej obojí dohromady.", "660 + 180", 840, "celý nákup", "660 | 180 | ?840"], ["Platí se tisícikorunou.", "1 000 − 840", 160, "", "660 | 180 | 840 +?160"]],
  ptaSe: "Kolik korun jim vrátí?", odpoved: "Vrátí jim 160 korun.", zk: ["840 + 160 = 1 000"], rada: "Spočítej celý nákup a odečti ho od 1 000.", pozor: "840 korun je cena nákupu, ne vrácené peníze." },
  P5_SLV_22: { jm: ["5. A", "5. B", "5. C"], start: "280 | |", kroky: [
    ["Třída 5. A ušla 280 km, 5. B o 65 km více.", ["Jak zjistíš 5. B?", ["280 + 65", "280 − 65", "280 · 65"], ...VIC(65)], "280 | _280 +65 |"],
    ["Spočítej 5. B.", "280 + 65", 345, "5. B", "280 | ?345 |"], ["Třída 5. C ušla o 90 km méně než 5. B.", "345 − 90", 255, "", "280 | 345 | ?255 -90"]],
  ptaSe: "Kolik kilometrů ušla 5. C?", odpoved: "Třída 5. C ušla 255 km.", zk: ["255 + 90 = 345"], rada: "Nejdřív zjisti 5. B, od ní odečítej.", pozor: "5. C se porovnává s 5. B, ne s 5. A." },
  P5_SLV_23: { jm: ["celý výlet", "1. a 2. den"], start: "72 |", kroky: [
    ["Celý výlet má 72 km. První den to bylo 22 km, druhý den o 6 km více.", ["Jak zjistíš druhý den?", plus(22, 6), ...VIC(6)], "72 | 22 _28"],
    ["Spočítej druhý den.", "22 + 6", 28, "2. den", "72 | 22 ?28"], ["Dej oba dny dohromady.", "22 + 28", 50, "za dva dny", "72 | 22 28 => 72 | 50"], ["Zbytek připadá na třetí den.", "72 − 50", 22, "", "72 | 50 +?22"]],
  ptaSe: "Kolik kilometrů zbývá?", odpoved: "Na třetí den zbývá 22 km.", zk: ["22 + 28 + 22 = 72"], rada: "Spočítej první dva dny dohromady a odečti je od celého výletu.", pozor: "Odečíst se musí oba dny, ne jen druhý." },
  P5_SLV_24: { jm: ["kytara", "úspory"], start: "3200 |", kroky: [
    ["Kytara stojí 3 200 korun a našetřeno je 1 400 korun.", ["Co musíš vědět nejdřív?", ["kolik korun ještě chybí", "kolik stojí dvě kytary", "kolik měsíců má rok"], "Šetří se už jen na to, co chybí.", "Část peněz už je našetřená. Zajímá nás jen to, co chybí."], "3200 | 1400 +?1800"],
    ["Spočítej, kolik chybí.", "3 200 − 1 400", 1800, "chybí", "3200 | 1400 +?1800"], ["Každý měsíc přibude 200 korun.", "1 800 : 200", 9, "", "3200 | 1400 +1800 => 3200 | 1400 9*+200"]],
  ptaSe: "Kolik měsíců to bude trvat?", odpoved: "Na kytaru bude mít za 9 měsíců.", zk: ["1 400 + 9 · 200 = 3 200"], rada: "Zjisti, kolik korun chybí, a kolikrát se do toho vejde 200.", pozor: "Nedělí se celá cena, 1 400 korun už je našetřeno." },
  P5_SLV_25: { jm: ["pátek", "sobota", "neděle"], start: "145 | |", kroky: [
    ["V pátek to bylo 145 lístků, v sobotu o 55 více.", ["Jak zjistíš sobotu?", ["145 + 55", "145 − 55", "145 · 55"], ...VIC(55)], "145 | _145 +55 |"],
    ["Spočítej sobotu.", "145 + 55", 200, "sobota", "145 | ?200 |"], ["V neděli to byla polovina soboty.", "200 : 2", 100, "", "145 | 200 | ?100 => 145 | 100 100 | 100"]],
  ptaSe: "Kolik lístků to bylo?", odpoved: "V neděli prodali 100 lístků.", zk: ["2 · 100 = 200"], rada: "Nejdřív zjisti sobotu, z ní pak polovinu.", pozor: "Polovina se bere ze soboty, ne z pátku." },
  P5_SLV_29: { jm: ["Sofie", "Ema"], start: "40:stejně +50 | 40:stejně", kroky: [
    ["Sofie má o 50 samolepek více. Emě jich dá 18.", ["Co se stane?", ["Sofii ubude a Emě přibude", "jen Sofii ubude", "jen Emě přibude"], "Změní se obě množství, každé o 18.", "Samolepky, které Sofie dá, dostane Ema. Změní se obě množství."], "40:stejně +?32 -18 | 40:stejně +18"],
    ["Zjisti, kolik Sofii zůstane navíc.", "50 − 18", 32, "Sofie navíc", "40:stejně +?32 -18 | 40:stejně +18"], ["Ema má teď také něco navíc, 18 samolepek.", "32 − 18", 14, "", "40:stejně +32 | 40:stejně +18"]],
  ptaSe: "O kolik má Sofie stále více?", odpoved: "Sofie má stále o 14 samolepek více.", zk: ["14 + 18 + 18 = 50"], rada: "Sofii 18 ubylo a Emě 18 přibylo. Změň oba pásky.", pozor: "Rozdíl se zmenší dvakrát o 18, ne jen jednou." },
  P5_G07_01: { jm: ["Anička", "Honza"], start: "34 | 19", kroky: [
    ["Anička má 34 samolepek, Honza 19.", ["Jak zjistíš, o kolik má Anička víc?", minus(34, 19).slice(0, 2).concat("34 · 19"), "Porovnáváš dvě čísla, proto odečítáš.", "Sčítáním zjistíš, kolik mají dohromady. Otázka je na rozdíl."], "34 | 19 +?15"], ["Od delšího pásku odečti kratší.", "34 − 19", 15, "", "34 | 19 +?15"]],
  ptaSe: "O kolik samolepek to je?", odpoved: "Anička má o 15 samolepek víc.", zk: ["19 + 15 = 34"], rada: "Porovnej oba pásky a najdi rozdíl.", pozor: "„O kolik víc“ je odčítání." },
  P5_G07_02: { jm: ["5. A", "5. B"], start: "28 |", kroky: [
    ["Z 5. A jelo 28 žáků, z 5. B 24 žáků.", ["Jak zjistíš všechny žáky?", plus(28, 24), "Dohromady znamená sečíst.", "Odčítáním zjistíš rozdíl. Otázka je na všechny dohromady."], "28 | 24"], ["Spoj oba pásky dohromady.", "28 + 24", 52, "", "28 | 24"]],
  ptaSe: "Kolik žáků jelo?", odpoved: "Na výlet jelo 52 žáků.", zk: ["52 − 24 = 28"], rada: "Obě třídy sečti.", pozor: "Pozor na desítku: 8 + 4 = 12." },
  P5_G07_03: { jm: ["hrušky", "jablka"], start: "45 | 17", kroky: [
    ["Hrušek je 45 a jablek 17.", ["Jak zjistíš, o kolik je jablek méně?", ["45 − 17", "45 + 17", "45 · 17"], "Porovnáváš dvě čísla, proto odečítáš.", "Sčítáním zjistíš všechno ovoce. Otázka je na rozdíl."], "45 | 17 +?28"], ["Od delšího pásku odečti kratší.", "45 − 17", 28, "", "45 | 17 +?28"]],
  ptaSe: "O kolik je jablek méně?", odpoved: "Jablek je o 28 méně.", zk: ["17 + 28 = 45"], rada: "Porovnej oba pásky a najdi rozdíl.", pozor: "I „o kolik méně“ je odčítání menšího čísla od většího." },
  P5_G07_04: { jm: ["Tereza", "Filip"], start: "65 |", kroky: [
    ["Tereza má 65 Kč, Filip o 18 Kč víc.", ["Jak zjistíš, kolik má Filip?", ["65 + 18", "65 − 18", "65 · 18"], ...VIC(18)], "65 | _65 +18"], ["Filipův pásek je stejný jako Terezin a k tomu 18.", "65 + 18", 83, "", "65 | 65 +18"]],
  ptaSe: "Kolik korun našetřil Filip?", odpoved: "Filip našetřil 83 Kč.", zk: ["83 − 18 = 65"], rada: "Filip má víc než Tereza, proto přičítej.", pozor: "18 Kč je jen rozdíl, ne celá částka." },
  P5_G07_06: { jm: ["na začátku", "rozdělení"], start: "450 |", kroky: [
    ["Ze 450 Kč šla část na knihu za 185 Kč, část na dvě stejné hry a 25 Kč zbylo.", ["Co z toho byly hry?", ["všechno kromě knihy a zbytku", "všechno kromě knihy", "185 Kč"], "Od 450 odečteš knihu i zbylých 25.", "Zbylých 25 Kč se za hry neutratilo. Odečti je také."], "450 | 185 +?240 25"],
    ["Odečti knihu.", "450 − 185", 265, "po knize", "450 | 185 +?265"], ["Odečti i peníze, které zbyly.", "265 − 25", 240, "obě hry", "450 | 185 +?240 25"], ["Hry jsou 2 a stojí stejně.", "240 : 2", 120, "", "450 | 185 +240 25 => 450 | 185 2*+120 25"]],
  ptaSe: "Kolik stála jedna hra?", odpoved: "Jedna hra stála 120 Kč.", zk: ["185 + 2 · 120 + 25 = 450"], rada: "Od 450 odečti knihu a zbytek. Co zůstane, jsou dvě hry.", pozor: "Nezapomeň odečíst i 25 Kč, které zbyly." },
  P5_G07_40: { jm: ["pěšky", "autobusem"], start: "4 3 | 15", kroky: [
    ["Pěšky to byly 4 km a potom ještě 3 km, autobusem 15 km.", ["Co musíš vědět nejdřív?", ["kolik kilometrů ušli celkem", "jak dlouhý byl celý výlet", "jak rychle jel autobus"], "Pěšky šli dvakrát, obě části patří k sobě.", "Porovnáváš chůzi a autobus. Chůze je ale ve dvou částech."], "4 3 | 15"],
    ["Sečti obě části pěšky.", "4 + 3", 7, "pěšky", "?7 | 15"], ["Porovnej autobus a chůzi.", "15 − 7", 8, "", "7 +?8 | 15"]],
  ptaSe: "O kolik kilometrů to je?", odpoved: "Autobusem jeli o 8 km víc.", zk: ["7 + 8 = 15"], rada: "Sečti všechno, co šli pěšky, a porovnej to s autobusem.", pozor: "Pěšky šli na začátku i na konci." },
  P5_TN2_07: { jm: ["1. den", "2. den", "3. den", "4. den", "5. den"], start: "_14 _12 | _14 _9 | _14 _6 | _14 _3 | _14", kroky: [
    ["Každý den byla trasa o 3 km kratší. Nejkratší je pátý den.", ["O kolik byl první den delší než pátý?", ["o 12 km", "o 3 km", "o 15 km"], "Od prvního do pátého dne se trasa čtyřikrát zkrátila: 4 · 3 = 12.", "Mezi prvním a pátým dnem jsou 4 zkrácení, každé o 3 km."], "_14 +12 | _14 +9 | _14 +6 | _14 +3 | _14"],
    ["Sečti všechno, co je navíc proti pátému dni.", "12 + 9 + 6 + 3", 30, "navíc", "_14 +12 | _14 +9 | _14 +6 | _14 +3 | _14"], ["Celý pochod měl 100 km. Odečti, co je navíc.", "100 − 30", 70, "pět stejných dílů", "_14 -12 | _14 -9 | _14 -6 | _14 -3 | _14"], ["Zbylo 5 stejných dílů.", "70 : 5", 14, "pátý den", "?14 -12 | ?14 -9 | ?14 -6 | ?14 -3 | ?14"], ["První den měl proti pátému navíc 12 km.", "14 + 12", 26, "", "14 +12 | 14 +9 | 14 +6 | 14 +3 | 14"]],
  ptaSe: "Kolik kilometrů to bylo?", odpoved: "První den ušli 26 kilometrů.", zk: ["26 + 23 + 20 + 17 + 14 = 100"], rada: "Porovnej všechny dny s nejkratším, tedy pátým.", pozor: "14 km je pátý den. Otázka je na první." },
  P5_TN2_09: { jm: ["třída", "sečteno"], start: "28 |", vice: true, kroky: [
    ["Ve třídě je 28 žáků a 5 z nich nemá sourozence.", ["Kolik žáků má aspoň jednoho sourozence?", ["28 − 5", "28 + 5", "15 + 13"], "Všichni kromě těch pěti.", "Kdo má bratra i sestru, by se v součtu 15 + 13 počítal dvakrát. Odečti raději ty bez sourozence."], "_23 5 |"],
    ["Spočítej žáky se sourozencem.", "28 − 5", 23, "má sourozence", "?23 5 |"], ["Sečti ty, kdo mají bratra, a ty, kdo mají sestru.", "15 + 13", 28, "bratr a sestra", "23 5 | 15 +13"], ["Je to víc než 23. Kdo má bratra i sestru, je v součtu dvakrát.", "28 − 23", 5, "", "23 5 | 15 +13"]],
  ptaSe: "Kolik žáků má bratra i sestru?", odpoved: "Bratra i sestru má 5 žáků. Druhou otázku spočítáš z toho.", zk: ["15 + 13 − 5 = 23"], rada: "Porovnej součet 15 + 13 s počtem žáků, kteří mají sourozence.", pozor: "Kdo má bratra i sestru, je započítaný v obou číslech." },
  P5_TN2_20: castTridy([2, "2 chlapci"], [1, "1 dívka"], 8, "osmina", { kde: "ve třídě" }),
  P5_PRI_01: castTridy([1, "1 dívka"], [3, "3 chlapci"], 5, "pětina", { kde: "ve třídě" }),
  P5_PRI_02: castTridy([3, "3 chlapci"], [1, "1 dívka"], 6, "šestina", { kde: "na kroužku" }),
  P5_PRI_03: castTridy([1, "1 dívka"], [3, "3 chlapci"], 7, "sedmina", { kde: "v oddíle", odejde: true }),
  P5_PRI_04: castTridy([4, "4 dívky"], [1, "1 chlapec"], 4, "čtvrtina", { kde: "ve skupině" }),
  P5_SLT_11: { jm: ["Kuba", "Ema"], start: "3*40:K 2*35:H |", vice: true, kroky: [
    ["K je jízda na kolotoči, H na houpačkách. Kuba zaplatil 190 korun, Ema 260 korun.", ["Čím se nákupy liší?", ["Ema má o 2 houpačky víc", "Ema má o 2 kolotoče víc", "ničím"], "Kolotoče mají oba tři, takže rozdíl v ceně jsou jen houpačky.", "Kolotoče mají oba 3. Podívej se na houpačky."], "3*40:K 2*35:H | 3*40:K 2*35:H 2*+35:H"],
    ["Zjisti, o kolik Ema zaplatila víc.", "260 − 190", 70, "2 houpačky", "3*40:K 2*35:H | 3*40:K 2*35:H 2*+35:H"], ["To jsou přesně 2 jízdy na houpačkách.", "70 : 2", 35, "", "3*40:K 2*35:H | 3*40:K 2*35:H 2*+?35"]],
  ptaSe: "Kolik stojí jedna jízda na houpačkách?", odpoved: `Jedna jízda na houpačkách stojí 35 korun. ${DALSI}`, zk: ["2 · 35 = 70"], rada: "Porovnej oba nákupy. Co mají stejné, nemusíš řešit.", pozor: "70 korun stojí dvě jízdy, ne jedna." },
  P5_SLT_14: { jm: ["fronta", "části"], start: "29 |", vice: true, kroky: [
    ["Ve frontě je 29 lidí a jedna z nich je Klára.", ["Kolik lidí stojí před ní a za ní dohromady?", ["28", "29", "30"], "Klára sama se nepočítá: 29 − 1 = 28.", "Klára nestojí před sebou ani za sebou. Odečti ji."], "+1 _28 |", [["29 − 1 = 28", "bez Kláry"]]],
    ["Za Klárou je jeden díl, před ní třikrát tolik.", ["Kolik je to stejných dílů?", ["4", "3", "2"], "Jeden díl za ní a tři díly před ní.", "K třem dílům před Klárou přidej ještě ten jeden za ní."], "+1 _28 | 3*_7 +?7"], ["Těch 28 lidí rozděl na 4 stejné díly.", "28 : 4", 7, "", "+1 _28 | 3*?7 +?7"]],
  ptaSe: "Kolik lidí stojí za Klárou?", odpoved: `Za Klárou stojí 7 lidí. ${DALSI}`, zk: ["3 · 7 + 1 + 7 = 29"], rada: "Kláru nejdřív odečti. Zbytek jsou 4 stejné díly.", pozor: "Nedělí se 29, protože Klára do žádné části nepatří." },
  P5_SLT_15: { jm: ["stokoruna", "sešity"], start: "100 |", vice: true, kroky: [
    ["Zaplatila se stokoruna, tedy 100 korun, a zpět se vrátilo 8 korun.", ["Kolik stály sešity?", ["100 − 8", "100 + 8", "100"], "Co se vrátilo, to sešity nestály.", "8 korun se vrátilo, odečti je od 100."], "_92 8 |"],
    ["Spočítej cenu všech sešitů.", "100 − 8", 92, "4 sešity", "?92 8 |"], ["Sešity jsou 4 a stojí stejně.", "92 : 4", 23, "", "92 8 | 4*?23"]],
  ptaSe: "Kolik stojí jeden sešit?", odpoved: `Jeden sešit stojí 23 korun. Pero je o 9 korun dražší.`, zk: ["4 · 23 + 8 = 100"], rada: "Zjisti, kolik stály sešity dohromady, a vyděl čtyřmi.", pozor: "100 korun se dělit nemá, 8 korun se vrátilo." },
  P5_SLT_16: { jm: ["Zelení", "Modří", "Žlutí"], start: "_8 | |", vice: true, kroky: [
    ["Zelení mají jeden díl. Modří dali dvakrát víc gólů.", ["Kolik dílů mají Modří?", ["2", "3", "1"], "Dvakrát víc jsou dva stejné díly.", "Dvakrát víc znamená dva díly, ne o dva víc."], "_8 | 2*_8 |"],
    ["Modří mají o 5 gólů víc než Žlutí. Kdyby Žlutí dali o 5 víc, měli by také dva díly. Všech gólů by pak bylo víc než 35.", "35 + 5", 40, "s pěti navíc", "_8 | 2*_8 | _8 _3 +5"], ["Teď je to 1 + 2 + 2 = 5 stejných dílů.", "40 : 5", 8, "", "?8 | 2*?8 | 2*?8"]],
  ptaSe: "Kolik gólů dali Zelení?", odpoved: `Zelení dali 8 gólů. ${DALSI}`, zk: ["8 + 2 · 8 + 2 · 8 − 5 = 35"], rada: "Přidej Žlutým 5 gólů, ať vyjdou samé stejné díly.", pozor: "Když Žlutým přidáš 5 gólů, musíš 5 přidat i k součtu." },
  P5_SLT_18: { jm: ["děti", "dospělí"], start: "5 | 2", vice: true, kroky: [
    ["V jednom týmu je 5 dětí a 2 dospělí.", ["O kolik víc je v týmu dětí?", ["o 3", "o 7", "o 5"], "5 − 2 = 3. Tak je to v každém týmu.", "Porovnej 5 dětí a 2 dospělé."], "5 | 2 +3"], ["Na celých závodech je dětí o 24 víc. Každý tým k tomu přidá 3.", "24 : 3", 8, "", "_40 | _16 +24 => _40 | _16 8*+3"]],
  ptaSe: "Kolik týmů závodí?", odpoved: `Závodí 8 týmů. ${DALSI}`, zk: ["8 · 3 = 24"], rada: "Zjisti rozdíl v jednom týmu a kolikrát se vejde do 24.", pozor: "24 není počet dětí, ale o kolik je jich víc." },
  P5_DIL_15: { jm: ["Šimon", "Karla"], start: "| _30", vice: true, kroky: [
    ["Karla má jeden díl, Šimon pětkrát víc.", ["Kolik dílů mají dohromady?", ["6", "5", "4"], "5 + 1 = 6. Kdyby měli stejně, měl by každý 3 díly.", "K pěti dílům Šimona přidej jeden díl Karly."], "5*_30 | _30"],
    ["Aby měl každý 3 díly, musí Šimon dát 2. Těch 60 korun jsou tedy 2 díly.", ["O kolik dílů má Šimon víc teď, na začátku?", ["o 4", "o 2", "o 5"], "5 − 1 = 4.", "Porovnej 5 dílů Šimona a 1 díl Karly."], "_30 4*+_30 | _30"], ["Rozdíl jsou 4 díly, to je dvakrát po 60 korunách.", "2 · 60", 120, "", "_30 2*+60 | _30"]],
  ptaSe: "O kolik korun má Šimon víc?", odpoved: `Šimon má o 120 korun víc. ${DALSI}`, zk: ["120 − 60 = 60"], rada: "Když jeden dá druhému, rozdíl se zmenší dvakrát o tu částku.", pozor: "60 korun není celý rozdíl, jen jeho polovina." },

  // ───── věk ─────
  P5_SLO_03: { jm: ["Honza", "maminka"], start: "8 | 34", kroky: [
    ["Honzovi je 8 let a bude mu 12. Mamince je teď 34 let.", ["Co se stane s věkem maminky?", ["zvýší se o stejně let", "zvýší se o víc let", "nezmění se"], "Oběma přibude stejně let.", "Čas běží oběma stejně."], "8 +?4 | 34 +?4"],
    ["Zjisti, kolik let uplyne.", "12 − 8", 4, "tolik let uplyne", "8 +?4 | 34 +?4"], ["Mamince přibude také tolik.", "34 + 4", 38, "", "8 +4 | 34 +4"]],
  ptaSe: "Kolik let jí bude?", odpoved: "Mamince bude 38 let.", zk: ["38 − 34 = 12 − 8"], rada: "Zjisti, za kolik let bude Honzovi 12. Stejně přibude i mamince.", pozor: "K věku maminky se nepřičítá 12, ale jen to, o kolik Honza zestárne." },
  P5_SLO_08: { jm: ["před 4 lety", "teď", "za 5 let"], start: "7 | |", kroky: [
    ["Před 4 lety bylo Kláře 7 let.", ["Co musíš zjistit nejdřív?", ["kolik let je jí teď", "kolik let jí bylo před 5 lety", "rovnou 7 + 5"], "Od té doby uběhly 4 roky.", "Těch 5 let se počítá ode dneška. Nejdřív potřebuješ vědět, kolik je jí teď."], "7 | 7 +4 |"],
    ["Spočítej, kolik let je jí teď.", "7 + 4", 11, "teď", "7 | 7 +4 => 7 | 11 |"], ["Za 5 let jich přibude dalších 5.", "11 + 5", 16, "", "7 | 11 | 11 +5"]],
  ptaSe: "Kolik let jí bude?", odpoved: "Za pět let bude Kláře 16 let.", zk: ["16 − 5 − 4 = 7"], rada: "Jdi přes dnešek: nejdřív zjisti, kolik let je jí teď.", pozor: "7 let jí bylo tehdy, ne teď." },
  P5_SLO_19: { jm: ["Tomáš", "sestra", "za 3 roky"], start: "11 | |", kroky: [
    ["Tomášovi je 11 let, sestře o 4 roky méně.", ["Jak zjistíš věk sestry?", ["11 − 4", "11 + 4", "11 · 4"], ...MIN(4)], "11 | _7 -4 |"],
    ["Spočítej, kolik je sestře teď.", "11 − 4", 7, "sestra teď", "11 | ?7 -4 |"], ["Za 3 roky jí přibudou 3.", "7 + 3", 10, "", "11 | 7 | 7 +3"]],
  ptaSe: "Kolik let jí bude?", odpoved: "Sestře bude 10 let.", zk: ["10 − 3 = 7"], rada: "Nejdřív zjisti, kolik let je sestře teď.", pozor: "Úloha se ptá na sestru, ne na Tomáše." },
  P5_SLO_34: { jm: ["babička", "dědeček"], start: "66 |", kroky: [
    ["Babičce je 66 let, dědeček je o 3 roky starší.", ["Jak zjistíš věk dědečka?", ["66 + 3", "66 − 3", "66 · 3"], "Starší má víc let, proto se přičítá.", "O 3 roky starší není třikrát starší ani mladší. Přičítá se."], "66 | _66 +3"],
    ["Spočítej věk dědečka.", "66 + 3", 69, "dědeček", "66 | ?69"], ["Otázka je na oba dohromady.", "66 + 69", 135, "", "66 | 69"]],
  ptaSe: "Kolik let to je?", odpoved: "Dohromady mají 135 let.", zk: ["135 − 69 = 66"], rada: "Zjisti věk dědečka a pak oba věky sečti.", pozor: "Nestačí 66 + 3, to je jen dědeček." },
  P5_SLV_31: { jm: ["Amálka", "Jonáš", "za 8 let"], start: "12 | |", kroky: [
    ["Amálce je 12 let, Jonáš je o 5 let mladší.", ["Jak zjistíš věk Jonáše?", ["12 − 5", "12 + 5", "12 · 5"], "Mladší má méně let, proto se odečítá.", "Mladší má méně let než Amálka. Odečítá se."], "12 | _7 -5 |"],
    ["Spočítej, kolik je Jonášovi teď.", "12 − 5", 7, "Jonáš teď", "12 | ?7 -5 |"], ["Za 8 let mu přibude 8.", "7 + 8", 15, "", "12 | 7 | 7 +8"]],
  ptaSe: "Kolik let mu bude?", odpoved: "Jonášovi bude 15 let.", zk: ["15 − 8 = 7"], rada: "Nejdřív zjisti, kolik let je Jonášovi teď.", pozor: "Úloha se ptá na Jonáše, ne na Amálku." },
  P5_SLV_32: { jm: ["strejda", "teta"], start: "39 | 34", kroky: [
    ["Strejdovi je 39 let, tetě 34. Před 7 lety byli oba o 7 let mladší.", ["Jak se za tu dobu změnil rozdíl věků?", ["vůbec ne", "zmenšil se o 7", "zvětšil se o 7"], "Oběma ubylo stejně, rozdíl zůstal.", "Oba byli mladší o stejně let, rozdíl věků se proto nemění."], "39 | 34 +?5"], ["Stačí tedy porovnat věky teď.", "39 − 34", 5, "", "39 | 34 +?5"]],
  ptaSe: "O kolik let byl strejda starší?", odpoved: "Strejda byl starší o 5 let, stejně jako teď.", zk: ["32 − 27 = 5"], rada: "Rozdíl věků je pořád stejný.", pozor: "Sedmičku od rozdílu neodečítej, zestárli oba." },
  P5_SLV_35: { jm: ["před 4 lety", "teď", "za 7 let"], start: "66 | |", kroky: [
    ["Před 4 lety bylo dědečkovi 66 let.", ["Co musíš zjistit nejdřív?", ["kolik let je mu teď", "kolik let mu bylo před 7 lety", "rovnou 66 + 7"], "Od té doby uběhly 4 roky.", "Těch 7 let se počítá ode dneška. Nejdřív zjisti, kolik je mu teď."], "66 | 66 +4 |"],
    ["Spočítej, kolik let je mu teď.", "66 + 4", 70, "teď", "66 | ?70 |"], ["Za 7 let jich přibude dalších 7.", "70 + 7", 77, "", "66 | 70 | 70 +7"]],
  ptaSe: "Kolik let mu bude?", odpoved: "Dědečkovi bude 77 let.", zk: ["77 − 7 − 4 = 66"], rada: "Jdi přes dnešek: nejdřív zjisti, kolik let je mu teď.", pozor: "66 let mu bylo tehdy, ne teď." },
  P5_SLV_36: { jm: ["teď", "potom"], start: "64 10 |", kroky: [
    ["Babičce je 64 let a Tadeášovi 10. Dohromady má být 90 let.", ["O kolik se součet zvětší za jeden rok?", ["o 2 roky", "o 1 rok", "o 10 let"], "Každému přibude jeden rok, dohromady dva.", "Za rok zestárne babička i Tadeáš."], "64 10 | _74 +?16"],
    ["Spočítej, kolik mají dohromady teď.", "64 + 10", 74, "teď", "?74 | _74 +?16"], ["Zjisti, kolik do 90 chybí.", "90 − 74", 16, "chybí", "74 | 74 +?16"], ["Každý rok přibudou 2.", "16 : 2", 8, "", "74 | 74 +16 => 74 | 74 8*+_2"]],
  ptaSe: "Za kolik let to bude?", odpoved: "Součet bude 90 za 8 let.", zk: ["64 + 8 + 10 + 8 = 90"], rada: "Zjisti, kolik let do součtu chybí. Každý rok přibudou 2.", pozor: "16 není výsledek. Za jeden rok zestárnou oba." },
  P5_SLV_38: { jm: ["všechny", "sestry"], start: "36 |", kroky: [
    ["Všem třem je dohromady 36 let. Nejstarší je 17 a nejmladší 8 let.", ["Jak zjistíš věk prostřední?", ["od 36 odečtu obě sestry", "od 36 odečtu jen 17", "36 : 3"], "Zbyde právě prostřední.", "Sestry nejsou stejně staré. Odečti tu nejstarší i nejmladší."], "36 | 17 +?11 8"],
    ["Odečti obě sestry.", "36 − 17 − 8", 11, "prostřední teď", "36 | 17 +?11 8"], ["Otázka je, kolik jí bude za 5 let.", "11 + 5", 16, "", "| 11 +5"]],
  ptaSe: "Kolik let jí bude?", odpoved: "Prostřední sestře bude 16 let.", zk: ["17 + 11 + 8 = 36"], rada: "Nejdřív zjisti, kolik let je prostřední sestře teď.", pozor: "11 let je jí teď. Otázka je, kolik jí bude za 5 let." },
  P5_SLV_40: { jm: ["Natálka", "maminka", "tehdy"], start: "11 | |", kroky: [
    ["Natálce je 11 let, maminka je čtyřikrát starší.", ["Kolik let je mamince?", ["4 · 11", "4 + 11", "11 − 4"], "Čtyři stejné kousky po 11.", "Čtyřikrát starší znamená násobit čtyřmi."], "11 | 4*11 |"],
    ["Spočítej věk maminky.", "4 · 11", 44, "maminka", "11 | ?44 |"], ["Sečti, kolik mají dohromady teď.", "11 + 44", 55, "teď", "11 | 44 | ?55"], ["Před 4 lety bylo každé z nich o 4 roky méně, dohromady o 8.", "55 − 8", 47, "", "11 | 44 | ?47 -8"]],
  ptaSe: "Kolik let jim bylo tehdy?", odpoved: "Před 4 lety jim bylo dohromady 47 let.", zk: ["7 + 40 = 47"], rada: "Spočítej věky teď a potom odečti 4 roky každé z nich.", pozor: "Odečítá se dvakrát 4, protože jsou dvě." },
  P5_G07_14: { jm: ["Klára", "sestra"], start: "11 | 7", kroky: [
    ["Kláře je 11 let, sestře 7.", ["Jak zjistíš, o kolik je Klára starší?", ["11 − 7", "11 + 7", "11 · 7"], "Porovnáváš dva věky, proto odečítáš.", "Sčítáním zjistíš, kolik mají dohromady. Otázka je na rozdíl."], "11 | 7 +?4"], ["Od delšího pásku odečti kratší.", "11 − 7", 4, "", "11 | 7 +?4"]],
  ptaSe: "O kolik let to je?", odpoved: "Klára je starší o 4 roky.", zk: ["7 + 4 = 11"], rada: "Porovnej oba pásky a najdi rozdíl.", pozor: "„O kolik“ je odčítání." },
  P5_G07_16: { jm: ["teď", "potom"], start: "10 |", kroky: [
    ["Davidovi je 10 let. Zajímá nás, jak to bude za 6 let.", ["Co se stane s věkem?", ["přibude 6 let", "ubude 6 let", "bude šestkrát větší"], "Každý rok přibude jeden.", "Za jeden rok přibude jeden rok, za 6 let jich přibude 6."], "10 | 10 +6"], ["Prodluž pásek o 6.", "10 + 6", 16, "", "10 | 10 +6"]],
  ptaSe: "Kolik let mu bude?", odpoved: "Davidovi bude 16 let.", zk: ["16 − 6 = 10"], rada: "Za 6 let přibude 6 let.", pozor: "Nenásob, věk roste každý rok jen o jeden." },
  P5_SLT_13: { jm: ["nejmladší", "prostřední", "nejstarší"], start: "_7 | |", vice: true, kroky: [
    ["Nejmladší má jeden díl. Nejstarší je dvakrát starší.", ["Kolik dílů má nejstarší?", ["2", "3", "4"], "Dvakrát starší jsou dva stejné díly.", "Dvakrát starší není o dva roky víc. Jsou to dva stejné díly."], "_7 | | 2*_7"],
    ["Prostřední je o 2 roky starší než nejmladší. Ty 2 roky od 30 odečti.", "30 − 2", 28, "samé stejné díly", "_7 | _7 -2 | 2*_7"], ["Zbyly 1 + 1 + 2 = 4 stejné díly.", "28 : 4", 7, "", "?7 | ?7 -2 | 2*?7"]],
  ptaSe: "Kolik let je nejmladšímu?", odpoved: `Nejmladšímu je 7 let. ${DALSI}`, zk: ["7 + 7 + 2 + 7 + 7 = 30"], rada: "Nejdřív odečti 2 roky navíc. Zbytek jsou 4 stejné díly.", pozor: "Třicet nejde rovnou dělit třemi, sourozenci nejsou stejně staří." },

  // ───── hmotnosti ─────
  P5_SLO_04: casti(450, 3, "3 stejné části", { jm: ["všechny", "pytlíky"], text: "Tři stejné pytlíky váží dohromady 450 gramů.", proc: "Každý pytlík váží stejně.", ptaSe: "Kolik gramů váží jeden pytlík?", odpoved: "Jeden pytlík váží 150 gramů." }),
  P5_SLV_34: casti(850, 5, "5 stejných částí", { jm: ["všechny", "banány"], text: "Pět stejných banánů váží dohromady 850 gramů.", proc: "Každý banán váží stejně.", ptaSe: "Kolik gramů váží jeden banán?", odpoved: "Jeden banán váží 170 gramů." }),
  P5_SLO_18: { jm: ["všechny", "pomeranče"], start: "1000:1_kg |", kroky: [
    ["Pět pomerančů váží dohromady 1 kilogram. Otázka je ale v gramech.", ["Kolik gramů je 1 kilogram?", ["1 000", "100", "10"], "Kilogram má 1 000 gramů.", "Předpona kilo znamená tisíc."], "1000 |", [["1 kg = 1 000 g", "převod"]]],
    ["Pomeranče jsou stejné, rozděl tisíc gramů na 5 částí.", "1 000 : 5", 200, "", "1000 | 5*?200"]],
  ptaSe: "Kolik gramů váží jeden pomeranč?", odpoved: "Jeden pomeranč váží 200 gramů.", zk: ["5 · 200 = 1 000"], rada: "Převeď kilogram na gramy a rozděl ho na 5 částí.", pozor: "Nedělí se 1, ale 1 000 gramů." },
  P5_SLO_22: { jm: ["celá krabice", "části"], start: "5000:5_kg |", kroky: [
    ["Krabice s 6 knihami váží 5 kilogramů, prázdná 800 gramů.", ["Kolik gramů je 5 kilogramů?", ["5 000", "500", "50"], "Každý kilogram má 1 000 gramů.", "Kilogram má 1 000 gramů, pět kilogramů pětkrát tolik."], "5000 |", [["5 kg = 5 000 g", "převod"]]],
    ["Od všeho odečti prázdnou krabici.", "5 000 − 800", 4200, "samotné knihy", "5000 | 800 ?4200"], ["Knih je 6 a jsou stejné.", "4 200 : 6", 700, "", "5000 | 800 4200 => 5000 | 800 6*_700"]],
  ptaSe: "Kolik gramů váží jedna kniha?", odpoved: "Jedna kniha váží 700 gramů.", zk: ["6 · 700 + 800 = 5 000"], rada: "Převeď na gramy, odečti krabici a zbytek rozděl na 6 knih.", pozor: "Krabice se musí odečíst dřív, než začneš dělit." },
  P5_SLO_33: { jm: ["1 balení", "6 balení"], start: "500 |", kroky: [
    ["Jedno balení váží 500 gramů a balení je 6.", ["Jak zjistíš, kolik váží všechna?", ["6 · 500", "500 : 6", "6 + 500"], "Šestkrát po 500 gramech.", "Balení je šest a každé váží 500 gramů. Násobí se."], "500 | 6*500"],
    ["Spočítej všechna balení.", "6 · 500", 3000, "gramů", "500 | ?3000"], ["Otázka je v kilogramech. Jeden kilogram má 1 000 gramů.", "3 000 : 1 000", 3, "", "500 | 3000 => 500 | 3*1000"]],
  ptaSe: "Kolik kilogramů to je?", odpoved: "Šest balení váží 3 kilogramy.", zk: ["3 · 1 000 = 3 000"], rada: "Spočítej gramy a převeď je na kilogramy.", pozor: "Odpověď má být v kilogramech, ne v gramech." },
  P5_SLO_37: { jm: ["unese", "naloženo"], start: "200 |", kroky: [
    ["Přívěs unese 200 kg. Naložili 18 beden po 8 kg.", ["Co spočítáš nejdřív?", ["kolik váží naložené bedny", "kolik je 200 : 18", "kolik je 18 + 8"], "Pak zjistíš, kolik kilogramů ještě zbývá.", "Nejdřív potřebuješ vědět, kolik kilogramů už na přívěsu je."], "200 | _144 +?56"],
    ["Spočítej naložené bedny.", "18 · 8", 144, "naloženo", "200 | ?144 _56"], ["Zjisti, kolik kilogramů ještě unese.", "200 − 144", 56, "zbývá", "200 | 144 +?56"], ["Jedna bedna váží 8 kilogramů.", "56 : 8", 7, "", "200 | 144 +56 => 200 | 144 7*+_8"]],
  ptaSe: "Kolik dalších beden se vejde?", odpoved: "Na přívěs se vejde ještě 7 beden.", zk: ["144 + 7 · 8 = 200"], rada: "Spočítej, kolik už je naloženo, a kolik do 200 kg zbývá.", pozor: "56 je v kilogramech. Otázka je na počet beden." },
  P5_SLV_33: { jm: ["plný kufr", "části"], start: "4200 |", kroky: [
    ["Plný kufr váží 4 200 gramů, prázdný 900 gramů.", ["Co je v plném kufru navíc?", ["oblečení", "druhý kufr", "nic"], "Plný kufr je kufr a oblečení.", "Plný kufr váží víc, protože je v něm oblečení."], "4200 | 900 +?3300"], ["Od plného kufru odečti prázdný.", "4 200 − 900", 3300, "", "4200 | 900 +?3300"]],
  ptaSe: "Kolik gramů váží oblečení?", odpoved: "Oblečení váží 3 300 gramů.", zk: ["900 + 3 300 = 4 200"], rada: "Plný kufr bez prázdného kufru je oblečení.", pozor: "Hmotnosti se nesčítají, prázdný kufr už v plném je." },
  P5_SLV_39: { jm: ["všechno", "části"], start: "7400 |", kroky: [
    ["Tři dýně a jeden celer váží 7 400 gramů, celer sám 800 gramů.", ["Co uděláš nejdřív?", ["odečtu celer", "vydělím 7 400 třemi", "přičtu celer"], "Zbydou samotné dýně.", "Celer váží jinak než dýně. Nejdřív ho odečti."], "7400 | 800 +?6600"],
    ["Odečti celer.", "7 400 − 800", 6600, "tři dýně", "7400 | 800 +?6600"], ["Dýně jsou 3 a jsou stejné.", "6 600 : 3", 2200, "", "7400 | 800 +6600 => 7400 | 800 3*+2200"]],
  ptaSe: "Kolik gramů váží jedna dýně?", odpoved: "Jedna dýně váží 2 200 gramů.", zk: ["3 · 2 200 + 800 = 7 400"], rada: "Odečti celer, pak rozděl zbytek na tři dýně.", pozor: "Dělit můžeš až samotné dýně, bez celeru." },
  P5_SLV_45: { jm: ["5 hrnků", "8 hrnků"], start: "450:? 5*_300 |", kroky: [
    ["Krabice s 5 hrnky váží 1 950 gramů, s 8 hrnky 2 850 gramů.", ["Čím se liší?", ["o 3 hrnky", "o krabici", "o 8 hrnků"], "Krabice je stejná, přibyly jen 3 hrnky.", "Krabice je v obou případech stejná. Porovnej počty hrnků: 8 − 5."], "450:? 5*_300 | 450:? 5*_300 3*+_300"],
    ["Zjisti, kolik váží ty 3 hrnky.", "2 850 − 1 950", 900, "3 hrnky", "450:? 5*_300 | 450:? 5*_300 +?900"], ["Hrnky jsou stejné.", "900 : 3", 300, "1 hrnek", "450:? 5*?300 | 450:? 5*_300 3*+?300"], ["V první krabici je takových hrnků 5.", "5 · 300", 1500, "5 hrnků", "450:? ?1500 | 450:? _1500 +900"], ["Odečti hrnky od první krabice, která váží 1 950 gramů.", "1 950 − 1 500", 450, "", "?450 1500 | ?450 _1500 +900"]],
  ptaSe: "Kolik váží prázdná krabice?", odpoved: "Prázdná krabice váží 450 gramů.", zk: ["450 + 8 · 300 = 2 850"], rada: "Porovnej obě krabice. Rozdíl jsou 3 hrnky.", pozor: "300 gramů váží hrnek. Otázka je na prázdnou krabici." },
  P5_G07_15: { jm: ["dýně", "meloun"], start: "18 |", kroky: [
    ["Dýně váží 18 kg, meloun 6 kg.", ["Jak zjistíš, kolik váží dohromady?", ["18 + 6", "18 − 6", "18 · 6"], "Dohromady znamená sečíst.", "Odčítáním zjistíš rozdíl. Otázka je na obojí dohromady."], "18 | 6"], ["Spoj oba pásky dohromady.", "18 + 6", 24, "", "18 | 6"]],
  ptaSe: "Kolik kilogramů to je?", odpoved: "Dohromady váží 24 kg.", zk: ["24 − 6 = 18"], rada: "Obě hmotnosti sečti.", pozor: "„Dohromady“ je sčítání, ne porovnávání." },
  P5_G07_17: { jm: ["pes", "kocour"], start: "23 | 5", kroky: [
    ["Pes váží 23 kg, kocour 5 kg.", ["Jak zjistíš, o kolik je pes těžší?", ["23 − 5", "23 + 5", "23 · 5"], "Porovnáváš dvě hmotnosti, proto odečítáš.", "Sčítáním zjistíš, kolik váží dohromady. Otázka je na rozdíl."], "23 | 5 +?18"], ["Od delšího pásku odečti kratší.", "23 − 5", 18, "", "23 | 5 +?18"]],
  ptaSe: "O kolik kilogramů to je?", odpoved: "Pes je těžší o 18 kg.", zk: ["5 + 18 = 23"], rada: "Porovnej oba pásky a najdi rozdíl.", pozor: "„O kolik těžší“ je odčítání." },
  P5_G07_19: { jm: ["učebnice", "všechno"], start: "2 |", kroky: [
    ["Učebnice jsou 3 a každá váží 2 kg.", ["Kolik váží všechny učebnice?", ["3 · 2", "3 + 2", "2"], "Třikrát po 2 kilogramech.", "2 kg váží jedna. Učebnice jsou tři."], "3*2 |"],
    ["Spočítej učebnice.", "3 · 2", 6, "učebnice", "?6 |"], ["Přidej prázdný batoh, 1 kg, a penál, také 1 kg.", "6 + 1 + 1", 8, "", "6 | 6 +1 +1"]],
  ptaSe: "Kolik váží batoh i s obsahem?", odpoved: "Batoh i s obsahem váží 8 kg.", zk: ["8 − 1 − 1 = 6"], rada: "Spočítej učebnice a přidej penál i samotný batoh.", pozor: "Nezapomeň na prázdný batoh, ten také něco váží." },
  P5_SLT_07: { jm: ["melouny", "samé malé"], start: "39:45_bez_bedny |", vice: true, kroky: [
    ["Bedna s melouny váží 45 kg a prázdná 6 kg.", ["Kolik váží samotné melouny?", ["45 − 6", "45 + 6", "45 : 6"], "Prázdnou bednu odečteš.", "V 45 kilogramech je i bedna. Odečti ji."], "?39 |"],
    ["Spočítej samotné melouny.", "45 − 6", 39, "melouny", "?39 |"], ["Kdyby bylo všech 12 melounů malých po 2 kg, vážily by méně.", "12 · 2", 24, "samé malé", "39 | ?24 +?15"], ["Zjisti, kolik kilogramů chybí.", "39 − 24", 15, "chybí", "39 | 24 +?15"], ["Velký meloun váží 5 kg, tedy o 3 kg víc než malý. Vyměňuj malé za velké.", "15 : 3", 5, "", "39 | 24 +15 => 39 | 24 5*+3"]],
  ptaSe: "Kolik je velkých melounů?", odpoved: `V bedně je 5 velkých melounů. ${DALSI}`, zk: ["5 · 5 + 7 · 2 = 39"], rada: "Představ si samé malé melouny a zjisti, kolik kilogramů chybí.", pozor: "Jedna výměna přidá jen 3 kg, ne celých 5." },
  P5_SLT_08: { jm: ["1. vážení", "2. vážení", "3. vážení"], start: "150:jablko 200:hruška | 150:jablko 130:banán | 200:hruška 130:banán", vice: true, kroky: [
    ["Jsou to tři vážení: 350, 280 a 330 gramů.", ["Kolikrát je na obrázku každé ovoce?", ["dvakrát", "jednou", "třikrát"], "Jablko, hruška i banán jsou tam dvakrát.", "Spočítej v obrázku třeba jablka."], "150:jablko 200:hruška | 150:jablko 130:banán | 200:hruška 130:banán"],
    ["Sečti všechna tři vážení.", "350 + 280 + 330", 960, "všechno dvakrát", "150:jablko 200:hruška | 150:jablko 130:banán | 200:hruška 130:banán"], ["Každé ovoce je v součtu dvakrát. Stačí polovina.", "960 : 2", 480, "", "150:jablko 200:hruška | 150:jablko 130:banán | 200:hruška 130:banán"]],
  ptaSe: "Kolik váží všechno ovoce dohromady?", odpoved: `Všechno ovoce váží dohromady 480 gramů. ${DALSI}`, zk: ["2 · 480 = 960"], rada: "Sečti všechna tři vážení. Každé ovoce je tam dvakrát.", pozor: "960 gramů je dvakrát tolik, kolik ovoce váží." },
  P5_SLT_09: { jm: ["plná", "potom"], start: "150:sklo 400:med 400:med |", vice: true, kroky: [
    ["Plná sklenice váží 950 gramů, po odebrání poloviny medu 550 gramů.", ["Co ubylo?", ["jen polovina medu", "polovina všeho", "všechen med"], "Sklenice zůstala stejná.", "Sklenice zůstala celá. Odebrala se jen polovina medu."], "150:sklo 400:med 400:med | 150:sklo 400:med -400:med"],
    ["Zjisti, kolik ubylo.", "950 − 550", 400, "polovina medu", "150:sklo ?400 ?400 | 150:sklo ?400 -400:med"], ["Celý med jsou dvě takové poloviny.", "2 · 400", 800, "", "150:sklo 400 400 | 150:sklo 400 -400"]],
  ptaSe: "Kolik gramů medu je v plné sklenici?", odpoved: `V plné sklenici je 800 gramů medu. ${DALSI}`, zk: ["800 : 2 = 400"], rada: "Porovnej obě vážení. Rozdíl je polovina medu.", pozor: "400 gramů je jen polovina medu." },
  P5_SLT_10: { jm: ["koule", "krychle"], start: "| 2*_60", vice: true, kroky: [
    ["Dvě krychle váží stejně jako 3 koule. Jedna koule váží 40 gramů.", ["Co spočítáš nejdřív?", ["kolik váží 3 koule", "kolik váží 2 koule", "kolik váží válec"], "Stejně pak váží i 2 krychle.", "O koulích víš všechno. Tři koule váží stejně jako dvě krychle."], "3*40 | 2*_60"],
    ["Spočítej 3 koule.", "3 · 40", 120, "3 koule", "?120 | 2*?60 => 120 | 2*_60"], ["Stejně váží 2 krychle.", "120 : 2", 60, "", "120 | 2*?60"]],
  ptaSe: "Kolik gramů váží krychle?", odpoved: `Krychle váží 60 gramů. ${DALSI}`, zk: ["2 · 60 = 3 · 40"], rada: "Nejdřív spočítej, kolik váží 3 koule.", pozor: "120 gramů váží dvě krychle, ne jedna." },
  P5_VAZ_01: { jm: ["1. vážení", "2. vážení"], start: "70:velké 20:m |", vice: true, kroky: [
    ["Velké a malé (m) závaží váží 90 gramů. Velké a 3 malá váží 130 gramů.", ["Čím se vážení liší?", ["o 2 malá závaží", "o 3 malá závaží", "o velké závaží"], "Velké a jedno malé jsou v obou.", "Jedno malé už je i v prvním vážení. Navíc jsou jen dvě."], "70:velké 20:m | 70:velké 20:m 2*+20:m"],
    ["Zjisti rozdíl obou vážení.", "130 − 90", 40, "2 malá závaží", "70:velké 20:m | 70:velké 20:m 2*+20:m"], ["Ta 2 malá závaží jsou stejná.", "40 : 2", 20, "", "70:velké ?20 | 70:velké ?20 2*+?20"]],
  ptaSe: "Kolik gramů váží jedno malé?", odpoved: `Malé závaží váží 20 gramů. ${DALSI}`, zk: ["2 · 20 = 130 − 90"], rada: "Porovnej obě vážení. Co je v obou, nemusíš řešit.", pozor: "Rozdíl 40 gramů jsou dvě malá závaží, ne jedno." },

  // ───── tempo ─────
  P5_SLO_02: krat(8, 6, { jm: ["1 minuta", "8 minut"], text: "Za jednu minutu přibude 6 věžiček. Robot staví 8 minut.", proc: "Každou minutu přibude 6 věžiček.", ptaSe: "Kolik věžiček to bude?", odpoved: "Robot postaví 48 věžiček." }),
  P5_SLO_17: krat(7, 4, { jm: ["1 den", "7 dní"], text: "Za jeden den přibudou 4 židle. Truhlář pracuje 7 dní.", proc: "Každý den přibudou 4 židle.", ptaSe: "Kolik židlí to bude?", odpoved: "Truhlář vyrobí 28 židlí." }),
  P5_SLO_32: krat(4, 60, { jm: ["1 hodina", "4 hodiny"], text: "Za jednu hodinu to je 60 kilometrů. Auto jede 4 hodiny.", proc: "Každou hodinu přibude 60 kilometrů.", ptaSe: "Kolik kilometrů to bude?", odpoved: "Auto ujede 240 kilometrů." }),
  P5_SLV_01: krat(6, 16, { jm: ["1 hodina", "6 hodin"], text: "Každou hodinu přibude 16 koláčů. Cukrář peče 6 hodin.", proc: "Každou hodinu přibude 16 koláčů.", ptaSe: "Kolik koláčů to bude?", odpoved: "Cukrář upeče 96 koláčů." }),
  P5_G07_07: krat(5, 6, { jm: ["1 den", "5 dní"], text: "Každý den přibude 6 rohlíků. Babička peče 5 dní.", proc: "Každý den přibude 6 rohlíků.", ptaSe: "Kolik rohlíků to bude?", odpoved: "Babička upeče 30 rohlíků." }),
  P5_G07_10: krat(4, 12, { jm: ["1 hodina", "4 hodiny"], text: "Za hodinu to je 12 stran. Martin čte 4 hodiny.", proc: "Každou hodinu přibude 12 stran.", ptaSe: "Kolik stran to bude?", odpoved: "Martin přečte 48 stran." }),
  P5_SLO_06: vejde(56, 8, { jm: ["1 hodina", "všechno"], text: "Za hodinu je hotových 8 plechů. Upéct se jich má 56.", proc: "Každých 8 plechů je jedna hodina.", ptaSe: "Kolik hodin to je?", odpoved: "Pekař potřebuje 7 hodin." }),
  P5_SLO_21: vejde(72, 8, { jm: ["1 jízda", "všechno"], text: "Při jedné jízdě se odveze 8 palet. Palet je 72.", proc: "Každých 8 palet je jedna jízda.", ptaSe: "Kolik jízd to je?", odpoved: "Kamion musí jet 9krát." }),
  P5_SLV_03: vejde(81, 9, { jm: ["1 minuta", "všechno"], text: "Za minutu je hotových 9 listů. Vytisknout se jich má 81.", proc: "Každých 9 listů je jedna minuta.", ptaSe: "Kolik minut to je?", odpoved: "Tiskárna tiskne 9 minut." }),
  P5_G07_09: vejde(14, 2, { jm: ["1 den", "všechno"], text: "Za den pes sní 2 konzervy. Konzerv je 14.", proc: "Každé 2 konzervy jsou jeden den.", ptaSe: "Na kolik dní to je?", odpoved: "Konzervy vystačí na 7 dní." }),
  P5_SLV_04: casti(84, 6, "6 stejných částí", { jm: ["6 minut", "po minutě"], text: "Za 6 minut nateče 84 litrů.", proc: "Každou minutu nateče stejně.", ptaSe: "Kolik litrů nateče za 1 minutu?", odpoved: "Za 1 minutu nateče 14 litrů." }),
  P5_G07_08: casti(24, 4, "4 stejné části", { jm: ["všechny", "kelímky"], text: "24 pastelek je rozdělených stejně do 4 kelímků.", proc: "V každém kelímku je stejně pastelek.", ptaSe: "Kolik pastelek je v jednom kelímku?", odpoved: "V jednom kelímku je 6 pastelek." }),
  P5_VIC_07: { ...casti(36, 9, "9 stejných částí", { jm: ["9 minut", "po minutě"], text: "Za 9 minut je hotových 36 rohlíků.", proc: "Každou minutu přibude stejně.", ptaSe: "Kolik rohlíků upeče za 1 minutu?", odpoved: `Za 1 minutu upeče 4 rohlíky. ${DALSI}`, pozor: "Jedna minuta je klíč i k dalším otázkám." }), vice: true },
  P5_SLO_11: { jm: ["1 minuta", "celá věž"], start: "4 | 80", kroky: [
    ["Za minutu přibudou 4 červené a 6 modrých kostek.", ["Jak roste věž, když staví oba?", ["o 4 + 6 kostek za minutu", "o 6 − 4 kostky za minutu", "jen o 6 kostek za minutu"], "Oba přidávají do stejné věže.", "Kostky od obou robotů jdou do jedné věže, proto se sčítají."], "4 +6 | 80"],
    ["Spočítej, kolik kostek přibude za minutu.", "4 + 6", 10, "za 1 minutu", "?10 | 80"], ["Celá věž má 80 kostek.", "80 : 10", 8, "", "10 | 80 => 10 | 8*10"]],
  ptaSe: "Kolik minut stavěli?", odpoved: "Roboti stavěli 8 minut.", zk: ["8 · 4 + 8 · 6 = 80"], rada: "Zjisti, kolik kostek přibude za minutu od obou dohromady.", pozor: "80 se nedělí jen 4 ani jen 6, staví oba najednou." },
  P5_SLO_26: { jm: ["1 den", "celá kniha"], start: "4 | 56", kroky: [
    ["Jana přečte 4 strany za den a Petr 3.", ["Kolik stran za den ubude?", ["4 + 3", "4 − 3", "4 · 3"], "Čtou jednu knihu, každý z jiného konce.", "Oba čtou stejnou knihu najednou, strany se sčítají."], "4 +3 | 56"],
    ["Spočítej, kolik stran přečtou za den.", "4 + 3", 7, "za 1 den", "?7 | 56"], ["Kniha má 56 stran.", "56 : 7", 8, "", "7 | 56 => 7 | 8*7"]],
  ptaSe: "Za kolik dní ji dočtou?", odpoved: "Knihu dočtou za 8 dní.", zk: ["8 · 4 + 8 · 3 = 56"], rada: "Zjisti, kolik stran přečtou za den oba dohromady.", pozor: "56 se nedělí jen 4 ani jen 3, čtou oba najednou." },
  P5_SLO_44: { jm: ["cesta"], start: "1000:1_km 1000:1_km 1000:1_km 500:500_m", kroky: [
    ["Cesta má 3 kilometry a 500 metrů. Jeden kilometr trvá 12 minut.", ["Jak dlouho trvá 500 metrů?", ["6 minut", "12 minut", "5 minut"], "500 metrů je půl kilometru, tedy polovina z 12 minut.", "500 metrů je polovina kilometru. Vezmi polovinu z 12 minut."], "3*1000:12_min 500:6_min"],
    ["Spočítej celou cestu v minutách.", "3 · 12 + 6", 42, "minut", "3*1000:12_min 500:6_min"], ["Tomáš vyšel v 7:25. Do osmi hodin je 35 minut, pak zbývá ještě 7.", "7:25 + 42 min", "8:07", "", "3*1000:12_min 500:6_min"]],
  ptaSe: "V kolik hodin došel?", odpoved: "Tomáš došel v 8:07.", zk: ["35 + 7 = 42"], rada: "Spočítej, kolik minut cesta trvá, a přičti je k času odchodu.", pozor: "Hodina má 60 minut. 25 + 42 minut už je víc než hodina." },
  P5_SLO_45: { jm: ["nádrž", "1 minuta"], start: "200 |", kroky: [
    ["Nádrž pojme 200 litrů a 20 litrů už v ní je.", ["Kolik litrů musí natéct?", ["200 − 20", "200 + 20", "200"], "Co už tam je, natékat nemusí.", "20 litrů už v nádrži je, odečti je."], "20 _180 |"],
    ["Spočítej, kolik chybí.", "200 − 20", 180, "musí natéct", "20 +?180 |"], ["Za minutu nateče první trubkou 5 litrů a druhou 4 litry.", "5 + 4", 9, "za 1 minutu", "20 +180 | ?9"], ["Těch 180 litrů přitéká po 9.", "180 : 9", 20, "", "20 +180 | 9"]],
  ptaSe: "Za kolik minut bude plná?", odpoved: "Nádrž bude plná za 20 minut.", zk: ["20 + 20 · 9 = 200"], rada: "Zjisti, kolik litrů chybí a kolik jich nateče za minutu.", pozor: "Nedělí se celých 200 litrů, 20 už v nádrži je." },
  P5_SLV_02: { jm: ["4 hodiny", "5 hodin"], start: "48 |", kroky: [
    ["Za 4 hodiny to je 48 km. Zajímá nás 5 hodin.", ["Co zjistíš nejdřív?", ["kolik km ujede za 1 hodinu", "kolik je 48 + 5", "kolik je 48 · 5"], "Z jedné hodiny spočítáš jakýkoli počet hodin.", "Nejdřív potřebuješ vědět, kolik to je za jednu hodinu."], "4*?12 |"],
    ["Spočítej jednu hodinu.", "48 : 4", 12, "za 1 hodinu", "4*?12 |"], ["Teď vezmi 5 hodin.", "5 · 12", 60, "", "4*12 | 5*12"]],
  ptaSe: "Kolik kilometrů to je?", odpoved: "Za 5 hodin ujede 60 km.", zk: ["48 + 12 = 60"], rada: "Jdi přes jednu hodinu.", pozor: "Jedna hodina navíc není jeden kilometr navíc." },
  P5_SLV_05: { jm: ["ráno", "po 4 hodinách"], start: "18 |", kroky: [
    ["Ráno bylo hotových 18 palet. Pak robot přemístí 15 palet každou hodinu.", ["Kolik palet přibude za 4 hodiny?", ["4 · 15", "4 + 15", "4 · 18"], "Čtyřikrát po 15 paletách.", "15 palet je každou hodinu, tedy čtyřikrát."], "18 | 4*+15"],
    ["Spočítej, kolik přibude.", "4 · 15", 60, "za 4 hodiny", "18 | +?60"], ["Přidej palety z rána.", "18 + 60", 78, "", "18 | 18 +60"]],
  ptaSe: "Kolik palet to je celkem?", odpoved: "Robot bude mít přemístěno 78 palet.", zk: ["78 − 60 = 18"], rada: "Spočítej 4 hodiny práce a přidej palety z rána.", pozor: "Ranních 18 palet se počítá jen jednou." },
  P5_SLV_06: { jm: ["3 hodiny", "1 den", "3 dny"], start: "45 | |", kroky: [
    ["Za 3 hodiny je hotových 45 vánoček.", ["Co zjistíš nejdřív?", ["kolik vánoček je za 1 hodinu", "kolik je 45 · 3", "kolik je 45 + 6"], "Z jedné hodiny spočítáš celý den.", "Jdi přes jednu hodinu, ta se dá použít pro jakoukoli dobu."], "3*?15 | |"],
    ["Spočítej jednu hodinu.", "45 : 3", 15, "za 1 hodinu", "3*?15 | |"], ["Každý den se peče 6 hodin.", "6 · 15", 90, "za 1 den", "3*15 | ?90 |"], ["Takové dny jsou 3.", "3 · 90", 270, "", "3*15 | 90 | 3*90"]],
  ptaSe: "Kolik vánoček to je?", odpoved: "Petra uplete 270 vánoček.", zk: ["270 : 18 = 15"], rada: "Jdi postupně: hodina, den, tři dny.", pozor: "3 hodiny a 3 dny není totéž. Den má 6 hodin pečení." },
  P5_SLV_08: { jm: ["5 hodin", "celá trasa"], start: "20 |", kroky: [
    ["Za 5 hodin to je 20 km. Trasa má 48 km.", ["Co zjistíš nejdřív?", ["kolik km ujde za 1 hodinu", "kolik je 48 − 20", "kolik je 48 : 5"], "Pak zjistíš, kolikrát se to vejde do 48.", "Jdi přes jednu hodinu."], "5*?4 | 48"],
    ["Spočítej jednu hodinu.", "20 : 5", 4, "za 1 hodinu", "5*?4 | 48"], ["Zjisti, kolikrát se 4 km vejdou do celé trasy.", "48 : 4", 12, "", "5*4 | 48 => 5*4 | 12*4"]],
  ptaSe: "Kolik hodin to je?", odpoved: "Martin ujde trasu za 12 hodin.", zk: ["12 · 4 = 48"], rada: "Zjisti, kolik kilometrů ujde za hodinu.", pozor: "4 jsou kilometry za hodinu, ne počet hodin." },
  P5_SLV_10: { jm: ["6 hodin", "63 pásů"], start: "42 |", kroky: [
    ["Za 6 hodin je hotových 42 pásů. Pásů má být 63.", ["Co zjistíš nejdřív?", ["kolik pásů je za 1 hodinu", "kolik je 63 − 42", "kolik je 63 : 6"], "Pak zjistíš, kolikrát se to vejde do 63.", "Jdi přes jednu hodinu."], "6*?7 | 63"],
    ["Spočítej jednu hodinu.", "42 : 6", 7, "za 1 hodinu", "6*?7 | 63"], ["Zjisti, kolikrát se 7 pásů vejde do 63.", "63 : 7", 9, "", "6*7 | 63 => 6*7 | 9*7"]],
  ptaSe: "Kolik hodin to je?", odpoved: "Kombajn to sklidí za 9 hodin.", zk: ["9 · 7 = 63"], rada: "Zjisti, kolik pásů sklidí za hodinu.", pozor: "7 je počet pásů za hodinu, ne počet hodin." },
  P5_SLV_12: { jm: ["všechno", "1 hodina"], start: "82 |", kroky: [
    ["Krabic je 82. První robot pracoval 2 hodiny sám a složí 5 krabic za hodinu.", ["Kolik krabic složil sám?", ["2 · 5", "2 + 5", "82 : 5"], "Dvakrát po 5 krabicích.", "Pracoval 2 hodiny a každou hodinu složil 5."], "2*5 _72 |"],
    ["Zjisti, kolik krabic zbylo.", "82 − 2 · 5", 72, "zbývá", "10 +?72 |"], ["Druhý robot složí 4 za hodinu. Teď pracují oba.", "5 + 4", 9, "oba za hodinu", "10 +72 | 5 +4 => 10 +72 | 9"], ["Zbylých 72 krabic skládají po 9.", "72 : 9", 8, "hodin spolu", "10 +72 | 9 => 10 8*+9 | 9"], ["Přidej 2 hodiny, kdy první pracoval sám.", "2 + 8", 10, "", "10 8*+9 | 9"]],
  ptaSe: "Kolik hodin to trvalo od začátku?", odpoved: "Všechny krabice byly složené za 10 hodin.", zk: ["2 · 5 + 8 · 9 = 82"], rada: "Nejdřív odečti krabice z prvních 2 hodin. Zbytek skládají oba.", pozor: "Čas se počítá od začátku, přidej i první 2 hodiny." },
  P5_SLV_13: { jm: ["celá trasa", "části"], start: "84 |", kroky: [
    ["Trasa má 84 km. První 3 hodiny to bylo 16 km za hodinu.", ["Co spočítáš nejdřív?", ["kolik km ujel za 3 hodiny", "kolik je 84 : 16", "kolik je 16 + 18"], "Pak zjistíš, kolik kilometrů zbývá.", "Rychlost se změnila, proto počítej každou část zvlášť."], "84 | 3*16 _36"],
    ["Spočítej první část.", "3 · 16", 48, "za 3 hodiny", "84 | ?48 _36"], ["Zjisti, kolik zbývá.", "84 − 48", 36, "zbývá", "84 | 48 +?36"], ["Zbytek jel rychlostí 18 km za hodinu.", "36 : 18", 2, "hodiny", "84 | 48 +36 => 84 | 48 2*+18"], ["Dej obě části dohromady.", "3 + 2", 5, "", "84 | 48 2*+18"]],
  ptaSe: "Kolik hodin to je?", odpoved: "Adam ujel trasu za 5 hodin.", zk: ["3 · 16 + 2 · 18 = 84"], rada: "Rozděl cestu na dvě části, každá má jinou rychlost.", pozor: "2 hodiny je jen druhá část. Přidej první 3." },
  P5_SLV_15: { jm: ["1 minuta", "celá kašna"], start: "15 |", kroky: [
    ["Za minutu přiteče 15 litrů a 8 litrů odteče.", ["Kolik litrů za minutu opravdu přibude?", ["15 − 8", "15 + 8", "15"], "Co odteče, v kašně nezůstane.", "Odtok vodu bere pryč, proto se odečítá."], "?7 -8 |"],
    ["Spočítej, kolik přibude za minutu.", "15 − 8", 7, "za 1 minutu", "?7 -8 |"], ["Do kašny se vejde 420 litrů.", "420 : 7", 60, "", "7 | 420"]],
  ptaSe: "Za kolik minut se naplní?", odpoved: "Kašna se naplní za 60 minut.", zk: ["60 · 7 = 420"], rada: "Zjisti, kolik litrů v kašně za minutu opravdu zůstane.", pozor: "420 se nedělí 15, část vody hned odteče." },
  P5_G07_11: { jm: ["1 den", "celý balík"], start: "5 | 180", vyber: true, kroky: [
    ["Každý den Karolína sní 5 bonbonů a 4 dá kamarádce.", ["Kolik bonbonů za den ubude?", ["5 + 4", "5 − 4", "5"], "Ubudou ty snědené i ty darované.", "I darované bonbony z balíku zmizí."], "5 +4 | 180"],
    ["Spočítej, kolik ubude za den.", "5 + 4", 9, "za 1 den", "?9 | 180"], ["V balíku je 180 bonbonů.", "180 : 9", 20, "", "9 | 180"]],
  ptaSe: "Na kolik dní to je?", odpoved: "Balík vystačí na 20 dní.", zk: ["20 · 9 = 180"], rada: "Zjisti, kolik bonbonů ubude za jeden den.", pozor: "Kamarádčiny bonbony se počítají také." },
  P5_G07_12: { jm: ["1 den", "1 týden", "všechno"], start: "25 | |", kroky: [
    ["Za hodinu je hotových 25 součástek a pracuje se 8 hodin denně.", ["Kolik součástek je za den?", ["8 · 25", "8 + 25", "5 · 25"], "Osmkrát po 25 součástkách.", "25 součástek je za hodinu a den má 8 pracovních hodin."], "8*25 | |"],
    ["Spočítej jeden den.", "8 · 25", 200, "za den", "?200 | |"], ["Pracuje se 5 dní v týdnu.", "5 · 200", 1000, "za týden", "200 | ?1000 |"], ["Součástek má být 3 000.", "3 000 : 1 000", 3, "", "200 | 1000 | 3000 => 200 | 1000 | 3*1000"]],
  ptaSe: "Za kolik týdnů to bude?", odpoved: "Stroj je vyrobí za 3 týdny.", zk: ["3 · 5 · 8 · 25 = 3 000"], rada: "Jdi postupně: hodina, den, týden.", pozor: "Týden má tady jen 5 pracovních dní, ne 7." },
  P5_G07_13: { jm: ["sud", "3 minuty"], start: "240 |", kroky: [
    ["Do sudu se vejde 240 litrů a 40 litrů už v něm je.", ["Kolik litrů musí natéct?", ["240 − 40", "240 + 40", "240"], "Co už v sudu je, natékat nemusí.", "40 litrů už v sudu je, odečti je."], "40 _200 |"],
    ["Spočítej, kolik chybí.", "240 − 40", 200, "musí natéct", "40 +?200 |"], ["Za 3 minuty nateče 24 litrů. Zjisti jednu minutu.", "24 : 3", 8, "za 1 minutu", "40 +200 | 3*?8"], ["Těch 200 litrů přitéká po 8.", "200 : 8", 25, "", "40 +200 | 3*8"]],
  ptaSe: "Za kolik minut bude plný?", odpoved: "Sud bude plný za 25 minut.", zk: ["40 + 25 · 8 = 240"], rada: "Zjisti, kolik litrů chybí a kolik jich nateče za minutu.", pozor: "24 litrů nateče za 3 minuty, ne za jednu." },
  P5_TN2_21: { jm: ["Petr", "Eva"], start: "500 |", vice: true, kroky: [
    ["Petrův sponzor dá 500 korun vždy po 4 kilometrech. Dal už 1 500 korun.", ["Kolikrát už těch 500 korun dal?", ["třikrát", "čtyřikrát", "patnáctkrát"], "1 500 : 500 = 3.", "Zjisti, kolikrát se 500 vejde do 1 500."], "3*500 |"],
    ["Třikrát po 4 kilometrech.", "3 · 4", 12, "kilometrů", "3*500:4_km |"], ["Evin sponzor platí po každých 3 kilometrech.", "12 : 3", 4, "kolikrát dal", "3*500:4_km | 4*400:3_km"], ["Pokaždé dal 400 korun.", "4 · 400", 1600, "", "3*500 | 4*400"]],
  ptaSe: "Kolik korun dal Evin sponzor?", odpoved: "Evin sponzor dal 1 600 korun. U dalších otázek počítej stejně, podle kilometrů.", zk: ["1 600 : 400 = 4"], rada: "Nejdřív zjisti, kolik kilometrů uběhli, když Petrův sponzor dal 1 500 korun.", pozor: "Sponzoři platí po jiném počtu kilometrů. Porovnávej kilometry, ne platby." },
  P5_SLT_01: { jm: ["stroj A", "stroj B"], start: "40 |", vice: true, kroky: [
    ["Stroj A zabalí za 10 minut 40 krabiček, stroj B o čtvrtinu víc.", ["O čtvrtinu z čeho?", ["ze 40", "z 10", "ze 360"], "Porovnává se se strojem A.", "Stroj B se porovnává se strojem A, který má 40 krabiček."], "4*?10 | 4*_10 +?10"],
    ["Spočítej čtvrtinu.", "40 : 4", 10, "čtvrtina", "4*?10 | 4*_10 +?10"], ["Stroj B má stejně jako stroj A a tu čtvrtinu navíc.", "40 + 10", 50, "", "40 | 40 +10"]],
  ptaSe: "Kolik krabiček zabalí stroj B?", odpoved: `Stroj B zabalí za 10 minut 50 krabiček. ${DALSI}`, zk: ["50 − 10 = 40"], rada: "Spočítej čtvrtinu z krabiček stroje A a přidej ji.", pozor: "„O čtvrtinu víc“ není jen ta čtvrtina. Přidává se ke 40." },
  P5_SLT_02: { jm: ["1 den", "celý sud"], start: "45 |", vice: true, kroky: [
    ["Z prvního sudu ubude každý den 45 litrů a po 8 dnech je prázdný.", ["Co to říká o plném sudu?", ["vejde se do něj 8krát 45 litrů", "vejde se do něj 45 litrů", "vejde se do něj 45 + 8 litrů"], "Za 8 dní odtekl celý sud.", "Každý den ubylo 45 litrů, a to osmkrát, až byl prázdný."], "45 | 8*_45"], ["Spočítej celý sud.", "8 · 45", 360, "", "45 | 8*_45"]],
  ptaSe: "Kolik litrů se vejde do sudu?", odpoved: `Do sudu se vejde 360 litrů. ${DALSI}`, zk: ["360 : 8 = 45"], rada: "Celý sud je všechno, co z něj za 8 dní ubylo.", pozor: "Oba sudy jsou stejně velké, liší se jen tím, kolik ubývá." },
  P5_SLT_03: { jm: ["vysoká", "nízká"], start: "24 | 16", vice: true, kroky: [
    ["Vysoká svíčka má 24 cm a hodinově ztratí 3 cm. Nízká má 16 cm a ztratí 1 cm.", ["O kolik se za hodinu zmenší jejich rozdíl?", ["o 2 cm", "o 3 cm", "o 4 cm"], "3 − 1 = 2.", "Vysoká ztratí 3 cm, nízká také 1 cm. Rozdíl se zmenší jen o to, co je navíc."], "24 | 16 +?8"],
    ["Zjisti rozdíl na začátku.", "24 − 16", 8, "rozdíl", "24 | 16 +?8"], ["Každou hodinu se zmenší o 2 cm.", "8 : 2", 4, "", "24 | 16 +8 => 24 | 16 4*+2"]],
  ptaSe: "Za kolik hodin budou stejné?", odpoved: `Svíčky budou stejně vysoké za 4 hodiny. ${DALSI}`, zk: ["24 − 4 · 3 = 16 − 4 · 1"], rada: "Sleduj rozdíl obou svíček a o kolik se za hodinu zmenší.", pozor: "Zkracují se obě svíčky, ne jen ta vysoká." },
  P5_SLT_04: { jm: ["čas", "židle"], start: "3:3_h |", vice: true, kroky: [
    ["Adam vyrobí 2 židle za 3 hodiny. Zajímá nás 12 hodin.", ["Kolikrát se 3 hodiny vejdou do 12?", ["4krát", "3krát", "9krát"], "12 : 3 = 4.", "Skládej za sebe úseky po 3 hodinách, až dojdeš k 12."], "4*3:3_h |"], ["Za každé 3 hodiny přibudou 2 židle.", "4 · 2", 8, "", "4*3:3_h | 4*3:2"]],
  ptaSe: "Kolik židlí Adam vyrobí?", odpoved: `Adam vyrobí za 12 hodin 8 židlí. ${DALSI}`, zk: ["8 : 4 = 2"], rada: "Rozděl 12 hodin na úseky po 3 hodinách.", pozor: "2 židle nejsou za hodinu, ale za 3 hodiny." },
  P5_SLT_05: { ...krat(10, 8, { jm: ["1 minuta", "10 minut"], text: "Dana olepí 8 obálek za minutu a lepí 10 minut.", proc: "Každou minutu přibude 8 obálek.", ptaSe: "Kolik obálek olepila Dana?", odpoved: `Dana olepila 80 obálek. ${DALSI}`, pozor: "Obálky od Elišky se do první otázky nepočítají." }), vice: true },
  P5_SLT_06: { jm: ["dráha", "čas"], start: "2:2_km |", vice: true, kroky: [
    ["Rolba ujede 2 km za každých 5 minut. Do přestávky to bylo 14 km.", ["Kolikrát se 2 km vejdou do 14 km?", ["7krát", "12krát", "28krát"], "14 : 2 = 7.", "Skládej za sebe úseky po 2 km, až dojdeš ke 14."], "7*_2 |"], ["Každý úsek trvá 5 minut.", "7 · 5", 35, "", "7*_2 | 7*2:5"]],
  ptaSe: "Kolik minut jela do přestávky?", odpoved: `Do přestávky jela rolba 35 minut. ${DALSI}`, zk: ["35 : 5 = 7"], rada: "Rozděl dráhu na úseky po 2 km. Každý trvá 5 minut.", pozor: "Za 5 minut ujede 2 km, ne jeden." },
  P5_DNY_02: { jm: ["každý den", "každý 2. den", "každý 4. den"], start: "8 | |", vice: true, kroky: [
    ["Ze 24 květin se třetina, tedy 8, zalévá každý den. Ze zbylých 16 se polovina zalévá každý druhý den.", ["Kolik květin je v každé skupině?", ["8, 8 a 8", "8, 12 a 4", "12, 6 a 6"], "24 : 3 = 8, zbývá 16 a polovina z toho je také 8.", "Polovina se bere ze zbylých 16 květin, ne ze všech."], "8 | 8 | 8"],
    ["Za 4 dny: každý den se zalévá 4krát, každý druhý den 2krát a každý čtvrtý den jednou. Dohromady je to 7krát.", "4 + 2 + 1", 7, "zalití po osmi", "4*8 | 2*8 | 8"], ["Při každém zalití se spotřebuje 8 sklenic.", "7 · 8", 56, "", "4*8 | 2*8 | 8"]],
  ptaSe: "Kolik sklenic to je?", odpoved: "Za první 4 dny se spotřebuje 56 sklenic. Každé další 4 dny jsou stejné.", zk: ["4 · 8 + 2 · 8 + 8 = 56"], rada: "Rozděl květiny na tři skupiny a spočítej, kolikrát se která za 4 dny zalévá.", pozor: "Každý druhý den znamená první a třetí den, tedy dvakrát." },
};

/** Úlohy, které mají mít plátno (hlídá test). */
export const SLOVNI5_IDS = Object.keys(ULOHY);
export const scenarSlovni5 = (id: string): Scenar | null => {
  const u = ULOHY[id];
  return u ? slozit(u) : null;
};
