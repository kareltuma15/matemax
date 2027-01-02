"use client";

import { useRef, useState, useTransition } from "react";
import { useToast } from "./Toast";
import { najdiSkupiny, odpojSkupinu, pripojSkupinu, zkusSkupinu } from "@/app/(admin)/admin/novy/nastaveni/akce-upozorneni";
import { ZVUKY, type NalezenaSkupina, type Zvuk } from "@/lib/admin-telegram";

/**
 * Jiný zvuk pro každý druh upozornění (schváleno 2. 1. 2027): pět skupin v Telegramu, každá se svým zvukem.
 * Klíč bota sem Karel nikdy nepíše, patří jen do Vercelu. Admin jen najde skupiny a připojí je ke zvukům.
 */
export default function TelegramNastaveni({ pripraveno, skupiny, demo }: { pripraveno: boolean; skupiny: Partial<Record<Zvuk, string>>; demo: boolean }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [nalezene, setNalezene] = useState<NalezenaSkupina[] | null>(null);
  const [bot, setBot] = useState<string>();
  const prehravac = useRef<HTMLAudioElement | null>(null);
  const hraj = (z: Zvuk) => { prehravac.current?.pause(); prehravac.current = new Audio(`/zvuky/${z.replace("_", "-")}.mp3`); prehravac.current.play().catch(() => toast({ text: "Zvuk se nepřehrál. Na iPhonu zkontroluj tichý režim." })); };
  const volne = (Object.keys(ZVUKY) as Zvuk[]).filter((z) => !skupiny[z]);

  return (
    <div className="a2-karta" data-testid="a2-telegram">
      <b>Každá věc svůj zvuk, přes Telegram</b>
      <span className="a2-s">Co tu má skupinu, chodí do Telegramu a z adminu už ne. Jména žáků se do něj neposílají, uvidíš je po otevření adminu. Tiché hodiny platí i tady.</span>
      <div>
        {(Object.keys(ZVUKY) as Zvuk[]).map((z) => (
          <div key={z} className="a2-tg-skupina">
            <button type="button" className="a2-tg-hraj" aria-label={`Přehrát zvuk ${ZVUKY[z].nazev}`} onClick={() => hraj(z)}>{ZVUKY[z].znak}</button>
            <span><b>{ZVUKY[z].nazev}</b><br /><span className="a2-s">{skupiny[z] ? `Chodí do skupiny ${skupiny[z]}` : ZVUKY[z].popis}</span></span>
            {skupiny[z] && (
              <span className="a2-radek" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="a2-btn a2-sek a2-male" disabled={pending} onClick={() => start(async () => { const ok = await zkusSkupinu(z); toast({ text: ok ? "Zkouška odešla do Telegramu" : "Nepovedlo se. Je bot pořád ve skupině?" }); })}>Zkusit</button>
                <button type="button" className="a2-btn a2-sek a2-male" disabled={pending || demo} onClick={() => start(async () => { await odpojSkupinu(z); toast({ text: "Odpojeno, chodí znovu z adminu" }); })}>Odpojit</button>
              </span>
            )}
          </div>
        ))}
      </div>

      {!pripraveno ? (
        <>
          <b>Nejdřív založ bota</b>
          <ol className="a2-tg-kroky" data-testid="a2-tg-zalozeni">
            <li>V Telegramu najdi <b>@BotFather</b> (má modrou fajfku) a napiš mu <b>/newbot</b>.</li>
            <li>Vymysli název, třeba MateMax hlídač, a jméno, které končí na bot.</li>
            <li>Dlouhý klíč, který dostaneš, vlož ve Vercelu u projektu do Settings, Environment Variables pod název <b>TELEGRAM_BOT_TOKEN</b>, jen pro Production. Nikomu ho neposílej.</li>
            <li>Dej ve Vercelu Redeploy a otevři tuhle stránku znovu.</li>
          </ol>
        </>
      ) : volne.length > 0 && (
        <>
          <b>Připojit skupinu</b>
          <ol className="a2-tg-kroky">
            <li>V Telegramu založ novou skupinu, přidej do ní jen svého bota{bot ? <> <b>@{bot}</b></> : ""} a pojmenuj ji podle zvuku.</li>
            <li>Tady klepni na Najít skupiny a vyber, který zvuk k ní patří.</li>
            <li>Bot do ní pošle zvuk. Podrž ho, ulož pro oznámení a vyber v nastavení oznámení té skupiny.</li>
          </ol>
          <button type="button" className="a2-btn a2-male" style={{ alignSelf: "flex-start" }} disabled={pending} data-testid="a2-tg-najit"
            onClick={() => start(async () => { const r = await najdiSkupiny(); setBot(r.bot); setNalezene(r.skupiny); if (!r.ok) toast({ text: `Telegram: ${r.chyba ?? "nepovedlo se"}` }); })}>Najít skupiny</button>
          {nalezene && !nalezene.length && <span className="a2-s">Žádnou novou skupinu nevidím. Přidej do ní bota, nebo do ní napiš /start, a zkus to znovu.</span>}
          {nalezene?.map((s) => (
            <div key={s.chatId} className="a2-push" data-testid="a2-tg-nalezena">
              <span><b style={{ overflowWrap: "anywhere" }}>{s.nazev}</b> <span className="a2-s">bota přidal účet {s.pridal}</span></span>
              <div className="a2-radek">
                {volne.map((z) => (
                  <button key={z} type="button" className="a2-btn a2-sek a2-male" disabled={pending} onClick={() => start(async () => {
                    const r = await pripojSkupinu(z, s.chatId);
                    if (r.ok) setNalezene((n) => n?.filter((x) => x.chatId !== s.chatId) ?? null);
                    toast({ text: r.chyba ?? "Připojeno. Zvuk máš ve skupině." });
                  })}>{ZVUKY[z].nazev}</button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
