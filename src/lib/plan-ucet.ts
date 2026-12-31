"use client";

/**
 * Plán do přijímaček u účtu žáka: načte uložené týdny (user_metadata) a záznamy tréninků, plán spočítá
 * (lib/plan-prijimacky.ts) a začatý týden uloží, ať se během týdne nemění. Bez nové tabulky.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { localDateStr, localDateDaysAgo } from "./date";
import type { Odhad } from "./odhad-vypocet";
import { klicPlanu, normalizujPlan, sestavPlan, zapisTestu, zapisTydne, type Plan, type RadekProcvicovani, type Tempo, type UlozenyPlan } from "./plan-prijimacky";
import type { Trida } from "@/types";

interface Data { uid: string; trida: Trida; ulozeny: UlozenyPlan | null; radky: RadekProcvicovani[] }

async function ulozPlan(p: UlozenyPlan): Promise<void> {
  try { await supabase?.auth.updateUser({ data: { [klicPlanu(p.g)]: p } }); } catch { /* zkusí se při dalším otevření */ }
}

/** Plán žáka s Pasem. null = ještě se načítá, není Pas, nebo se nepodařilo načíst. */
export function usePlanPrijimacky(v: { uid: string | null | undefined; trida: Trida; aktivni: boolean; odhad: Odhad | undefined }): { plan: Plan | null; zmenTempo: (n: Tempo) => void } {
  const { uid, trida, aktivni, odhad } = v;
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    if (!aktivni || !uid || !supabase) return;
    let zruseno = false;
    const nacti = async () => {
      const [ucet, tr] = await Promise.all([
        // Čerstvě ze serveru: na druhém zařízení mohl plán mezitím postoupit
        supabase!.auth.getUser(),
        supabase!.from("procvicovani").select("datum, temata").eq("user_id", uid).gte("datum", localDateStr(localDateDaysAgo(125))).order("datum", { ascending: false }).limit(1000),
      ]);
      if (zruseno || ucet.error || tr.error || !ucet.data.user) return;
      setData({ uid, trida, ulozeny: normalizujPlan(ucet.data.user.user_metadata?.[klicPlanu(trida)], trida), radky: (tr.data ?? []) as RadekProcvicovani[] });
    };
    const znovu = () => { void nacti().catch(() => {}); };
    znovu();
    window.addEventListener("matemax-progress-update", znovu);
    return () => { zruseno = true; window.removeEventListener("matemax-progress-update", znovu); };
  }, [aktivni, uid, trida]);

  const moje = data && data.uid === uid && data.trida === trida ? data : null;
  const plan = useMemo(() => (aktivni && moje && odhad ? sestavPlan({ trida, ulozeny: moje.ulozeny, temata: temataZOdhadu(odhad), radky: moje.radky, dnes: localDateStr() }) : null), [aktivni, moje, odhad, trida]);

  // Začatý týden se uloží. Dokud o žákovi nic nevíme, plán se jen ukáže a po prvním tréninku se srovná podle něj.
  useEffect(() => {
    if (!plan || !moje || !odhad || odhad.bezDat) return;
    const z = zapisTydne(plan, moje.ulozeny, localDateStr());
    if (!z) return;
    setData({ ...moje, ulozeny: z }); // eslint-disable-line react-hooks/set-state-in-effect -- uložení začatého týdne, jednou za týden
    void ulozPlan(z);
  }, [plan, moje, odhad]);

  const zmenTempo = useCallback((n: Tempo) => {
    if (!moje) return;
    const z: UlozenyPlan = { ...(moje.ulozeny ?? { g: trida, z: localDateStr(), w: {}, h: [] }), n };
    setData({ ...moje, ulozeny: z });
    void ulozPlan(z);
  }, [moje, trida]);

  return { plan, zmenTempo };
}

export const temataZOdhadu = (o: Odhad) => o.temata.map(({ tema, max, body }) => ({ tema, max, body }));

/** Plán pro toho, kdo Pas nemá: stejný výpočet, jen se nic neukládá. */
export const nahledPlanu = (trida: Trida, odhad: Odhad): Plan => sestavPlan({ trida, ulozeny: null, temata: temataZOdhadu(odhad), radky: [], dnes: localDateStr() });

/** Po odevzdání krátkého nebo celého testu: odškrtne ho v plánu (když žák plán má). */
export async function testDoPlanu(trida: Trida, druh: "kratky" | "cely"): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    // Čerstvě ze serveru: plán mohl vzniknout na jiném zařízení. Kdo ho nemá, tomu se nic nezapíše.
    const cerstve = await supabase.auth.getUser();
    const z = zapisTestu(normalizujPlan(cerstve.data.user?.user_metadata?.[klicPlanu(trida)], trida), druh, localDateStr());
    if (z) await ulozPlan(z);
  } catch { /* test zůstane uložený, jen se neodškrtne v plánu */ }
}


