import type { Diagram } from "@/types";

/**
 * Souřadnice parametrických obrázků (DiagramView) na jednom místě. Bere je obrázek i kreslení nápovědy
 * (components/KresleniVrstva), takže zvýraznění vždy sedí na čarách obrázku. Plátno je 320 × 210.
 *
 * `kostra(diagram)` pojmenuje části obrázku, na které se dá v nápovědě ukázat: čáry (strany, přímky),
 * úhly (oblouky), plochy, místa popisků a pomocné čáry (Z, půlkruh 180°, vrcholový úhel…).
 */

export type Bod = [number, number];
export interface PopisekG { x: number; y: number; anchor?: "start" | "middle" | "end"; rotate?: number; /** svisle na střed (popisky oblouků) */ vStredu?: boolean }
export interface UhelG { cx: number; cy: number; a1: number; a2: number; r: number }
export interface Pomocna {
  d: string;
  popisek?: PopisekG;
  /** Velké písmeno tvaru (Z, F) místo popisku čísla. */
  pismeno?: boolean;
  /** Mezera v obrázku (brána v plotě) – kreslí se barvou pozadí pod obrázek. */
  mezera?: string;
  /** Text obrázku, který pomocná čára přeškrtne – nakreslí se znovu nad ni (písmeno vrcholu). */
  prekryt?: { text: string; p: PopisekG }[];
}
/** Parametry pomocné čáry ze zápisu kreslení (lib/kresleni.ts). */
export interface PomocnaParam { prvek: string; mezi?: [number, number]; pres?: number; r?: number }

export interface Kostra {
  cary: Record<string, string>;
  uhly: Record<string, UhelG>;
  plochy: Record<string, string>;
  popisky: Record<string, PopisekG>;
  /** Jiné místo pro delší popisek písmenem („b = 5 cm“), když se na původní místo nevejde. */
  popiskyPismen?: Record<string, PopisekG>;
  /** Kam napsat výsledek, když nepatří na místo otazníku (obsah, objem…). */
  stred: PopisekG;
  pomocna: (p: PomocnaParam) => Pomocna | null;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const f = (n: number) => n.toFixed(1);
const smer = (z: Bod, k: Bod) => (Math.atan2(k[1] - z[1], k[0] - z[0]) * 180) / Math.PI;
const usecka = (a: Bod, b: Bod) => `M ${f(a[0])} ${f(a[1])} L ${f(b[0])} ${f(b[1])}`;
const lomena = (body: Bod[], zavrit = false) => body.map((b, i) => `${i ? "L" : "M"} ${f(b[0])} ${f(b[1])}`).join(" ") + (zavrit ? " Z" : "");
const na = (c: Bod, deg: number, r: number): Bod => [c[0] + r * Math.cos(rad(deg)), c[1] + r * Math.sin(rad(deg))];

/** Oblouk menšího úhlu mezi rameny a1, a2 (stupně, y dolů) a místo jeho popisku. Stejně kreslí DiagramView. */
export function oblouk(cx: number, cy: number, a1: number, a2: number, r: number, label = "") {
  const d = ((a2 - a1 + 540) % 360) - 180;
  const A = na([cx, cy], a1, r), B = na([cx, cy], a2, r);
  const dlouhy = label.length > 3;
  const L = na([cx, cy], a1 + d / 2, r + (dlouhy ? 30 : 15));
  return { d: `M ${f(A[0])} ${f(A[1])} A ${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${f(B[0])} ${f(B[1])}`, popisek: { x: L[0], y: L[1], anchor: "middle", vStredu: true } as PopisekG, dlouhy };
}

/** Oblouk z ramene od do ramene do, který vede přes směr pres (i přes 180°). */
function obloukPres(c: Bod, od: number, kam: number, pres: number, r: number): { d: string; stred: number } {
  const kladne = (x: number) => ((x % 360) + 360) % 360;
  const dPlus = kladne(kam - od);
  const presUvnitr = kladne(pres - od) < dPlus;
  const delta = presUvnitr ? dPlus : -(360 - dPlus);
  const A = na(c, od, r), B = na(c, od + delta, r);
  return { d: `M ${f(A[0])} ${f(A[1])} A ${r} ${r} 0 ${Math.abs(delta) > 180 ? 1 : 0} ${delta > 0 ? 1 : 0} ${f(B[0])} ${f(B[1])}`, stred: od + delta / 2 };
}

// ── Body jednotlivých obrázků (DiagramView je kreslí odsud) ───────────────────

export function bodyUhelPricka(hledany: Extract<Diagram, { typ: "uhel_pricka" }>["hledany"]) {
  const pY = 70, qY = 150;
  const Tbot: Bod = [120, 190], Ttop: Bod = [230, 30];
  const xAt = (y: number) => Tbot[0] + ((y - Tbot[1]) / (Ttop[1] - Tbot[1])) * (Ttop[0] - Tbot[0]);
  const P1: Bod = [xAt(pY), pY], P2: Bod = [xAt(qY), qY];
  const upP1 = smer(P1, Ttop), downP1 = smer(P1, Tbot), upP2 = smer(P2, Ttop), downP2 = smer(P2, Tbot);
  const RIGHT = 0, LEFT = 180;
  const dany: UhelG = { cx: P1[0], cy: P1[1], a1: RIGHT, a2: upP1, r: 18 };
  const hl: UhelG = {
    souhlasny: { cx: P2[0], cy: P2[1], a1: RIGHT, a2: upP2, r: 18 },
    stridavy: { cx: P2[0], cy: P2[1], a1: LEFT, a2: downP2, r: 18 },
    vedlejsi: { cx: P1[0], cy: P1[1], a1: LEFT, a2: upP1, r: 18 },
    vrcholovy: { cx: P1[0], cy: P1[1], a1: LEFT, a2: downP1, r: 18 },
  }[hledany];
  return { pY, qY, Tbot, Ttop, P1, P2, upP1, downP1, upP2, downP2, dany, hledany: hl, xAt };
}

export function bodyTrojuhelnik(d: Extract<Diagram, { typ: "trojuhelnik" }>) {
  const pravyUhelA = d.alfa === 90 && d.hledany !== "alfa";
  const A: Bod = pravyUhelA ? [60, 175] : [40, 175];
  const B: Bod = pravyUhelA ? [260, 175] : [280, 175];
  const C: Bod = pravyUhelA ? [60, 45] : [150, 40];
  const popisky: Record<string, PopisekG> = {
    alfa: { x: A[0] + 26, y: A[1] - 12 },
    beta: { x: B[0] - 34, y: B[1] - 12, anchor: "end" },
    gama: { x: C[0], y: C[1] + 26, anchor: "middle" },
    c: { x: (A[0] + B[0]) / 2, y: A[1] + 20, anchor: "middle" },
    b: { x: (A[0] + C[0]) / 2 - 14, y: (A[1] + C[1]) / 2, anchor: "end" },
    a: { x: (B[0] + C[0]) / 2 + 14, y: (B[1] + C[1]) / 2 },
  };
  return { pravyUhelA, A, B, C, popisky };
}

/** Vytáhne první číslo z popisku kóty ("6 cm" → 6, "3,5 m" → 3.5). */
export function parseKotaNumber(s?: string): number | null {
  if (!s) return null;
  const m = s.match(/-?\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
}

export function bodyObdelnik(d: Extract<Diagram, { typ: "obdelnik" }>) {
  const wNum = parseKotaNumber(d.sirka), hNum = parseKotaNumber(d.vyska);
  let rw = 180, rh = 100;
  if (wNum && hNum) {
    const scale = Math.min(200 / wNum, 130 / hNum);
    rw = wNum * scale; rh = hNum * scale;
  }
  const cx = 160, cy = 108;
  return { cx, cy, rw, rh, x0: cx - rw / 2, y0: cy - rh / 2 };
}

export const LICHOBEZNIK = { yTop: 60, yBot: 160, botL: 45, botR: 275, topL: 95, topR: 225 } as const;
export const KRUH = { cx: 160, cy: 108, r: 72 } as const;
export const PAPRSKY = { cx: 160, cy: 108, R: 88 } as const;
export const VALEC = { cx: 150, topY: 56, botY: 152, rx: 62, ry: 17 } as const;
export const ROVNOBEZNIK: Record<"A" | "B" | "C" | "D", Bod> = { A: [60, 150], B: [210, 150], C: [258, 66], D: [108, 66] };

const MNOHO_PRESETY: Record<number, Bod[]> = {
  3: [[160, 40], [280, 175], [40, 175]],
  4: [[58, 64], [252, 48], [276, 168], [44, 178]],
  5: [[160, 34], [286, 118], [236, 186], [84, 186], [34, 118]],
  6: [[110, 40], [210, 40], [286, 108], [210, 176], [110, 176], [34, 108]],
};

export function bodyMnohouhelnik(uhly: (number | null)[]) {
  const n = uhly.length;
  const V: Bod[] = MNOHO_PRESETY[n] ?? uhly.map((_, i) => {
    const a = rad(-90 + (360 / n) * i);
    return [160 + 120 * Math.cos(a), 108 + 84 * Math.sin(a)] as Bod;
  });
  const cx = V.reduce((s, p) => s + p[0], 0) / n, cy = V.reduce((s, p) => s + p[1], 0) / n;
  const popisky = V.map((p) => {
    const dx = cx - p[0], dy = cy - p[1], len = Math.hypot(dx, dy) || 1;
    return { x: p[0] + (dx / len) * 30, y: p[1] + (dy / len) * 30 + 4 };
  });
  return { V, cx, cy, popisky };
}

export function bodyKvadr(d: Extract<Diagram, { typ: "teleso" }>) {
  const krychle = d.tvar === "krychle";
  const aL = d.a, bL = krychle ? d.a : d.b, cL = krychle ? d.a : d.c;
  const aNum = parseKotaNumber(aL), bNum = parseKotaNumber(bL), cNum = parseKotaNumber(cL);
  let fw = 132, fh = 96, depLen = 48.8;
  if (aNum && cNum) {
    const scale = Math.min(150 / aNum, 95 / cNum);
    fw = aNum * scale; fh = cNum * scale;
    if (bNum) depLen = Math.min(Math.max(bNum * scale, 28), 68);
  }
  const depAngleRad = Math.atan2(-28, 40);
  const dep: Bod = [depLen * Math.cos(depAngleRad), depLen * Math.sin(depAngleRad)];
  const totalW = fw + dep[0], totalH = fh - dep[1];
  const FTL: Bod = [160 - totalW / 2, 100 - totalH / 2 - dep[1]];
  const FTR: Bod = [FTL[0] + fw, FTL[1]], FBR: Bod = [FTL[0] + fw, FTL[1] + fh], FBL: Bod = [FTL[0], FTL[1] + fh];
  const posun = (p: Bod): Bod => [p[0] + dep[0], p[1] + dep[1]];
  const BTL = posun(FTL), BTR = posun(FTR), BBR = posun(FBR), BBL = posun(FBL);
  const angleDeg = (Math.atan2(dep[1], dep[0]) * 180) / Math.PI;
  const eLen = Math.hypot(dep[0], dep[1]) || 1;
  const mid: Bod = [(FTL[0] + BTL[0]) / 2, (FTL[1] + BTL[1]) / 2];
  const hloubka: PopisekG = { x: mid[0] + (dep[1] / eLen) * 20, y: mid[1] - (dep[0] / eLen) * 20, anchor: "middle", rotate: angleDeg };
  return {
    aL, bL, cL, dep, FTL, FTR, FBR, FBL, BTL, BTR, BBR, BBL,
    popisky: {
      a: { x: (FBL[0] + FBR[0]) / 2, y: FBL[1] + 17, anchor: "middle" } as PopisekG,
      c: { x: FBL[0] - 7, y: (FTL[1] + FBL[1]) / 2 + 4, anchor: "end" } as PopisekG,
      b: hloubka,
    },
  };
}

// ── Kostra pro kreslení ──────────────────────────────────────────────────────

const PRAZDNA = (): Kostra => ({ cary: {}, uhly: {}, plochy: {}, popisky: {}, stred: { x: 160, y: 110, anchor: "middle" }, pomocna: () => null });

export function kostra(d: Diagram): Kostra {
  switch (d.typ) {
    case "uhel_pricka": return kostraUhelPricka(d);
    case "paprsky": return kostraPaprsky(d);
    case "trojuhelnik": return kostraTrojuhelnik(d);
    case "obdelnik": return kostraObdelnik(d);
    case "lichobeznik": return kostraLichobeznik();
    case "kruh": return kostraKruh();
    case "mnohouhelnik": return kostraMnohouhelnik(d);
    case "teleso": return d.tvar === "valec" ? kostraValec() : kostraKvadr(d);
    case "rovnobeznik": return kostraRovnobeznik(d);
    default: return PRAZDNA();
  }
}

function kostraUhelPricka(d: Extract<Diagram, { typ: "uhel_pricka" }>): Kostra {
  const g = bodyUhelPricka(d.hledany);
  const { P1, P2, pY, qY } = g;
  const popUhlu = (u: UhelG, label: string) => oblouk(u.cx, u.cy, u.a1, u.a2, u.r, label).popisek;
  const uhly: Record<string, UhelG> = { dany: g.dany, hledany: g.hledany };
  return {
    cary: { p: usecka([30, pY], [295, pY]), q: usecka([30, qY], [295, qY]), pricka: usecka(g.Tbot, g.Ttop) },
    uhly,
    plochy: {},
    popisky: { dany: popUhlu(g.dany, `${d.danyUhel}°`), hledany: popUhlu(g.hledany, "?") },
    stred: { x: 250, y: 112, anchor: "middle" },
    pomocna: (p) => {
      const vrchol = (u: UhelG): Pomocna => {
        const v = { ...u, a1: u.a1 + 180, a2: u.a2 + 180 };
        const o = oblouk(v.cx, v.cy, v.a1, v.a2, v.r, "?");
        return { d: o.d, popisek: o.popisek };
      };
      switch (p.prvek) {
        case "vrchol_dany": return vrchol(g.dany);
        case "vrchol_hledany": return vrchol(g.hledany);
        case "z": return { d: lomena([[40, pY], P1, P2, [290, qY]]), popisek: { x: 210, y: 122, anchor: "middle" }, pismeno: true };
        case "f": {
          const horni: Bod = [g.xAt(40), 40];
          return { d: `${usecka(horni, P2)} ${usecka(P1, [290, pY])} ${usecka(P2, [290, qY])}`, popisek: { x: 270, y: 112, anchor: "middle" }, pismeno: true };
        }
        case "pulkruh": {
          // přímka p u průsečíku: od pravé strany přes horní k levé (vedlejší úhly)
          const r = p.r ?? 44;
          return { d: obloukPres(P1, 0, 180, -90, r).d, popisek: { x: P1[0], y: P1[1] - r - 8, anchor: "middle" } };
        }
        default: return null;
      }
    },
  };
}

function kostraPaprsky(d: Extract<Diagram, { typ: "paprsky" }>): Kostra {
  const { cx, cy, R } = PAPRSKY;
  const c: Bod = [cx, cy];
  const cary: Record<string, string> = {};
  d.paprsky.forEach((p, i) => { cary[`paprsek:${i}`] = usecka(c, na(c, p.smer, R)); });
  const uhly: Record<string, UhelG> = {};
  const popisky: Record<string, PopisekG> = {};
  d.uhly?.forEach((u, i) => {
    const a1 = d.paprsky[u.mezi[0]].smer, a2 = d.paprsky[u.mezi[1]].smer;
    const r = u.pravy ? 13 : u.r ?? 20;
    uhly[`uhel:${i}`] = { cx, cy, a1, a2, r };
    const o = oblouk(cx, cy, a1, a2, r, u.popis);
    popisky[`uhel:${i}`] = { ...o.popisek, anchor: "middle" };
  });
  return {
    cary, uhly, plochy: {}, popisky,
    stred: { x: 160, y: 200, anchor: "middle" },
    pomocna: (p) => {
      if (p.prvek !== "oblouk" || !p.mezi) return null;
      const od = d.paprsky[p.mezi[0]].smer, kam = d.paprsky[p.mezi[1]].smer;
      const pres = p.pres !== undefined ? d.paprsky[p.pres].smer : od + 1;
      const r = p.r ?? 62;
      const o = obloukPres(c, od, kam, pres, r);
      const L = na(c, o.stred, r + 12);
      return { d: o.d, popisek: { x: L[0], y: L[1] + 4, anchor: "middle" } };
    },
  };
}

function kostraTrojuhelnik(d: Extract<Diagram, { typ: "trojuhelnik" }>): Kostra {
  const { pravyUhelA, A, B, C, popisky } = bodyTrojuhelnik(d);
  const uhel = (V: Bod, P: Bod, Q: Bod): UhelG => ({ cx: V[0], cy: V[1], a1: smer(V, P), a2: smer(V, Q), r: 18 });
  const body: Record<string, Bod> = { A, B, C };
  const proti: Record<string, [Bod, Bod]> = { A: [B, C], B: [A, C], C: [A, B] };
  return {
    cary: { a: usecka(B, C), b: usecka(A, C), c: usecka(A, B), obvod: lomena([A, B, C], true) },
    // u C je popisek úhlu blízko vrcholu – menší oblouk, ať ho nepřeškrtne
    uhly: { alfa: uhel(A, B, C), beta: uhel(B, A, C), gama: { ...uhel(C, A, B), r: 14 } },
    plochy: { plocha: lomena([A, B, C], true) },
    popisky,
    // u pravého úhlu u A je strana b svislá u levého okraje – delší popisek patří dovnitř trojúhelníku
    popiskyPismen: pravyUhelA ? { b: { x: A[0] + 10, y: (A[1] + C[1]) / 2 + 10, anchor: "start" } } : undefined,
    stred: pravyUhelA ? { x: 156, y: 150, anchor: "middle" } : { x: (A[0] + B[0] + C[0]) / 3 + 6, y: (A[1] + B[1] + C[1]) / 3 + 18, anchor: "middle" },
    pomocna: (p) => {
      const [druh, vrchol] = p.prvek.split(":");
      const V = body[vrchol];
      if (!V) return null;
      if (druh === "vyska") {
        // kolmice z vrcholu na protější stranu
        const [P, Q] = proti[vrchol];
        const ux = Q[0] - P[0], uy = Q[1] - P[1];
        const t = ((V[0] - P[0]) * ux + (V[1] - P[1]) * uy) / (ux * ux + uy * uy);
        const pata: Bod = [P[0] + t * ux, P[1] + t * uy];
        const m: Bod = [(V[0] + pata[0]) / 2, (V[1] + pata[1]) / 2];
        return { d: usecka(V, pata), popisek: { x: m[0] + 8, y: m[1] + 4, anchor: "start" } };
      }
      if (druh === "vnejsi") {
        // prodloužení strany za vrchol a oblouk vnějšího úhlu
        const [zP, dP] = vrchol === "C" ? [A, B] : vrchol === "B" ? [A, C] : [B, C];
        const dir = smer(zP, V);
        const konec = na(V, dir, 32);
        const o = oblouk(V[0], V[1], dir, smer(V, dP), 18, "120°");
        // prodloužení základny přeškrtne písmeno vrcholu (A, B leží na ní) – nakreslí se znovu nad čáru
        const prekryt = vrchol === "B" ? [{ text: "B", p: { x: B[0] + 6, y: B[1] + 6 } }] : vrchol === "A" ? [{ text: "A", p: { x: A[0] - 14, y: A[1] + 6 } }] : undefined;
        return { d: `${usecka(V, konec)} ${o.d}`, popisek: { ...o.popisek, anchor: "middle" }, prekryt };
      }
      return null;
    },
  };
}

function kostraObdelnik(d: Extract<Diagram, { typ: "obdelnik" }>): Kostra {
  const { cx, cy, rw, rh, x0, y0 } = bodyObdelnik(d);
  const TL: Bod = [x0, y0], TR: Bod = [x0 + rw, y0], BR: Bod = [x0 + rw, y0 + rh], BL: Bod = [x0, y0 + rh];
  return {
    cary: { sirka: usecka(BL, BR), vyska: usecka(TL, BL), obvod: lomena([TL, TR, BR, BL], true) },
    uhly: {},
    plochy: { plocha: lomena([TL, TR, BR, BL], true) },
    popisky: {
      sirka: { x: cx, y: y0 + rh + 20, anchor: "middle" },
      vyska: { x: x0 - 12, y: cy, anchor: "middle", rotate: -90 },
    },
    stred: { x: cx, y: cy + 5, anchor: "middle" },
    pomocna: (p) => {
      if (p.prvek !== "brana") return null;
      // brána uprostřed levé (kratší) strany
      const delka = Math.min(rh * 0.3, 40);
      const h = cy - delka / 2, dno = cy + delka / 2;
      return {
        d: `${usecka([x0 - 5, h], [x0 + 5, h])} ${usecka([x0 - 5, dno], [x0 + 5, dno])}`,
        mezera: usecka([x0, h + 2], [x0, dno - 2]),
        popisek: { x: x0 + 8, y: cy + 4, anchor: "start" },
      };
    },
  };
}

function kostraLichobeznik(): Kostra {
  const { yTop, yBot, botL, botR, topL, topR } = LICHOBEZNIK;
  const obrys: Bod[] = [[botL, yBot], [botR, yBot], [topR, yTop], [topL, yTop]];
  return {
    cary: {
      a: usecka([botL, yBot], [botR, yBot]), c: usecka([topL, yTop], [topR, yTop]), v: usecka([topL, yTop + 2], [topL, yBot - 2]),
      b: usecka([botR, yBot], [topR, yTop]), d: usecka([botL, yBot], [topL, yTop]), obvod: lomena(obrys, true),
    },
    uhly: {},
    plochy: { plocha: lomena(obrys, true) },
    popisky: {
      c: { x: (topL + topR) / 2, y: yTop - 8, anchor: "middle" },
      a: { x: (botL + botR) / 2, y: yBot + 18, anchor: "middle" },
      v: { x: topL + 8, y: (yTop + yBot) / 2 + 4, anchor: "start" },
      d: { x: (botL + topL) / 2 - 8, y: (yTop + yBot) / 2 + 4, anchor: "end" },
      b: { x: (botR + topR) / 2 + 8, y: (yTop + yBot) / 2 + 4, anchor: "start" },
    },
    stred: { x: 192, y: 140, anchor: "middle" },
    pomocna: () => null,
  };
}

function kostraKruh(): Kostra {
  const { cx, cy, r } = KRUH;
  const kruznice = `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`;
  return {
    cary: { r: usecka([cx, cy], [cx + r, cy]), d: usecka([cx - r, cy], [cx + r, cy]), obvod: kruznice },
    uhly: {},
    plochy: { plocha: kruznice },
    popisky: { r: { x: cx + r / 2, y: cy - 8, anchor: "middle" }, d: { x: cx, y: cy - 8, anchor: "middle" } },
    stred: { x: cx, y: cy + 34, anchor: "middle" },
    pomocna: () => null,
  };
}

function kostraMnohouhelnik(d: Extract<Diagram, { typ: "mnohouhelnik" }>): Kostra {
  const { V, popisky } = bodyMnohouhelnik(d.uhly);
  const n = V.length;
  const uhly: Record<string, UhelG> = {};
  const pop: Record<string, PopisekG> = {};
  V.forEach((p, i) => {
    uhly[`u:${i}`] = { cx: p[0], cy: p[1], a1: smer(p, V[(i + 1) % n]), a2: smer(p, V[(i + n - 1) % n]), r: 16 };
    pop[`u:${i}`] = { ...popisky[i], anchor: "middle" };
  });
  return { cary: { obvod: lomena(V, true) }, uhly, plochy: { plocha: lomena(V, true) }, popisky: pop, stred: { x: 160, y: 112, anchor: "middle" }, pomocna: () => null };
}

function kostraKvadr(d: Extract<Diagram, { typ: "teleso" }>): Kostra {
  const k = bodyKvadr(d);
  const { FTL, FTR, FBR, FBL, BTL, BTR, BBR } = k;
  return {
    cary: { a: usecka(FBL, FBR), c: usecka(FTL, FBL), b: usecka(FTL, BTL) },
    uhly: {},
    plochy: {
      predni: lomena([FTL, FTR, FBR, FBL], true), horni: lomena([FTL, FTR, BTR, BTL], true), bocni: lomena([FTR, FBR, BBR, BTR], true),
      teleso: lomena([FBL, FTL, BTL, BTR, BBR, FBR], true),
    },
    popisky: k.popisky,
    // u širokého kvádru není vlevo místo na „c = 3 cm“ – popisek se otočí podél svislé hrany
    popiskyPismen: FBL[0] < 64 ? { c: { x: FBL[0] - 9, y: (FTL[1] + FBL[1]) / 2, anchor: "middle", rotate: -90 } } : undefined,
    stred: { x: (FTL[0] + FBR[0]) / 2, y: (FTL[1] + FBR[1]) / 2 + 5, anchor: "middle" },
    pomocna: () => null,
  };
}

function kostraValec(): Kostra {
  const { cx, topY, botY, rx, ry } = VALEC;
  return {
    cary: { r: usecka([cx, topY], [cx + rx, topY]), v: usecka([cx + rx, topY], [cx + rx, botY]) },
    uhly: {},
    plochy: {
      podstava: `M ${cx - rx} ${topY} A ${rx} ${ry} 0 1 1 ${cx + rx} ${topY} A ${rx} ${ry} 0 1 1 ${cx - rx} ${topY}`,
      teleso: `M ${cx - rx} ${topY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${topY} L ${cx + rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx - rx} ${botY} Z`,
    },
    popisky: { r: { x: cx, y: topY - ry - 5, anchor: "middle" }, v: { x: cx + rx + 8, y: (topY + botY) / 2 + 4, anchor: "start" } },
    stred: { x: cx, y: (topY + botY) / 2 + 14, anchor: "middle" },
    pomocna: () => null,
  };
}

function kostraRovnobeznik(d: Extract<Diagram, { typ: "rovnobeznik" }>): Kostra {
  const { A, B, C, D } = ROVNOBEZNIK;
  const uhly: Record<string, UhelG> = {
    A: { cx: A[0], cy: A[1], a1: smer(A, B), a2: smer(A, D), r: 20 },
    B: { cx: B[0], cy: B[1], a1: smer(B, A), a2: smer(B, C), r: 20 },
    C: { cx: C[0], cy: C[1], a1: smer(C, B), a2: smer(C, D), r: 20 },
    D: { cx: D[0], cy: D[1], a1: smer(D, A), a2: smer(D, C), r: 20 },
    vnejsiA: { cx: A[0], cy: A[1], a1: 180, a2: smer(A, D), r: 26 },
  };
  const popisky: Record<string, PopisekG> = {};
  for (const [k, u] of Object.entries(uhly)) {
    const label = k === "vnejsiA" ? d.vnejsiA ?? "" : d.uhly?.[k as "A"] ?? "";
    popisky[k] = { ...oblouk(u.cx, u.cy, u.a1, u.a2, u.r, label).popisek, anchor: "middle" };
  }
  return {
    cary: { AB: usecka(A, B), AD: usecka(A, D), DC: usecka(D, C), prodlouzeni: usecka(A, [18, A[1]]) },
    uhly, plochy: {}, popisky,
    stred: { x: 160, y: 190, anchor: "middle" },
    pomocna: () => null,
  };
}
