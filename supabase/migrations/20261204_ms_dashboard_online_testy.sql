-- MS Dashboard: k počtům z 19. 10. přibudou počty online testu nanečisto (Karel schválil 30. 11. 2026).
-- Pořád JEN POČTY: žádná jména, e-maily, fotky archů ani body dětí.
-- Kontrola tajného klíče a klíče registrations / active_30d / premium zůstávají beze změny.
-- Spustit v Supabase: SQL Editor → New query → vložit celé → Run. Jen přepíše funkci, žádná data nemění.
--
-- online_tests = jeden řádek na online termín (den testu podle pražského času) × třídu, termíny od 1. 9. 2026
--                napojené na Vyhodnocení testů (dnes 12. 12. za 5. a 9. třídu):
--   registered = přihlášky se zaplacenou platbou (payment_status = 'paid'; vrácené mají 'refunded', čekající 'pending').
--                Nepočítá se: zkouška zdarma (vysledky_zkouska nebo cena 0 Kč), testovací účty (app_metadata.testovaci)
--                a admin (admin_role).
--   paid_czk   = registered × cena termínu v Kč (Stripe účtuje přesně cenu termínu, vrácené platby nejsou 'paid').
--   started    = kolik z nich klepnulo Začít (online_test_submissions.zacatek_at).
--   submitted  = kolik odevzdalo arch (online_test_submissions.submitted_at = první nahrání archu).
--   results_sent se neposílá: hodnocení rodinám posílá Vyhodnocení testů, MateMax o něm neví (doplnění Karla 2. 12.).
-- online_admin_url = přehled online testu v adminu MateMaxu (bez tokenů, otevře se jen adminovi).

create or replace function public.ms_dashboard_stats(p_key text)
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex') <> 'c27afdb67c46cc5948f7c29b5298d0a3e1ad45f15b9e8af0c82e98e7f66e2333' then
    raise exception 'nepovoleno' using errcode = '42501';
  end if;
  return json_build_object(
    'registrations', (select count(*) from auth.users),
    'active_30d',    (select count(distinct user_id) from public.sessions where date >= current_date - 30),
    'premium',       (select count(*) from public.user_premium where is_premium = true and stripe_subscription_id is not null),
    'online_tests',  coalesce((
      select json_agg(json_build_object(
               'day',        r.den,
               'grade',      r.trida,
               'registered', r.registered,
               'paid_czk',   r.paid_czk,
               'started',    r.started,
               'submitted',  r.submitted
             ) order by r.den, r.trida desc)
      from (
        select to_char(s.scheduled_at at time zone 'Europe/Prague', 'YYYY-MM-DD') as den,
               s.trida::text                                                     as trida,
               count(e.id)                                                       as registered,
               coalesce(sum(case when e.id is not null then s.price_czk end), 0) as paid_czk,
               count(sub.zacatek_at)                                             as started,
               count(sub.submitted_at)                                           as submitted
        from public.online_test_sessions s
        left join public.online_test_enrollments e
               on e.session_id = s.id
              and e.payment_status = 'paid'
              and not exists (select 1 from auth.users au
                              where au.id = e.user_id
                                and coalesce((au.raw_app_meta_data->>'testovaci')::boolean, false))
              and not exists (select 1 from public.admin_role ar where ar.user_id = e.user_id)
        left join public.online_test_submissions sub on sub.enrollment_id = e.id
        where s.scheduled_at >= timestamptz '2026-09-01 00:00:00+02'
          and s.vysledky_g is not null          -- jen online testy nanečisto napojené na Vyhodnocení (ne zářijový zkušební termín za 20 Kč)
          and s.vysledky_zkouska = false
          and s.price_czk > 0
        group by 1, 2
      ) r
    ), '[]'::json),
    'online_admin_url', 'https://matemax.matematika-snadno.cz/admin/testy/online'
  );
end $$;

revoke all on function public.ms_dashboard_stats(text) from public;
grant execute on function public.ms_dashboard_stats(text) to anon, authenticated;

-- Ověření po spuštění (obě volání musí dál skončit chybou „nepovoleno“):
--   select public.ms_dashboard_stats('spatny-klic');
--   select public.ms_dashboard_stats(null);
