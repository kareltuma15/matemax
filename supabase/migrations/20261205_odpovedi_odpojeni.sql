-- Ochrana osobních údajů (Karel 4. 12. 2026): odpovědi starší 12 měsíců se odpojí od účtu (user_id = NULL)
-- a zůstanou jen pro statistiku úloh. Dělá to měsíční cron uklid-dat. Bez téhle změny by odpojení selhalo
-- na NOT NULL. Politiky RLS (auth.uid() = user_id) odpojené řádky nikomu z žáků neukážou.
-- Před spuštěním záloha (Supabase → Database → Backups).
ALTER TABLE odpovedi ALTER COLUMN user_id DROP NOT NULL;
