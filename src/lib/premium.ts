"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { reportDbError } from "@/lib/db-error";
import { pasPlati } from "@/lib/pas";

export function usePremium() {
  const [isPremium, setIsPremium] = useState(false);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);
  /** Pas do přijímaček: do kdy platí (null = bez pasu) */
  const [pasDo, setPasDo] = useState<string | null>(null);
  /** Platí měsíčně (má předplatné ve Stripe) */
  const [mesicne, setMesicne] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id;
      if (!uid) { setLoading(false); return; }
      supabase!
        .from("user_premium")
        .select("*")
        .eq("user_id", uid)
        .maybeSingle()
        .then(({ data: row }) => {
          setMesicne(!!row?.stripe_subscription_id);
          // Pas do přijímaček platí: Premium bez ohledu na předplatné
          if (pasPlati(row?.premium_do)) {
            setPasDo(row!.premium_do as string);
            setIsPremium(true);
            setLoading(false);
            return;
          }
          // Pas skončil: Premium končí (nové měsíční předplatné by datum pasu smazalo; server uklízí i denní úlohou)
          if (row?.premium_do && row.is_premium) {
            setIsPremium(false);
            setLoading(false);
            supabase!.from("user_premium").update({ is_premium: false }).eq("user_id", uid)
              .then(({ error }) => reportDbError("user_premium.pas_konec", error));
            return;
          }
          if (row?.is_premium) {
            const trialExpiry = row.trial_expires_at ? new Date(row.trial_expires_at) : null;
            const now = new Date();
            if (trialExpiry && trialExpiry > now) {
              const msLeft = trialExpiry.getTime() - now.getTime();
              setTrialDaysLeft(Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
              setIsPremium(true);
            } else if (!trialExpiry) {
              // Paid premium (no expiry)
              setIsPremium(true);
            } else {
              // Trial expired — revoke
              setIsPremium(false);
              supabase!.from("user_premium")
                .update({ is_premium: false })
                .eq("user_id", uid)
                .then(({ error }) => reportDbError("user_premium.revoke", error));
            }
          } else {
            setIsPremium(false);
          }
          setLoading(false);
        });
    });
  }, []);

  return { isPremium, trialDaysLeft, pasDo, mesicne, loading };
}
