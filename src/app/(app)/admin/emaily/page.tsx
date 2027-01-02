import { redirect } from "next/navigation";

/** Stará stránka přešla do nového adminu (2. 1. 2027): kdo co dostane, podoby e-mailů a výsledky jsou ve Zprávách. */
export default function Presmerovani() {
  redirect("/admin/novy/zpravy");
}
