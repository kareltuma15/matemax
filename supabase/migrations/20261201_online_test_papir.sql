-- Online test nanečisto na papír (12. 12. 2026, zadání od Vyhodnocení testů z 30. 11.)
-- Dítě v sobotním okně klikne Začít, má 15 minut na tisk zadání a archu, 70 minut píše na papír,
-- pak 15 minut na fotky archu. MateMax fotky pošle Vyhodnocení (opravuje Karel), sám nic neboduje.
-- Spustit v Supabase SQL Editoru. Jen přidává sloupce a 4 termíny, nic nemaže. Bezpečné spustit vícekrát.

-- ── 1. Termín: okno, napojení na Vyhodnocení ─────────────────────────────────
ALTER TABLE online_test_sessions
  ADD COLUMN IF NOT EXISTS okno_do             TIMESTAMPTZ,              -- konec okna (start okna = scheduled_at); NULL = starý test s pevným startem
  ADD COLUMN IF NOT EXISTS tisk_minut          SMALLINT NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS nahrani_minut       SMALLINT NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS vysledky_g          TEXT,                     -- m5 / m9 (NULL = test bez Vyhodnocení)
  ADD COLUMN IF NOT EXISTS vysledky_d          DATE,                     -- d z definice (u zkoušky 2026-11-14)
  ADD COLUMN IF NOT EXISTS vysledky_n          SMALLINT,
  ADD COLUMN IF NOT EXISTS vysledky_zkouska    BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS arch_stran          SMALLINT,
  ADD COLUMN IF NOT EXISTS max_bodu            SMALLINT,
  ADD COLUMN IF NOT EXISTS definice_stazena_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS definice_chyba      TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'online_test_sessions_vysledky_g_check') THEN
    ALTER TABLE online_test_sessions
      ADD CONSTRAINT online_test_sessions_vysledky_g_check CHECK (vysledky_g IS NULL OR vysledky_g IN ('m5', 'm9'));
  END IF;
END $$;

-- ── 2. Přihláška: kdo píše a komu přijde hodnocení ──────────────────────────
ALTER TABLE online_test_enrollments
  ADD COLUMN IF NOT EXISTS osloveni             TEXT,                    -- křestní jméno dítěte (1. pád)
  ADD COLUMN IF NOT EXISTS rodic_email          TEXT,                    -- sem pošle Vyhodnocení hodnocení
  ADD COLUMN IF NOT EXISTS souhlas_at           TIMESTAMPTZ,             -- kdy rodič zaškrtl souhlas
  ADD COLUMN IF NOT EXISTS pripominka_den_at    TIMESTAMPTZ;             -- připomínka v den testu v 8:00

-- ── 3. Odevzdání: časy, soubory, odeslání do Vyhodnocení ─────────────────────
ALTER TABLE online_test_submissions
  ADD COLUMN IF NOT EXISTS zacatek_at           TIMESTAMPTZ,             -- klik na Začít (začne tisk)
  ADD COLUMN IF NOT EXISTS psani_od             TIMESTAMPTZ,             -- „Mám vytištěno“ (jinak zacatek + tisk_minut)
  ADD COLUMN IF NOT EXISTS psani_do             TIMESTAMPTZ,             -- „Mám hotovo dřív“
  ADD COLUMN IF NOT EXISTS arch_soubory         JSONB,                   -- [{cesta, typ, stran}] v pořadí nahrání
  ADD COLUMN IF NOT EXISTS vysledky_id          UUID DEFAULT gen_random_uuid(),  -- id odevzdání pro Vyhodnocení, při opakování stejné
  ADD COLUMN IF NOT EXISTS vysledky_stav        TEXT,                    -- ceka / odeslano / chyba
  ADD COLUMN IF NOT EXISTS vysledky_pokusy      SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vysledky_dalsi_pokus TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS vysledky_chyba       TEXT,
  ADD COLUMN IF NOT EXISTS vysledky_odeslano_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'online_test_submissions_vysledky_stav_check') THEN
    ALTER TABLE online_test_submissions
      ADD CONSTRAINT online_test_submissions_vysledky_stav_check CHECK (vysledky_stav IS NULL OR vysledky_stav IN ('ceka', 'odeslano', 'chyba'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_submissions_vysledky_ceka
  ON online_test_submissions (vysledky_stav, vysledky_dalsi_pokus);

-- ── 4. Termíny ───────────────────────────────────────────────────────────────
-- Ostrý test: sobota 12. 12. 2026, okno 10:00–20:00 pražského času (= 9:00–19:00 UTC), 199 Kč za každou třídu.
-- Zkouška: 1. test ze 14. 11. (zadání už není tajné), zdarma, vidí ji jen admin a kdo má odkaz se ?zkouska=1.
-- Všechny 4 termíny jsou zatím skryté (is_published = false), aby je neukázala dosavadní verze appky naostro.
-- Ostrý test 12. 12. se zveřejní až s nasazením nové verze (admin → Testy → Publikovat); zkouška zůstane skrytá.
-- PDF zadání a archu stáhne MateMax od Vyhodnocení sám (zkoušku hned, ostrý test v pátek 11. 12.).
INSERT INTO online_test_sessions
  (title, scheduled_at, okno_do, duration_minutes, capacity, price_czk, is_published, trida, vysledky_g, vysledky_d, vysledky_zkouska)
SELECT v.title, v.od::timestamptz, v.do_::timestamptz, 70, 1000, v.cena, false, v.trida, v.g, v.d::date, v.zkouska
FROM (VALUES
  ('Online test nanečisto 12. 12. – 9. třída', '2026-12-12 09:00:00+00', '2026-12-12 19:00:00+00', 199, 9, 'm9', '2026-12-12', false),
  ('Online test nanečisto 12. 12. – 5. třída', '2026-12-12 09:00:00+00', '2026-12-12 19:00:00+00', 199, 5, 'm5', '2026-12-12', false),
  ('Zkouška online testu (1. test 14. 11.) – 9. třída', '2026-11-30 23:00:00+00', '2026-12-10 19:00:00+00', 0, 9, 'm9', '2026-11-14', true),
  ('Zkouška online testu (1. test 14. 11.) – 5. třída', '2026-11-30 23:00:00+00', '2026-12-10 19:00:00+00', 0, 5, 'm5', '2026-11-14', true)
) AS v(title, od, do_, cena, trida, g, d, zkouska)
WHERE NOT EXISTS (
  SELECT 1 FROM online_test_sessions s
  WHERE s.vysledky_g = v.g AND s.vysledky_d = v.d::date AND s.vysledky_zkouska = v.zkouska
);
