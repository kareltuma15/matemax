/**
 * Hotové 3D miniatury (adresy obrázků v prohlížeči). Zvlášť od miniatury.ts, aby stránka zjistila, že obrázek
 * už má, bez stažení 3D knihovny (146 kB).
 */
/** „truhla“ = 3D model truhly (klíč = druh modelu z truhla-model.ts) pro obchod a kartu testu. */
export type DruhMiniatury = "podoba" | "hlava" | "oci" | "krk" | "ruce" | "nohy" | "truhla";

export const hotove = new Map<string, string>();

export function klicMiniatury(druh: DruhMiniatury, klic: string, etapa = 1, px = 192): string {
  return `${druh}:${klic}:${druh === "podoba" ? etapa : 1}:${px}`;
}

/** Hotová miniatura z paměti (bez čekání), nebo null. */
export function miniaturaZPameti(druh: DruhMiniatury, klic: string, etapa = 1, px = 192): string | null {
  return hotove.get(klicMiniatury(druh, klic, etapa, px)) ?? null;
}
