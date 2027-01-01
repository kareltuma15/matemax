import { createServer, type IncomingMessage, type Server } from "node:http";
import { randomUUID } from "node:crypto";

/**
 * Falešná databáze a úložiště v paměti (stejná HTTP rozhraní jako Supabase, jen to, co online test používá).
 * Testy pojistek a zátěžová zkouška díky ní nesahají na ostrá data.
 */
export type Radek = Record<string, unknown>;
export interface FalesnaDb { url: string; tabulky: Record<string, Radek[]>; soubory: Map<string, number>; dotazu: () => number; zavri: () => Promise<void> }

const NEFILTR = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
const text = (v: unknown) => (v === null || v === undefined ? null : typeof v === "object" ? JSON.stringify(v) : String(v));
/** Časy se porovnávají jako časy, zbytek jako text. */
const porovnej = (a: string, b: string) => { const x = Date.parse(a), y = Date.parse(b); return /^\d{4}-\d\d-\d\dT/.test(a) && !Number.isNaN(x) && !Number.isNaN(y) ? x - y : a < b ? -1 : a > b ? 1 : 0; };

function vyhovuje(r: Radek, sloupec: string, podminka: string): boolean {
  if (podminka.startsWith("not.")) return !vyhovuje(r, sloupec, podminka.slice(4));
  const i = podminka.indexOf("."), op = podminka.slice(0, i), h = podminka.slice(i + 1), v = text(r[sloupec]);
  if (op === "is") return h === "null" ? v === null : v === h;
  if (v === null) return false;
  if (op === "eq") return v === h;
  if (op === "neq") return v !== h;
  if (op === "in") return h.slice(1, -1).split(",").map((x) => x.replace(/^"|"$/g, "")).includes(v);
  const p = porovnej(v, h);
  if (op === "gte") return p >= 0;
  if (op === "lte") return p <= 0;
  if (op === "gt") return p > 0;
  if (op === "lt") return p < 0;
  throw new Error(`falešná databáze nezná podmínku ${op}`);
}

const telo = async (q: IncomingMessage) => { const k: Buffer[] = []; for await (const c of q) k.push(c as Buffer); return Buffer.concat(k); };

export async function spustFalesnouDb(vychozi: { noveOdevzdani?: () => Radek; zpozdeniMs?: number } = {}): Promise<FalesnaDb> {
  const tabulky: Record<string, Radek[]> = {}, soubory = new Map<string, number>();
  let dotazu = 0;
  const server: Server = createServer(async (q, o) => {
    dotazu++;
    const u = new URL(q.url ?? "/", "http://x"), cesta = decodeURIComponent(u.pathname), m = q.method ?? "GET";
    const posli = (stav: number, data: unknown) => { o.writeHead(stav, { "Content-Type": "application/json" }); o.end(data === undefined ? "" : JSON.stringify(data)); };
    try {
      const b = await telo(q);
      if (vychozi.zpozdeniMs) await new Promise((r) => setTimeout(r, vychozi.zpozdeniMs));
      if (cesta === "/auth/v1/user") {
        const id = (q.headers.authorization ?? "").replace("Bearer ", "");
        return posli(200, { id, aud: "authenticated", role: "authenticated", email: `${id}@example.com`, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
      }
      if (cesta.startsWith("/storage/v1/object/upload/sign/")) {
        const kam = cesta.slice("/storage/v1/object/upload/sign/".length);
        if (m === "POST") return posli(200, { url: `/object/upload/sign/${kam}?token=zkouska` });
        soubory.set(kam, b.length);
        return posli(200, { Key: kam });
      }
      if (cesta.startsWith("/storage/v1/object/list/")) {
        const slozka = `${cesta.slice("/storage/v1/object/list/".length)}/${JSON.parse(b.toString()).prefix}/`;
        return posli(200, [...soubory].filter(([k]) => k.startsWith(slozka)).map(([k, size]) => ({ name: k.slice(slozka.length), id: k, metadata: { size } })));
      }
      if (cesta.startsWith("/storage/v1/object/sign/")) return posli(200, { signedURL: `/object/sign/${cesta.slice(24)}?token=zkouska` });
      if (cesta.startsWith("/storage/v1/object/")) { o.writeHead(200, { "Content-Type": "application/pdf" }); return o.end("/Type /Page \n/Type /Page \n"); }
      if (!cesta.startsWith("/rest/v1/")) return posli(404, { message: `neznámá cesta ${cesta}` });

      const jmeno = cesta.slice(9), t = (tabulky[jmeno] ??= []);
      const filtry = [...u.searchParams].filter(([k]) => !NEFILTR.has(k));
      if (filtry.some(([k]) => k === "or")) throw new Error("falešná databáze neumí „nebo“");
      const vybrane = () => t.filter((r) => filtry.every(([k, v]) => vyhovuje(r, k, v)));
      const vrat = String(q.headers.prefer ?? "").includes("return=representation");
      if (m === "POST") {
        const nove = ([] as Radek[]).concat(JSON.parse(b.toString()));
        const klic = u.searchParams.get("on_conflict") ?? (String(q.headers.prefer ?? "").includes("merge-duplicates") ? "klic" : null);
        const vlozene = nove.map((n) => {
          const uz = klic ? t.find((r) => r[klic] === n[klic]) : undefined;
          if (uz) return Object.assign(uz, n);
          const r = { id: randomUUID(), ...(jmeno === "online_test_submissions" ? vychozi.noveOdevzdani?.() : {}), ...n };
          t.push(r);
          return r;
        });
        return posli(201, vrat ? vlozene : undefined);
      }
      if (m === "PATCH") { const zmeny = JSON.parse(b.toString()); const v = vybrane(); v.forEach((r) => Object.assign(r, zmeny)); return posli(vrat ? 200 : 204, vrat ? v : undefined); }
      const v = vybrane().slice(0, Number(u.searchParams.get("limit") ?? 1000));
      o.setHeader("Content-Range", `0-${Math.max(0, v.length - 1)}/${v.length}`);
      if (String(q.headers.accept).includes("pgrst.object")) return v.length === 1 ? posli(200, v[0]) : posli(406, { code: "PGRST116", message: "není právě jeden řádek", details: `The result contains ${v.length} rows` });
      return posli(200, m === "HEAD" ? undefined : v);
    } catch (e) { return posli(500, { message: e instanceof Error ? e.message : "chyba" }); }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const a = server.address();
  return { url: `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}`, tabulky, soubory, dotazu: () => dotazu, zavri: () => new Promise((r) => { server.closeAllConnections(); server.close(() => r()); }) };
}
