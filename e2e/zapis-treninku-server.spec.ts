import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { zapisSadu } from "../src/lib/trenink-zapis-server";
import { createServer } from "http";
import type { AddressInfo } from "net";

/** Zápis sady proti falešné databázi (žádná skutečná data): opakované i souběžné odeslání se započítá jednou. */
test("opakované a souběžné odeslání jedné sady = jeden řádek a správný součet", async () => {
  type R = { id: number; kdy: string; sekund: number; temata: { n: number; ok: number }[] };
  let pv: R[] = [], id = 0; const se: { total: number; correct: number }[] = [];
  const srv = createServer((req, res) => {
    let t = ""; req.on("data", (c) => (t += c)); req.on("end", () => setTimeout(() => {
      const u = new URL(req.url!, "http://x"), json = (b: unknown, s = 200) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(b)); };
      const q = (k: string) => u.searchParams.get(k)?.replace(/^eq\./, ""), jeden = (req.headers.accept ?? "").includes("vnd.pgrst.object");
      if (u.pathname.endsWith("/sessions")) { se.push(JSON.parse(t)); return json([], 201); }
      if (req.method === "POST") { const r = { ...JSON.parse(t), id: ++id }; pv.push(r); return json(jeden ? { id: r.id } : [{ id: r.id }], 201); }
      if (req.method === "DELETE") { pv = pv.filter((r) => String(r.id) !== q("id")); return json([]); }
      if (req.method === "PATCH") { const r = pv.find((x) => String(x.id) === q("id") && String(x.sekund) === q("sekund")); if (r) Object.assign(r, JSON.parse(t)); return json(r ? [{ id: r.id }] : []); }
      const r = pv.filter((x) => x.kdy === q("kdy")).sort((a, b) => a.id - b.id).slice(0, 1);
      return json(r);
    }, 15));
  });
  await new Promise<void>((r) => srv.listen(0, r));
  const db = createClient(`http://localhost:${(srv.address() as AddressInfo).port}`, "x", { auth: { persistSession: false } });
  const kdy = new Date(Date.now() - 60_000).toISOString();
  const posli = (n: number, ok: number, sekund: number) => zapisSadu(db, "u1", { kdy, sekund, temata: [{ k: "zlomky", n, ok }] });
  const soucet = () => se.reduce((s, x) => [s[0] + x.total, s[1] + x.correct], [0, 0]);
  await Promise.all([posli(2, 1, 60), posli(2, 1, 60)]);
  expect(pv).toHaveLength(1); expect(soucet()).toEqual([2, 1]);
  await posli(2, 1, 60);
  expect(soucet()).toEqual([2, 1]);
  await Promise.all([posli(5, 3, 200), posli(5, 3, 200)]);
  expect(pv).toHaveLength(1); expect(pv[0].temata).toEqual([{ k: "zlomky", n: 5, ok: 3 }]); expect(soucet()).toEqual([5, 3]);
  srv.close();
});
