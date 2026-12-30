import { redirect } from "next/navigation";

/** Testy mají od 30. 12. 2026 nový vzhled v novém adminu, starý odkaz tam jen přesměruje. */
export default function StareTesty() {
  redirect("/admin/novy/testy");
}
