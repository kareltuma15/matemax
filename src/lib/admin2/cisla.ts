/**
 * Čísla (druhé kolo adminu, návrh schválený 30. 12. 2026): pět oblastí místo pěti sekcí v menu. Každá má jedno hlavní
 * číslo s křivkou, hlavní rozpad a odkazy na podrobné přehledy, které zůstávají beze změny. Počítá se stejnými
 * funkcemi jako podrobné přehledy, aby se čísla nerozjela.
 */
import { pragueDateStr } from "../date";
import { obdobiAnalytiky, spocitejAnalytiku, type DnyAnalytiky, type Obdobi } from "./analytika";
import { aktivniVObdobi, cislaPenez, nactiFunkce, nactiPlatby, pouzitiFunkci } from "./analytika-zbytek";
import { nactiOdpovedi, MERI_SE_OD, ChybiMigraceUceni } from "./uceni";
import { prehledUceni } from "./uceni-prehled";
import { nactiUdalosti, scroll } from "./navstevy";
import { cestaKPlatbe, zdroje } from "./rust";
import { osoba } from "./navstevy";
import { nactiPripady, statistikaPlateb, MERI_SE_OD as PLATBY_OD } from "./nedokoncene";
import { denZ, posunDen } from "./metriky";
import type { nactiZaklad } from "./stranka";

export const KLICE_CISEL = ["web", "cesta", "penize", "uceni", "hexik"] as const;
export type KlicCisel = (typeof KLICE_CISEL)[number];
export const NAZVY_CISEL: Record<KlicCisel, string> = { web: "Lidé na webu", cesta: "Cesta k platbě", penize: "Peníze", uceni: "Učení", hexik: "Hexík a hra" };
export const jeKlicCisel = (v: unknown): v is KlicCisel => KLICE_CISEL.includes(v as KlicCisel);

export interface RadekCisel { nazev: string; hodnota: number; text: string; pozn?: string; href?: string }
export interface CastCisel { nazev: string; radky: RadekCisel[]; /** pruhy proti 100 %, jinak proti největší hodnotě */ procenta?: boolean; info?: string }
export interface OblastCisel {
  klic: KlicCisel; nazev: string; ikona: string;
  text: string; popis: string;
  hodnota: number; predchozi: number | null; body?: boolean;
  /** Křivka po dnech (u „Dnes“ po hodinách, kde to jde). */
  rada: { d: string; v: number }[];
  casti: CastCisel[];
  dal: { nazev: string; popis: string; href: string }[];
  odkud: string;
}

type Zaklad = Awaited<ReturnType<typeof nactiZaklad>>;
const n = (x: number) => x.toLocaleString("cs-CZ");
const tvar = (x: number, a: string, b: string, c: string) => (x === 1 ? a : x >= 2 && x <= 4 ? b : c);
const dnyOd = (o: Obdobi) => Array.from({ length: o.dni }, (_, i) => posunDen(o.od, i));
/** Jednodenní křivka nic neříká, proto se u „Dnes“ kreslí jen tam, kde jsou hodiny. */
const jenVicDni = (o: Obdobi, rada: { d: string; v: number }[]) => (o.dni === 1 ? [] : rada);

async function web(z: Zaklad, o: Obdobi, ud: Awaited<ReturnType<typeof nactiUdalosti>>): Promise<OblastCisel> {
  const a = spocitejAnalytiku(ud, z.zaci, z.aktivita, o);
  const vObdobi = ud.filter((u) => pragueDateStr(new Date(u.created_at)) >= o.od);
  const lide = a.dlazdice[0], reg = a.dlazdice.find((d) => d.id === "registrace")!;
  const zz = zdroje(vObdobi, z.zaci, z.nastaveni.kampane, new Map(), o.od, o.do).filter((x) => x.navstevy > 0).sort((x, y) => y.navstevy - x.navstevy).slice(0, 8);
  const sc = scroll(vObdobi, "/");
  const pct = (k: number) => (sc.lide ? Math.round((k / sc.lide) * 100) : 0);
  const kam = ["aspoň do čtvrtiny", "do poloviny", "do tří čtvrtin", "až na konec"];
  const q = o.dni === 30 ? "" : `?dni=${o.dni}`, qCh = o.dni === 7 ? "" : `dni=${Math.min(30, o.dni)}`;
  return {
    klic: "web", nazev: NAZVY_CISEL.web, ikona: "oko", text: n(lide.hodnota), hodnota: lide.hodnota, predchozi: lide.predchozi,
    popis: `${tvar(lide.hodnota, "návštěvník", "návštěvníci", "návštěvníků")}, ${n(reg.hodnota)} ${tvar(reg.hodnota, "nový účet", "nové účty", "nových účtů")}`,
    rada: a.graf.map((b) => ({ d: o.dni === 1 ? b.stitek : b.d, v: b.ted })),
    casti: [
      { nazev: "Odkud přišli", radky: zz.map((x) => ({ nazev: x.nazev, hodnota: x.navstevy, text: n(x.navstevy), pozn: x.registrace ? `${x.registrace} ${tvar(x.registrace, "nový účet", "nové účty", "nových účtů")}` : undefined })) },
      { nazev: "Kam na úvodní stránce dojdou", procenta: true, radky: sc.lide ? sc.prahy.map((p, i) => ({ nazev: kam[i], hodnota: pct(p.lide), text: `${pct(p.lide)} %`, pozn: `${n(p.lide)} z ${n(sc.lide)}` })) : [] },
    ],
    dal: [
      { nazev: "Návštěvy podrobně", popis: "Stránky, zařízení, kdy lidé chodí, zapojení", href: `/admin/novy/analytika${q}` },
      { nazev: "Co na webu dělají", popis: "Obrazovky a konec stránky", href: `/admin/novy/chovani${qCh && `?${qCh}`}` },
      { nazev: "Kliky", popis: "Na co klikají a co nereaguje", href: `/admin/novy/chovani?tab=kliky${qCh && `&${qCh}`}` },
      { nazev: "Návštěvy po lidech", popis: "Krok za krokem", href: `/admin/novy/chovani?tab=navstevy${qCh && `&${qCh}`}` },
      { nazev: "Formuláře", popis: "U kterého pole lidé odcházejí", href: `/admin/novy/chovani?tab=formulare${qCh && `&${qCh}`}` },
    ],
    odkud: "Dřív Analytika a Chování",
  };
}

async function cesta(z: Zaklad, o: Obdobi, ud: Awaited<ReturnType<typeof nactiUdalosti>>): Promise<OblastCisel> {
  const v = (od: string, doo: string) => cestaKPlatbe(ud.filter((u) => { const d = denZ(u.created_at); return d >= od && d <= doo; }), z.zaci, od, doo);
  const ted = v(o.od, o.do), pred = v(o.predOd, o.predDo);
  const vObdobi = (iso: string) => { const d = denZ(iso); return d >= o.od && d <= o.do; };
  const pripady = (await nactiPripady(z.zaci, z.k.demo, `${posunDen(o.od, -1)}T00:00:00Z`)).pripady.filter((x) => vObdobi(x.cas));
  const pr = statistikaPlateb(pripady.filter((x) => x.co !== "online_test")), vse = statistikaPlateb(pripady);
  const videli = new Set(ud.filter((u) => u.event_name === "premium_viewed" && vObdobi(u.created_at)).map(osoba).filter(Boolean)).size;
  const plat = ted[ted.length - 1].pocet, ucty = ted[3].pocet;
  const q = o.dni === 7 || o.dni === 90 ? `&dni=${o.dni}` : "";
  return {
    klic: "cesta", nazev: NAZVY_CISEL.cesta, ikona: "cesta", text: n(plat), hodnota: plat, predchozi: pred[pred.length - 1].pocet,
    popis: `${tvar(plat, "zaplatil", "zaplatili", "zaplatilo")} z ${n(ucty)} ${ucty === 1 ? "nového účtu" : "nových účtů"}`,
    rada: [],
    casti: [{
      nazev: "Kde se lidé ztrácejí", info: "První tři kroky jsou návštěvníci bez účtu (poznají se jen v rámci jednoho dne), od „Založili účet“ jsou to účty žáků založené v tomto období.",
      radky: ted.map((k) => ({ nazev: k.nazev, hodnota: k.pocet, text: n(k.pocet), href: k.ids.length ? `/admin/novy/zaci?ids=${k.ids.join(",")}` : undefined })),
    }, {
      nazev: "Od Premium k zaplacení", info: `Kdo otevřel platbu, se zapisuje od ${Number(PLATBY_OD.slice(8))}. ${Number(PLATBY_OD.slice(5, 7))}. 2026. Stránka Premium se počítá i bez účtu, jeden člověk v různých dnech víckrát.`,
      radky: [{ nazev: "Otevřeli stránku Premium", hodnota: videli, text: n(videli) }, { nazev: "Otevřeli platbu", hodnota: pr.otevreli, text: n(pr.otevreli) }, { nazev: "Zaplatili", hodnota: pr.zaplatili, text: n(pr.zaplatili) }],
    }, {
      nazev: "Nedokončené platby", info: "Premium, Pas i online testy. Nedokončená je platba, která ani po hodině není zaplacená. Po e-mailu se počítá jen ten, kdo zaplatí do 7 dnů.",
      radky: vse.otevreli ? [{ nazev: "Nedokončili", hodnota: vse.nedokoncili, text: n(vse.nedokoncili), pozn: vse.castka ? `${n(vse.castka)} Kč` : undefined }, { nazev: "Napsáno", hodnota: vse.napsano, text: n(vse.napsano) }, { nazev: "Zaplatili po e-mailu", hodnota: vse.poEmailu, text: n(vse.poEmailu) }] : [],
    }],
    dal: [
      { nazev: "Kudy lidé odpadají", popis: "Trychtýř krok za krokem se jmény", href: `/admin/novy/rust?tab=trychtyr${q}` },
      { nazev: "Kdo zůstává", popis: "Návraty po týdnech od registrace", href: `/admin/novy/rust?tab=retence${q}` },
      { nazev: "Zdroje a odkazy", popis: "Co který zdroj přinesl, výroba odkazů", href: `/admin/novy/rust?tab=zdroje${q}` },
      { nazev: "Registrace po týdnech", popis: "Podle zdroje", href: `/admin/novy/rust${q.replace("&", "?")}` },
    ],
    odkud: "Dřív Růst",
  };
}

async function penize(z: Zaklad, o: Obdobi): Promise<OblastCisel> {
  const pl = await nactiPlatby(z.k, `${posunDen(o.predOd, -1)}T00:00:00Z`);
  const a = cislaPenez(pl.platby, pl.webhooky, o.od, o.do);
  // Platby se ukládají od 27. 11. 2026, dřívější období se neporovnává
  const b = o.predOd >= "2026-11-27" ? cislaPenez(pl.platby, pl.webhooky, o.predOd, o.predDo) : null;
  const v = pl.platby.filter((p) => p.den >= o.od && p.den <= o.do);
  const druh = (d: string) => v.filter((p) => p.druh === d);
  const suma = (d: string) => druh(d).reduce((s, p) => s + p.castka, 0);
  const plati = z.zaci.filter((x) => x.premium === "stripe").length, pas = z.zaci.filter((x) => x.premium === "pas").length;
  const radek = (nazev: string, d: string) => ({ nazev, hodnota: suma(d), text: `${n(suma(d))} Kč`, pozn: `${druh(d).length} ${tvar(druh(d).length, "platba", "platby", "plateb")}` });
  const q = o.dni === 7 || o.dni === 90 ? `&dni=${o.dni}` : "";
  return {
    klic: "penize", nazev: NAZVY_CISEL.penize, ikona: "penize", text: `${n(a.prijem)} Kč`, hodnota: a.prijem, predchozi: b?.prijem ?? null,
    popis: `${n(a.plateb)} ${tvar(a.plateb, "platba", "platby", "plateb")}, teď platí ${n(plati + pas)}`,
    rada: jenVicDni(o, dnyOd(o).map((d) => ({ d, v: v.filter((p) => p.den === d && p.druh !== "vraceno").reduce((s, p) => s + p.castka, 0) }))),
    casti: [
      { nazev: "Za co", radky: [radek("Pas do přijímaček", "pas"), radek("Měsíční Premium", "predplatne"), radek("Online test", "test"), ...(suma("vraceno") ? [radek("Vráceno", "vraceno")] : [])] },
      { nazev: "Kdo má teď Premium", radky: [
        { nazev: "Pas do přijímaček", hodnota: pas, text: n(pas), href: "/admin/novy/zaci?premium=pas" },
        { nazev: "Měsíční Premium", hodnota: plati, text: n(plati), href: "/admin/novy/zaci?premium=stripe" },
        ...(["rucne", "zkusebni"] as const).map((p) => { const x = z.zaci.filter((y) => y.premium === p).length; return { nazev: p === "rucne" ? "Premium od tebe" : "Zkušební Premium", hodnota: x, text: n(x), href: `/admin/novy/zaci?premium=${p}` }; }).filter((x) => x.hodnota > 0),
      ] },
    ],
    dal: [
      { nazev: "Peníze podrobně", popis: "Příjem po dnech, cesta od Premium k platbě, neprošlé platby", href: `/admin/novy/rust?tab=penize${q}` },
      { nazev: "Útrata za reklamu", popis: "Zadat útratu a kolik stojí jeden účet", href: "/admin/novy/analytika#zdroje" },
    ],
    odkud: "Dřív Růst, záložka Peníze",
  };
}

async function uceni(z: Zaklad, o: Obdobi): Promise<OblastCisel> {
  const pocitane = new Set(z.zaci.map((x) => x.id));
  const od = o.od > MERI_SE_OD ? o.od : MERI_SE_OD;
  let odp: Awaited<ReturnType<typeof nactiOdpovedi>> = [];
  try { odp = (await nactiOdpovedi(z.k, { od: `${posunDen(o.predOd, -1)}T00:00:00Z` })).filter((r) => pocitane.has(r.user_id)); } catch (e) { if (!(e instanceof ChybiMigraceUceni)) throw e; }
  const p = prehledUceni(odp, od, o.do, od === o.od && o.predOd >= MERI_SE_OD ? o.predOd : null);
  const d = (id: string) => p.dlazdice.find((x) => x.id === id)!;
  const temata = p.temata.filter((t) => t.prvni >= 10 && t.uspesnost !== null).sort((a, b) => a.uspesnost! - b.uspesnost!).slice(0, 6);
  const q = o.dni === 30 || o.dni === 1 ? "" : `dni=${o.dni}`;
  const s = (tab: string) => { const x = [tab && `tab=${tab}`, q].filter(Boolean).join("&"); return `/admin/novy/uceni${x ? `?${x}` : ""}`; };
  return {
    klic: "uceni", nazev: NAZVY_CISEL.uceni, ikona: "uceni", text: d("odpovedi").hodnota ? `${d("napoprve").hodnota} %` : "–", hodnota: d("napoprve").hodnota, predchozi: d("napoprve").predchozi, body: true,
    popis: `správně napoprvé, ${n(d("odpovedi").hodnota)} ${tvar(d("odpovedi").hodnota, "odpověď", "odpovědi", "odpovědí")}`,
    rada: jenVicDni(o, p.dny.map((x) => ({ d: x.d, v: x.odpovedi }))),
    casti: [
      { nazev: "Nejtěžší témata", procenta: true, info: "Správně na první pokus. Jen témata, kde je aspoň 10 prvních pokusů.", radky: temata.map((t) => ({ nazev: `${t.nazev} (${t.trida}. tř.)`, hodnota: t.uspesnost!, text: `${t.uspesnost} %`, pozn: `z ${n(t.prvni)}`, href: `/admin/novy/uceni?tab=ulohy&tema=${encodeURIComponent(t.tema)}` })) },
      { nazev: "Jak pracují", procenta: true, radky: ["dokonceno", "napoveda", "preskoceno"].map((id) => ({ nazev: d(id).nazev, hodnota: d(id).hodnota, text: `${d(id).hodnota} %` })) },
    ],
    dal: [
      { nazev: "Témata a úspěšnost po dnech", popis: "Celá tabulka témat", href: s("") },
      { nazev: "Úlohy, které potřebují pozornost", popis: "Podezřelé, moc těžké nebo přeskakované", href: s("ulohy") },
      { nazev: "Jak se učí", popis: "Nápověda, posuny úrovní, kde trénink končí", href: s("jak") },
      { nazev: "Trénink", popis: "Dokončené sady a jestli sedí úroveň", href: s("trenink") },
      { nazev: "Žáci a témata", popis: "Kdo je v čem silný a slabý", href: s("mrizka") },
      { nazev: "Opakování", popis: "Co se jim vrací a co zapomínají", href: s("opakovani") },
    ],
    odkud: "Dřív samostatná sekce",
  };
}

async function hexik(z: Zaklad, o: Obdobi): Promise<OblastCisel> {
  const pocitani = new Set(z.zaci.map((x) => x.id));
  const akt = aktivniVObdobi(z.dny, pocitani, o.od, o.do), aktPred = aktivniVObdobi(z.dny, pocitani, o.predOd, o.predDo);
  const ud = await nactiFunkce(z.k, `${posunDen(o.predOd, -1)}T00:00:00Z`);
  const ted = pouzitiFunkci(ud, akt, o.od, o.do), pred = pouzitiFunkci(ud, aktPred, o.predOd, o.predDo);
  const truhla = ted.find((f) => f.k === "truhla")?.zaku ?? 0;
  const q = o.dni === 7 ? "?dni=7" : "";
  return {
    klic: "hexik", nazev: NAZVY_CISEL.hexik, ikona: "hexik", text: `${n(truhla)} z ${n(akt.length)}`, hodnota: truhla, predchozi: o.predOd >= "2026-11-23" ? pred.find((f) => f.k === "truhla")?.zaku ?? 0 : null,
    popis: "aktivních žáků otevřelo truhlu",
    rada: [],
    casti: [{ nazev: "Co žáci používají", info: "Kolik aktivních žáků v období funkci aspoň jednou otevřelo nebo použilo.", radky: ted.filter((f) => f.zaku > 0).map((f) => ({ nazev: f.nazev, hodnota: f.zaku, text: n(f.zaku), pozn: `${f.podil} %` })) }],
    dal: [{ nazev: "Hexík a hra podrobně", popis: "Žáci a krystaly, nákupy v Obchůdku, truhly, oblíbené odměny", href: `/admin/novy/hexik${q}` }],
    odkud: "Dřív samostatná sekce",
  };
}

/** Načte jen požadované oblasti (rozcestník všech pět, podrobnost jednu). */
export async function nactiCisla(z: Zaklad, dni: DnyAnalytiky, ktere: readonly KlicCisel[] = KLICE_CISEL): Promise<{ o: Obdobi; oblasti: OblastCisel[] }> {
  const o = obdobiAnalytiky(dni, pragueDateStr());
  const ma = (k: KlicCisel) => ktere.includes(k);
  const udP = ma("web") || ma("cesta") ? nactiUdalosti(z.k, `${posunDen(o.predOd, -1)}T21:00:00Z`, new Set(z.zaci.map((x) => x.id))) : Promise.resolve([]);
  const vse = await Promise.all(KLICE_CISEL.filter(ma).map(async (k) => (k === "web" ? web(z, o, await udP) : k === "cesta" ? cesta(z, o, await udP) : k === "penize" ? penize(z, o) : k === "uceni" ? uceni(z, o) : hexik(z, o))));
  return { o, oblasti: vse };
}
