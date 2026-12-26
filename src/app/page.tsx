"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, AtSign, LockKeyhole, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";

export default function Home() {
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
        const { error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: username.trim().toLowerCase() },
            emailRedirectTo: process.env.NEXT_PUBLIC_SITE_URL,
          },
        });
        if (authError) throw authError;
        setMessage("Konto zostało utworzone. Sprawdź skrzynkę e-mail i potwierdź adres, aby się zalogować.");
        setMode("login");
        setPassword("");
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        setMessage("Zalogowano pomyślnie. Twoja sesja jest aktywna.");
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

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#000] px-5 py-12 text-[#F5F5F7]">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.025] blur-[120px]" />

      <div className="relative z-10 w-full max-w-[420px]">
        <a href="/" className="mb-10 flex items-center justify-center gap-2.5" aria-label="Lunexa — strona główna">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#F5F5F7] text-base font-semibold tracking-[-0.08em] text-black">L</span>
          <span className="text-[21px] font-semibold tracking-[-0.07em]">lunexa<span className="text-[#86868B]">.</span></span>
        </a>

        <section className="rounded-[28px] border border-white/[0.08] bg-[rgba(255,255,255,0.04)] p-6 shadow-[0_24px_100px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:p-9">
          <div className="mb-8 text-center">
            <h1 className="text-[28px] font-semibold tracking-[-0.055em]">
              {isSignup ? "Utwórz konto" : isForgot ? "Odzyskaj hasło" : isReset ? "Nowe hasło" : "Zaloguj się"}
            </h1>
            <p className="mt-2 text-sm text-[#86868B]">
              {isSignup ? "Dołącz do Lunexy i utwórz swoją przestrzeń." : isForgot ? "Wyślemy Ci link do zmiany hasła." : isReset ? "Wybierz nowe, bezpieczne hasło." : "Wróć do swojej przestrzeni."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isSignup && (
              <label className="block">
                <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">Nazwa użytkownika</span>
                <span className="flex h-[56px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                  <AtSign size={17} className="shrink-0 text-[#86868B]" />
                  <input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]+" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="twojanazwa" className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]" />
                </span>
                <span className="mt-1.5 block text-xs text-[#86868B]">3–24 znaki: litery, cyfry, kropka lub podkreślenie.</span>
              </label>
            )}

            {!isReset && (
              <label className="block">
                <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">Adres e-mail</span>
                <span className="flex h-[56px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                  <Mail size={17} className="shrink-0 text-[#86868B]" />
                  <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="twoj@email.com" className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]" />
                </span>
              </label>
            )}

            {!isForgot && (
              <label className="block">
                <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">{isReset ? "Nowe hasło" : "Hasło"}</span>
                <span className="flex h-[56px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                  <LockKeyhole size={17} className="shrink-0 text-[#86868B]" />
                  <input required type={showPassword ? "text" : "password"} minLength={8} autoComplete={isSignup || isReset ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 znaków" className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="shrink-0 text-xs text-[#86868B] transition hover:text-[#F5F5F7]">{showPassword ? "Ukryj" : "Pokaż"}</button>
                </span>
              </label>
            )}

            {isSignup && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl py-1 text-[13px] leading-6 text-[#A1A1A6]">
                <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 h-[18px] w-[18px] shrink-0 cursor-pointer accent-white" />
                <span>Akceptuję <a href="/terms" className="text-[#F5F5F7] underline decoration-white/30 underline-offset-4">Regulamin</a> i <a href="/privacy" className="text-[#F5F5F7] underline decoration-white/30 underline-offset-4">Politykę prywatności</a>.</span>
              </label>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.08] px-4 py-3 text-sm text-red-200">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm leading-6 text-[#D1D1D6]">{message}</p>}

            <button type="submit" disabled={busy || (isSignup && !accepted)} className="group mt-2 flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F5F7] text-[14px] font-semibold text-black transition duration-200 hover:bg-white hover:shadow-[0_8px_30px_rgba(255,255,255,0.12)] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Chwila..." : isSignup ? "Utwórz konto" : isForgot ? "Wyślij link" : isReset ? "Zapisz nowe hasło" : "Zaloguj się"}
              {!busy && <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />}
            </button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-3 text-[13px]">
            {mode === "login" && (
              <>
                <button type="button" onClick={() => changeMode("forgot")} className="text-[#A1A1A6] transition hover:text-white">Nie pamiętasz hasła?</button>
                <p className="text-[#86868B]">Nie masz jeszcze konta? <button type="button" onClick={() => changeMode("signup")} className="font-medium text-[#F5F5F7] underline decoration-white/30 underline-offset-4">Utwórz konto</button></p>
              </>
            )}
            {mode === "signup" && <p className="text-[#86868B]">Masz już konto? <button type="button" onClick={() => changeMode("login")} className="font-medium text-[#F5F5F7] underline decoration-white/30 underline-offset-4">Zaloguj się</button></p>}
            {(mode === "forgot" || mode === "reset") && <button type="button" onClick={() => changeMode("login")} className="font-medium text-[#F5F5F7] underline decoration-white/30 underline-offset-4">Wróć do logowania</button>}
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-[#86868B]">© {new Date().getFullYear()} Lunexa</p>
      </div>
    </main>
  );
}
