import Link from "next/link";
import { odkazRozehrivacky } from "@/lib/rozehrivacka";

/** Druhá volba pod hlavním tlačítkem dnešního tréninku: nejdřív pět rychlých otázek. */
export default function RozehratOdkaz({ tema, dovednost = null, plan = false }: { tema: string; dovednost?: string | null; plan?: boolean }) {
  return (
    <Link href={odkazRozehrivacky(tema, dovednost, plan)} className="mm-klik rozehrat w-full lg:w-auto lg:self-start grid grid-cols-[36px_minmax(0,1fr)] gap-3 items-center rounded-2xl px-3.5 py-2.5 text-left" data-testid="rozehrat">
      <svg viewBox="0 0 44 44" width="36" height="36" aria-hidden="true"><path d="M23 4c2 8 12 12 12 23a13 13 0 0 1-26 0c0-6 3-9 6-13 1 3 2 5 4 6 1-6 1-11 4-16z" fill="#E8720C" /><path d="M23 21c1 4 6 6 6 11a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 2 3 3 1-3 1-5 2-7z" fill="#FFE1A8" /></svg>
      <span className="leading-tight"><b className="block text-[15px]">Nejdřív se rozehřát</b><span className="text-[13.5px]">5 rychlých otázek, asi 2 minuty</span></span>
    </Link>
  );
}
