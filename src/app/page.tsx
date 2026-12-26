"use client";

import { useState } from "react";
import { ArrowRight, AtSign, Check, LockKeyhole, Mail } from "lucide-react";

const palettes = [
  { name: "Zorza", colors: ["#bd8cff", "#71cfff", "#ff8fc7"], accent: "#bd8cff" },
  { name: "Róż", colors: ["#ff8fc7", "#8fd8ff", "#c5a0ff"], accent: "#ff8fc7" },
  { name: "Ocean", colors: ["#43c6e8", "#668cff", "#82e0ce"], accent: "#43c6e8" },
  { name: "Północ", colors: ["#9a70ff", "#543e9b", "#171326"], accent: "#9a70ff" },
  { name: "Cytrus", colors: ["#d9ef78", "#ffbd72", "#ff8b9b"], accent: "#d9ef78" },
];

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [palette, setPalette] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const active = palettes[palette];

  return (
    <main
      className="min-h-screen bg-[#000] text-[#F5F5F7]"
      style={{ ["--accent" as string]: active.accent }}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-5 sm:px-8 lg:px-14">
        <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.07]">
          <a href="/" className="flex items-center gap-2.5" aria-label="Lunexa — strona główna">
            <span className="flex h-8 w-8 items-center justify-center rounded-[11px] bg-[#F5F5F7] text-base font-semibold tracking-[-0.08em] text-black">
              L
            </span>
            <span className="text-[19px] font-semibold tracking-[-0.07em]">
              lunexa<span className="text-[#86868B]">.</span>
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMode(mode === "signup" ? "login" : "signup")}
            className="text-right text-[13px] text-[#86868B] transition-colors hover:text-[#F5F5F7] sm:text-sm"
          >
            {mode === "signup" ? "Masz już konto? " : "Nie masz jeszcze konta? "}
            <span className="font-medium text-[#F5F5F7] underline decoration-white/30 underline-offset-4">
              {mode === "signup" ? "Zaloguj się" : "Utwórz konto"}
            </span>
          </button>
        </header>

        <section className="relative grid flex-1 items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_ minmax(390px,480px)] lg:gap-20 lg:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.035] blur-[120px]"
          />

          <div className="relative z-10 mx-auto w-full max-w-[580px] lg:mx-0">
            <p className="mb-6 text-[11px] font-medium uppercase tracking-[0.24em] text-[#86868B]">
              Twoja przestrzeń
            </p>
            <h1 className="max-w-[620px] text-[clamp(2.8rem,6vw,5.25rem)] font-semibold leading-[0.99] tracking-[-0.075em]">
              Twoi ludzie.
              <br />
              Twoje chwile.
              <br />
              <span className="text-[#86868B]">Twoja Lunexa.</span>
            </h1>
            <p className="mt-7 max-w-[450px] text-[15px] leading-7 text-[#A1A1A6] sm:text-base">
              Miejsce do dzielenia się tym, co ważne. Poznawaj ludzi, publikuj swoje momenty
              i nadaj swojej przestrzeni własny charakter.
            </p>
            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-[13px] text-[#A1A1A6]">
              <span>Twoja społeczność</span>
              <span>Własne motywy</span>
              <span>Twoje zasady</span>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[480px]">
            <div className="rounded-[28px] border border-white/[0.08] bg-[rgba(255,255,255,0.04)] p-6 shadow-[0_24px_100px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:p-8">
              <div className="mb-7">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#86868B]">
                  {mode === "signup" ? "Dołącz do Lunexy" : "Dobrze Cię widzieć"}
                </p>
                <h2 className="mt-2 text-[27px] font-semibold tracking-[-0.055em]">
                  {mode === "signup" ? "Utwórz konto" : "Zaloguj się"}
                </h2>
                <p className="mt-2 text-sm text-[#86868B]">
                  {mode === "signup"
                    ? "Zacznij tworzyć swoją przestrzeń."
                    : "Wróć do swojej przestrzeni."}
                </p>
              </div>

              <form onSubmit={(event) => event.preventDefault()} className="space-y-5">
                {mode === "signup" && (
                  <label className="block">
                    <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">
                      Nazwa użytkownika
                    </span>
                    <span className="flex h-[54px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                      <AtSign size={17} className="shrink-0 text-[#86868B]" />
                      <input
                        required
                        autoComplete="username"
                        placeholder="twojanazwa"
                        className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]"
                      />
                    </span>
                  </label>
                )}

                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">
                    Adres e-mail
                  </span>
                  <span className="flex h-[54px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                    <Mail size={17} className="shrink-0 text-[#86868B]" />
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      placeholder="twoj@email.com"
                      className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]"
                    />
                  </span>
                </label>

                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">Hasło</span>
                  <span className="flex h-[54px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                    <LockKeyhole size={17} className="shrink-0 text-[#86868B]" />
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      minLength={8}
                      placeholder="Minimum 8 znaków"
                      className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="shrink-0 text-xs text-[#86868B] transition hover:text-[#F5F5F7]"
                    >
                      {showPassword ? "Ukryj" : "Pokaż"}
                    </button>
                  </span>
                </label>

                {mode === "signup" && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl py-1 text-[13px] leading-6 text-[#A1A1A6]">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(event) => setAccepted(event.target.checked)}
                      className="mt-1 h-[17px] w-[17px] shrink-0 cursor-pointer accent-white"
                    />
                    <span>
                      Akceptuję{" "}
                      <a href="/terms" className="text-[#F5F5F7] underline decoration-white/30 underline-offset-4 hover:decoration-white">
                        Regulamin
                      </a>{" "}
                      i{" "}
                      <a href="/privacy" className="text-[#F5F5F7] underline decoration-white/30 underline-offset-4 hover:decoration-white">
                        Politykę prywatności
                      </a>.
                    </span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={mode === "signup" && !accepted}
                  className="group mt-1 flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F5F7] text-[14px] font-semibold text-black transition duration-200 hover:bg-white hover:shadow-[0_8px_30px_rgba(255,255,255,0.12)] disabled:cursor-not-allowed disabled:bg-[#86868B] disabled:text-black/60 disabled:shadow-none"
                >
                  {mode === "signup" ? "Utwórz konto" : "Zaloguj się"}
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </button>
              </form>

              <div className="my-7 h-px bg-white/[0.08]" />

              <div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-[14px] font-medium text-[#F5F5F7]">Kolor Twojej Lunexy</h3>
                    <p className="mt-1 text-xs text-[#86868B]">Wybierz motyw. Zmienisz go w dowolnej chwili.</p>
                  </div>
                  <span className="text-xs text-[#86868B]">{active.name}</span>
                </div>

                <div className="mt-5 flex items-center gap-4">
                  {palettes.map((item, index) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setPalette(index)}
                      aria-label={`Wybierz motyw: ${item.name}`}
                      aria-pressed={palette === index}
                      title={item.name}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#161617] ${palette === index ? "ring-2 ring-white/90 ring-offset-[5px] ring-offset-[#161617]" : "hover:scale-110"}`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${item.colors[0]}, ${item.colors[1]} 58%, ${item.colors[2]})`,
                        }}
                      />
                      {palette === index && <span className="sr-only">Wybrany motyw</span>}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex shrink-0 flex-col gap-3 border-t border-white/[0.07] py-5 text-[11px] text-[#86868B] sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Lunexa. Twoja przestrzeń, Twoje chwile.</span>
          <nav className="flex gap-5">
            <a href="/terms" className="transition hover:text-[#F5F5F7]">Regulamin</a>
            <a href="/privacy" className="transition hover:text-[#F5F5F7]">Prywatność</a>
            <a href="mailto:hello@lunexa.app" className="transition hover:text-[#F5F5F7]">Kontakt</a>
          </nav>
        </footer>
      </div>
    </main>
  );
}
