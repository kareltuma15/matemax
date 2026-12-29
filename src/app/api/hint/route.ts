import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { getExampleById } from "@/data/examples";
import { ocistiOdpoved } from "@/lib/hint";
import { TEMA_LABELS } from "@/types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/** Hotové nápovědy (stejná úloha + stejná chyba = stejná odpověď), ať se neplatí dvakrát. */
const ulozene = new Map<string, string>();
const ULOZENYCH_NEJVYS = 500;

export async function POST(req: NextRequest) {
  // Bez API klíče funkci raději vypneme — klient pak hint tlačítko skryje,
  // místo aby žákovi ukazoval chybu.
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "AI hint není nastavený", unavailable: true }, { status: 503 });
  }
  if (!rateLimit(`hint:${clientIp(req)}`, 10, 5 * 60_000)) {
    return NextResponse.json({ error: "Příliš mnoho požadavků, zkus to za chvíli." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  // Zadání i správnou odpověď si server bere z databáze úloh. Dřív je posílal prohlížeč, takže si kdokoli
  // mohl přes tuhle adresu nechat zdarma odpovídat na vlastní text.
  const { id, chybna_odpoved } = body as { id?: unknown; chybna_odpoved?: unknown };
  const uloha = typeof id === "string" && id.length <= 60 ? getExampleById(id) : undefined;
  if (!uloha) return NextResponse.json({ error: "Neznámá úloha" }, { status: 400 });

  const cleanZadani = uloha.zadani.trim().slice(0, 1200);
  const cleanOdpoved = String(uloha.odpoved).trim().slice(0, 100);
  const cleanTema = String(uloha.tema);
  const cleanPodtema = uloha.podtema ? String(uloha.podtema) : "";
  const cleanChybna = ocistiOdpoved(chybna_odpoved);

  const klic = `${uloha.id}|${cleanChybna}`;
  const hotova = ulozene.get(klic);
  if (hotova) return NextResponse.json({ hint: hotova });
  // Strop pro celý server: i kdyby někdo střídal adresy, víc než tolik volání za hodinu neprojde
  if (!rateLimit("hint:celkem", 300, 60 * 60_000)) {
    return NextResponse.json({ error: "Příliš mnoho požadavků, zkus to za chvíli." }, { status: 429 });
  }

  const pata = cleanTema.startsWith("p5_");
  const temaPopis = pata ? (TEMA_LABELS[cleanTema] ?? cleanTema) : cleanTema;
  const komu = pata
    ? "žáky 5. třídy ZŠ v České republice, kteří se připravují na přijímací zkoušky CERMAT na víceletá gymnázia. Piš jednoduchou češtinou, krátkými větami a tykej."
    : "žáky 9. třídy ZŠ v České republice připravující se na přijímací zkoušky CERMAT.";
  const prompt = `Jsi matematický tutor pro ${komu}

Žák řeší matematický příklad a udělal chybu. Dej mu krátký, personalizovaný hint.

Příklad: ${cleanZadani}
Téma: ${temaPopis}${cleanPodtema ? ` (${cleanPodtema.replace(/_/g, " ")})` : ""}
Správná odpověď: ${cleanOdpoved}
Žákova špatná odpověď: ${cleanChybna || "(neuvedena)"}

Napiš hint (2–3 věty) v češtině, který:
- Adresuje konkrétní chybu žáka (viz jeho špatná odpověď)
- Napoví správný postup řešení, ale NEPROZRAĎ přímou odpověď
- Je přátelský, stručný a konkrétní
- Může obsahovat mezikrok nebo vzorec

Hint:`;

  try {
    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 200,
      messages: [{ role: "user", content: prompt }],
    });

    const hint = message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("")
      .trim();

    if (hint) {
      if (ulozene.size >= ULOZENYCH_NEJVYS) ulozene.delete(ulozene.keys().next().value!);
      ulozene.set(klic, hint);
    }
    return NextResponse.json({ hint });
  } catch (err) {
    console.error("[hint] Anthropic error:", err);
    return NextResponse.json({ error: "Hint se nepodařilo načíst." }, { status: 500 });
  }
}
