/**
 * Prostorová papírová kniha pro druhý návrh úvodní stránky. Posun stránky otáčí listy čtverečkovaného sešitu
 * a z každé dvoustrany se zvednou papírové vystřihovánky (nakreslené na plátno, vyříznuté podle průhlednosti).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { postavHexika, type HexikModel, type SlotyHexika } from "../../../src/lib/hexik3d/model";
import { klid, reakce, DELKA, jeReakce3D, type Reakce3D } from "../../../src/lib/hexik3d/animace";
import { animujOblicej, type Vyraz3D } from "../../../src/lib/hexik3d/oblicej";
import { hlidacPlynulosti, pomerPixelu, slabeZarizeni } from "../../../src/lib/hexik3d/kvalita";

type V3 = [number, number, number];
type Kresba = (c: CanvasRenderingContext2D, w: number, h: number) => void;
/** Papírový díl: stojí na přehybu v bodě x, z a při otevření stránky se zvedne. Kreslí se s nulou dole uprostřed. */
export interface Dil {
  id?: string; x: number; z: number; y?: number; w: number; h: number; kresli: Kresba;
  zp?: number; on?: boolean; volny?: boolean; vlevo?: boolean; toc?: number; pluje?: number; rz?: number; sx?: number; barva?: string; okraj?: number;
}
export interface Scena { dily: Dil[]; tisk?: Kresba; hex: { p: V3; s: number; ry?: number }; yaw?: number; pitch?: number }
interface Ram { x: number; y: number; w: number; h: number }

export const PW = 7.2, PD = 9.6;
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hl = (x: number) => x * x * (3 - 2 * x), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const FOV = 26, TG = Math.tan((FOV * Math.PI) / 360), POLE = ["x", "y", "z", "rz", "sx"] as const;
type Pole = (typeof POLE)[number];

/** Pixelů na jednotku papíru; slabší zařízení a telefony dostanou menší obrázky, ať nedojde paměť grafiky. */
const ostrost = slabeZarizeni() || Math.min(innerWidth, innerHeight) < 600 ? 72 : 96;

class Kus {
  g = new THREE.Group(); osa = new THREE.Group(); vrstvy: THREE.Mesh[] = []; tex: THREE.CanvasTexture; cv = document.createElement("canvas");
  v = 0; vv = 0; on: boolean; nova: Kresba | null = null; hotovo = false; hod: Record<Pole, number>; cil: Record<Pole, number>; ry: Record<Pole, number>; barva = new THREE.Color("#fff"); barvaC = new THREE.Color("#fff");
  constructor(public d: Dil, zadni: THREE.Material[]) {
    const p = d.okraj ?? 0.13, W = d.w + 2 * p, H = d.h + p * (d.volny ? 2 : 1), R = Math.min(ostrost, (ostrost * 9.5) / Math.max(W, H));
    this.cv.width = Math.ceil(W * R); this.cv.height = Math.ceil(H * R); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(W, H), m = new THREE.MeshStandardMaterial({ map: this.tex, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.6 });
    // tloušťka papíru: pár bílých výřezů za sebou
    const z = new THREE.MeshStandardMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }); z.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "diffuseColor.a = texture2D( map, vMapUv ).a; diffuseColor.rgb = vec3(.8,.83,.92);"); }; z.customProgramCacheKey = () => "papir"; zadni.push(z, m);
    for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(geo, i ? z : m); q.position.set(d.vlevo ? d.w / 2 : 0, d.volny ? 0 : H / 2, -i * 0.035); q.castShadow = i === 0; q.receiveShadow = i === 0; q.userData.kus = this; this.vrstvy.push(q); this.osa.add(q); }
    this.g.add(this.osa); this.on = d.on ?? true;
    this.hod = { x: d.x, y: d.y ?? 0, z: d.z, rz: d.rz ?? 0, sx: d.sx ?? 1 }; this.cil = { ...this.hod }; this.ry = { x: 0, y: 0, z: 0, rz: 0, sx: 0 }; if (d.barva) { this.barva.set(d.barva); this.barvaC.set(d.barva); }
  }
  kresli(f: Kresba) {
    this.hotovo = true;
    const { d, cv } = this, p = d.okraj ?? 0.13, R = cv.width / (d.w + 2 * p), a = document.createElement("canvas"); a.width = cv.width; a.height = cv.height; const x = a.getContext("2d")!;
    x.scale(R, R); x.translate(d.w / 2 + p, d.volny ? d.h / 2 + p : d.h + p); x.lineCap = x.lineJoin = "round"; x.textAlign = "center"; x.textBaseline = "middle"; f(x, d.w, d.h);
    const c = cv.getContext("2d")!; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 16; i++) c.drawImage(a, Math.cos((i / 16) * 6.283) * p * R * 0.92, Math.sin((i / 16) * 6.283) * p * R * 0.92);
    c.globalCompositeOperation = "source-in"; c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = "source-over"; c.drawImage(a, 0, 0); this.tex.needsUpdate = true;
  }
  uklid() { this.tex.dispose(); this.vrstvy[0].geometry.dispose(); }
}

export function vytvorKnihu(canvas: HTMLCanvasElement) {
  const lehce = slabeZarizeni(), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(pomerPixelu(lehce)); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200), pohyb = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(); scene.environment = pm.fromScene(room, 0.035).texture; scene.environmentIntensity = 0.3; room.dispose(); pm.dispose();
  scene.add(new THREE.HemisphereLight("#FFFFFF", "#C9CCF2", 0.8));
  const sl = new THREE.DirectionalLight("#FFF6EA", 1.75); sl.position.set(-7, 15, 13); sl.castShadow = true; sl.shadow.mapSize.setScalar(lehce ? 1024 : 2048); sl.shadow.bias = -0.0012; sl.shadow.normalBias = 0.03; sl.shadow.radius = 4;
  Object.assign(sl.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 1, far: 45 }); scene.add(sl);
  const stin = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.3, color: "#0B1236" })); stin.rotation.x = -Math.PI / 2; stin.position.y = -0.95; stin.receiveShadow = true; scene.add(stin);

  // ── vazba ──
  const kniha = new THREE.Group(), leva = new THREE.Group(); scene.add(kniha); kniha.add(leva);
  const deskaM = new THREE.MeshStandardMaterial({ color: "#FFC530", roughness: 0.5 }), blokM = new THREE.MeshStandardMaterial({ color: "#F4F5FB", roughness: 0.9 });
  const deska = new RoundedBoxGeometry(PW + 0.4, 0.2, PD + 0.6, 3, 0.09), blok = new THREE.BoxGeometry(PW, 0.6, PD);
  for (const s of [-1, 1]) { const d = new THREE.Mesh(deska, deskaM), b = new THREE.Mesh(blok, blokM); d.position.set((s * (PW + 0.35)) / 2, -0.82, 0); b.position.set((s * PW) / 2, -0.44, 0); d.castShadow = b.receiveShadow = d.receiveShadow = true; (s < 0 ? leva : kniha).add(d, b); }
  const zalozka = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 2.1), new THREE.MeshStandardMaterial({ color: "#FF5C4D", roughness: 0.7 })); zalozka.position.set(0.5, -0.62, PD / 2 + 0.85); zalozka.rotation.x = 0.16; zalozka.castShadow = true; kniha.add(zalozka);

  // ── listy ──
  const SEG = 22, tisky: THREE.CanvasTexture[] = []; let sceny: Scena[] = [], kusy: Kus[][] = [], materialy: THREE.Material[] = [], uhly: number[] = [];
  const listy: { geo: THREE.PlaneGeometry; a: THREE.Mesh; b: THREE.Mesh }[] = []; let zakl: THREE.Mesh[] = [];
  const cekaTisk: { i: number; s: Scena; c: HTMLCanvasElement; t: THREE.CanvasTexture[] }[] = [];
  function tisk(s: Scena, i: number) { const R = ostrost * 0.9, c = document.createElement("canvas"); c.width = PW * 2 * R; c.height = PD * R; const x = c.getContext("2d")!; x.fillStyle = "#FEFEFF"; x.fillRect(0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cekaTisk.push({ i, s, c, t: [t] }); return t; }
  function dotiskni({ s, i, c, t: ts }: (typeof cekaTisk)[number]) {
    const R = ostrost * 0.9, x = c.getContext("2d")!; x.fillStyle = "#FEFEFF"; x.fillRect(0, 0, c.width, c.height); x.scale(R, R);
    x.strokeStyle = "#C6DAF6"; x.lineWidth = 0.022; x.beginPath(); for (let a = 0; a <= PW * 2; a += 0.48) { x.moveTo(a, 0); x.lineTo(a, PD); } for (let a = 0; a <= PD; a += 0.48) { x.moveTo(0, a); x.lineTo(PW * 2, a); } x.stroke();
    x.save(); x.translate(PW, PD / 2); x.lineCap = x.lineJoin = "round"; x.textAlign = "center"; x.textBaseline = "middle"; s.tisk?.(x, PW * 2, PD); x.restore();
    const g = x.createLinearGradient(PW - 0.9, 0, PW + 0.9, 0); g.addColorStop(0, "rgba(40,60,130,0)"); g.addColorStop(0.5, "rgba(40,60,130,.3)"); g.addColorStop(1, "rgba(40,60,130,0)"); x.fillStyle = g; x.fillRect(PW - 0.9, 0, 1.8, PD);
    x.fillStyle = "#7B88AB"; x.font = '700 .3px "DM Sans",sans-serif'; x.textAlign = "center"; x.fillText(String(i * 2 + 1), 0.6, PD - 0.4); x.fillText(String(i * 2 + 2), PW * 2 - 0.6, PD - 0.4);
    ts.forEach((t) => { t.needsUpdate = true; });
  }
  const pul = (t: THREE.CanvasTexture, prava: boolean) => { const c = t.clone(); c.repeat.set(prava ? 0.5 : -0.5, 1); c.offset.set(0.5, 0); c.needsUpdate = true; tisky.push(c); cekaTisk.find((k) => k.t[0] === t)?.t.push(c); return c; };
  function ohni(geo: THREE.PlaneGeometry, a: number, y: number) {
    const p = geo.attributes.position as THREE.BufferAttribute, ds = PW / SEG; let X = 0, Y = y;
    for (let s = 0; s <= SEG; s++) { if (s) { const u = a - Math.sin(a) * 0.95 * (s / SEG - 0.3); X += Math.cos(u) * ds; Y += Math.sin(u) * ds; } p.setXYZ(s, X, Y, -PD / 2); p.setXYZ(s + SEG + 1, X, Y, PD / 2); }
    p.needsUpdate = true; geo.computeVertexNormals();
  }
  function nahraj(nove: Scena[]) {
    kusy.flat().forEach((k) => { scene.remove(k.g); k.uklid(); }); materialy.forEach((m) => m.dispose()); tisky.splice(0).forEach((t) => t.dispose()); listy.splice(0).forEach((l) => { kniha.remove(l.a, l.b); l.geo.dispose(); }); zakl.forEach((z) => { z.parent?.remove(z); z.geometry.dispose(); });
    materialy = []; cekaTisk.length = 0; sceny = nove; const T = nove.map(tisk); tisky.push(...T);
    const mat = (map: THREE.Texture, side: THREE.Side) => { const m = new THREE.MeshStandardMaterial({ map, side, roughness: 0.92, envMapIntensity: 0.7 }); materialy.push(m); return m; };
    const list = (a: THREE.Texture | null, b: THREE.Texture | null, uhel: number, kam: THREE.Group) => { const geo = new THREE.PlaneGeometry(PW, PD, SEG, 1); ohni(geo, uhel, -0.13); const v: THREE.Mesh[] = []; [[a, THREE.FrontSide], [b, THREE.BackSide]].forEach(([t, s]) => { if (!t) return; const q = new THREE.Mesh(geo, mat(t as THREE.Texture, s as THREE.Side)); q.receiveShadow = true; q.castShadow = true; q.frustumCulled = false; kam.add(q); v.push(q); }); return { geo, v }; };
    zakl = [...list(null, pul(T[0], false), Math.PI, leva).v, ...list(pul(T[T.length - 1], true), null, 0, kniha).v];
    uhly = []; for (let i = 0; i < nove.length - 1; i++) { const l = list(pul(T[i], true), pul(T[i + 1], false), 0, kniha); listy.push({ geo: l.geo, a: l.v[0], b: l.v[1] }); uhly.push(-1); }
    kusy = nove.map((s) => s.dily.map((d) => { const k = new Kus(d, materialy); k.g.visible = false; scene.add(k.g); return k; }));
    if (cekaTisk.length) dotiskni(cekaTisk.shift()!); akt = -1; zmerVse();
  }

  // ── okolí: znaménka a vlaštovka ──
  const okoli = new THREE.Group(); scene.add(okoli); const okM: THREE.Material[] = [], znaky: Kus[] = [];
  const bar = ["#FFC530", "#FF7DB0", "#7FE0C0", "#8AD4FF", "#FF8A5C", "#C7B6FF"];
  function znamenka() { ["+", "×", "%", "÷", "=", "√", "π", "+", "−"].forEach((t, i) => { const k = new Kus({ x: 0, z: 0, w: 1.3, h: 1.3, volny: true, kresli: (c) => { c.font = '800 1.55px "Bricolage Grotesque","DM Sans",sans-serif'; c.fillStyle = bar[i % 6]; c.fillText(t, 0, 0.05); } }, okM); k.vrstvy.forEach((v) => { v.castShadow = v.receiveShadow = false; }); k.g.position.set([-7.4, -4.6, -1.2, 2.2, 5.2, 7.6, 8.6, 7.4, -7.9][i], [5, 6.7, 7.3, 6.9, 6.3, 4.9, 1.8, -2.2, -2.4][i], [-6, -8, -9, -8, -7, -6, -5, 5, 4.5][i]); k.g.userData.y = k.g.position.y; k.kresli(k.d.kresli); okoli.add(k.g); znaky.push(k); }); }
  const vg = new THREE.BufferGeometry(); vg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 1.2, -0.85, 0.2, -0.8, -0.1, 0.12, -0.8, 0, 0, 1.2, 0.1, 0.12, -0.8, 0.85, 0.2, -0.8, 0, 0, 1.2, -0.1, 0.12, -0.8, 0, -0.42, -0.75, 0, 0, 1.2, 0, -0.42, -0.75, 0.1, 0.12, -0.8], 3)); vg.computeVertexNormals();
  const vlast = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ color: "#FFFFFF", side: THREE.DoubleSide, flatShading: true, roughness: 0.9 })); vlast.castShadow = true; scene.add(vlast);
  const STOP = 16, stopa = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: "#FFFFFF" }), STOP); stopa.frustumCulled = false; scene.add(stopa);
  const draha = (t: number, o: THREE.Vector3) => o.set(Math.sin(t) * 7.6, 5.9 + Math.sin(t * 2.3) * 0.8, -5.4 + Math.cos(t) * 2.4);

  // ── konfety ──
  const KONF = 80, konf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.34), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), KONF); konf.frustumCulled = false; for (let i = 0; i < KONF; i++) konf.setColorAt(i, new THREE.Color(bar[i % 6])); scene.add(konf);
  const kp = Array.from({ length: KONF }, () => ({ z: 9, p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 9 }));

  // ── Hexík ──
  const hexG = new THREE.Group(); scene.add(hexG); let model: HexikModel | null = null;
  const oblec = (podoba: string, etapa: number, sloty: SlotyHexika = {}) => { if (model) { hexG.remove(model.root); model.dispose(); } model = postavHexika(podoba, etapa, { value: 400 }, sloty); model.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); hexG.add(model.root); };
  let akce: { id: Reakce3D; start: number } | null = null, vyraz: Vyraz3D = "neutral", vyrazDo = 0, mrk = 2, mrkOd = -1, otoc = 0, minX = 0, minY = 0, minVy = 0, cas = 0;
  const hexPos = new THREE.Vector3(0, 14, 2), reaguj = (id: string, v: Vyraz3D = "radost") => { if (!jeReakce3D(id)) return; akce = { id, start: cas }; vyraz = v; vyrazDo = cas + 2.2; };

  let W = 1, H = 1, U = 0, akt = -1, aktOd = 0, uvod = pohyb ? 0 : 1, vitr = 0, ram: Ram = { x: 0, y: 0, w: 1, h: 1 }, ramJ: Ram | null = null, cilU = () => 0;
  const mys = { x: 0, y: 0, sx: 0, sy: 0 }, kam: { s: V3; d: number }[] = [], C = { s: new THREE.Vector3(0, 2, 0), d: 60, yaw: 0, pitch: 0.55, x: 0.5, y: 0.5, prvni: true };
  /** Vzdálenost kamery, aby se celá otevřená kniha i se scénou vešla do volného místa. */
  function zmer(s: Scena, r: Ram) {
    const yaw = s.yaw ?? 0, pi = naklon(s), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pi), sp = Math.sin(pi), fw = r.w * 0.985, fh = r.h * 0.96, as = W / H; let d = 60, sx = 0, svy = 1.5;
    const B: V3[] = []; for (const a of [-1, 1]) { B.push([a * 7.6, -0.9, 5.1], [a * 7.6, -0.9, -5.1], [a * 6.6, 4.9, -2.6], [a * 4.6, 5.9, -2]); }
    for (let k = 0; k < 14; k++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [bx, by, bz] of B) { const X = bx * cy - bz * sy - sx, z0 = bx * sy + bz * cy, Y = (by - svy) * cp - z0 * sp, Z = (by - svy) * sp + z0 * cp, q = TG * (d - Z); x0 = Math.min(x0, X / (q * as)); x1 = Math.max(x1, X / (q * as)); y0 = Math.min(y0, Y / q); y1 = Math.max(y1, Y / q); } sx += ((x0 + x1) / 2) * TG * as * d * 0.8; svy += (((y0 + y1) / 2) * TG * d * 0.8) / cp; d *= mix(1, Math.max((x1 - x0) / 2 / fw, (y1 - y0) / 2 / fh), 0.8); }
    return { s: [sx * cy, svy, -sx * sy] as V3, d };
  }
  /** Na telefonu je místo spíš na výšku: kamera se podívá víc shora, ať ho kniha vyplní. */
  const naklon = (s: Scena) => (s.pitch ?? 0.55) + 0.3 * cl(1.75 - ((ramJ ?? ram).w * W) / ((ramJ ?? ram).h * H));
  const zmerVse = () => { kam.length = 0; sceny.forEach((s) => kam.push(zmer(s, ramJ ?? ram))); };
  const pom = new THREE.Vector3(), pom2 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();

  function krok(dt: number, kresli: boolean) {
    cas += dt; const n = sceny.length - 1; uvod = Math.min(1, uvod + dt / 1.15); const oteviraní = hl(uvod); leva.rotation.z = -Math.PI * (1 - oteviraní);
    // při skoku přes víc stran se listy proženou rychle za sebou, ale každý je vidět
    const cil = cl(cilU(), 0, n), rozd = cil - U; U += Math.abs(rozd) < 0.0005 ? rozd : rozd * (1 - Math.exp(-dt * 11)); const max = 7 * dt; if (Math.abs(cil - (U - 0)) > 1.2) U = U - rozd * (1 - Math.exp(-dt * 11)) + Math.sign(rozd) * Math.min(max, Math.abs(rozd));
    const i = Math.round(U), vz = Math.abs(U - i), a = Math.floor(U), t = U - a, b = Math.min(n, a + 1); if (i !== akt) { akt = i; aktOd = cas; }
    vitr *= 1 - Math.min(1, dt * 3);
    uhly.forEach((st, j) => { const u = hl(cl((U - j - 0.25) / 0.5)) * Math.PI, y = -0.014 * (u > Math.PI / 2 ? Math.max(0, U - j - 1) : Math.max(0, j - U)); const kl = u * 100 + y; listy[j].a.visible = listy[j].b.visible = uvod > 0.5 || j >= a; if (kl === st) return; uhly[j] = kl; ohni(listy[j].geo, u, y); });
    if (cekaTisk.length && (uvod >= 1 || Math.round(cilU()) > 0)) { cekaTisk.sort((p, q) => Math.abs(p.i - i) - Math.abs(q.i - i)); dotiskni(cekaTisk.shift()!); }
    { let zb = i === akt && cas - aktOd < 0.1 ? 3 : 2; for (const j of uvod < 1 ? [i] : [i, i + 1, i - 1, i + 2]) for (const k of kusy[j] ?? []) if (!k.hotovo && zb-- > 0) { k.kresli(k.nova ?? k.d.kresli); k.nova = null; renderer.initTexture(k.tex); } }
    const strop = cl((0.3 - vz) / 0.13) * (uvod > 0.72 ? 1 : 0);
    kusy.forEach((s, j) => s.forEach((k, m) => {
      if (!k.hotovo) return; const zde = j === akt && strop > 0; if (!zde && k.v < 0.01) { k.g.visible = false; k.v = 0; k.vv = 0; if (k.nova) { k.kresli(k.nova); k.nova = null; } return; }
      const D = k.d, cas0 = cas - aktOd - (uvod < 1 ? 0 : 0); let c = zde && k.on && (cas0 > (D.zp ?? m * 0.05) || k.v > 0.5) ? 1 : 0;
      if (k.nova) { if (k.v < 0.25) { k.kresli(k.nova); k.nova = null; } else c = 0; }
      k.vv += ((c - k.v) * (k.nova ? 260 : 120) - k.vv * 10.5) * dt + vitr * (0.5 + ((m * 7) % 5) * 0.15) * dt; k.v += k.vv * dt; const v = Math.min(k.v, j === akt ? strop * 1.3 : 0); if (v < 0.01 && !c) { k.g.visible = false; if (!zde) k.v = Math.max(0, v); return; }
      for (const p of POLE) { k.ry[p] += ((k.cil[p] - k.hod[p]) * 90 - k.ry[p] * 13) * dt; k.hod[p] += k.ry[p] * dt; }
      const h = k.hod, houp = pohyb ? Math.sin(cas * 1.3 + m * 1.9) * 0.014 : 0; k.g.visible = v > 0.01; k.g.position.set(h.x + (D.pluje && pohyb ? Math.sin(cas * 0.5 + m) * D.pluje : 0), h.y * cl(v) + 0.02, h.z); k.g.scale.setScalar(cl(v * 2.4, 0.001, 1)); k.g.rotation.x = -(1 - v) * 1.5 + houp;
      k.osa.rotation.z = h.rz + (D.toc && pohyb ? cas * D.toc : 0); k.osa.scale.x = Math.max(0.001, h.sx); k.barva.lerp(k.barvaC, Math.min(1, dt * 7)); (k.vrstvy[0].material as THREE.MeshStandardMaterial).color.copy(k.barva);
    }));
    // kamera
    if (kam.length) {
      const A = kam[a], B = kam[b], te = hl(cl((t - 0.2) / 0.6)), let_ = Math.sin(t * Math.PI), kk = C.prvni ? 1 : 1 - Math.exp(-dt * 7), r = ramJ ?? ram; C.prvni = false;
      for (const [p, j] of [["x", 0], ["y", 1], ["z", 2]] as const) C.s[p] += (mix(A.s[j], B.s[j], te) - C.s[p]) * kk; C.d += (mix(A.d, B.d, te) * (1 + 0.07 * let_ + 0.5 * (1 - oteviraní)) - C.d) * kk; C.yaw += (mix(sceny[a].yaw ?? 0, sceny[b].yaw ?? 0, te) - C.yaw) * kk; C.pitch += (mix(naklon(sceny[a]), naklon(sceny[b]), te) + 0.16 * let_ - C.pitch) * kk; C.x += (r.x + r.w / 2 - C.x) * kk; C.y += (r.y + r.h / 2 - C.y) * kk;
      mys.sx += (mys.x - mys.sx) * Math.min(1, dt * 4); mys.sy += (mys.y - mys.sy) * Math.min(1, dt * 4); const yaw = C.yaw + mys.sx * 0.2 + (pohyb ? Math.sin(cas * 0.4) * 0.045 : 0), pi = cl(C.pitch - mys.sy * 0.1, 0.1, 1.3);
      camera.position.set(C.s.x + Math.sin(yaw) * Math.cos(pi) * C.d, C.s.y + Math.sin(pi) * C.d, C.s.z + Math.cos(yaw) * Math.cos(pi) * C.d); camera.lookAt(C.s); camera.near = Math.max(1, C.d - 40); camera.far = C.d + 60; camera.setViewOffset(W, H, (0.5 - C.x) * W, (0.5 - C.y) * H, W, H);
      znaky.forEach((k, j) => { k.g.position.y = k.g.userData.y + (pohyb ? Math.sin(cas * 0.6 + j * 1.7) * 0.5 : 0); k.g.rotation.set(Math.sin(cas * 0.4 + j) * 0.35, yaw + Math.sin(cas * 0.5 + j * 2) * 0.6, Math.sin(cas * 0.3 + j) * 0.3 - U * 0.5); });
    }
    const tv = cas * 0.55; draha(tv, vlast.position); vlast.lookAt(draha(tv + 0.06, pom)); vlast.rotateZ(-0.45); vlast.visible = pohyb; for (let j = 0; j < STOP; j++) { draha(tv - 0.14 - j * 0.075, pom); stopa.setMatrixAt(j, m4.compose(pom, q4.identity(), sc.setScalar(pohyb ? 1 - j / STOP : 0))); } stopa.instanceMatrix.needsUpdate = true;

    if (model && sceny.length) {
      const A = sceny[a].hex, B = sceny[b].hex, te = hl(cl((t - 0.2) / 0.6)), hs = mix(A.s, B.s, te) * cl(uvod * 3 - 1.7), hy = mix(A.p[1], B.p[1], te) + Math.sin(te * Math.PI) * 8 + (1 - cl(uvod * 2.2 - 1.2)) * 9, kh = 1 - Math.exp(-dt * 14);
      hexPos.x += (mix(A.p[0], B.p[0], te) - hexPos.x) * kh; hexPos.y += (hy - hexPos.y) * (1 - Math.exp(-dt * 18)); hexPos.z += (mix(A.p[2], B.p[2], te) - hexPos.z) * kh; hexG.visible = hs > 0.02; hexG.scale.setScalar(Math.max(0.001, hs)); hexG.position.set(hexPos.x, hexPos.y + hs * 1.42, hexPos.z);
      const vx = (hexPos.x - minX) / Math.max(dt, 0.001); minX = hexPos.x; otoc += (cl(vx * 0.12, -1.1, 1.1) - otoc) * Math.min(1, dt * 6); let Z = klid(cas, pohyb); if (akce) { const p = Math.min(1, (cas - akce.start) / DELKA[akce.id]); Z = reakce(akce.id, p, cas, Z, true); if (p >= 1) akce = null; } if (cas > vyrazDo) vyraz = "neutral";
      if (cas > mrk) { mrkOd = cas; mrk = cas + 2.4 + Math.random() * 2.4; } const bl = mrkOd > 0 && cas - mrkOd < 0.16 ? 1 - 0.9 * Math.sin(((cas - mrkOd) / 0.16) * Math.PI) : 1, M = model, ob = animujOblicej(M.oblicej, { vyraz, lookX: Z.lx + mys.sx * 0.7, lookY: Z.ly + mys.sy * 0.6, mrk: bl, tVyraz: cas }, dt);
      M.root.position.y = Z.y; M.root.scale.setScalar(Z.s); M.root.rotation.set(Z.rX - 0.1, C.yaw * 0.85 + mix(A.ry ?? 0, B.ry ?? 0, te) + otoc + Z.rY + mys.sx * 0.35, 0); const sx = 1 / Math.sqrt(Z.sy); M.hips.scale.set(sx, Z.sy, sx); M.body.rotation.z = Z.rZ + ob.naklon;
      const od = M.rucePlne ? 0.32 : 0.08, let2 = cl(Math.sin(te * Math.PI) * 1.4, 0, 1.4); M.armL.rotation.z = -(Z.aL + od + let2); M.armR.rotation.z = Z.aR + od + let2; const y1 = Z.y + hexPos.y / Math.max(hs, 0.3), vy = (y1 - minY) / Math.max(dt, 0.001); minY = y1; M.aktualizuj({ ay: cl((vy - minVy) / Math.max(dt, 0.001), -40, 40), wx: 0, wy: cl(vx, -8, 8), wz: 0, cas, dt }); minVy = vy;
    }
    for (let j = 0; j < KONF; j++) { const f = kp[j]; if (f.z > 2.6) sc.setScalar(0); else { f.z += dt; f.v.y -= 11 * dt; f.v.multiplyScalar(1 - dt * 0.9); f.p.addScaledVector(f.v, dt); f.r += dt * 7; sc.setScalar(cl((2.6 - f.z) * 2)); } konf.setMatrixAt(j, m4.compose(f.p, q4.setFromEuler(e.set(f.r, f.r * 1.3, 0)), sc)); } konf.instanceMatrix.needsUpdate = true;
    if (kresli) renderer.render(scene, camera);
  }

  let px = 0; const naPohyb = (x: number, y: number) => { mys.x = (x / W) * 2 - 1; mys.y = 1 - (y / H) * 2; vitr = cl(vitr + (x - px) * 0.12, -9, 9); px = x; };
  addEventListener("pointermove", (ev) => naPohyb(ev.clientX, ev.clientY), { passive: true });
  const ray = new THREE.Raycaster(), bod = new THREE.Vector2();
  /** Klepnutí do knihy: papír se rozhoupe a Hexík si všimne. Vrací, jestli se někam trefilo. */
  function klepni(x: number, y: number) {
    bod.set((x / W) * 2 - 1, 1 - (y / H) * 2); camera.updateMatrixWorld(); ray.setFromCamera(bod, camera);
    const hx = ray.ray.distanceToPoint(pom2.copy(hexG.position)); if (hx < hexG.scale.x * 1.3) { reaguj("pirueta"); return true; }
    const z = ray.intersectObjects((kusy[akt] ?? []).filter((k) => k.g.visible).map((k) => k.vrstvy[0]), false)[0]; if (!z) return false; const k = z.object.userData.kus as Kus; k.vv -= 7; kusy[akt].forEach((o) => { if (o !== k) o.vv -= 2.4 / (1 + Math.abs(o.hod.x - k.hod.x)); }); reaguj("poskok"); return true;
  }
  const velikost = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); zmerVse(); };
  let min = 0; const hlidac = hlidacPlynulosti(renderer, velikost, 34), statistika = { snimku: 0 };
  function smycka(t: number) { requestAnimationFrame(smycka); if (document.hidden || !sceny.length) { min = t; return; } const dt = Math.min(uvod < 1 ? 0.25 : 0.1, (t - min) / 1000 || 0.016); min = t; hlidac(t); statistika.snimku++; const n = Math.ceil(dt / 0.02); for (let i = 1; i <= n; i++) krok(dt / n, i === n); }
  znamenka(); velikost(); requestAnimationFrame(smycka);
  const najdi = (id: string) => kusy.flat().filter((k) => k.d.id === id);
  return {
    nahraj, oblec, reaguj, velikost, statistika, klepni,
    posun(f: () => number) { cilU = f; }, ram(r: Ram) { ram = r; zmerVse(); }, vynut(r: Ram | null) { ramJ = r; zmerVse(); },
    /** Posune, otočí, přibarví, schová nebo znovu ukáže díl. */
    dej(id: string, z: Partial<Record<Pole, number>> & { on?: boolean; barva?: string }) { najdi(id).forEach((k) => { for (const p of POLE) if (z[p] !== undefined) k.cil[p] = z[p]!; if (z.on !== undefined) k.on = z.on; if (z.barva) k.barvaC.set(z.barva); }); },
    /** Díl se sklopí, překreslí a zase zvedne. */
    kresli(id: string, f: Kresba) { najdi(id).forEach((k) => { k.nova = f; }); },
    konfety() { kp.forEach((f) => { f.z = Math.random() * 0.2; f.p.copy(hexPos).add(pom.set(0, 2, 0.6)); f.v.set((Math.random() - 0.5) * 12, 6 + Math.random() * 7, (Math.random() - 0.3) * 6); }); },
    u: () => U,
  };
}
