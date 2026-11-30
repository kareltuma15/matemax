import type { Metadata } from "next";

/** Admin se nesmí indexovat (KO-10). Hlavičky X-Robots-Tag a Cache-Control přidává i proxy. */
export const metadata: Metadata = {
  title: "MateMax Admin",
  robots: { index: false, follow: false, nocache: true },
};

/** Starý admin je jen ve světlém vzhledu: v tmavém režimu appky by bílé boxy měly bílé písmo (viz .admin-svetle v globals.css). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-svetle">{children}</div>;
}
