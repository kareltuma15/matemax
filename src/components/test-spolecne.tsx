"use client";

import MathDisplay from "@/components/MathDisplay";
import MathText from "@/components/MathText";
import type { CastTestu, OdpovedCasti } from "@/lib/cvicny-test-5";
import type { DBExample } from "@/types";

/** Společné kousky testů na čas (CvicnyTest5, RychlyVysledek). */
export const PISMENA = ["A", "B", "C", "D", "E", "F"];
export const NAVY = "#0D1B3E";

export function formatCas(s: number) {
  return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
}

export function bodu(n: number) { return n === 1 ? "bod" : n >= 2 && n <= 4 ? "body" : "bodů"; }

export function Text({ ex, text }: { ex: DBExample; text: string }) {
  return ex.latex ? <MathDisplay tex={text} /> : <MathText text={text} />;
}

export function tvojeOdpoved(c: CastTestu, o: OdpovedCasti | undefined): string {
  const v = o?.volby ?? [];
  if (c.typ === "text") return o?.text?.trim() || "bez odpovědi";
  if (c.typ === "rys") return o?.rys == null ? "nic neoznačeno" : "body neleží na správném místě";
  if (c.typ === "AE") return v[0] == null ? "bez odpovědi" : PISMENA[v[0]];
  if (c.typ === "AN") return c.ex.tvrzeni!.map((_, i) => `${i + 1} ${v[i] == null ? "?" : v[i] === 0 ? "ANO" : "NE"}`).join(", ");
  return c.ex.prirazeni!.polozky.map((_, i) => `${i + 1}–${v[i] == null ? "?" : PISMENA[v[i]!]}`).join(", ");
}

export function spravnaOdpoved(c: CastTestu): string | null {
  if (c.typ === "text") return c.ex.odpoved;
  if (c.typ === "rys") return null;
  if (c.typ === "AE") return `${PISMENA[c.ex.spravna ?? 0]}) ${c.ex.moznosti![c.ex.spravna ?? 0]}`;
  if (c.typ === "AN") return c.ex.tvrzeni!.map((t, i) => `${i + 1} ${t.pravda ? "ANO" : "NE"}`).join(", ");
  return c.ex.prirazeni!.polozky.map((p, i) => `${i + 1}–${PISMENA[p.spravna]}`).join(", ");
}
