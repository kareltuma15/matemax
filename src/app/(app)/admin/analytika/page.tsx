import { redirect } from "next/navigation";

/** Stará stránka přešla do nového adminu (8. 12. 2026): přehled, zdroje, živé dění, zapojení, poznámky a pondělní report jsou v Analytice, peníze v Růstu. */
export default function Presmerovani() {
  redirect("/admin/novy/analytika");
}
