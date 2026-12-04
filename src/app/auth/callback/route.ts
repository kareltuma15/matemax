import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { bezpecnyNext, navratPoRegistraci } from "@/lib/bezpecny-next";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/trenink";

  if (code) {
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const isNewUser = Date.now() - new Date(user.created_at).getTime() < 60_000;
        if (isNewUser) {
          // Send welcome email for new Google OAuth registrations
          const fullName = (user.user_metadata?.full_name as string | undefined)
            ?? (user.user_metadata?.name as string | undefined)
            ?? "";
          const firstName = fullName.split(" ")[0] ?? "";
          await fetch(`${origin}/api/welcome-email`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: user.email, firstName, userId: user.id }),
          }).catch(() => {});
          // New user → onboarding (kdo přišel z doporučení po testu nebo z propojení, vrátí se rovnou tam)
          return NextResponse.redirect(`${origin}${navratPoRegistraci(next) ?? "/vitej"}`);
        }
      }
      // Returning user: honor explicit ?next= param; otherwise let client do smart redirect
      const destination = next !== "/trenink" ? (bezpecnyNext(next) ?? "/?login=1") : "/?login=1";
      return NextResponse.redirect(`${origin}${destination}`);
    }
  }

  return NextResponse.redirect(`${origin}/prihlaseni?error=auth_callback_failed`);
}
