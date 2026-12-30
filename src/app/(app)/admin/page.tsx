import { redirect } from "next/navigation";

/** Starý řídicí panel nahradil 30. 12. 2026 nový admin (Dnes, Žáci, Plán). Přihlášení a druhý faktor hlídá nový admin. */
export default function StaryAdmin() {
  redirect("/admin/novy");
}
