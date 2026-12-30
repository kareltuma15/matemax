import { redirect } from "next/navigation";

/** Obsah má od 30. 12. 2026 nový vzhled v novém adminu. */
export default function StaryObsah() {
  redirect("/admin/novy/obsah");
}
