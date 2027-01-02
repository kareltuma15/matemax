import { redirect } from "next/navigation";

/** Starou denní výzvu nahradila 2. 1. 2027 Úloha dne. Adresa zůstává kvůli záložkám. */
export default function Vyzva() { redirect("/uloha-dne"); }
