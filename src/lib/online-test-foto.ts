"use client";
/**
 * Příprava fotky archu v prohlížeči před nahráním: zmenší ji, otočí podle telefonu a převede na JPEG.
 * Fotky z iPhonu (HEIC) Vyhodnocení nepřijme, proto se převádí tady (Safari HEIC otevře). PDF ze skenovací
 * aplikace jde beze změny, jen se spočítají strany. Limit Vyhodnocení: 10 MB na soubor.
 */
import { MAX_SOUBOR_B, pocetStranPdf, type TypSouboru } from "./online-test-papir";

export interface PripravenySoubor { blob: Blob; typ: TypSouboru; stran: number; nahled: string | null }

export class FotkaChyba extends Error {}

const jePdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

async function nactiObrazek(f: File): Promise<{ zdroj: CanvasImageSource; w: number; h: number; uklid: () => void }> {
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    return { zdroj: bmp, w: bmp.width, h: bmp.height, uklid: () => bmp.close() };
  } catch {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      throw new FotkaChyba("Tuhle fotku se nepodařilo otevřít. Vyfoť stranu znovu, nebo pošli PDF ze skenovací aplikace.");
    }
    return { zdroj: img, w: img.naturalWidth, h: img.naturalHeight, uklid: () => URL.revokeObjectURL(url) };
  }
}

function doJpeg(zdroj: CanvasImageSource, w: number, h: number, maxStrana: number, kvalita: number): Promise<Blob | null> {
  const k = Math.min(1, maxStrana / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(zdroj, 0, 0, canvas.width, canvas.height);
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/jpeg", kvalita));
}

export async function pripravSoubor(f: File): Promise<PripravenySoubor> {
  if (f.size === 0) throw new FotkaChyba("Soubor je prázdný.");
  if (jePdf(f)) {
    if (f.size > MAX_SOUBOR_B) throw new FotkaChyba("PDF je větší než 10 MB. Ve skenovací aplikaci zvol menší kvalitu.");
    const text = await f.text().catch(() => "");
    return { blob: f, typ: "application/pdf", stran: pocetStranPdf(text), nahled: null };
  }
  const { zdroj, w, h, uklid } = await nactiObrazek(f);
  try {
    for (const [maxStrana, kvalita] of [[2400, 0.85], [2000, 0.75], [1600, 0.7]] as const) {
      const b = await doJpeg(zdroj, w, h, maxStrana, kvalita);
      if (b && b.size > 0 && b.size <= MAX_SOUBOR_B) return { blob: b, typ: "image/jpeg", stran: 1, nahled: URL.createObjectURL(b) };
    }
  } finally {
    uklid();
  }
  throw new FotkaChyba("Fotku se nepodařilo zmenšit pod 10 MB. Vyfoť stranu znovu.");
}
