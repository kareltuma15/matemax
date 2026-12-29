import type { Merit, Scenar, Snimek } from "./typy";
import { SIRKA, svg, text } from "./kresleni";
import { sestavDilky, type Dil, type KrokDilku, type Plan, type Stav } from "./dilky";

/**
 * Procenta (9. třída, slovní úlohy): celek je pásek 100 %, pod ním pásek hledané části ve správném poměru.
 * Postup je všude stejný: nejdřív co je 100 %, pak přes 1 %, poslední výpočet na žákovi. Typ a údaje úlohy jsou
 * zapsané ručně podle id (ULOHY dole) a scénář platí jen tehdy, když vyjde stejně jako uložená odpověď.
 */

const kulate = (x: number) => Number(x.toFixed(6));
/** Číslo česky: desetinná čárka, mezery po tisících. */
const cz = (x: number) => { const [c, d] = String(kulate(x)).split("."); return c.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? `,${d}` : ""); };
const s = (x: number, j = "") => `${cz(x)}${j ? ` ${j}` : ""}`;
/** „z 500“, ale „ze 450“, „ze 120“ (podle toho, jak se číslo čte). */
const ze = (t: string) => { const n = Number(t.match(/^\d+/)?.[0] ?? 0), c = Number(String(n)[0]); return `${(n >= 100 && n < 200) || (n >= 10 && n < 20 ? [12, 13, 14, 16, 17].includes(n) : [2, 3, 4, 6, 7].includes(c)) ? "ze" : "z"} ${t}`; };

const ROZTEC = 58, NAHORE = 10, VYSKA = 40;
const n1 = (x: number) => Number(x.toFixed(1));

/** Pásky pod sebou, šířka kousku = procenta. Co se do kousku nevejde, napíše se za pásek. */
export function obrazPasku(plan: Plan, st: Stav, z?: Stav): Snimek {
  return (merit: Merit) => {
    const kraj = 10 + Math.max(...plan.jmena.map((j) => merit(j, 17))) + 10, U = (SIRKA - 10 - kraj) / plan.sirka;
    const vyska = NAHORE + plan.jmena.length * ROZTEC + 24 + (plan.pod ? 26 : 0);
    let o = "", nove = 0;
    plan.jmena.forEach((j, r) => { if (st.rady[r]?.length) o += text(10, NAHORE + r * ROZTEC + 26, j, { s: 17, kotva: "start" }); });
    st.rady.forEach((rada, r) => {
      const y = NAHORE + r * ROZTEC, pred = z?.rady[r];
      let x = kraj, za = "", zaNovy = false;
      rada.forEach((d, i) => {
        const w = Math.max(4, (d.w ?? 1) * U - 2), p = pred?.[i], novy = !!z && (!p || p.w !== d.w || !!p.navic !== !!d.navic || !!p.pryc !== !!d.pryc);
        const kdy = `--d:${n1(novy ? nove++ * 0.3 : 0)}s`;
        o += `<rect x="${n1(x)}" y="${y}" width="${n1(w)}" height="${VYSKA}" rx="${w < 14 ? 2 : 7}" class="${d.navic ? "pl-navic" : "pl-dil"}${d.pryc ? " pl-pryc" : ""}${novy ? " pl-hop" : ""}"${novy ? ` style="${kdy}"` : ""}/>`;
        const zmena = !!z && p?.t !== d.t;
        if (d.t) {
          const vel = [19, 17, 15].find((v) => merit(d.t!, v) <= w - 8);
          if (vel) o += text(x + w / 2, y + 27, d.t, { s: vel, trida: `pl-ink${d.pryc ? " pl-pryc" : ""}${zmena ? " pl-hop" : ""}`, styl: zmena ? kdy : undefined });
          else if (!d.pryc && !d.navic || rada.length === 1) { za = d.t; zaNovy = zmena; }
        }
        if (d.pryc) o += `<path pathLength="1" d="M${n1(x + 3)} ${y + VYSKA - 4} L${n1(x + w - 3)} ${y + 4}" class="pl-cara-cervena${novy ? " pl-kresli" : ""}"${novy ? ` style="--d:.3s"` : ""}/>`;
        x += (d.w ?? 1) * U;
      });
      if (za) o += text(x + 6, y + 27, za, { s: 17, kotva: "start", trida: `pl-ink${zaNovy ? " pl-hop" : ""}`, styl: zaNovy ? "--d:.3s" : undefined });
    });
    if (st.pod) {
      // celá hodnota po zvýšení patří k celému pásku, ne jen k jeho prvním 100 %
      const r = plan.jmena.length - 1, y = NAHORE + r * ROZTEC + VYSKA + 5, a = kraj, c = kraj + st.rady[r].reduce((q, d) => q + (d.w ?? 1), 0) * U - 2, prvni = !!z && !z.pod, nova = !!z && z.pod !== st.pod;
      o += `<path pathLength="1" d="M${n1(a)} ${y} v6 H${n1(c)} v-6" class="pl-cara-modra${prvni ? " pl-kresli" : ""}"${prvni ? ` style="--d:.6s"` : ""}/>` + text((a + c) / 2, y + 26, st.pod, { s: 19, trida: `pl-ink${nova ? " pl-hop" : ""}`, styl: nova ? "--d:.8s" : undefined });
    }
    if (st.dole) {
      const pul = merit(st.dole.t, 20) / 2 + 6;
      o += text(Math.max(pul, Math.min(SIRKA - pul, (kraj + SIRKA - 10) / 2)), vyska - 6, st.dole.t, { s: 20, trida: `pl-${st.dole.barva ?? "modra"} pl-hop`, styl: `--d:${n1(nove * 0.3 + 0.5)}s` });
    }
    return svg(vyska, o);
  };
}

/** Slova k úloze. `celek` a `cast` jsou v 1. pádě („původní cena“, „sleva“). */
interface Slova { celek?: string; cast?: string; j?: string; ptaSe?: string; odpoved?: string }
interface Vysledek { sc: Scenar; v: number }

const pas = (w: number, t?: string, co: Partial<Dil> = {}): Dil => ({ w, ...(t ? { t } : {}), ...co });
/** Celek s vyznačeným tenkým proužkem 1 %. */
const sJednim = (t: string): Dil[] => [pas(1, undefined, { navic: true }), pas(99, t)];
const jedno = (z: string) => `1 ${z}`;
const jine = (spravna: string, ...dalsi: string[]) => [spravna, ...dalsi.filter((x, i, p) => x !== spravna && p.indexOf(x) === i)].slice(0, 3);

/** Zkratka pro pěkná procenta (10 % = desetina…), ukáže se u řešení. */
const ZKRATKY: Record<number, number> = { 50: 2, 25: 4, 20: 5, 10: 10, 5: 20 };

/** p % z N. */
function cast(N: number, p: number, w: Slova = {}, promile = false): Vysledek {
  const sto = promile ? 1000 : 100, z = promile ? "‰" : "%", j = w.j ?? "", jeden = N / sto, v = kulate(jeden * p);
  const celek = w.celek ?? "celé číslo", P = `${cz(p)} ${z}`, sirkaP = (p / sto) * 100;
  const r1 = (jed = false) => (jed ? sJednim(s(N, j)) : [pas(100, s(N, j))]), r2 = (t: string) => [pas(sirkaP, t, { navic: true })];
  const zadani: Stav = { rady: [r1(), r2("?")] }, poJednom: Stav = { rady: [r1(true), r2("?")] };
  const kroky: KrokDilku[] = [
    { text: `Celek je vždy ${cz(sto)} ${z}. Tady je to ${celek === "číslo" ? "číslo " : `${celek}: `}${s(N, j)}. Hledáš ${P} z něj${w.cast ? `, to je ${w.cast}` : ""}.`, stavy: [zadani] },
    {
      text: `Začni u ${jedno(z)}. Z něj pak spočítáš cokoli.`,
      otazka: [`Jak zjistíš ${jedno(z)} ${ze(s(N, j))}?`, jine(`${cz(N)} : ${cz(sto)}`, `${cz(N)} : ${cz(p)}`, `${cz(N)} · ${cz(sto)}`), `Celek má ${cz(sto)} ${z}, proto ho vyděl ${cz(sto)}.`, `Celek je ${cz(sto)} ${z}. Jedno ${promile ? "promile" : "procento"} je jeho setina.`.replace("setina", promile ? "tisícina" : "setina")],
      pocet: { l: `${cz(N)} : ${cz(sto)}`, v: s(jeden, j), poznamka: jedno(z), kde: poJednom, po: poJednom },
    },
    { text: `${P} je ${cz(p)}krát víc než ${jedno(z)}.`.replace(/^1 % je 1krát víc než 1 %\.$/, "To je celé, 1 % je hledaná část."), pocet: { l: `${cz(p)} · ${cz(jeden)}`, v: s(v, j), kde: poJednom, po: { rady: [r1(true), r2(s(v, j))] } } },
  ];
  if (p < 1) kroky[2].text = `Hledáš jen ${P}, tedy méně než ${jedno(z)}. Násobíš číslem ${cz(p)}.`;
  if (p === 1) { kroky.pop(); const k = kroky[1]; delete k.otazka; k.text = `Celek vyděl ${cz(sto)}.`; k.pocet!.po = { rady: [r1(true), r2(s(v, j))] }; kroky.splice(1, 0, { text: `Hledáš jen ${jedno(z)}, tedy malý kousek celku.`, otazka: [`Kolikrát se ${jedno(z)} vejde do celku?`, [`${cz(sto)}krát`, "10krát", "1krát"], `Celek má ${cz(sto)} ${z}.`, `Celek je ${cz(sto)} ${z}, takže se tam ${jedno(z)} vejde ${cz(sto)}krát.`], stavy: [poJednom] }); }
  const zk = !promile && ZKRATKY[p];
  return { v, sc: sestavDilky({
    nazev: promile ? "Promile z celku" : "Procenta z celku", obraz: obrazPasku, plan: { jmena: [`${cz(sto)} ${z}`, P], sirka: Math.max(100, sirkaP) }, kroky,
    ptaSe: w.ptaSe ?? "Kolik to je?", odpoved: w.odpoved ? `${w.odpoved} ${s(v, j)}.` : `${P} ${ze(s(N, j))} je ${s(v, j)}.`,
    zkouska: zk ? [{ vypocet: `${cz(N)} : ${zk} = ${cz(v)}`, poznamka: `zkratka: ${p} % = 1/${zk}` }] : [],
    rada: `Zjisti ${jedno(z)} (celek : ${cz(sto)}) a pak násob počtem ${promile ? "promile" : "procent"}.`,
    pozor: p > sto ? `Víc než ${cz(sto)} ${z} je víc než celek, výsledek musí být větší než ${cz(N)}.` : `Zkontroluj velikost: ${P} musí být ${sirkaP < 10 ? "jen malý kousek celku" : sirkaP < 50 ? "méně než polovina" : "míň než celek, ale aspoň polovina"}.`.replace(/^Zkontroluj velikost: 50 % musí být.*$/, "50 % je přesně polovina."),
  }) };
}

/** Kolik procent je a z N. `pred` = výpočet části, když není v zadání přímo. */
function kolikProcent(a: number, N: number, w: Slova = {}, pred?: { text: string; l: string }): Vysledek {
  const j = w.j ?? "", celek = w.celek ?? "celek", jmCast = w.cast ?? "část", podil = kulate(a / N), v = kulate(podil * 100);
  const zadani: Stav = { rady: [[pas(100, s(N, j))], [pas(v, s(a, j), { navic: true })]] };
  const jenCelek: Stav = { rady: [[pas(100, s(N, j))], []] };
  return { v, sc: sestavDilky({
    nazev: "Kolik je to procent", obraz: obrazPasku, plan: { jmena: ["100 %", "? %"], sirka: 100 },
    kroky: [
      { text: "Nejdřív urči celek. Celek je 100 % a druhé číslo je jeho část.", otazka: ["Které číslo je celek, tedy 100 %?", jine(s(N, j), s(a, j)), `100 % je ${celek}: ${s(N, j)}.`, `Celek je to, z čeho se počítá: ${celek}, ${s(N, j)}.`], pred: { rady: [[pas(100, "?")], []] }, stavy: [jenCelek] },
      ...(pred ? [{ text: pred.text, pocet: { l: pred.l, v: s(a, j), poznamka: jmCast, kde: zadani, po: zadani } }] : [{ text: `Část (${jmCast}) je ${s(a, j)}. Nakresli ji pod celek.`, stavy: [zadani] }]),
      { text: "Zjisti, jak velká část celku to je.", otazka: ["Co budeš dělit čím?", jine(`${cz(a)} : ${cz(N)}`, `${cz(N)} : ${cz(a)}`), "Část se dělí celkem.", `Dělí se část celkem, tedy ${cz(a)} : ${cz(N)}. Vyjde číslo menší než 1.`], pocet: { l: `${cz(a)} : ${cz(N)}`, v: cz(podil), poznamka: "část : celek", kde: zadani, po: zadani } },
      { text: `Celek je 100 %, proto číslo ${cz(podil)} vynásob stem.`, pocet: { l: `${cz(podil)} · 100`, v: `${cz(v)} %`, kde: zadani, po: zadani } },
    ],
    ptaSe: w.ptaSe ?? "Kolik procent to je?", odpoved: w.odpoved ? `${w.odpoved} ${cz(v)} %.` : `${s(a, j)} ${ze(s(N, j))} je ${cz(v)} %.`,
    zkouska: [{ vypocet: `${cz(N)} : 100 · ${cz(v)} = ${cz(a)}`, poznamka: "kontrola" }],
    rada: "Část vyděl celkem a vynásob stem.", pozor: "Celek patří za dělení. Když dělíš obráceně, vyjde víc než 100 %.",
  }) };
}

/** p % je a, kolik je celek. */
function zaklad(a: number, p: number, w: Slova = {}, promile = false): Vysledek {
  const sto = promile ? 1000 : 100, z = promile ? "‰" : "%", j = w.j ?? "", jeden = kulate(a / p), v = kulate(jeden * sto), P = `${cz(p)} ${z}`;
  const sir = promile ? 4 : p, zadani: Stav = { rady: [[pas(100, "?")], [pas(sir, s(a, j), { navic: true })]] }, jed: Stav = { rady: [sJednim("?"), [pas(sir, s(a, j), { navic: true })]] };
  return { v, sc: sestavDilky({
    nazev: "Celek z procent", obraz: obrazPasku, plan: { jmena: [`${cz(sto)} ${z}`, P], sirka: 100 },
    kroky: [
      { text: `Hledáš celek, to je ${cz(sto)} ${z}${w.celek ? ` (${w.celek})` : ""}. Znáš jen jeho část.`, stavy: [{ rady: [[pas(100, "?")], []] }] },
      { text: `V zadání je číslo ${s(a, j)}${w.cast ? ` (${w.cast})` : ""}.`, otazka: [`Kolik ${promile ? "promile" : "procent"} je ${s(a, j)}?`, jine(P, `${cz(sto)} ${z}`, ...(promile ? [] : [`${cz(100 - p)} %`])), `V zadání je, že ${P} je ${s(a, j)}.`, `${cz(sto)} ${z} je celek a ten neznáš. ${s(a, j)} je ${P}.`], stavy: [zadani] },
      { text: `Zjisti ${jedno(z)}: ${s(a, j)} vyděl číslem ${cz(p)}.`, pocet: { l: `${cz(a)} : ${cz(p)}`, v: s(jeden, j), poznamka: jedno(z), kde: jed, po: jed } },
      { text: `Celek je ${cz(sto)} ${z}.`, pocet: { l: `${cz(sto)} · ${cz(jeden)}`, v: s(v, j), kde: jed, po: { rady: [sJednim(s(v, j)), jed.rady[1]] } } },
    ],
    ptaSe: w.ptaSe ?? "Kolik je celek?", odpoved: `${w.odpoved ?? "Celek je"} ${s(v, j)}.`,
    zkouska: [{ vypocet: `${cz(v)} : ${cz(sto)} · ${cz(p)} = ${cz(a)}`, poznamka: "kontrola" }],
    rada: `Známé číslo vyděl jeho ${promile ? "promile" : "procenty"}, vyjde ${jedno(z)}. Pak násob číslem ${cz(sto)}.`, pozor: `${s(a, j)} není celek. Celek musí vyjít větší.`,
  }) };
}

/** Pásek po změně o p % (záporné = škrtnutá sleva, kladné = přidaný kousek). */
const poZmene = (p: number, t: string, popis?: string): Dil[] => (p < 0 ? [pas(100 + p, t), pas(-p, popis, { pryc: true })] : [pas(100, "100 %"), pas(p, popis, { navic: true })]);
const zmenaSlovy = (p: number) => (p < 0 ? "sleva" : "zdražení");
interface SlovaZmeny extends Slova { /** „Sleva“, „Zvýšení platu“ (1. pád). */ zmena?: string }

/** N se změní o p %. */
function zmena(N: number, p: number, w: SlovaZmeny = {}): Vysledek {
  const j = w.j ?? "Kč", q = 100 + p, jeden = N / 100, v = kulate(jeden * q), celek = w.celek ?? "původní cena", zm = w.zmena ?? zmenaSlovy(p), a = Math.abs(p);
  const zadani: Stav = { rady: [[pas(100, s(N, j))], []] }, po = (t: string, jed = false): Stav => ({ rady: [jed ? sJednim(s(N, j)) : [pas(100, s(N, j))], poZmene(p, t, `${p < 0 ? "−" : "+"}${a} %`)], ...(p > 0 ? { pod: t } : {}) });
  return { v, sc: sestavDilky({
    nazev: p < 0 ? "Snížení o procenta" : "Zvýšení o procenta", obraz: obrazPasku, plan: { jmena: ["100 %", `${q} %`], sirka: Math.max(100, q), pod: p > 0 },
    kroky: [
      { text: `100 % je ${celek}: ${s(N, j)}.`, stavy: [zadani] },
      { text: `Změna je ${a} % (${zm}).`, otazka: [`Kolik procent ${p < 0 ? "zbude" : "to bude"} po změně o ${a} %?`, jine(`${q} %`, `${a} %`, `${100 - p} %`), `100 ${p < 0 ? "−" : "+"} ${a} = ${q}.`, `Celek je 100 % a změna je ${a} %. ${p < 0 ? "Zbude" : "Bude"} ${q} %.`], stavy: [po("?")], radky: [{ vypocet: `100 % ${p < 0 ? "−" : "+"} ${a} % = ${q} %`, poznamka: "po změně" }] },
      { text: "Zjisti 1 %: celek vyděl 100.", pocet: { l: `${cz(N)} : 100`, v: s(jeden, j), poznamka: "1 %", kde: po("?", true), po: po("?", true) } },
      { text: `Hledáš ${q} %.`, pocet: { l: `${q} · ${cz(jeden)}`, v: s(v, j), kde: po("?", true), po: po(s(v, j), true) } },
    ],
    ptaSe: w.ptaSe ?? "Jaká je nová cena?", odpoved: `${w.odpoved ?? "Nová cena je"} ${s(v, j)}.`,
    zkouska: [{ vypocet: `${cz(N)} ${p < 0 ? "−" : "+"} ${cz(Math.abs(v - N))} = ${cz(v)}`, poznamka: `kontrola: ${a} % je ${cz(Math.abs(v - N))}` }],
    rada: `Změnu o ${a} % ${p < 0 ? "odečti od" : "přičti ke"} 100 % a počítej rovnou ${q} %.`, pozor: `${a} % je jen změna. Úloha se ptá na to, co je po ní, tedy na ${q} %.`,
  }) };
}

/** Část tvoří p %, ptáme se na zbytek. */
function zbytek(N: number, p: number, prvni: string, druzi: string, w: Slova): Vysledek {
  const j = w.j ?? "", q = 100 - p, jeden = N / 100, v = kulate(jeden * q);
  const po = (t: string, jed = false): Stav => ({ rady: [jed ? sJednim(s(N, j)) : [pas(100, s(N, j))], [pas(q, t, { navic: true }), pas(p, `${p} %`, { pryc: true })]] });
  return { v, sc: sestavDilky({
    nazev: "Zbytek do 100 %", obraz: obrazPasku, plan: { jmena: ["100 %", `${q} %`], sirka: 100 },
    kroky: [
      { text: `100 % je ${w.celek}: ${s(N, j)}. ${prvni} tvoří ${p} %, ale úloha se ptá na ${druzi === "chlapci" ? "chlapce" : druzi}.`, stavy: [{ rady: [[pas(100, s(N, j))], []] }] },
      { text: `${prvni} a ${druzi} jsou dohromady 100 %.`, otazka: [`Kolik procent jsou ${druzi}?`, jine(`${q} %`, `${p} %`, `${100 + p} %`), `100 − ${p} = ${q}.`, `${p} % jsou ${prvni.toLowerCase()}. Zbytek do 100 % je ${q} %.`], stavy: [po("?")], radky: [{ vypocet: `100 % − ${p} % = ${q} %`, poznamka: druzi }] },
      { text: "Zjisti 1 %: celek vyděl 100.", pocet: { l: `${cz(N)} : 100`, v: s(jeden, j), poznamka: "1 %", kde: po("?", true), po: po("?", true) } },
      { text: `${q} % jsou ${druzi}.`, pocet: { l: `${q} · ${cz(jeden)}`, v: s(v, j), kde: po("?", true), po: po(s(v, j), true) } },
    ],
    ptaSe: "Kolik jich je?", odpoved: `${w.odpoved} ${s(v, j)}.`,
    zkouska: [{ vypocet: `Kontrola: ${cz(N - v)} + ${cz(v)} = ${cz(N)}`, poznamka: "dohromady celek" }],
    rada: "Dohromady je to vždy 100 %. Co není jedna skupina, je ta druhá.", pozor: `Pozor, na koho se úloha ptá. ${p} % je ta druhá skupina.`.replace("Pozor, na", "Přečti si znovu, na"),
  }) };
}

/** Po změně o p % je a, kolik bylo původně. */
function zpet(a: number, p: number, w: SlovaZmeny = {}): Vysledek {
  const j = w.j ?? "Kč", q = 100 + p, jeden = kulate(a / q), v = kulate(jeden * 100), zm = w.zmena ?? zmenaSlovy(p), m = Math.abs(p);
  const popis = `${p < 0 ? "−" : "+"}${m} %`, st = (t: string, jed = false): Stav => ({ rady: [jed ? sJednim(t) : [pas(100, t)], poZmene(p, s(a, j), popis)], ...(p > 0 ? { pod: s(a, j) } : {}) });
  return { v, sc: sestavDilky({
    nazev: "Zpátky na 100 %", obraz: obrazPasku, plan: { jmena: ["100 %", `${q} %`], sirka: Math.max(100, q), pod: p > 0 },
    kroky: [
      { text: `100 % je ${w.celek ?? "původní cena"} a tu neznáš. ${s(a, j)} je až po změně.`, stavy: [{ rady: [[pas(100, "?")], []] }] },
      { text: `V zadání je ${zm} ${m} %.`, otazka: [`Kolik procent je ${s(a, j)}?`, jine(`${q} %`, "100 %", `${m} %`), `100 ${p < 0 ? "−" : "+"} ${m} = ${q}.`, `100 % bylo před změnou. Po změně o ${m} % je to ${q} %.`], stavy: [st("?")], radky: [{ vypocet: `100 % ${p < 0 ? "−" : "+"} ${m} % = ${q} %`, poznamka: "po změně" }] },
      { text: `Zjisti 1 %: ${s(a, j)} vyděl číslem ${q}.`, pocet: { l: `${cz(a)} : ${q}`, v: s(jeden, j), poznamka: "1 %", kde: st("?", true), po: st("?", true) } },
      { text: "Původně to bylo 100 %.", pocet: { l: `100 · ${cz(jeden)}`, v: s(v, j), kde: st("?", true), po: st(s(v, j), true) } },
    ],
    ptaSe: w.ptaSe ?? "Jaká byla původní cena?", odpoved: `${w.odpoved ?? "Původní cena byla"} ${s(v, j)}.`,
    zkouska: [{ vypocet: `${cz(v)} : 100 · ${q} = ${cz(a)}`, poznamka: "kontrola" }],
    rada: `${s(a, j)} je ${q} %, ne 100 %. Najdi 1 % a vynásob stem.`, pozor: `Nepočítej ${m} % ${ze(s(a, j))}. Procenta se berou z původní hodnoty, a tu teprve hledáš.`,
  }) };
}

/** Z N na M: o kolik procent. */
function oKolik(N: number, M: number, w: Slova = {}): Vysledek {
  const j = w.j ?? "", dolu = M < N, d = kulate(Math.abs(M - N)), podil = kulate(d / N), v = kulate(podil * 100), max = Math.max(100, (M / N) * 100);
  const rady: Dil[][] = [[pas(100, s(N, j))], dolu ? [pas(100 - v, s(M, j)), pas(v, cz(d), { pryc: true })] : [pas(100, s(N, j)), pas(v, cz(d), { navic: true })]];
  const obe: Stav = { rady, ...(dolu ? {} : { pod: s(M, j) }) }, [stare, nove] = [w.celek ?? "původní hodnota", w.cast ?? "nová hodnota"];
  return { v, sc: sestavDilky({
    nazev: "O kolik procent", obraz: obrazPasku, plan: { jmena: ["100 %", "nově"], sirka: max, pod: !dolu },
    kroky: [
      { text: "Srovnáváš dvě čísla. Jedno z nich je 100 %.", otazka: ["Které číslo je 100 %?", jine(s(N, j), s(M, j), s(d, j)), `100 % je ${stare}: ${s(N, j)}.`, `Změna se počítá z toho, co bylo na začátku: ${stare}, ${s(N, j)}.`], pred: { rady: [[pas(100, "?")], []] }, stavy: [{ rady: [rady[0], []] }] },
      { text: `Zjisti, o kolik se čísla liší.`, pocet: { l: dolu ? `${cz(N)} − ${cz(M)}` : `${cz(M)} − ${cz(N)}`, v: s(d, j), poznamka: "rozdíl", kde: obe, po: obe } },
      { text: `Rozdíl vyděl tím, co je 100 %.`, otazka: ["Čím budeš dělit rozdíl?", jine(cz(N), cz(M), "100"), `Procenta se počítají ze 100 %, a to je ${cz(N)}.`, `${cz(M)} je ${nove}. Dělí se tím, co je 100 %: číslem ${cz(N)}.`], pocet: { l: `${cz(d)} : ${cz(N)}`, v: cz(podil), poznamka: "rozdíl : původní", kde: obe, po: obe } },
      { text: "Na procenta převedeš číslo vynásobením stem.", pocet: { l: `${cz(podil)} · 100`, v: `${cz(v)} %`, kde: obe, po: obe } },
    ],
    ptaSe: "O kolik procent?", odpoved: `Změna je o ${cz(v)} %.`,
    zkouska: [{ vypocet: `${cz(N)} : 100 · ${cz(v)} = ${cz(d)}`, poznamka: "kontrola" }],
    rada: "Rozdíl vyděl původním číslem a vynásob stem.", pozor: `Dělí se původním číslem (${cz(N)}), ne novým.`,
  }) };
}

/** Víc změn za sebou. `ptame`: hodnota na konci, celková změna, nebo kolik procent zbylo. */
function postupne(N: number | null, zmeny: number[], ptame: "hodnota" | "zmena" | "ubylo" | "procent", w: Slova & { kdy?: string[]; uvod?: string } = {}): Vysledek {
  const zvoleno = N === null, start = N ?? 100, j = w.j ?? (zvoleno ? "" : "Kč"), celek = w.celek ?? "původní cena";
  const hodnoty = zmeny.reduce<number[]>((a, p) => [...a, kulate((a[a.length - 1] * (100 + p)) / 100)], [start]);
  const kdy = w.kdy ?? zmeny.map((_, i) => `${i + 1}. změna`), konec = hodnoty[hodnoty.length - 1], rozdil = kulate(Math.abs(konec - start));
  const siri = Math.max(...hodnoty), sirka = (x: number) => (x / siri) * 100;
  const rada = (i: number, t: string, posl = false): Dil[] => [pas(sirka(hodnoty[i]), t, posl ? { navic: true } : {})];
  const st = (k: number, t?: string): Stav => ({ rady: hodnoty.map((h, i) => (i < k ? rada(i, s(h, j)) : i === k ? rada(i, t ?? s(h, j), i > 0) : [])) });
  const naKonci = ptame === "hodnota", v = naKonci || ptame === "procent" ? konec : rozdil;
  const kroky: KrokDilku[] = [{ text: zvoleno ? w.uvod ?? `Hodnotu neznáš, tak si jednoduchou zvol: 100. Pak se procenta čtou rovnou z výsledku.` : `Změny počítej po jedné. 100 % je na začátku ${celek}: ${s(start, j)}.`, stavy: [st(0)] }];
  zmeny.forEach((p, i) => {
    const q = 100 + p, a = Math.abs(p), pred = hodnoty[i], posledni = i === zmeny.length - 1 && (naKonci || ptame === "procent");
    kroky.push({
      text: `${kdy[i].charAt(0).toUpperCase() + kdy[i].slice(1)}: ${p < 0 ? "minus" : "plus"} ${a} %${i < 2 && !posledni ? "." : `, tedy ${q} % ${ze(s(pred, j))}. ${q} % = ${cz(q / 100)}.`}`,
      otazka: i === 0
        ? [`Kolik procent bude po změně o ${p < 0 ? "−" : "+"}${a} %?`, jine(`${q} %`, `${a} %`, `${100 - p} %`), `100 ${p < 0 ? "−" : "+"} ${a} = ${q}. Násob číslem ${cz(q / 100)}, to je ${q} %.`, `Na začátku je 100 %. Po změně je to ${q} %, proto násob číslem ${cz(q / 100)}.`]
        : i === 1 ? [`Z čeho se počítá ${/změna|sleva/.test(kdy[i]) ? kdy[i] : "další změna"}?`, jine(ze(s(pred, j)), ze(s(start, j))), `Teď je 100 % číslo ${s(pred, j)}. Násob ho číslem ${cz(q / 100)}.`, `Další změna se počítá z toho, co je teď: ${s(pred, j)}. Násob číslem ${cz(q / 100)}.`] : undefined,
      pocet: { l: `${cz(pred)} · ${cz(q / 100)}`, v: posledni && ptame === "procent" ? `${cz(konec)} %` : s(hodnoty[i + 1], j), poznamka: kdy[i], kde: st(i + 1, "?"), po: st(i + 1) },
    });
    if (posledni) { const k = kroky[kroky.length - 1]; delete k.otazka; }
  });
  if (posledniBezOtazky(zmeny.length, naKonci || ptame === "procent")) {
    const p = zmeny[zmeny.length - 1], pred = hodnoty[hodnoty.length - 2];
    kroky.splice(kroky.length - 1, 0, { text: `Druhá změna je ${p < 0 ? "minus" : "plus"} ${Math.abs(p)} %.`, otazka: [`Z čeho se počítá ${Math.abs(p)} % teď?`, jine(ze(s(pred, j)), ze(s(start, j))), `Teď je 100 % číslo ${s(pred, j)}.`, `Další změna se počítá z toho, co je teď: ${s(pred, j)}.`], stavy: [st(1)] });
  }
  if (!naKonci && ptame !== "procent") kroky.push({ text: `Srovnej konec se začátkem: ${cz(konec)} a ${cz(start)}.`, pocet: { l: konec < start ? `${cz(start)} − ${cz(konec)}` : `${cz(konec)} − ${cz(start)}`, v: ptame === "zmena" ? `${cz(rozdil)} %` : s(rozdil, j), kde: st(zmeny.length), po: st(zmeny.length) } });
  return { v, sc: sestavDilky({
    nazev: "Změny za sebou", obraz: obrazPasku, plan: { jmena: ["začátek", ...kdy], sirka: 100 }, kroky,
    ptaSe: w.ptaSe ?? (ptame === "hodnota" ? "Kolik to je na konci?" : ptame === "procent" ? "Kolik procent to je?" : "Jaká je celková změna?"),
    odpoved: w.odpoved ?? (ptame === "hodnota" ? `Na konci je to ${s(konec, j)}.` : ptame === "procent" ? `Na konci je to ${cz(konec)} % začátku.` : `Celkem je to o ${ptame === "zmena" ? `${cz(rozdil)} %` : s(rozdil, j)} ${konec < start ? "méně" : "více"}.`),
    zkouska: [], rada: "Každou změnu počítej zvlášť, vždy z toho, co je teď.", pozor: `Procenta nesčítej: každá změna se počítá z jiného čísla.`,
  }) };
}
const posledniBezOtazky = (pocet: number, konciHodnotou: boolean) => pocet === 2 && konciHodnotou;

/** Dvě změny pozpátku; `pred` = krok před nimi (sleva v korunách). */
function pozpatku(a: number, zmeny: [number, number], w: Slova = {}, pred?: { text: string; l: string; v: number; z: number }): Vysledek {
  const j = w.j ?? "Kč", [p1, p2] = zmeny, q2 = 100 + p2, q1 = 100 + p1, stred = kulate((a / q2) * 100), v = kulate((stred / q1) * 100), M = Math.max(a, stred, v);
  const st = (t0?: string, t1?: string, konec = true): Stav => ({ rady: [t0 ? [pas((v / M) * 100, t0, { navic: true })] : [], t1 ? [pas((stred / M) * 100, t1)] : [], konec ? [pas((a / M) * 100, s(a, j))] : []] });
  const zm = (p: number) => `${p < 0 ? "−" : "+"}${Math.abs(p)} %`;
  return { v, sc: sestavDilky({
    nazev: "Změny pozpátku", obraz: obrazPasku, plan: { jmena: ["začátek", "po 1.", "po 2."], sirka: 100 },
    kroky: [
      { text: `Znáš konec, hledáš začátek. Jdi pozpátku: nejdřív zruš poslední změnu, pak tu před ní.`, stavy: [pred ? { rady: [[], [], []] } : st()] },
      ...(pred ? [{ text: pred.text, pocet: { l: pred.l, v: s(pred.v, j), poznamka: "před slevou v korunách", kde: st(), po: st() } }] : []),
      { text: `Poslední změna byla ${zm(p2)}. Zruš ji.`, otazka: [`Kolik procent ceny před poslední změnou je ${s(a, j)}?`, jine(`${q2} %`, "100 %", `${Math.abs(p2)} %`), `${q2} % = ${cz(q2 / 100)}, proto číslem ${cz(q2 / 100)} vyděl.`, `Po změně ${zm(p2)} je to ${q2} % toho, co bylo před ní. ${q2} % = ${cz(q2 / 100)}, tím vyděl.`], pocet: { l: `${cz(a)} : ${cz(q2 / 100)}`, v: s(stred, j), poznamka: "po 1. změně", kde: st(undefined, "?"), po: st(undefined, s(stred, j)) } },
      { text: `První změna byla ${zm(p1)}. ${s(stred, j)} je ${q1} % ceny na začátku. ${q1} % = ${cz(q1 / 100)}.`, pocet: { l: `${cz(stred)} : ${cz(q1 / 100)}`, v: s(v, j), kde: st("?", s(stred, j)), po: st(s(v, j), s(stred, j)) } },
    ],
    ptaSe: "Jaká byla původní cena?", odpoved: `Původní cena byla ${s(v, j)}.`,
    zkouska: [{ vypocet: `${cz(v)} · ${cz(q1 / 100)} · ${cz(q2 / 100)} = ${cz(a)}`, poznamka: "kontrola" }],
    rada: "Pozpátku se dělí: cena po změně děleno desetinným číslem té změny.", pozor: "Procenta nesčítej a nepřičítej je ke konečné ceně. Každá změna měla jiný základ.",
  }) };
}

/** „15 % čísla je 12. Kolik je 40 %?“ – přes 1 %, celek není potřeba. */
function jinaCast(a: number, p: number, q: number): Vysledek {
  const jeden = kulate(a / p), v = kulate(jeden * q), znam = [pas(p, s(a), { navic: true })];
  const st = (t: string, jed = true): Stav => ({ rady: [jed ? [pas(1, undefined, { navic: true }), pas(99)] : [pas(100)], znam, [pas(q, t, { navic: true })]] });
  return { v, sc: sestavDilky({
    nazev: "Jiná část stejného čísla", obraz: obrazPasku, plan: { jmena: ["100 %", `${p} %`, `${q} %`], sirka: 100 },
    kroky: [
      { text: `Znáš jednu část čísla: ${p} % je ${s(a)}. Hledáš jinou část stejného čísla: ${q} %.`, stavy: [st("?", false)] },
      { text: `Celé číslo neznáš, ale ani ho nepotřebuješ.`, otazka: ["Přes co se dostaneš z jedné části ke druhé?", ["přes 1 %", `přičtu ${q - p} %`], `Z 1 % spočítáš jakoukoli část. Vyděl ${s(a)} číslem ${p}.`, `${q - p} % neumíš přičíst, protože nevíš, kolik to je. Najdi 1 %.`], pocet: { l: `${cz(a)} : ${p}`, v: s(jeden), poznamka: "1 %", kde: st("?"), po: st("?") } },
      { text: `${q} % je ${q}krát víc než 1 %.`, pocet: { l: `${q} · ${cz(jeden)}`, v: s(v), kde: st("?"), po: st(s(v)) } },
    ],
    ptaSe: "Kolik to je?", odpoved: `${q} % čísla je ${s(v)}.`,
    zkouska: [{ vypocet: `Celé číslo: 100 · ${cz(jeden)} = ${cz(jeden * 100)}`, poznamka: "100 %" }],
    rada: "Z 1 % spočítáš jakoukoli jinou část stejného čísla.", pozor: "Celé číslo tu ani nepotřebuješ, stačí 1 %.",
  }) };
}

/** Úrok za část roku. */
function urokZaMesice(N: number, p: number, mesicu: number): Vysledek {
  const jeden = N / 100, rok = kulate(jeden * p), v = kulate((rok * mesicu) / 12), w = (100 * mesicu) / 12, d = 12 / mesicu;
  const st = (t1: string, t2: string): Stav => ({ rady: [[pas(100, t1)], [pas(w, t2, { navic: true }), pas(100 - w)]] });
  return { v, sc: sestavDilky({
    nazev: "Úrok za část roku", obraz: obrazPasku, plan: { jmena: ["rok", `${mesicu} měs.`], sirka: 100 },
    kroky: [
      { text: `Úrok ${p} % je za celý rok, ale půjčka trvá jen ${mesicu} měsíců.`, otazka: [`Jaká část roku je ${mesicu} měsíců?`, ["polovina", "šestina", "celý rok"], `Rok má 12 měsíců a 12 : ${mesicu} = ${d}.`, `Rok má 12 měsíců, takže ${mesicu} měsíců je polovina.`], pred: { rady: [[pas(100, "?")], []] }, stavy: [st("?", "?")] },
      { text: "Nejdřív zjisti 1 % z půjčky.", pocet: { l: `${cz(N)} : 100`, v: s(jeden, "Kč"), poznamka: "1 %", kde: st("?", "?"), po: st("?", "?") } },
      { text: `Úrok za celý rok je ${p} %.`, pocet: { l: `${p} · ${cz(jeden)}`, v: s(rok, "Kč"), poznamka: "úrok za rok", kde: st("?", "?"), po: st(s(rok, "Kč"), "?") } },
      { text: `Za ${mesicu} měsíců zaplatíš jen polovinu.`, pocet: { l: `${cz(rok)} : ${d}`, v: s(v, "Kč"), kde: st(s(rok, "Kč"), "?"), po: st(s(rok, "Kč"), s(v, "Kč")) } },
    ],
    ptaSe: "Kolik zaplatíš na úrocích?", odpoved: `Na úrocích zaplatíš ${s(v, "Kč")}.`, zkouska: [],
    rada: "Úrok v procentech je za celý rok. Za kratší dobu z něj vezmi jen odpovídající část.", pozor: `${s(rok, "Kč")} je úrok za celý rok.`,
  }) };
}

/** Míchání roztoků: čistá látka (barevně) se sečte, celé množství se sečte, pak část : celek. */
function smes(V1: number, p1: number, V2: number, p2: number, j: string): Vysledek {
  const c1 = kulate((V1 * p1) / 100), c2 = kulate((V2 * p2) / 100), V = V1 + V2, c = kulate(c1 + c2), podil = kulate(c / V), v = kulate(podil * 100), w = (x: number) => (x / V) * 100, voda = p2 === 0;
  const r = (m: number, cista: number, t: string): Dil[] => (cista ? [pas(w(cista), t, { navic: true }), pas(w(m - cista))] : [pas(w(m), "voda")]);
  const r1 = (t: string) => r(V1, c1, t), r2 = (t: string) => r(V2, c2, t), r3 = (t: string) => r(V, c, t);
  const a: Stav = { rady: [r1("?"), r2("?"), []] }, b: Stav = { rady: [r1(cz(c1)), r2("?"), []] }, d: Stav = { rady: [r1(cz(c1)), r2(cz(c2)), []] }, e: Stav = { rady: [r1(cz(c1)), r2(cz(c2)), r3(cz(c))] };
  const des = (p: number) => cz(p / 100);
  return { v, sc: sestavDilky({
    nazev: "Míchání roztoků", obraz: obrazPasku, plan: { jmena: [`${cz(V1)} ${j}`, `${cz(V2)} ${j}`, "směs"], sirka: 100 },
    kroky: [
      { text: `V roztoku je rozpuštěná látka (barevná část) a voda. ${p1} % znamená, že látka tvoří ${p1} % z ${cz(V1)} ${j}.`, otazka: ["Jak zjistíš, kolik procent bude mít směs?", ["sečtu množství látky", "sečtu procenta"], "Sčítají se množství, ne procenta.", "Procenta jsou z různě velkých množství, sečíst se nedají. Sečti, kolik je látky."], pred: a, stavy: [a] },
      { text: `Látka v prvním roztoku: ${p1} % = ${des(p1)}.`, pocet: { l: `${cz(V1)} · ${des(p1)}`, v: s(c1, j), poznamka: "látka v prvním", kde: a, po: b } },
      ...(voda ? [{ text: "Přilitá voda žádnou látku nemá. Látky je pořád stejně, jen celé směsi je víc.", stavy: [e] }]
        : [{ text: `Látka ve druhém roztoku: ${p2} % = ${des(p2)}.`, pocet: { l: `${cz(V2)} · ${des(p2)}`, v: s(c2, j), poznamka: "látka ve druhém", kde: b, po: d } },
          { text: "Sečti látku z obou roztoků.", pocet: { l: `${cz(c1)} + ${cz(c2)}`, v: s(c, j), poznamka: "látka ve směsi", kde: d, po: e } }]),
      { text: "Teď celé množství směsi.", pocet: { l: `${cz(V1)} + ${cz(V2)}`, v: s(V, j), poznamka: "celá směs", kde: e, po: e } },
      { text: "Vyděl látku celou směsí.", pocet: { l: `${cz(c)} : ${cz(V)}`, v: cz(podil), poznamka: "část : celek", kde: e, po: e } },
      { text: "Na procenta převedeš číslo vynásobením stem.", pocet: { l: `${cz(podil)} · 100`, v: `${cz(v)} %`, kde: e, po: e } },
    ],
    ptaSe: "Kolikaprocentní je směs?", odpoved: `Směs má ${cz(v)} %.`,
    zkouska: [{ vypocet: `${Math.min(p1, p2)} % < ${cz(v)} % < ${Math.max(p1, p2)} %`, poznamka: "kontrola" }],
    rada: "Sečti množství látky, sečti celé množství a vyděl.", pozor: "Výsledek musí vyjít mezi procenty obou roztoků (voda má 0 %).",
  }) };
}

const cislo = (N: number) => ({ celek: `číslo ${cz(N)}`.replace(/ .*/, "") });
const Kc = "Kč";
const ULOHY: Record<string, () => Vysledek> = {
  // p % z čísla
  ...Object.fromEntries(([["PRO_001", 200, 10], ["PRO_002", 80, 25], ["PRO_003", 140, 50], ["PRO_004", 500, 1], ["PRO_005", 450, 20], ["PRO_006", 200, 75], ["PRO_007", 60, 5], ["PRO_008", 90, 30], ["PRO_014", 250, 40], ["PRO_015", 120, 15], ["PRO_033", 250, 120], ["PRO_034", 2000, 0.5], ["PRO_040", 160, 12.5], ["PRO_056", 240, 37.5], ["PRO_058", 45, 200], ["PRO_064", 60, 150], ["t03_01", 80, 15]] as [string, number, number][]).map(([id, N, p]) => [id, () => cast(N, p, cislo(N))])),
  PRO_023: () => cast(350, 30, { j: Kc, celek: "původní cena", cast: "sleva v korunách", ptaSe: "Kolik ušetříš?", odpoved: "Ušetříš" }),
  PRO_028: () => cast(20000, 5, { j: Kc, celek: "půjčená částka", cast: "úrok za rok", ptaSe: "Kolik zaplatíš na úrocích?", odpoved: "Na úrocích zaplatíš" }),
  PRO_043: () => cast(450, 15, { j: Kc, celek: "původní cena", cast: "sleva v korunách", ptaSe: "Jaká je sleva?", odpoved: "Sleva je" }),
  PRO_045: () => cast(200, 64, { celek: "počet uchazečů", cast: "počet přijatých", ptaSe: "Kolik jich bylo přijato?", odpoved: "Přijatých bylo" }),
  PRO_066: () => cast(25, 80, { celek: "počet otázek", cast: "počet správných odpovědí", ptaSe: "Kolik odpovědí bylo správně?", odpoved: "Správných odpovědí bylo" }),
  G06_43: () => cast(250, 20, { j: Kc, celek: "celá částka" }),
  t03_06: () => cast(4000, 5, cislo(4000), true),
  t03_10: () => cast(2000, 3.5, { j: "l", celek: "voda za sekundu", cast: "kal", ptaSe: "Kolik litrů kalu proteče?", odpoved: "Kalu proteče" }, true),
  // kolik procent
  ...Object.fromEntries(([["PRO_009", 15, 50], ["PRO_010", 12, 60], ["PRO_011", 3, 4], ["PRO_012", 1, 8], ["PRO_059", 7, 28], ["t03_09", 45, 180], ["PRO_050", 7, 20]] as [string, number, number][]).map(([id, a, N]) => [id, () => kolikProcent(a, N)])),
  PRO_035: () => kolikProcent(34, 40, { celek: "počet všech bodů", cast: "získané body", odpoved: "Úspěšnost je" }),
  PRO_042: () => kolikProcent(42, 60, { celek: "počet všech bodů", cast: "získané body", odpoved: "Úspěšnost je" }),
  PRO_062: () => kolikProcent(126, 150, { celek: "počet všech studentů", cast: "úspěšní studenti", odpoved: "Zkoušku splnilo" }),
  PRO_070: () => kolikProcent(3, 12, { celek: "počet všech kusů", cast: "vybrané kusy" }),
  t03_07: () => kolikProcent(36, 450, { celek: "počet všech žáků", cast: "žáci v šachovém kroužku", odpoved: "Šachy hraje" }),
  t03_02: () => kolikProcent(16, 40, { celek: "počet všech žáků", cast: "chybějící žáci", odpoved: "Chybělo" }, { text: "Úloha se ptá na ty, kdo chyběli. Od všech žáků odečti přítomné.", l: "40 − 24" }),
  // celek z části
  ...Object.fromEntries(([["PRO_016", 15, 25], ["PRO_017", 8, 10], ["PRO_018", 18, 30], ["PRO_036", 64, 80], ["PRO_044", 27, 45], ["t03_03", 14, 20]] as [string, number, number][]).map(([id, a, p]) => [id, () => zaklad(a, p, { celek: "hledané číslo", ptaSe: "Jaké je hledané číslo?", odpoved: "Hledané číslo je" })])),
  PRO_021: () => zaklad(180, 60, { celek: "všichni žáci školy", cast: "dívky", ptaSe: "Kolik žáků má škola?", odpoved: "Počet žáků školy je" }),
  PRO_037: () => zaklad(150, 60, { celek: "celý sklad", cast: "prodané kusy", ptaSe: "Kolik kusů bylo na skladě?", odpoved: "Na skladě bylo kusů:" }),
  t03_17: () => zaklad(1.2, 0.8, { j: "g", celek: "všechna krev", cast: "alkohol", ptaSe: "Kolik gramů krve to je?", odpoved: "Krve je" }, true),
  // nová hodnota po změně
  PRO_022: () => zmena(800, -25, { ptaSe: "Kolik zaplatíš?", odpoved: "Zaplatíš" }),
  PRO_026: () => zmena(25000, 8, { celek: "původní plat", zmena: "zvýšení", ptaSe: "Jaký je nový plat?", odpoved: "Nový plat je" }),
  PRO_027: () => zmena(10000, 3, { celek: "vklad", zmena: "úrok", ptaSe: "Kolik dostaneš?", odpoved: "Dostaneš" }),
  PRO_052: () => zmena(700, 30, { celek: "nákupní cena", zmena: "přirážka obchodu", ptaSe: "Jaká je prodejní cena?", odpoved: "Prodejní cena je" }),
  t03_04: () => zmena(800, -25), G06_44: () => zmena(600, -10, { ptaSe: "Kolik stojí po slevě?", odpoved: "Po slevě stojí" }), G06_45: () => zmena(120, 25, { ptaSe: "Kolik stojí teď?", odpoved: "Teď stojí" }),
  t03_05: () => zmena(25000, 8, { celek: "původní plat", zmena: "zvýšení", ptaSe: "Jaký je nový plat?", odpoved: "Nový plat je" }),
  t03_12: () => zmena(1200, 21, { celek: "cena bez DPH", zmena: "DPH", ptaSe: "Kolik zaplatíš celkem?", odpoved: "Celkem zaplatíš" }),
  // zbytek
  PRO_029: () => zbytek(30, 40, "Dívky", "chlapci", { celek: "celá třída", odpoved: "Chlapců je" }),
  PRO_030: () => zbytek(1200, 35, "Děti", "dospělí", { celek: "počet všech obyvatel", odpoved: "Dospělých je" }),
  SLO_055: () => zbytek(25, 60, "Dívky", "chlapci", { celek: "celá třída", odpoved: "Chlapců je" }),
  // zpátky na původní
  PRO_019: () => zpet(320, -20), PRO_020: () => zpet(575, 15), t03_08: () => zpet(350, -30), t03_13: () => zpet(2300, 15),
  PRO_057: () => zpet(19000, -5, { j: "", celek: "původní počet obyvatel", zmena: "pokles", ptaSe: "Kolik obyvatel bylo původně?", odpoved: "Původní počet byl" }),
  PRO_069: () => zpet(280, 40, { celek: "výrobní cena", zmena: "přirážka", ptaSe: "Jaká je výrobní cena?", odpoved: "Výrobní cena je" }),
  // o kolik procent
  PRO_024: () => oKolik(240, 180, { j: Kc, celek: "původní cena", cast: "nová cena" }), PRO_025: () => oKolik(500, 600, { j: Kc, celek: "původní cena", cast: "nová cena" }),
  PRO_032: () => oKolik(1200, 960, { j: Kc, celek: "původní cena", cast: "cena po slevě" }), PRO_060: () => oKolik(40, 46, { j: Kc, celek: "původní cena", cast: "nová cena" }),
  PRO_038: () => oKolik(60, 75, { celek: "číslo, se kterým srovnáváš", cast: "to druhé číslo" }), PRO_039: () => oKolik(100, 80, { celek: "číslo, se kterým srovnáváš", cast: "to druhé číslo" }),
  SLO_040: () => oKolik(200, 280, { j: Kc, celek: "nákupní cena", cast: "prodejní cena" }), t03_15: () => oKolik(520, 494, { celek: "loňský počet žáků", cast: "letošní počet žáků" }),
  // změny za sebou
  PRO_046: () => postupne(30000, [5, 4], "hodnota", { celek: "původní plat", ptaSe: "Jaký je výsledný plat?" }),
  PRO_047: () => postupne(1000, [-10, -10, -10], "hodnota", { kdy: ["1. rok", "2. rok", "3. rok"], ptaSe: "Kolik zbyde po 3 letech?" }),
  PRO_048: () => postupne(300000, [-15, -15], "hodnota", { kdy: ["1. rok", "2. rok"], ptaSe: "Jaká je hodnota po 2 letech?" }),
  PRO_051: () => postupne(50000, [4, 4, 4], "hodnota", { celek: "vklad", kdy: ["1. rok", "2. rok", "3. rok"], ptaSe: "Kolik bude na účtu po 3 letech?" }),
  t03_16: () => postupne(10000, [5, 5], "hodnota", { celek: "vklad", kdy: ["1. rok", "2. rok"], ptaSe: "Kolik bude na účtu po 2 letech?" }),
  t03_18: () => postupne(400000, [-15, -15, -15], "hodnota", { celek: "cena nového auta", kdy: ["1. rok", "2. rok", "3. rok"], ptaSe: "Kolik bude auto stát po 3 letech?" }),
  PRO_063: () => postupne(1000, [-10, -5, -2], "ubylo", { kdy: ["1. sleva", "2. sleva", "3. sleva"], ptaSe: "Kolik korun je celá sleva?" }),
  PRO_031: () => postupne(null, [10, -10], "zmena", { ptaSe: "O kolik procent je zboží levnější?", odpoved: "Zboží je o 1 % levnější." }), PRO_041: () => postupne(null, [25, 20], "zmena"),
  PRO_061: () => postupne(null, [20, -20], "procent"), SLO_080: () => postupne(null, [-20, -10], "zmena", { kdy: ["1. sleva", "2. sleva"] }), t03_11: () => postupne(null, [10, 10], "zmena"),
  t03_20: () => postupne(null, [20, -20], "zmena", { ptaSe: "O kolik procent je cena nižší?", odpoved: "Cena je o 4 % nižší." }),
  SLO_029: () => postupne(null, [20, -10], "zmena", { kdy: ["délka", "šířka"], celek: "obsah", uvod: "Rozměry neznáš, tak si obsah zvol: 100. Každá změna rozměru změní i obsah ve stejném poměru.", ptaSe: "O kolik procent se obsah změní?", odpoved: "Obsah se zvětší o 8 %." }),
  SLD1_06: () => zmena(280, -25, { ptaSe: "Kolik zaplatíš?", odpoved: "Zaplatíš" }), SLD1_09: () => zmena(400, 15, { ptaSe: "Kolik kniha stojí teď?", odpoved: "Teď stojí" }),
  SLD1_07: () => cast(20000, 3, { j: Kc, celek: "vklad", cast: "úrok za rok", ptaSe: "Kolik je úrok?", odpoved: "Úrok je" }),
  PRO_067: () => jinaCast(12, 15, 40), PRO_065: () => urokZaMesice(5000, 12, 6),
  // roztoky
  SLO_016: () => smes(3, 20, 2, 50, "l"), SLO_072: () => smes(3, 40, 2, 20, "l"), t01_17: () => smes(3, 20, 7, 60, "l"), SLO_020: () => smes(300, 15, 200, 0, "ml"), SLO_044: () => smes(1, 60, 4, 0, "l"),
  // pozpátku
  PRO_053: () => pozpatku(360, [-20, -25]), t03_19: () => pozpatku(480, [-20, -25]),
  SLO2_03: () => pozpatku(1200, [25, -20], {}, { text: "Nejdřív vrať slevu 50 Kč, ta byla poslední.", l: "1 150 + 50", v: 1200, z: 1150 }),
};

/** Číslo a jednotka zůstanou na jednom řádku. */
const drz = (t: string) => t.replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/([\d?]) (?=(?:%|‰|Kč|ml|l|g)(?![\p{L}]))/gu, "$1\u00a0");
const drzScenar = (sc: Scenar): Scenar => ({ ...sc, rada: drz(sc.rada), pozor: drz(sc.pozor), kroky: sc.kroky.map((k) => ({ ...k, text: k.druh === "reseni" ? drz(k.text).replace(/\u00a0=\u00a0/g, " =\u00a0") : drz(k.text), ...(k.otazka ? { otazka: { otazka: drz(k.otazka.otazka), moznosti: k.otazka.moznosti.map(drz), ok: drz(k.otazka.ok), chyba: drz(k.otazka.chyba) } } : {}) })) });

/** První číslo uložené odpovědi („27 000 Kč“, „−1 %“, „Ne, je o 4 % nižší“), bez znaménka. */
const zOdpovedi = (o: string) => { const m = o.replace(/(\d)[\s ](?=\d{3})/g, "$1").match(/\d+(?:,\d+)?/); return m ? Number(m[0].replace(",", ".")) : NaN; };

export function scenarProcent(id: string, odpoved: string): Scenar | null {
  const u = ULOHY[id]?.();
  return u && Math.abs(u.v - zOdpovedi(String(odpoved))) < 1e-6 ? drzScenar(u.sc) : null;
}
/** Úlohy, které mají mít plátno (hlídá test). */
export const PROCENTA_IDS = Object.keys(ULOHY);
