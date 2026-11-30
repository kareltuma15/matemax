-- Pas do přijímaček: Premium jednou platbou do 30. 4. 2027 (schváleno 18. 11. 2026, rozhodnutí 30. 11.).
-- K účtu přibude datum konce Premium a ID platby pasu. Měsíční předplatné to nemění (premium_do zůstane prázdné).
-- Spustit v Supabase SQL Editoru. Jen přidává sloupce, nic nemaže. Bezpečné spustit vícekrát.

ALTER TABLE user_premium
  ADD COLUMN IF NOT EXISTS premium_do    TIMESTAMPTZ,  -- do kdy platí pas (konec 30. 4. 2027); NULL = bez pasu
  ADD COLUMN IF NOT EXISTS pas_platba_id TEXT;         -- Stripe Checkout Session pasu (kvůli dohledání a vrácení)

-- Denní úklid hledá skončené pasy
CREATE INDEX IF NOT EXISTS idx_user_premium_premium_do ON user_premium (premium_do) WHERE premium_do IS NOT NULL;

-- Admin: u žáka s pasem štítek „Pas do přijímaček“ a datum konce (dosud by se ukázal jako „zkouší Premium“).
-- Stejná funkce jako v 20261127_admin_a2.sql, změněné jen dva řádky s premium.
CREATE OR REPLACE FUNCTION admin_zaci()
RETURNS TABLE (
  id UUID, email TEXT, jmeno TEXT, trida SMALLINT, registrace TIMESTAMPTZ, zdroj TEXT, odkud TEXT,
  email_overen TIMESTAMPTZ, posledni_prihlaseni TIMESTAMPTZ,
  diagnostika TIMESTAMPTZ, prvni_trenink TIMESTAMPTZ, posledni_aktivita DATE,
  dny_7 INT, dny_celkem INT, odpovedi INT, spravne INT,
  vratil_2den BOOLEAN, premium TEXT, premium_do TIMESTAMPTZ,
  souhlas_podminky TIMESTAMPTZ, souhlas_novinky BOOLEAN, prezdivka TEXT, rodic_email TEXT,
  propojeno_vysledky TIMESTAMPTZ, odhlasen_emaily BOOLEAN
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  WITH u AS (
    SELECT au.* FROM auth.users au
    WHERE COALESCE((au.raw_app_meta_data->>'testovaci')::boolean, FALSE) = FALSE
      AND NOT EXISTS (SELECT 1 FROM admin_role r WHERE r.user_id = au.id)
  ),
  akt AS (SELECT a.user_id, a.den FROM admin_aktivita('2026-01-01') a GROUP BY a.user_id, a.den),
  dnes AS (SELECT (NOW() AT TIME ZONE 'Europe/Prague')::date AS d),
  trenink AS (
    SELECT t.user_id, MIN(t.kdy) AS prvni FROM (
      SELECT p.user_id, p.kdy FROM procvicovani p
      UNION ALL SELECT e.user_id, e.created_at FROM analytics_events e WHERE e.event_name = 'training_completed' AND e.user_id IS NOT NULL
      UNION ALL SELECT o.user_id, o.created_at FROM odpovedi o WHERE o.rezim IN ('trenink', 'opakovani', 'chyby')
    ) t GROUP BY t.user_id
  ),
  diag AS (
    SELECT d.user_id, MIN(d.kdy) AS kdy FROM (
      SELECT e.user_id, e.created_at AS kdy FROM analytics_events e WHERE e.event_name = 'diagnostic_completed' AND e.user_id IS NOT NULL
      UNION ALL SELECT uo.user_id, uo.diagnostic_completed_at FROM user_onboarding uo WHERE uo.diagnostic_completed_at IS NOT NULL
      UNION ALL SELECT dr.user_id, MIN(dr.updated_at) FROM diagnostic_results dr GROUP BY dr.user_id
    ) d GROUP BY d.user_id
  ),
  odp AS (
    SELECT p.user_id, SUM((t->>'n')::int) AS n, SUM((t->>'ok')::int) AS ok
    FROM procvicovani p, jsonb_array_elements(COALESCE(p.temata::jsonb, '[]'::jsonb)) t GROUP BY p.user_id
  ),
  souhl AS (
    SELECT s.user_id,
      MAX(s.created_at) FILTER (WHERE s.druh = 'podminky' AND s.udelen) AS podminky,
      (ARRAY_AGG(s.udelen ORDER BY s.created_at DESC) FILTER (WHERE s.druh = 'novinky_email'))[1] AS novinky
    FROM souhlasy s GROUP BY s.user_id
  )
  SELECT
    u.id, u.email::text,
    NULLIF(COALESCE(u.raw_user_meta_data->>'first_name', u.raw_user_meta_data->>'full_name', ''), ''),
    CASE WHEN u.raw_user_meta_data->>'trida' = '5' THEN 5 ELSE 9 END::smallint,
    u.created_at,
    u.raw_user_meta_data->>'zdroj',
    u.raw_user_meta_data->>'odkud',
    u.email_confirmed_at, u.last_sign_in_at,
    diag.kdy, trenink.prvni,
    (SELECT MAX(a.den) FROM akt a WHERE a.user_id = u.id),
    (SELECT COUNT(*) FROM akt a, dnes WHERE a.user_id = u.id AND a.den > dnes.d - 7)::int,
    (SELECT COUNT(*) FROM akt a WHERE a.user_id = u.id)::int,
    COALESCE(odp.n, 0)::int, COALESCE(odp.ok, 0)::int,
    EXISTS (SELECT 1 FROM akt a WHERE a.user_id = u.id AND a.den = (u.created_at AT TIME ZONE 'Europe/Prague')::date + 1),
    CASE
      WHEN up.premium_do > NOW() THEN 'pas'
      WHEN up.is_premium AND (up.trial_expires_at IS NULL OR up.trial_expires_at > NOW()) AND up.stripe_subscription_id IS NOT NULL THEN 'stripe'
      WHEN up.is_premium AND (up.trial_expires_at IS NULL OR up.trial_expires_at > NOW()) AND up.trial_granted_by LIKE 'admin%' THEN 'rucne'
      WHEN up.is_premium AND (up.trial_expires_at IS NULL OR up.trial_expires_at > NOW()) THEN 'zkusebni'
      ELSE 'zdarma' END,
    CASE WHEN up.premium_do > NOW() THEN up.premium_do WHEN up.is_premium THEN up.trial_expires_at END,
    souhl.podminky, souhl.novinky,
    u.raw_user_meta_data->>'prezdivka',
    (SELECT pcl.parent_email FROM parent_child_link pcl WHERE pcl.child_user_id = u.id AND pcl.verified ORDER BY pcl.verified_at DESC NULLS LAST LIMIT 1),
    (SELECT MIN(vp.vytvoreno_at) FROM vysledky_propojeni vp WHERE vp.user_id = u.id AND vp.zruseno_at IS NULL),
    COALESCE((u.raw_app_meta_data->'emaily'->>'odhlaseno')::boolean, FALSE)
  FROM u
  LEFT JOIN trenink ON trenink.user_id = u.id
  LEFT JOIN diag ON diag.user_id = u.id
  LEFT JOIN odp ON odp.user_id = u.id
  LEFT JOIN souhl ON souhl.user_id = u.id
  LEFT JOIN user_premium up ON up.user_id = u.id;
$$;

REVOKE ALL ON FUNCTION admin_zaci() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_zaci() TO service_role;
