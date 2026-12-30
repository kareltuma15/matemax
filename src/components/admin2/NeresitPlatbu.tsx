"use client";

import { useTransition } from "react";
import { neresitPlatbu } from "@/app/(admin)/admin/novy/akce";
import { useToast } from "./Toast";

/** „Neřešit“ u nedokončené platby na kartě žáka: schová ji, dokud ji žák neotevře znovu. */
export default function NeresitPlatbu({ userId, platba, demo }: { userId: string; platba: string; demo: boolean }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="a2-btn a2-sek a2-male" disabled={pending} data-testid="a2-neresit" onClick={() => start(async () => {
      if (demo) { toast({ text: "Ukázka: v demu se nic nezapisuje." }); return; }
      try { await neresitPlatbu(userId, platba); toast({ text: "Nedokončená platba skrytá" }); } catch (e) { toast({ text: e instanceof Error ? e.message : "Nepovedlo se" }); }
    })}>Neřešit</button>
  );
}
