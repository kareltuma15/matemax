"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTrida } from "@/lib/trida";
import { cilTreninku, temaRozehrivacky } from "@/lib/rozehrivacka";
import Rozehrivacka from "@/components/Rozehrivacka";

/** /rozehrivacka?tema=…(&dovednost=… | &plan=1): 5 rychlých otázek a pak trénink, který by žák spustil i bez nich. */
function Obsah() {
  const { trida, ready } = useTrida();
  const sp = useSearchParams(), router = useRouter();
  const tema = temaRozehrivacky(trida, sp.get("tema"));
  // Bez tématu, nebo s tématem druhé třídy: zpátky na Domov
  useEffect(() => { if (ready && !tema) router.replace("/"); }, [ready, tema, router]);
  if (!ready || !tema) return null;
  return <Rozehrivacka key={`${trida}-${tema}`} trida={trida} tema={tema} cil={cilTreninku(tema, sp.get("dovednost"), sp.get("plan") === "1")} />;
}

export default function RozehrivackaStranka() {
  return <Suspense fallback={null}><Obsah /></Suspense>;
}
