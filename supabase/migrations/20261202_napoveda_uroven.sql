-- Nápověda po krocích (Karel schválil 1. 12. 2026): u každé odpovědi se ukládá nejvyšší otevřený stupeň nápovědy.
-- 0 = bez nápovědy, 1 kam se dívat, 2 první krok, 3 celý postup, 4 řešení.
-- Jen přidává sloupec s výchozí hodnotou, stávající řádky ani data nemění. Idempotentní (jde pustit znovu).
-- Kód appky funguje i před spuštěním (zapíše odpověď bez stupně), takže pořadí nasazení není kritické.

ALTER TABLE odpovedi ADD COLUMN IF NOT EXISTS napoveda_uroven SMALLINT NOT NULL DEFAULT 0
  CHECK (napoveda_uroven BETWEEN 0 AND 4);
