"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { posliZkusebni } from "@/app/(admin)/admin/novy/zpravy/akce";
import { useToast } from "./Toast";

/** Skutečná podoba e-mailu. Rám se natáhne na výšku obsahu; skripty v něm neběží a odkazy se nedají otevřít. */
export function NahledEmailu({ html, nazev }: { html: string; nazev: string }) {
  const [vyska, setVyska] = useState(560);
  const ram = useRef<HTMLIFrameElement>(null);
  // Rám ze serveru se může načíst dřív, než se stránka oživí (událost load pak nepřijde), a obrázky výšku ještě mění
  useEffect(() => {
    let o: ResizeObserver | null = null, sledovany: Element | null = null;
    const sleduj = () => {
      const telo = ram.current?.contentDocument?.body;
      if (!telo || telo === sledovany) return;
      o?.disconnect(); sledovany = telo;
      o = new ResizeObserver(() => { const h = Math.ceil(telo.getBoundingClientRect().height); if (h > 50) setVyska(h + 2); });
      o.observe(telo);
    };
    sleduj();
    const r = ram.current;
    r?.addEventListener("load", sleduj);
    return () => { o?.disconnect(); r?.removeEventListener("load", sleduj); };
  }, []);
  return (
    <iframe ref={ram} title={`Náhled: ${nazev}`} srcDoc={html} sandbox="allow-same-origin" tabIndex={-1} className="a2-ck-nahled" style={{ height: vyska }} data-testid="a2-ck-nahled" />
  );
}

/** Zkušební e-mail přijde vždycky jen na adresu admina. */
export function PoslatZkusebni({ id, trida }: { id: string; trida: 5 | 9 }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button type="button" className="a2-btn" disabled={pending} data-testid="a2-ck-zkusebni"
      onClick={() => start(async () => { try { const r = await posliZkusebni(id, trida); toast({ text: r.zprava }); } catch (e) { toast({ text: e instanceof Error ? e.message : "Odeslání se nepovedlo." }); } })}>
      {pending ? "Posílám…" : "Poslat zkušební mně"}
    </button>
  );
}
