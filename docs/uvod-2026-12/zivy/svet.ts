/**
 * Svět z 240 kostek pro návrh úvodní stránky. Kostky se při posunu stránky přeskládávají mezi tvary (klíči)
 * a Hexík po nich chodí. Pohyb je pružina, takže na sebe tvary navazují i při rychlém posunu nebo změně volby.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { postavHexika, type HexikModel, type SlotyHexika } from "../../../src/lib/hexik3d/model";
import { klid, reakce, DELKA, jeReakce3D, type Reakce3D } from "../../../src/lib/hexik3d/animace";
import { animujOblicej, type Vyraz3D } from "../../../src/lib/hexik3d/oblicej";
import { hlidacPlynulosti, pomerPixelu, slabeZarizeni } from "../../../src/lib/hexik3d/kvalita";

export const N = 240;
type V3 = [number, number, number];
export interface Tvar {
  /** x, y, z, měřítko pro každou kostku */
  p: Float32Array;
  /** barvy r, g, b */
  c: Float32Array;
  yaw?: number; pitch?: number;
  /** přesah letu mezi tvary, 0 = jen přesun */
  let?: number;
  vlna?: number; toci?: number;
  hex?: { p: V3; s: number; ry?: number } | null;
  /** oříznutí záběru: pevný střed a rozměr místo celého tvaru */
  zaber?: { s: V3; w: number; h: number };
  /** střed otáčení (ostrov) a okraj, který se má kolem kostek vejít do záběru */
  stred?: V3; okraj?: number;
}
export interface Ostrov { p: V3; barvy: [string, string]; zem: string }
interface Klic extends Tvar { od: number; do: number; ram: { x: number; y: number; w: number; h: number }; _cam?: { s: V3; d: number } }

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hl = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const FOV = 28, TG = Math.tan((FOV * Math.PI) / 360);

export function vytvorSvet(canvas: HTMLCanvasElement, moz: { ostrovy?: Ostrov[]; oddal?: number } = {}) {
  const lehce = slabeZarizeni();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(pomerPixelu(lehce));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.035).texture; scene.environmentIntensity = 0.6; room.dispose(); pm.dispose();
  scene.add(new THREE.HemisphereLight("#FFFFFF", "#6A6FB0", 0.7));
  const slunce = new THREE.DirectionalLight("#FFF3E2", 2.1); slunce.castShadow = true;
  slunce.shadow.mapSize.setScalar(lehce ? 1024 : 2048); slunce.shadow.bias = -0.0006; slunce.shadow.normalBias = 0.04; slunce.shadow.radius = 5;
  scene.add(slunce, slunce.target);
  const protisvetlo = new THREE.DirectionalLight("#A898FF", 0.8); protisvetlo.position.set(-6, 4, -8); scene.add(protisvetlo);
  const zem = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.2, color: "#0D1B3E" }));
  zem.rotation.x = -Math.PI / 2; zem.position.y = -0.01; zem.receiveShadow = true; if (!moz.ostrovy) scene.add(zem);
  const mraky: THREE.Group[] = [];
  let ostrovy: THREE.Object3D[] = [];
  /** Ostrovy ze šestiúhelníků (jako Hexík) a kameny mezi nimi, ať je vidět cesta. */
  function postavOstrovy(seznam: Ostrov[]) {
    ostrovy.forEach((o) => { scene.remove(o); const m = o as THREE.InstancedMesh; m.geometry.dispose(); m.dispose(); });
    const R0 = 1.62, tv = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; tv[i ? "lineTo" : "moveTo"](Math.cos(a) * (R0 - 0.16), Math.sin(a) * (R0 - 0.16)); }
    const vrch = new THREE.ExtrudeGeometry(tv, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 2 }); vrch.rotateX(-Math.PI / 2); vrch.translate(0, -0.84, 0);
    const telo = new THREE.CylinderGeometry(R0 * 0.97, R0 * 0.72, 1, 6); telo.rotateY(Math.PI / 6); telo.translate(0, -0.5, 0);
    const d: { x: number; y: number; z: number; h: number; b: string; t: string; s: number }[] = [], nah = (n: number) => { const q = Math.sin(n * 127.1) * 43758.5; return q - Math.floor(q); };
    seznam.forEach((o, n) => {
      const K = 5; for (let q = -K; q <= K; q++) for (let r = Math.max(-K, -q - K); r <= Math.min(K, -q + K); r++) {
        const kr = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), h = nah(q * 31 + r * 17 + n * 97); if (kr === K && h < 0.38) continue;
        d.push({ x: o.p[0] + R0 * 1.5 * q, y: o.p[1] - (kr >= K ? 0.35 + h * 0.5 : 0), z: o.p[2] + R0 * Math.sqrt(3) * (r + q / 2), h: 1.4 + (K - kr) * 1.5 + h * 2.6, b: o.barvy[h > 0.62 ? 1 : 0], t: o.zem, s: 1 });
      }
      const b = seznam[n + 1]; if (b) { const L = Math.hypot(b.p[0] - o.p[0], b.p[2] - o.p[2]), kus = 5; for (let i = 0; i < kus; i++) { const t = (13.6 + ((L - 27.2) * (i + 0.5)) / kus) / L; d.push({ x: mix(o.p[0], b.p[0], t), y: mix(o.p[1], b.p[1], t) - 0.4, z: mix(o.p[2], b.p[2], t), h: 0.9, b: "#FFFFFF", t: "#D9DDF2", s: 0.5 }); } }
    });
    const A = new THREE.InstancedMesh(vrch, new THREE.MeshStandardMaterial({ roughness: 0.75 }), d.length), B = new THREE.InstancedMesh(telo, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), d.length), m = new THREE.Matrix4(), c = new THREE.Color();
    d.forEach((o, i) => { A.setMatrixAt(i, m.makeScale(o.s, o.s, o.s).setPosition(o.x, o.y, o.z)); A.setColorAt(i, c.set(o.b)); B.setMatrixAt(i, m.makeScale(o.s, o.h, o.s).setPosition(o.x, o.y - 0.75 * o.s, o.z)); B.setColorAt(i, c.set(o.t)); });
    A.receiveShadow = true; A.frustumCulled = B.frustumCulled = false; scene.add(A, B); ostrovy = [A, B];
    const st = seznam.reduce((a, o) => [a[0] + o.p[0] / seznam.length, a[1] + o.p[2] / seznam.length], [0, 0]);
    if (!mraky.length) { const g = new THREE.SphereGeometry(1, 20, 14), mt = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 1, emissive: "#FFFFFF", emissiveIntensity: 0.25 }); for (let i = 0; i < 11; i++) { const M = new THREE.Group(); for (let j = 0; j < 5; j++) { const k = new THREE.Mesh(g, mt), v = 1.5 + nah(i * 9 + j) * 1.5; k.scale.set(v * 1.25, v * 0.8, v); k.position.set((j - 2) * 1.9, nah(i + j * 5) * 0.9 - Math.abs(j - 2) * 0.35, nah(i * 3 + j) * 1.3); M.add(k); } scene.add(M); mraky.push(M); } }
    mraky.forEach((M, i) => { const a = i * 2.4, r = 30 + (i % 4) * 11; M.position.set(st[0] + Math.cos(a) * r * 1.25, -9 - (i % 3) * 3, st[1] + Math.sin(a) * r); M.userData.x = M.position.x; });
  }
  if (moz.ostrovy) postavOstrovy(moz.ostrovy);

  const kostky = new THREE.InstancedMesh(new RoundedBoxGeometry(0.93, 0.93, 0.93, 3, 0.13), new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.02 }), N);
  kostky.castShadow = kostky.receiveShadow = true; kostky.frustumCulled = false; kostky.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  kostky.setColorAt(0, new THREE.Color("#fff")); scene.add(kostky);

  const KONF = 70, konfGeo = new THREE.PlaneGeometry(0.34, 0.55), konf = new THREE.InstancedMesh(konfGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), KONF);
  konf.frustumCulled = false; const kp = Array.from({ length: KONF }, () => ({ z: 9, p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 9 }));
  ["#F5A623", "#5B55D6", "#3DF5FF", "#F27BA5", "#5FD0AA", "#FFFFFF"].forEach((b, j, a) => { for (let i = j; i < KONF; i += a.length) konf.setColorAt(i, new THREE.Color(b)); });
  scene.add(konf);

  // stav kostek
  const P = new Float32Array(N * 3), V = new Float32Array(N * 3), S = new Float32Array(N), C = new Float32Array(N * 3), R = new Float32Array(N);
  const na = Float32Array.from({ length: N }, () => Math.random()), nb = Float32Array.from({ length: N }, () => Math.random() * 2 - 1);
  for (let i = 0; i < N; i++) { P[i * 3] = nb[i] * 16; P[i * 3 + 1] = 26 + na[i] * 40; P[i * 3 + 2] = (na[(i * 7) % N] * 2 - 1) * 9; S[i] = 1; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 1; }

  // Hexík
  const hexG = new THREE.Group(); scene.add(hexG);
  let model: HexikModel | null = null;
  const oblec = (podoba: string, etapa: number, sloty: SlotyHexika = {}) => {
    if (model) { hexG.remove(model.root); model.dispose(); }
    model = postavHexika(podoba, etapa, { value: 400 }, sloty);
    model.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    hexG.add(model.root);
  };
  let akce: { id: Reakce3D; start: number } | null = null, vyraz: Vyraz3D = "neutral", vyrazDo = 0, mrk = 2, mrkOd = -1, otoc = 0, minX = 0, minY = 0, minVy = 0;
  const hexPos = new THREE.Vector3(0, 30, 0);
  const reaguj = (id: string, v: Vyraz3D = "radost") => { if (!jeReakce3D(id)) return; akce = { id, start: cas }; vyraz = v; vyrazDo = cas + 2.2; };

  let klice: Klic[] = [], cas = 0, W = 1, H = 1;
  let vynuceny: Klic | null = null, vyn = 0, vynCil = 0, vybuch = 0;
  const mys = { x: 0, y: 0, sx: 0, sy: 0, akt: 0 };
  const vlny: { p: THREE.Vector3; t: number; sila: number }[] = [];
  const paprsek = new THREE.Ray(), ndc = new THREE.Vector3(), pom = new THREE.Vector3(), bod = new THREE.Vector3();

  /** Vzdálenost kamery, aby se tvar vešel do volného místa vedle textu. */
  function zmer(k: Klic) {
    const yaw = k.yaw ?? 0, pitch = k.pitch ?? 0.4, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const fw = Math.max(0.2, k.ram.w) * 0.95, fh = Math.max(0.15, k.ram.h) * 0.95, as = W / H;
    if (k.zaber) { k._cam = { s: k.zaber.s, d: Math.max(k.zaber.h / 2 / (TG * fh), k.zaber.w / 2 / (TG * as * fw)) }; return; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    const b = (x: number, y: number, z: number, r: number) => {
      const X = x * cy - z * sy, Z0 = x * sy + z * cy, Y = y * cp - Z0 * sp, Z = y * sp + Z0 * cp;
      x0 = Math.min(x0, X - r); x1 = Math.max(x1, X + r); y0 = Math.min(y0, Y - r); y1 = Math.max(y1, Y + r); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z);
    };
    for (let i = 0; i < N; i++) if (k.p[i * 4 + 3] > 0.3) b(k.p[i * 4], k.p[i * 4 + 1], k.p[i * 4 + 2], k.okraj ?? 0.7 * k.p[i * 4 + 3]);
    if (k.hex) { b(k.hex.p[0], k.hex.p[1] + k.hex.s * 0.4, k.hex.p[2], k.hex.s * 1.1); b(k.hex.p[0], k.hex.p[1] + k.hex.s * 2.3, k.hex.p[2], k.hex.s * 0.7); }
    const X = (x0 + x1) / 2, Y = (y0 + y1) / 2, Z = (z0 + z1) / 2;
    // zpět do světa
    const Zr = -Y * sp + Z * cp, y = Y * cp + Z * sp, x = X * cy + Zr * sy, z = -X * sy + Zr * cy;
    k._cam = { s: [x, y, z], d: Math.max((y1 - y0) / 2 / (TG * fh), (x1 - x0) / 2 / (TG * as * fw)) + (z1 - z0) / 2 };
  }

  let posunU = 0;
  function najdi(y: number): [Klic, Klic, number] {
    let j = 0; while (j < klice.length - 1 && y > klice[j].do) j++;
    if (j > 0 && y < klice[j].od) { const a = klice[j - 1], b = klice[j]; const t = cl((y - a.do) / Math.max(1, b.od - a.do)); posunU = j - 1 + t; return [a, b, t]; }
    posunU = j; return [klice[j], klice[j], 0];
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), barva = new THREE.Color();
  const mlha = moz.ostrovy ? new THREE.Fog("#ffffff", 1, 2) : null; let mlhaK = 0; scene.fog = mlha;
  const cam = { s: new THREE.Vector3(), d: 60, yaw: 0, pitch: 0.4, x: 0.5, y: 0.5, prvni: true };
  const pohyb = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let popisky: { el: HTMLElement; k: number; p: V3; kdy?: () => boolean }[] = [];

  function krok(dt: number, y: number) {
    cas += dt;
    const [A, B, t0] = najdi(y);
    vyn = mix(vyn, vynCil, 1 - Math.exp(-dt * 5)); if (vyn < 0.002 && !vynCil) vynuceny = null;
    vybuch = Math.max(0, vybuch - dt * 0.9);
    const O = vynuceny, te = hl(t0), let_ = A === B ? 0 : (B.let ?? 1);
    const vlna = mix(A.vlna ?? 0, B.vlna ?? 0, te), toci = mix(A.toci ?? 0, B.toci ?? 0, te);
    // kamera
    const c1 = A._cam!, c2 = B._cam!, w = O ? hl(vyn) : 0, c3 = O?._cam;
    const m = (a: number, b: number, o: number | undefined) => { const v = mix(a, b, te); return o === undefined ? v : mix(v, o, w); };
    const kk = cam.prvni ? 1 : 1 - Math.exp(-dt * 9); cam.prvni = false;
    cam.s.x += (m(c1.s[0], c2.s[0], c3?.s[0]) - cam.s.x) * kk; cam.s.y += (m(c1.s[1], c2.s[1], c3?.s[1]) - cam.s.y) * kk; cam.s.z += (m(c1.s[2], c2.s[2], c3?.s[2]) - cam.s.z) * kk;
    cam.d += (m(c1.d, c2.d, c3?.d) * (1 + (moz.oddal ?? 0.1) * Math.sin(t0 * Math.PI) * let_) - cam.d) * kk;
    cam.yaw += (m(A.yaw ?? 0, B.yaw ?? 0, O?.yaw ?? (O ? 0 : undefined)) - cam.yaw) * kk; cam.pitch += (m(A.pitch ?? 0.4, B.pitch ?? 0.4, O ? O.pitch ?? 0.4 : undefined) - cam.pitch) * kk;
    cam.x += (m(A.ram.x + A.ram.w / 2, B.ram.x + B.ram.w / 2, O ? O.ram.x + O.ram.w / 2 : undefined) - cam.x) * kk; cam.y += (m(A.ram.y + A.ram.h / 2, B.ram.y + B.ram.h / 2, O ? O.ram.y + O.ram.h / 2 : undefined) - cam.y) * kk;
    mys.sx += (mys.x - mys.sx) * Math.min(1, dt * 4); mys.sy += (mys.y - mys.sy) * Math.min(1, dt * 4); mys.akt = Math.max(0, mys.akt - dt * 0.7);
    const yaw = cam.yaw + mys.sx * 0.2 + (pohyb ? Math.sin(cas * 0.35) * 0.05 : 0), pitch = cl(cam.pitch - mys.sy * 0.09, 0.03, 1.3);
    camera.position.set(cam.s.x + Math.sin(yaw) * Math.cos(pitch) * cam.d, cam.s.y + Math.sin(pitch) * cam.d, cam.s.z + Math.cos(yaw) * Math.cos(pitch) * cam.d);
    if (mlha) { mlha.near = cam.d + 9 + (1 - mlhaK) * 500; mlha.far = mlha.near + 42; }
    camera.lookAt(cam.s); camera.far = cam.d + 260; camera.near = Math.max(0.5, cam.d - 130);
    camera.setViewOffset(W, H, (0.5 - cam.x) * W, (0.5 - cam.y) * H, W, H); camera.updateMatrixWorld();
    { const q = moz.ostrovy ? 2.4 : 1; slunce.position.set(cam.s.x + 13 * q, cam.s.y + 26 * q, cam.s.z + 15 * q); }
    mraky.forEach((M, i) => { M.position.x = M.userData.x + Math.sin(cas * 0.07 + i) * 5; }); slunce.target.position.copy(cam.s);
    const sh = slunce.shadow.camera, r = Math.min(moz.ostrovy ? 64 : 24, Math.max(10, cam.d * 0.42)); if (Math.abs(sh.right - r) > 1) { sh.left = sh.bottom = -r; sh.right = sh.top = r; sh.near = 1; sh.far = moz.ostrovy ? 190 : 80; sh.updateProjectionMatrix(); }

    ndc.set(mys.x, mys.y, 0.5).unproject(camera); paprsek.origin.copy(camera.position); paprsek.direction.copy(ndc).sub(camera.position).normalize();
    for (let i = vlny.length - 1; i >= 0; i--) { vlny[i].t += dt; if (vlny[i].t > 1.6) vlny.splice(i, 1); }

    const ts = cas * toci, ct = Math.cos(ts), st = Math.sin(ts);
    for (let i = 0; i < N; i++) {
      const a = i * 4, b = i * 3;
      const t = hl(cl(t0 * 1.55 - na[i] * 0.55)), ob = Math.sin(t * Math.PI) * let_;
      let x = mix(A.p[a], B.p[a], t) + ob * nb[i] * 3.2, yy = mix(A.p[a + 1], B.p[a + 1], t) + ob * (2 + na[(i * 3) % N] * 5), z = mix(A.p[a + 2], B.p[a + 2], t) + ob * nb[(i * 5) % N] * 3.2, s = mix(A.p[a + 3], B.p[a + 3], t);
      if (toci) { const [ox, , oz] = B.stred ?? [0, 0, 0], X = (x - ox) * ct - (z - oz) * st; z = (x - ox) * st + (z - oz) * ct + oz; x = X + ox; }
      if (O) { const q1 = hl(cl(vyn * 1.5 - na[i] * 0.5)); let ox = O.p[a], oz = O.p[a + 2]; if (O.toci) { const u = cas * O.toci, [cx, , cz] = O.stred ?? [0, 0, 0], dx = ox - cx, dz = oz - cz; ox = dx * Math.cos(u) - dz * Math.sin(u) + cx; oz = dx * Math.sin(u) + dz * Math.cos(u) + cz; } x = mix(x, ox, q1); yy = mix(yy, O.p[a + 1], q1); z = mix(z, oz, q1); s = mix(s, O.p[a + 3], q1); }
      if (vlna && pohyb) yy += vlna * (Math.sin(x * 0.55 + cas * 1.7) * 0.5 + Math.sin(z * 0.7 - cas * 1.25) * 0.5);
      // pružina, u každé kostky trochu jinak tuhá
      const k = 70 + na[i] * 70, d = 11 + na[i] * 4; let ax = (x - P[b]) * k - V[b] * d, ay = (yy - P[b + 1]) * k - V[b + 1] * d, az = (z - P[b + 2]) * k - V[b + 2] * d;
      bod.set(P[b], P[b + 1], P[b + 2]);
      if (mys.akt > 0 && pohyb) { paprsek.closestPointToPoint(bod, pom); const dd = pom.distanceTo(bod), D = cam.d * 0.055; if (dd < D) { const f = (1 - dd / D) * 170 * mys.akt; pom.subVectors(bod, pom).normalize(); ax += pom.x * f * 0.45; ay += Math.abs(pom.y) * f * 0.3 + f * 0.75; az += pom.z * f * 0.45; } }
      for (const v of vlny) { const dd = v.p.distanceTo(bod), front = v.t * 17, u = Math.exp(-((dd - front) ** 2) / 5) * v.sila * (1 - v.t / 1.6); ay += u * 260; }
      if (vybuch > 0.55) { pom.subVectors(camera.position, bod).normalize(); ax += pom.x * 230 + nb[i] * 200; ay += pom.y * 230 + nb[(i * 3) % N] * 200; az += pom.z * 230; }
      V[b] += ax * dt; V[b + 1] += ay * dt; V[b + 2] += az * dt; P[b] += V[b] * dt; P[b + 1] += V[b + 1] * dt; P[b + 2] += V[b + 2] * dt;
      S[i] += (s - S[i]) * Math.min(1, dt * 9);
      const tb = 1 - Math.exp(-dt * 8); for (let h = 0; h < 3; h++) { let cc = mix(A.c[b + h], B.c[b + h], t); if (O) cc = mix(cc, O.c[b + h], w); C[b + h] += (cc - C[b + h]) * tb; }
      R[i] = ob * nb[i] * 2.4;
      e.set(cl(V[b + 2] * 0.03, -0.9, 0.9) + R[i], R[i] * 0.7 + (toci ? -ts + Math.atan2(A.p[a], A.p[a + 2]) * 0 : 0), cl(-V[b] * 0.03, -0.9, 0.9) + R[i] * 0.4);
      kostky.setMatrixAt(i, m4.compose(ps.set(P[b], P[b + 1], P[b + 2]), q.setFromEuler(e), sc.setScalar(Math.max(0.001, S[i]))));
      kostky.setColorAt(i, barva.setRGB(C[b], C[b + 1], C[b + 2]));
    }
    kostky.instanceMatrix.needsUpdate = true; kostky.instanceColor!.needsUpdate = true;

    // Hexík: mezi tvary doskáče
    if (model) {
      const h1 = A.hex, h2 = B.hex; let hx = 0, hy = 0, hz = 0, hs = 0, ry = 0;
      if (h1 && h2) { const v = Math.hypot(h2.p[0] - h1.p[0], h2.p[2] - h1.p[2]), sk = Math.max(1, Math.round(v / 3.2)); hx = mix(h1.p[0], h2.p[0], te); hz = mix(h1.p[2], h2.p[2], te); hy = mix(h1.p[1], h2.p[1], te) + (moz.ostrovy && v > 14 ? Math.sin(te * Math.PI) * 9 : Math.abs(Math.sin(te * Math.PI * sk)) * (v > 0.5 ? 1.7 : 0)); hs = mix(h1.s, h2.s, te); ry = mix(h1.ry ?? 0, h2.ry ?? 0, te); }
      else { const h = h1 ?? h2; if (h) { const v = h1 ? 1 - te : te; [hx, hy, hz] = h.p; hs = h.s * v; hy += (1 - v) * 9; ry = h.ry ?? 0; } }
      if (O?.hex) { hx = mix(hx, O.hex.p[0], w); hy = mix(hy, O.hex.p[1], w) + Math.sin(w * Math.PI) * 5; hz = mix(hz, O.hex.p[2], w); hs = mix(hs, O.hex.s, w); ry = mix(ry, O.hex.ry ?? 0, w); }
      const kh = 1 - Math.exp(-dt * 13); hexPos.x += (hx - hexPos.x) * kh; hexPos.y += (hy - hexPos.y) * (1 - Math.exp(-dt * 16)); hexPos.z += (hz - hexPos.z) * kh;
      hexG.visible = hs > 0.02; hexG.scale.setScalar(Math.max(0.001, hs)); hexG.position.set(hexPos.x, hexPos.y + hs * 1.42, hexPos.z);
      const vx = (hexPos.x - minX) / Math.max(dt, 0.001); minX = hexPos.x; otoc += (cl(vx * 0.12, -1.1, 1.1) - otoc) * Math.min(1, dt * 6);
      let Z = klid(cas, pohyb);
      if (akce) { const p = Math.min(1, (cas - akce.start) / DELKA[akce.id]); Z = reakce(akce.id, p, cas, Z, true); if (p >= 1) akce = null; }
      if (cas > vyrazDo) vyraz = "neutral";
      if (cas > mrk) { mrkOd = cas; mrk = cas + 2.4 + Math.random() * 2.4; } const bl = mrkOd > 0 && cas - mrkOd < 0.16 ? 1 - 0.9 * Math.sin(((cas - mrkOd) / 0.16) * Math.PI) : 1;
      const M = model, ob = animujOblicej(M.oblicej, { vyraz, lookX: Z.lx + mys.sx * 0.7, lookY: Z.ly + mys.sy * 0.6, mrk: bl, tVyraz: cas }, dt);
      M.root.position.y = Z.y; M.root.scale.setScalar(Z.s); M.root.rotation.set(Z.rX - mys.sy * 0.08, yaw * 0.85 + ry + otoc + Z.rY + mys.sx * 0.25, 0);
      const sx = 1 / Math.sqrt(Z.sy); M.hips.scale.set(sx, Z.sy, sx); M.body.rotation.z = Z.rZ + ob.naklon;
      const od = M.rucePlne ? 0.32 : 0.08, let2 = cl(Math.abs(vx) * 0.12, 0, 1.4); M.armL.rotation.z = -(Z.aL + od + let2); M.armR.rotation.z = Z.aR + od + let2;
      const vy = (Z.y + hexPos.y / Math.max(hs, 0.3) - minY) / Math.max(dt, 0.001); minY = Z.y + hexPos.y / Math.max(hs, 0.3); M.aktualizuj({ ay: cl((vy - minVy) / Math.max(dt, 0.001), -40, 40), wx: 0, wy: cl(vx, -8, 8), wz: 0, cas, dt }); minVy = vy;
    }
    for (let i = 0; i < KONF; i++) { const f = kp[i]; if (f.z > 2.4) { sc.setScalar(0); } else { f.z += dt; f.v.y -= 15 * dt; f.v.multiplyScalar(1 - dt * 0.8); f.p.addScaledVector(f.v, dt); f.r += dt * 7; sc.setScalar(cl((2.4 - f.z) * 2)); } konf.setMatrixAt(i, m4.compose(f.p, q.setFromEuler(e.set(f.r, f.r * 1.3, 0)), sc)); }
    konf.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    // popisky přilepené k tvarům
    for (const l of popisky) { const v = (O && vyn > 0.3) || (l.kdy && !l.kdy()) ? 0 : cl(1 - Math.abs(posunU - l.k) * 4.5); l.el.style.visibility = v > 0.05 ? "visible" : "hidden"; l.el.style.opacity = v.toFixed(2); if (v > 0) { pom.set(...l.p).project(camera); l.el.style.transform = `translate(${((pom.x + 1) / 2 * W).toFixed(1)}px,${((1 - pom.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%) scale(${(0.6 + 0.4 * v).toFixed(2)})`; } }
  }

  const naPohyb = (x: number, y: number) => { mys.x = (x / W) * 2 - 1; mys.y = 1 - (y / H) * 2; mys.akt = 1; };
  addEventListener("pointermove", (ev) => naPohyb(ev.clientX, ev.clientY), { passive: true });
  addEventListener("touchmove", (ev) => naPohyb(ev.touches[0].clientX, ev.touches[0].clientY), { passive: true });
  const vlnaZ = (sila = 1, p?: V3) => vlny.push({ p: p ? new THREE.Vector3(...p) : cam.s.clone(), t: 0, sila });
  addEventListener("click", (ev) => {
    naPohyb(ev.clientX, ev.clientY); ndc.set(mys.x, mys.y, 0.5).unproject(camera).sub(camera.position).normalize();
    let naj = 1e9; const c = new THREE.Vector3(); paprsek.origin.copy(camera.position); paprsek.direction.copy(ndc);
    for (let i = 0; i < N; i++) { bod.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const d = paprsek.distanceSqToPoint(bod); if (d < naj) { naj = d; c.copy(bod); } }
    if (naj < 4) vlny.push({ p: c, t: 0, sila: 0.8 });
  });

  function velikost() { W = innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); klice.forEach(zmer); if (vynuceny) zmer(vynuceny); }
  let min = 0; const hlidac = hlidacPlynulosti(renderer, velikost, 34);
  const statistika = { snimku: 0 };
  function smycka(t: number) {
    requestAnimationFrame(smycka); if (document.hidden || !klice.length) { min = t; return; }
    const dt = Math.min(0.1, (t - min) / 1000 || 0.016); min = t; hlidac(t); statistika.snimku++;
    // pružiny počítat po malých krocích, ať se při zaseknutí nerozletí
    const n = Math.ceil(dt / 0.022); for (let i = 0; i < n - 1; i++) tichyKrok(dt / n); krok(dt / n, scrollY);
  }
  function tichyKrok(dt: number) { const r = renderer.render; renderer.render = () => {}; krok(dt, scrollY); renderer.render = r; }
  velikost(); requestAnimationFrame(smycka);

  return {
    nastav(k: Klic[]) { klice = k; k.forEach(zmer); },
    /** Změna jednoho tvaru (odpověď, téma, cena): kostky se přeskládají pružinou. */
    zmen(j: number, tvar: Tvar) { Object.assign(klice[j], { hex: null, yaw: 0, zaber: undefined }, tvar); zmer(klice[j]); },
    vynut(k: Klic | null) { if (k) { vynuceny = k; zmer(k); vynCil = 1; vybuch = pohyb ? 1 : 0; } else vynCil = 0; },
    popisky(p: typeof popisky) { popisky = p; },
    ostrovy: postavOstrovy,
    /** Ostrovy v pozadí se ztratí v barvě nebe, ať neruší (0 = mapa bez mlhy, 1 = zastávka). */
    mlha(b: string, k: number) { mlha?.color.set(b); mlhaK = k; },
    oblec, reaguj, vlna: vlnaZ, velikost, statistika,
    konfety() { kp.forEach((f) => { f.z = Math.random() * 0.2; f.p.copy(hexPos).add(pom.set(0, 3, 1)); f.v.set((Math.random() - 0.5) * 17, 7 + Math.random() * 10, (Math.random() - 0.3) * 9); }); },
    u: () => posunU,
  };
}

// ── tvary ──
const rgb = new THREE.Color();
export function tvar(f: (i: number) => [number, number, number, string, number?], o: Omit<Tvar, "p" | "c"> = {}): Tvar {
  const p = new Float32Array(N * 4), c = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const [x, y, z, b, s = 1] = f(i); p.set([x, y, z, s], i * 4); rgb.set(b); c.set([rgb.r, rgb.g, rgb.b], i * 3); }
  return { p, c, ...o };
}
/** Posune hotový tvar na ostrov (a zmenší ho, aby se tam vešel). */
export function na(t: Tvar, o: V3, k = 1): Tvar {
  const p = t.p.slice(); for (let i = 0; i < N; i++) { p[i * 4] = p[i * 4] * k + o[0]; p[i * 4 + 1] = p[i * 4 + 1] * k + o[1]; p[i * 4 + 2] = p[i * 4 + 2] * k + o[2]; p[i * 4 + 3] *= k; }
  return { ...t, p, stred: o, hex: t.hex && { ...t.hex, p: [t.hex.p[0] * k + o[0], t.hex.p[1] * k + o[1], t.hex.p[2] * k + o[2]], s: t.hex.s * k } };
}
export function sirka(t: Tvar) { let a = 1e9, b = -1e9; for (let i = 0; i < N; i++) if (t.p[i * 4 + 3] > 0.3) { a = Math.min(a, t.p[i * 4]); b = Math.max(b, t.p[i * 4]); } return b - a + 1; }
/** Nápis nebo značka z kostek: hledá takovou velikost mřížky, aby se vešlo právě 240 kostek. */
export function znak(kresli: string | ((x: CanvasRenderingContext2D, W: number, H: number) => void), barvy: (x: number, y: number, i: number) => string, o: Omit<Tvar, "p" | "c"> & { nahore?: [number, number]; pocet?: number } = {}): Tvar {
  const Nz = o.pocet ?? N, W = 900, H = 420, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d", { willReadFrequently: true })!; x.fillStyle = x.strokeStyle = "#000"; x.lineCap = x.lineJoin = "round";
  if (typeof kresli === "string") { x.font = `900 330px "DM Sans",system-ui,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; const w = x.measureText(kresli).width; if (w > 860) x.font = `900 ${(330 * 860) / w}px "DM Sans",system-ui,sans-serif`; x.fillText(kresli, W / 2, H / 2); } else kresli(x, W, H);
  const d = x.getImageData(0, 0, W, H).data; let nej: [number, number][] = [], kr = 60;
  for (let g = 60; g > 6; g -= 0.5) {
    let best: [number, number][] = [];
    for (const [fx, fy] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) { const b: [number, number][] = []; for (let r = 0; (r + 1) * g < H; r++) for (let s = 0; (s + 1) * g < W; s++) { let n = 0; for (let a = 1; a < 4; a++) for (let q = 1; q < 4; q++) n += d[(Math.floor((r + fy + a / 4) * g) * W + Math.floor((s + fx + q / 4) * g)) * 4 + 3] > 120 ? 1 : 0; if (n >= 5) b.push([s, r]); } if (b.length <= Nz && b.length > best.length) best = b; }
    if (!best.length && nej.length) break; if (best.length > nej.length) { nej = best; kr = g; }
  }
  void kr; const xs = nej.map((b) => b[0]), ys = nej.map((b) => b[1]), x0 = (Math.min(...xs) + Math.max(...xs)) / 2, y1 = Math.max(...ys);
  nej.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (o.nahore) { // Hexík stojí na nejvyšších kostkách, co nejblíž zvolenému místu (podíl šířky, velikost)
    const [kde, vel] = o.nahore, sir = Math.max(...xs) - Math.min(...xs) + 1, y0 = Math.min(...ys), cil = x0 + (kde - 0.5) * sir, nahore = xs.filter((_, i) => ys[i] === y0).sort((a, b) => Math.abs(a - cil) - Math.abs(b - cil));
    let a = nahore[0], b = a; while (xs.some((v, i) => v === a - 1 && ys[i] === y0)) a--; while (xs.some((v, i) => v === b + 1 && ys[i] === y0)) b++;
    o = { ...o, hex: { p: [(a + b) / 2 - x0, y1 - y0 + 1, 0.2], s: sir * vel } };
  }
  return tvar((i) => { const b = nej[i % nej.length], v = Math.floor(i / nej.length); return [b[0] - x0, y1 - b[1] + 0.5, -v, barvy(b[0] - x0, y1 - b[1], i)]; }, { pitch: 0.14, ...o });
}
