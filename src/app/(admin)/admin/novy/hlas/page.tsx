import { redirect } from "next/navigation";

/** Hlas uživatelů byl jen prázdný příslib; od 30. 12. 2026 není v menu. Zpětná vazba je ve Zprávách. */
export default function Hlas() {
  redirect("/admin/novy/zpravy?tab=schranka");
}
