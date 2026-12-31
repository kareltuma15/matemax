"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Caveat, STIX_Two_Text } from "next/font/google";
import { KodNeplatnyHlaska } from "@/components/hexik/KodZTestu";
import { mer } from "@/components/Mereni";
import { localDateStr } from "@/lib/date";
import { MESICNE_KC, PAS_DO_TEXT, cenaPasu, prodejPasu } from "@/lib/pas";
import { EXAMPLES_TEXT } from "@/lib/site-stats";
import { ODKAZ_ZASADY } from "@/lib/souhlasy";
import { readLocalTrida, saveLocalTrida, subscribe } from "@/lib/trida";
import { ulozUvodniPriklad } from "@/lib/uvod-priklad";
import type { Trida } from "@/types";
import type { Uvod } from "./motor/stranka";
import { VYVOJ } from "./motor/obsah";
import { dnyDoPrijimacek } from "./motor/spolecne";
import "@/app/uvod.css";

/**
 * Úvodní stránka pro nepřihlášené: návrh „živý rozbor“ schválený 28. 12. 2026 (zdroj docs/uvod-2026-12/rozbor).
 * Texty jsou tady, pohyb (papíry cestující mezi částmi, rozepsaný příklad, telefony s tréninkem) je v ./motor a načte
 * se až po zobrazení stránky. Prvky s id, které jsou tu prázdné, plní motor; React do nich nic nevykresluje.
 *
 * Přepínač 9. / 5. třída mění texty i ukázky, třídy se nemíchají. Čísla a termíny jen z ověřených faktů v MS Dashboardu:
 * 25 z 25 přijato, 200+ žáků, 10 let praxe, formát testu, JPZ 2027, online test 9. 1. 2027. U 5. třídy se počet úloh neuvádí.
 * data-sekce a data-track čte měření návštěvnosti (lib/mereni-plan.ts).
 */

// Předem se stahuje jen latinka se vzorci; háčky a řecká písmena si prohlížeč dotáhne, až na ně dojde
const matematicke = STIX_Two_Text({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], display: "swap", variable: "--font-stix" });
const rucne = Caveat({ subsets: ["latin", "latin-ext"], weight: "700", display: "swap", preload: false, variable: "--font-caveat" });

const TESTY_NANECISTO = "https://www.matematika-snadno.cz/prijimacky-nanecisto";
/** Den prvního online testu; po něm se zmínky o něm samy schovají. */
const ONLINE_TEST = "2027-01-09";

const TEXTY: Record<Trida, { uloh: number; temata: string; zlepsilo: string; dotahnout: string; zdarma: string; obsah: string }> = {
  9: {
    uloh: 16,
    temata: `9 témat z testu CERMAT, přes ${EXAMPLES_TEXT} úloh ve třech úrovních. Nejtěžší odpovídají skutečným testům.`,
    zlepsilo: "Rovnice", dotahnout: "Konstrukční úlohy",
    zdarma: "Zlomky, výrazy a rovnice, diagnostika a první cvičný test.",
    obsah: "Prošli jsme 6 posledních testů CERMAT. Přibylo 135 úloh.",
  },
  5: {
    uloh: 14,
    temata: "8 okruhů z testu pro víceletá gymnázia, tři úrovně. Nejtěžší odpovídají skutečným testům.",
    zlepsilo: "Počítání s čísly", dotahnout: "Rýsování",
    zdarma: "Počítání, jednotky a slovní úlohy, diagnostika a cvičný test.",
    obsah: "Prošli jsme 8 posledních testů pro páťáky. Přibylo 90 úloh.",
  },
};

/** Novinky pro rodiče, nejvýš tři. `do` = poslední den, kdy se novinka ukazuje. */
const novinky = (trida: Trida): { nadpis: string; text: string; odkaz?: string; do?: string }[] => [
  { nadpis: "Postup nakreslený po krocích", text: "Nápověda se šipkami, závorkami a dílky. Poslední výpočet zůstane na dítěti." },
  { nadpis: "Úlohy podle skutečných testů", text: TEXTY[trida].obsah },
  { nadpis: "Test nanečisto online", text: "V sobotu 9. ledna. Vytisknete, dítě vyplní, vyfotíte. Opraví ho Karel Tůma.", odkaz: "/testy-nanecisto", do: ONLINE_TEST },
  { nadpis: "Cvičný test na 25 minut", text: "Dítě si vybere tři témata a dostane šest úloh jako u přijímaček. Body a řešení má hned." },
];

const sklonuj = (n: number, tvary: [string, string, string]) => (n === 1 ? tvary[0] : n > 1 && n < 5 ? tvary[1] : tvary[2]);
const nikdy = () => () => {};

export default function UvodHost({ diagDone }: { diagDone: boolean }) {
  const router = useRouter();
  // Třída: co si návštěvník zvolil už dřív (v prohlížeči), jinak 9. Volba se uloží, takže trénink bez účtu
  // i registrace pak pokračují ve stejné třídě.
  const zvolena = useSyncExternalStore(subscribe, readLocalTrida, () => null);
  const trida: Trida = zvolena ?? 9;
  // Dnešek zná až prohlížeč (stránka se vyrábí při nasazení), do té doby se cena Pasu a odpočet nevypíšou
  const dnes = useSyncExternalStore(nikdy, () => localDateStr(), () => null);
  const t = TEXTY[trida];

  const obal = useRef<HTMLDivElement>(null), motor = useRef<Uvod | null>(null), tridaRef = useRef(trida);
  const start = diagDone ? "/trenink" : `/registrace?trida=${trida}`;
  const startText = diagDone ? "Trénovat" : "Začít zdarma";

  useEffect(() => {
    tridaRef.current = trida;
    motor.current?.nastavTridu(trida);
  }, [trida]);

  useEffect(() => {
    let zruseno = false;
    const zodpovezeno = new Set<Trida>(); // do měření jde jen první odpověď v každé třídě
    void import("./motor/stranka").then(({ spustUvod }) => {
      if (zruseno || !obal.current) return;
      motor.current = spustUvod(obal.current, {
        trida: tridaRef.current,
        start: { href: diagDone ? "/trenink" : "/registrace" },
        jdi: (href) => router.push(href === "/registrace" ? `${href}?trida=${tridaRef.current}` : href),
        odpovedNaPriklad: (hodnota, spravne, tr) => {
          if (spravne) ulozUvodniPriklad(); // krystaly za něj se připíšou po registraci
          if (zodpovezeno.has(tr)) return;
          zodpovezeno.add(tr);
          mer("sample_answered", { o: String(hodnota), ok: spravne ? 1 : 0, trida: tr });
        },
      });
    });
    return () => { zruseno = true; motor.current?.zrus(); motor.current = null; };
  }, [diagDone, router]);

  const online = !dnes || dnes <= ONLINE_TEST;
  const dny = dnes ? dnyDoPrijimacek(trida) : 0, tydny = Math.ceil(dny / 7), pas = dnes ? cenaPasu() : null;
  const zacit = (testId?: string) => <Link className="tl" href={start} data-testid={testId}>{startText}</Link>;

  return (
    <div ref={obal} className={`mmu ${matematicke.variable} ${rucne.variable}`}>
      <header>
        <a className="logo" href="#uvod" aria-label="MateMax, začátek stránky"><b>M²</b>MateMax</a>
        <nav aria-label="Části stránky">
          <a href="#trenink">Trénink</a><a href="#test">Cvičný test</a><a href="#temata">Témata</a><a href="#rodice">Pro rodiče</a><a href="#karel">Kdo učí</a><a href="#cena">Cena</a>
        </nav>
        <div className="vp"><Link className="tl bi" href="/prihlaseni">Přihlásit se</Link>{zacit()}</div>
      </header>

      <main>
        <div id="papiry" />

        <section id="uvod" data-sekce="uvod" className="sc dv tma">
          <div className="tx">
            {/* Neplatný kód z letáčku (Vyhodnocení přesměruje na /?z=qr&kod=neplatny) */}
            <KodNeplatnyHlaska style={{ marginBottom: 20, color: "#0D1B3E" }} />
            <div className="tr" role="group" aria-label="Třída">
              <button type="button" aria-pressed={trida === 9} onClick={() => saveLocalTrida(9)} data-track="uvod-trida-9">9. třída</button>
              <button type="button" aria-pressed={trida === 5} onClick={() => saveLocalTrida(5)} data-track="uvod-trida-5">5. třída</button>
            </div>
            <h1>Matika na přijímačky, vysvětlená krok za krokem.</h1>
            <p>Dítě trénuje úlohy podle testů CERMAT. Když chybuje, appka mu postup rozepíše. Vy vidíte, jak se zlepšuje.</p>
            <div className="akce">{zacit("uvod-zacit")}<Link className="tl bi" href="/prihlaseni" data-testid="uvod-prihlasit">Přihlásit se</Link><a className="odk" href="#trenink">Jak vypadá trénink</a></div>
            <p className="duk"><img src="/uvod/karel-m.webp" alt="" width="58" height="58" /><span>Loni přijali všech 25 dětí, které Karel Tůma připravoval.</span></p>
          </div>
          <div className="misto" id="m0" />
          <div id="pas" role="group" aria-label="Úlohy z appky. Klepnutím se ukáže výsledek."><div className="jizda" id="jizda" data-pohyblivy /></div>
        </section>

        <section id="trenink" data-sekce="trenink" className="sc">
          <div className="hlt">
            <div><h2>Takhle vypadá trénink.</h2><p>Skutečné úlohy z appky. Dívejte se, nebo si v nich rovnou klepejte.</p></div>
            <div className="vl2"><div id="ukol" role="group" aria-label="Vyberte úlohu" /><button type="button" id="hrat" data-track="uvod-trenink-prehrat" /></div>
          </div>
          <div id="pasT" className="misto"><ol id="mom" data-ukazka /></div>
          <div className="zvo"><span>První témata jsou zdarma a bez karty.</span>{zacit()}</div>
        </section>

        <section id="test" data-sekce="cvicny-test" className="sc dv mnt">
          <div className="tx">
            <h2>Za 70 minut víte, na kolik bodů to je.</h2>
            <p>Cvičný test má {t.uloh} úloh jako u přijímaček. Po něm uvidíte odhad bodů a úlohu po úloze, co vyšlo a co ne.</p>
            <div className="vol" id="faze"><button type="button" className="ob">Začátek</button><button type="button" className="ob">Po měsíci</button><button type="button" className="ob">Před testem</button></div>
            <p className="uk">Ukázka na vymyšleném dítěti. Klepněte na úlohu a uvidíte, co se v ní zkouší.</p>
          </div>
          <div className="misto"><div className="po" id="skore"><b /><span>z 50 bodů</span></div><div className="po" id="vyznam" aria-live="polite" /></div>
        </section>

        <section id="temata" data-sekce="temata" className="sc dv zlu vl">
          <div className="tx"><h2>Trénuje se to, kde chybí nejvíc bodů.</h2><p>{t.temata}</p><p>Appka začne tím nejslabším. Ke každé úloze je postup krok za krokem.</p></div>
          <div className="misto" id="mt" />
        </section>

        <section id="rodice" data-sekce="pro-rodice" className="sc dv tma mod">
          <div className="tx">
            <h2>V pondělí máte přehled v e-mailu.</h2>
            <p>Odhad bodů u přijímaček, vývoj po týdnech a téma, které je potřeba dotáhnout. Nemusíte se doma ptát, jestli se dnes počítalo.</p>
            <p>Je součástí Premium a jde nastavit i jednou za měsíc nebo vypnout.</p>
            <p className="uk">Ukázka na vymyšleném dítěti. Klepněte na sloupec a uvidíte odhad v tom týdnu.</p>
          </div>
          <div className="misto">
            <div id="mail">
              <div className="od"><i>Ukázka</i>MateMax, přehled za týden<b id="mailN" aria-live="polite" /></div>
              <div className="gr" id="gr"><i /><span style={{ left: 0 }}>před 7 týdny</span><span style={{ right: 0 }}>tento týden</span><b id="g0">{VYVOJ[0]}</b><b id="g7">{VYVOJ[7]}</b></div>
              <dl><div><dt>Zlepšilo se</dt><dd>{t.zlepsilo}</dd></div><div><dt>Dotáhnout</dt><dd>{t.dotahnout}</dd></div></dl>
            </div>
          </div>
        </section>

        <section id="motiv" data-sekce="hexik" className="sc dv lv vl">
          <div className="tx">
            <h2>Odměnu dostane jen za správnou odpověď.</h2>
            <p>Za vyřešené úlohy jsou krystaly a za ně obleky a domky pro Hexíka. Za čas, za klikání ani za peníze krystaly nejsou.</p>
            <p>Stačí deset minut denně. Plné kolečko je den s tréninkem.</p>
          </div>
          <div className="misto"><div id="kolo" role="group" aria-label="Obleky pro Hexíka" /><div id="krys" aria-hidden="true" /><div id="oblek" /><div className="po" id="dny" /></div>
        </section>

        <section id="karel" data-sekce="autor" className="sc dv tma">
          <div className="tx">
            <h2>Připravuje je Karel Tůma. Loni přijali všech 25.</h2>
            <p>Na přijímačky z matematiky připravuje děti v Týně nad Vltavou. MateMax je jeho příprava převedená do appky a úlohy skládá podle skutečných testů CERMAT.</p>
            <div className="kdo">
              <div><b>10 let</b><span>praxe, od roku 2017</span></div>
              <div><b>200+</b><span>žáků</span></div>
              {online ? <div><b>9. ledna</b><span>test nanečisto z domova, 199 Kč</span></div> : <div><b>25 z 25</b><span>přijatých loni</span></div>}
            </div>
          </div>
          <div className="misto">
            <img id="karF" src="/uvod/karel.webp" alt="Karel Tůma" width="560" height="647" loading="lazy" />
            <div className="po" id="karN"><b>Ing. Karel Tůma</b>lektor matematiky</div>
            <div className="po ra" id="r5">5 páťáků<br />na gymnázium</div>
            <div className="po ra" id="r20">20 deváťáků<br />na střední školu</div>
          </div>
        </section>

        <section id="cena" data-sekce="cenik" className="sc dv bro vl">
          <div className="tx">
            <h2>Začnete zdarma, bez karty.</h2>
            <ul className="ce">
              <li><b>Zdarma</b><strong>0 Kč</strong><p>{t.zdarma}</p></li>
              {(!dnes || prodejPasu()) && (
                <li><b>Pas do přijímaček</b><strong>{pas ? `${pas} Kč jednou` : "jednou platbou"}</strong><p>Premium se vším až do {PAS_DO_TEXT}. Samo se neprodlouží.{pas === 399 ? " Od 9. ledna stojí 299 Kč." : ""}</p></li>
              )}
              <li><b>Měsíčně</b><strong>{MESICNE_KC} Kč za měsíc</strong><p>Totéž co Pas, zrušíte kdykoli.</p></li>
            </ul>
            <div className="akce">{zacit()}</div>
          </div>
          <div className="misto">
            <div className="po" id="odp"><b id="odpD" /><span>{dny > 0 ? `${sklonuj(dny, ["den", "dny", "dní"])} do přijímaček, to je ${tydny} ${sklonuj(tydny, ["týden", "týdny", "týdnů"])}` : "do přijímaček"}</span></div>
            <div className="po" id="cil">{trida === 9 ? "přijímačky 12. dubna" : "přijímačky 14. dubna"}</div>
            <div id="mesice" />
          </div>
        </section>

        <section id="dalsi" data-sekce="novinky">
          <div>
            <div>
              <h2>Co je nového</h2>
              <ul className="nov">
                {novinky(trida).filter((n) => !n.do || !dnes || dnes <= n.do).slice(0, 3).map((n) => (
                  <li key={n.nadpis}><h3>{n.odkaz ? <Link href={n.odkaz}>{n.nadpis}</Link> : n.nadpis}</h3><p>{n.text}</p></li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Na co se rodiče ptají</h2>
              <details><summary>Musím zadávat kartu?</summary><p>Ne. Účet zdarma je bez karty.</p></details>
              <details><summary>Nebude to jen hra?</summary><p>Krystaly dostane dítě jen za správně vyřešené příklady, za čas ani klikání nic.</p></details>
              <details><summary>Kolik času denně to zabere?</summary><p>Stačí 10 minut. Pravidelnost je důležitější než dlouhé sezení jednou za týden.</p></details>
              <details><summary>Jak to souvisí s testy nanečisto?</summary><p>Test ukáže, jak na tom dítě je v reálných podmínkách. MateMax pak trénuje přesně to, co v testu nešlo. <a href={TESTY_NANECISTO} target="_blank" rel="noopener">Termíny testů v Týně nad Vltavou</a></p></details>
            </div>
          </div>
        </section>
      </main>

      <footer>
        MateMax, Matematika Snadno, Ing. Karel Tůma.{" "}
        <Link href="/rodice/prihlaseni">Přihlášení pro rodiče</Link>{" "}
        <a href={ODKAZ_ZASADY} target="_blank" rel="noopener noreferrer" data-testid="uvod-zasady">Ochrana osobních údajů</a>
      </footer>
    </div>
  );
}
