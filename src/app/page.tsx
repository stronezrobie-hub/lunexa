"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMessage("Ustaw nowe hasło do swojego konta.");
        setError("");
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  function changeMode(next: Mode) {
    setMode(next);
    setMessage("");
    setError("");
    setPassword("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    const supabase = createClient();
    if (!supabase) {
      setError("Brakuje konfiguracji Supabase. Spróbuj ponownie później.");
      setBusy(false);
      return;
    }

    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: username.trim().toLowerCase() },
            emailRedirectTo: process.env.NEXT_PUBLIC_SITE_URL,
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace("/home");
          router.refresh();
          return;
        }
        setMessage("Konto zostało utworzone. Sprawdź skrzynkę e-mail i potwierdź adres, aby się zalogować.");
        setMode("login");
        setPassword("");
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.replace("/home");
        router.refresh();
        return;
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/`,
        });
        if (authError) throw authError;
        setMessage("Jeśli konto z tym adresem istnieje, wyślemy wiadomość z linkiem do zmiany hasła.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Hasło zostało zmienione. Możesz się teraz zalogować.");
        await supabase.auth.signOut();
        setMode("login");
        setPassword("");
      }
    } catch (caught) {
      const authError = caught as { message?: string };
      setError(authError.message || "Wystąpił nieoczekiwany błąd. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const isRecovery = isForgot || isReset;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#08090c] px-4 py-10 text-[#f5f5f7]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(83,111,255,0.12),transparent_48%)]" />

      <div className="relative z-10 flex w-full max-w-[390px] flex-col items-center">
        <section className="w-full border border-white/[0.12] bg-[#0d0e12] px-7 pb-7 pt-9 shadow-[0_24px_80px_rgba(0,0,0,0.42)] sm:px-10">
          <a href="/" className="mb-7 flex items-center justify-center gap-2.5" aria-label="Lunexa — strona główna">
            <img src="/lunexa-mark.svg" alt="" className="h-10 w-10" />
            <span className="text-[27px] font-semibold tracking-[-0.075em]">lunexa<span className="text-[#8290ff]">.</span></span>
          </a>

          <div className="mb-6 text-center">
            <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-[#f5f5f7]">
              {isSignup ? "Utwórz konto" : isForgot ? "Nie pamiętasz hasła?" : isReset ? "Ustaw nowe hasło" : "Zaloguj się"}
            </h1>
            <p className="mt-1.5 text-[13px] leading-5 text-[#858894]">
              {isSignup ? "Twoje konto będzie prywatne. Samodzielnie zdecydujesz, co i komu udostępniasz." : isForgot ? "Podaj adres e-mail powiązany z kontem." : isReset ? "Wybierz nowe hasło do swojego konta." : "Wróć do ludzi i treści, które są dla Ciebie ważne."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {isSignup && (
              <label className="block">
                <span className="sr-only">Nazwa użytkownika</span>
                <input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]+" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nazwa użytkownika" className="h-11 w-full rounded-[4px] border border-white/[0.13] bg-[#17181e] px-3 text-[13px] text-white outline-none transition placeholder:text-[#777b88] focus:border-[#6578ff]" />
                <span className="mt-1.5 block px-1 text-[11px] text-[#777b88]">3–24 znaki: litery, cyfry, kropka lub podkreślenie.</span>
              </label>
            )}

            {!isReset && (
              <label className="block">
                <span className="sr-only">Adres e-mail</span>
                <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Adres e-mail" className="h-11 w-full rounded-[4px] border border-white/[0.13] bg-[#17181e] px-3 text-[13px] text-white outline-none transition placeholder:text-[#777b88] focus:border-[#6578ff]" />
              </label>
            )}

            {!isForgot && (
              <label className="block">
                <span className="sr-only">{isReset ? "Nowe hasło" : "Hasło"}</span>
                <span className="flex h-11 items-center rounded-[4px] border border-white/[0.13] bg-[#17181e] transition focus-within:border-[#6578ff]">
                  <input required type={showPassword ? "text" : "password"} minLength={8} autoComplete={isSignup || isReset ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isReset ? "Nowe hasło" : "Hasło"} className="h-full min-w-0 flex-1 bg-transparent px-3 text-[13px] text-white outline-none placeholder:text-[#777b88]" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="h-full px-3 text-[11px] font-semibold text-[#b8bdcc] transition hover:text-white">{showPassword ? "Ukryj" : "Pokaż"}</button>
                </span>
              </label>
            )}

            {isSignup && (
              <label className="flex cursor-pointer items-start gap-2.5 px-1 py-1 text-[11px] leading-[1.65] text-[#9a9daa]">
                <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#7182ff]" />
                <span>Akceptuję <a href="/terms" className="font-medium text-[#d9ddff] hover:underline">Regulamin</a> i <a href="/privacy" className="font-medium text-[#d9ddff] hover:underline">Politykę prywatności</a>.</span>
              </label>
            )}

            {error && <p role="alert" className="rounded-[4px] border border-red-400/20 bg-red-400/[0.08] px-3 py-2.5 text-xs leading-5 text-red-200">{error}</p>}
            {message && <p role="status" className="rounded-[4px] border border-[#7182ff]/20 bg-[#7182ff]/[0.08] px-3 py-2.5 text-xs leading-5 text-[#dce0ff]">{message}</p>}

            <button type="submit" disabled={busy || (isSignup && !accepted)} className="mt-2 flex h-10 w-full items-center justify-center rounded-[5px] bg-[#6478f5] px-4 text-[13px] font-semibold text-white transition hover:bg-[#7587ff] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Chwila..." : isSignup ? "Utwórz konto" : isForgot ? "Wyślij link do zmiany hasła" : isReset ? "Zapisz nowe hasło" : "Zaloguj się"}
            </button>
          </form>

          {!isRecovery && (
            <>
              <div className="my-6 flex items-center gap-4" aria-label="lub">
                <span className="h-px flex-1 bg-white/[0.13]" />
                <span className="text-[10px] font-semibold tracking-[0.16em] text-[#777b88]">LUB</span>
                <span className="h-px flex-1 bg-white/[0.13]" />
              </div>
              {mode === "login" && (
                <button type="button" onClick={() => changeMode("forgot")} className="block w-full text-center text-[12px] font-medium text-[#b8bdcc] transition hover:text-white">Nie pamiętasz hasła?</button>
              )}
              {mode === "signup" && (
                <p className="text-center text-[11px] leading-5 text-[#858894]">Tworząc konto, dołączasz do społeczności Lunexy.</p>
              )}
            </>
          )}

          {isRecovery && (
            <button type="button" onClick={() => changeMode("login")} className="mt-5 block w-full text-center text-[12px] font-medium text-[#c5cbff] hover:text-white">Wróć do logowania</button>
          )}
        </section>

        {!isRecovery && (
          <section className="mt-3 w-full border border-white/[0.12] bg-[#0d0e12] px-5 py-4 text-center">
            <p className="text-[12px] text-[#a2a5b1]">
              {mode === "login" ? "Nie masz jeszcze konta?" : "Masz już konto?"}{" "}
              <button type="button" onClick={() => changeMode(mode === "login" ? "signup" : "login")} className="font-semibold text-[#8290ff] transition hover:text-[#aab3ff]">
                {mode === "login" ? "Zarejestruj się" : "Zaloguj się"}
              </button>
            </p>
          </section>
        )}

        <p className="mt-7 text-center text-[10px] tracking-wide text-[#666a76]">© {new Date().getFullYear()} Lunexa</p>
      </div>
    </main>
  );
}
