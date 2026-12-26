"use client";

import { useState } from "react";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";

export default function Home() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#000] px-5 py-12 text-[#F5F5F7]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.025] blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-[420px]">
        <a
          href="/"
          className="mb-10 flex items-center justify-center gap-2.5"
          aria-label="Lunexa — strona główna"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#F5F5F7] text-base font-semibold tracking-[-0.08em] text-black">
            L
          </span>
          <span className="text-[21px] font-semibold tracking-[-0.07em]">
            lunexa<span className="text-[#86868B]">.</span>
          </span>
        </a>

        <section className="rounded-[28px] border border-white/[0.08] bg-[rgba(255,255,255,0.04)] p-6 shadow-[0_24px_100px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:p-9">
          <div className="mb-8 text-center">
            <h1 className="text-[28px] font-semibold tracking-[-0.055em]">
              Zaloguj się
            </h1>
            <p className="mt-2 text-sm text-[#86868B]">
              Wróć do swojej przestrzeni.
            </p>
          </div>

          <form onSubmit={(event) => event.preventDefault()} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">
                Adres e-mail
              </span>
              <span className="flex h-[56px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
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
              <span className="mb-2 block text-[13px] font-medium text-[#D1D1D6]">
                Hasło
              </span>
              <span className="flex h-[56px] items-center gap-3 rounded-[14px] border border-white/[0.1] bg-black/25 px-4 transition focus-within:border-white/40 focus-within:ring-2 focus-within:ring-white/[0.08]">
                <LockKeyhole size={17} className="shrink-0 text-[#86868B]" />
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Wpisz hasło"
                  className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#F5F5F7] outline-none placeholder:text-[#86868B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="shrink-0 text-xs text-[#86868B] transition hover:text-[#F5F5F7]"
                >
                  {showPassword ? "Ukryj" : "Pokaż"}
                </button>
              </span>
            </label>

            <button
              type="submit"
              className="group mt-2 flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F5F7] text-[14px] font-semibold text-black transition duration-200 hover:bg-white hover:shadow-[0_8px_30px_rgba(255,255,255,0.12)]"
            >
              Zaloguj się
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>
        </section>

        <p className="mt-6 text-center text-xs text-[#86868B]">
          © {new Date().getFullYear()} Lunexa
        </p>
      </div>
    </main>
  );
}
