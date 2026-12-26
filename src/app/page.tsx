"use client";

import { useMemo, useState } from "react";
import { ArrowRight, AtSign, Check, ChevronDown, Compass, Heart, ImagePlus, LockKeyhole, Mail, MessageCircle, Palette, ShieldCheck, Sparkles, Users, WandSparkles } from "lucide-react";

const palettes = [
  { name: "Aurora", colors: ["#bd8cff", "#71cfff", "#ff8fc7"], accent: "#bd8cff" },
  { name: "Cotton Candy", colors: ["#ff8fc7", "#8fd8ff", "#c5a0ff"], accent: "#ff8fc7" },
  { name: "Ocean", colors: ["#43c6e8", "#668cff", "#82e0ce"], accent: "#43c6e8" },
  { name: "Midnight", colors: ["#9a70ff", "#543e9b", "#171326"], accent: "#9a70ff" },
  { name: "Citrus", colors: ["#d9ef78", "#ffbd72", "#ff8b9b"], accent: "#d9ef78" },
];

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [palette, setPalette] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const active = palettes[palette];
  const previewStyle = useMemo(() => ({ ["--accent" as string]: active.accent }), [active]);

  return (
    <main className="lunexa-bg min-h-screen overflow-hidden" style={previewStyle}>
      <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col px-5 py-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <a href="#" className="flex items-center gap-3" aria-label="Lunexa home">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-400 via-fuchsia-400 to-sky-300 text-lg font-black text-[#171020] shadow-lg shadow-violet-950/40">L</div>
            <span className="text-xl font-semibold tracking-[-0.06em]">lunexa<span className="text-violet-300">.</span></span>
          </a>
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-xs text-zinc-400 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" /> Your space, your colors
          </div>
          <button onClick={() => setMode(mode === "signup" ? "login" : "signup")} className="text-sm text-zinc-300 transition hover:text-white">
            {mode === "signup" ? "Masz już konto?" : "Nie masz jeszcze konta?"} <span className="font-semibold text-violet-300">{mode === "signup" ? "Zaloguj się" : "Dołącz do nas"}</span>
          </button>
        </header>

        <section className="grid flex-1 items-center gap-14 py-14 lg:grid-cols-[1.05fr_.95fr] lg:gap-20 lg:py-10">
          <div className="relative z-10 mx-auto w-full max-w-[610px]">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-3.5 py-2 text-xs font-medium text-violet-200">
              <Sparkles size={14} /> Poznaj swoją nową przestrzeń
            </div>
            <h1 className="max-w-[650px] text-5xl font-semibold leading-[1.03] tracking-[-0.065em] sm:text-6xl xl:text-[76px]">
              Twoi ludzie.<br />Twoje chwile.<br /><span className="bg-gradient-to-r from-violet-300 via-pink-300 to-sky-300 bg-clip-text text-transparent">Twoja Lunexa.</span>
            </h1>
            <p className="mt-7 max-w-[510px] text-base leading-7 text-zinc-400 sm:text-lg">
              Miejsce do dzielenia się tym, co ważne. Poznawaj ludzi, publikuj swoje momenty i stwórz wygląd aplikacji dokładnie po swojemu.
            </p>
            <div className="mt-9 flex flex-wrap gap-3 text-sm text-zinc-300">
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2.5"><Users size={15} className="text-violet-300" /> Twoja społeczność</span>
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2.5"><Palette size={15} className="text-pink-300" /> Własne motywy</span>
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2.5"><ShieldCheck size={15} className="text-sky-300" /> Konto pod kontrolą</span>
            </div>
            <div className="mt-14 hidden max-w-[440px] grid-cols-3 gap-3 md:grid">
              {["#bd8cff", "#71cfff", "#ff8fc7"].map((c, i) => <div key={c} className="h-1 rounded-full" style={{ background: c, opacity: i === palette % 3 ? 1 : .35 }} />)}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[500px]">
            <div className="absolute -left-16 top-12 h-48 w-48 rounded-full bg-violet-500/20 blur-[90px]" />
            <div className="absolute -right-10 bottom-10 h-48 w-48 rounded-full bg-sky-500/15 blur-[90px]" />
            <div className="glass soft-shadow relative overflow-hidden rounded-[30px] p-5 sm:p-7">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[.18em] text-zinc-500">{mode === "signup" ? "Nowy początek" : "Witaj ponownie"}</p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight">{mode === "signup" ? "Utwórz konto" : "Zaloguj się"}</h2>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-violet-200"><WandSparkles size={19} /></div>
              </div>

              <form onSubmit={(e) => e.preventDefault()} className="space-y-3.5">
                {mode === "signup" && <label className="block"><span className="mb-2 block text-xs font-medium text-zinc-400">Nazwa użytkownika</span><div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 focus-within:border-violet-300/50"><AtSign size={17} className="text-zinc-500" /><input required placeholder="twojanazwa" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-zinc-600" /></div></label>}
                <label className="block"><span className="mb-2 block text-xs font-medium text-zinc-400">Adres e-mail</span><div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 focus-within:border-violet-300/50"><Mail size={17} className="text-zinc-500" /><input required type="email" placeholder="twoj@email.com" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-zinc-600" /></div></label>
                <label className="block"><span className="mb-2 block text-xs font-medium text-zinc-400">Hasło</span><div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 focus-within:border-violet-300/50"><LockKeyhole size={17} className="text-zinc-500" /><input required type={showPassword ? "text" : "password"} placeholder="Minimum 8 znaków" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-zinc-600" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="text-xs text-zinc-500 hover:text-zinc-200">{showPassword ? "Ukryj" : "Pokaż"}</button></div></label>
                {mode === "signup" && <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-5 text-zinc-400"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 accent-violet-400" />Akceptuję <a href="/terms" className="text-violet-300 hover:underline">Regulamin</a> i <a href="/privacy" className="text-violet-300 hover:underline">Politykę prywatności</a>.</label>}
                <button disabled={mode === "signup" && !accepted} className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-300 font-semibold text-[#171020] shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
                  {mode === "signup" ? "Utwórz konto" : "Zaloguj się"} <ArrowRight size={17} className="transition group-hover:translate-x-1" />
                </button>
              </form>
              <div className="my-5 flex items-center gap-3"><div className="h-px flex-1 bg-white/10" /><span className="text-[10px] uppercase tracking-[.16em] text-zinc-600">personalizacja</span><div className="h-px flex-1 bg-white/10" /></div>
              <div className="rounded-2xl border border-white/[0.08] bg-black/15 p-4">
                <div className="mb-3 flex items-center justify-between"><div><p className="text-sm font-medium">Wybierz klimat</p><p className="mt-0.5 text-xs text-zinc-500">Motyw możesz zmienić później.</p></div><Palette size={17} className="text-violet-300" /></div>
                <div className="flex flex-wrap gap-2">
                  {palettes.map((p, i) => <button key={p.name} type="button" onClick={() => setPalette(i)} aria-label={p.name} title={p.name} className={`flex h-10 items-center gap-2 rounded-full border px-3 transition ${palette === i ? "border-white/40 bg-white/10" : "border-white/10 bg-transparent hover:bg-white/5"}`}><span className="flex -space-x-1.5">{p.colors.map(c => <span key={c} className="h-4 w-4 rounded-full border border-black/30" style={{ background: c }} />)}</span>{palette === i && <Check size={13} className="text-white" />}</button>)}
                </div>
              </div>
              <p className="mt-5 text-center text-[11px] leading-5 text-zinc-600">To wstępny podgląd interfejsu. Rejestracja i logowanie zostaną aktywowane po podłączeniu Supabase.</p>
            </div>
            <div className="glass absolute -bottom-6 -left-7 hidden items-center gap-3 rounded-2xl px-4 py-3 shadow-xl sm:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-300 to-violet-400 text-[#21152c]"><Heart size={17} fill="currentColor" /></div>
              <div><p className="text-xs font-semibold">Bądź sobą</p><p className="text-[10px] text-zinc-500">Każdy kolor ma swoją historię</p></div>
            </div>
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-white/[0.07] py-5 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Lunexa. Twórz swoją przestrzeń.</span>
          <div className="flex gap-5"><a href="/terms" className="hover:text-zinc-300">Regulamin</a><a href="/privacy" className="hover:text-zinc-300">Prywatność</a><a href="mailto:hello@lunexa.app" className="hover:text-zinc-300">Kontakt</a></div>
        </footer>
      </div>
    </main>
  );
}
