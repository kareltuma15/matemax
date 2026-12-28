import type { Metadata } from "next";
import { headers } from "next/headers";
import RegistraceForm from "./form";
import { jeVAplikaci } from "@/lib/v-aplikaci";

export const metadata: Metadata = { title: "Účet zdarma | MateMax", description: "Založte si v MateMaxu účet zdarma a bez karty. Stačí e-mail a heslo." };

/** Formulář pošle hotový už server (dřív se čekalo na stažení skriptu a stránka byla do té doby prázdná). */
export default async function RegistracePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams, text = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : null);
  return (
    <RegistraceForm
      tridaZOdkazu={text("trida") === "5" ? 5 : text("trida") === "9" ? 9 : null}
      kodKamarada={text("ref")}
      next={text("next")}
      google={!jeVAplikaci((await headers()).get("user-agent"))}
    />
  );
}
