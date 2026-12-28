/**
 * Prohlížeč uvnitř jiné appky (Facebook, Instagram, Messenger, TikTok, obecný Android WebView).
 * Google v něm přihlášení blokuje, proto se tam tlačítko Google neukazuje.
 */
export const jeVAplikaci = (ua: string | null | undefined): boolean =>
  /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|musical_ly|BytedanceWebview|;\s?wv\)/i.test(ua ?? "");
