-- Ochrana osobních údajů (Karel 3. 12. 2026): věk žáka v souhlasech a poslední aktivita účtu.
-- Spustit v Supabase SQL Editoru PŘED nasazením kódu. Jen přidává, nic nemaže. Idempotentní (jde pustit znovu).
--
-- souhlasy.druh  + 'vek15' = žák potvrdil, že mu je aspoň 15 let (udelen true), nebo že je mladší (false).
--                Souhlas rodiče s připomínkami, novinkami a upozorněními je druh 'rodic' s udelil = 'rodic' (už existuje).
-- ucet_aktivita  = den poslední aktivity účtu (zapisuje /api/zive jednou za den) a kdy dostal upozornění,
--                že účet bude po 3 letech bez aktivity smazán. Záznamy aktivity se po 12 měsících mažou,
--                tahle tabulka drží jen jedno datum na účet, aby šlo poznat 3 roky bez aktivity.

ALTER TABLE souhlasy DROP CONSTRAINT IF EXISTS souhlasy_druh_check;
ALTER TABLE souhlasy ADD CONSTRAINT souhlasy_druh_check CHECK (druh IN ('podminky', 'novinky_email', 'rodic', 'vek15'));

CREATE TABLE IF NOT EXISTS ucet_aktivita (
  user_id             UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  posledni            DATE NOT NULL,
  upozorneno_smazani  DATE
);
ALTER TABLE ucet_aktivita ENABLE ROW LEVEL SECURITY;  -- bez politik: čte a píše jen server

-- Počáteční naplnění: poslední den tréninku, přihlášení nebo založení účtu (co je nejpozději)
INSERT INTO ucet_aktivita (user_id, posledni)
SELECT u.id, GREATEST(
  COALESCE((SELECT MAX(p.datum) FROM procvicovani p WHERE p.user_id = u.id), DATE '1970-01-01'),
  COALESCE(u.last_sign_in_at::date, DATE '1970-01-01'),
  u.created_at::date
)
FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;
