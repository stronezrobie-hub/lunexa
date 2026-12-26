import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./sign-out-button";

const navigation = [
  { label: "Strona główna", mark: "⌂", active: true },
  { label: "Odkrywaj", mark: "◈", active: false },
  { label: "Powiadomienia", mark: "◎", active: false },
  { label: "Wiadomości", mark: "↗", active: false },
  { label: "Mój profil", mark: "○", active: false },
];

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const username = typeof user.user_metadata?.username === "string"
    ? user.user_metadata.username
    : user.email?.split("@")[0] ?? "użytkowniku";

  return (
    <main className="lunexa-bg min-h-screen text-[#F5F5F7]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px]">
        <aside className="hidden w-[238px] shrink-0 flex-col border-r border-white/[0.08] px-5 py-7 md:flex">
          <Link href="/home" className="mb-12 px-3 text-[27px] font-semibold tracking-[-0.075em]">
            lunexa<span className="text-[#B99AFF]">.</span>
          </Link>

          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#777382]">
            Menu
          </p>
          <nav aria-label="Menu główne" className="space-y-1">
            {navigation.map((item) => (
              <div
                key={item.label}
                aria-current={item.active ? "page" : undefined}
                aria-disabled={!item.active}
                title={item.active ? undefined : "Ta sekcja będzie dostępna wkrótce"}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] transition-colors ${
                  item.active
                    ? "border border-white/[0.09] bg-white/[0.09] font-medium text-white"
                    : "cursor-default text-[#777482]"
                }`}
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-base ${
                  item.active ? "bg-[#B99AFF]/15 text-[#C7AEFF]" : "bg-white/[0.04] text-[#777482]"
                }`} aria-hidden="true">
                  {item.mark}
                </span>
                <span>{item.label}</span>
                {!item.active && (
                  <span className="ml-auto text-[9px] uppercase tracking-wider text-[#666170]">Wkrótce</span>
                )}
              </div>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3">
            <p className="truncate text-sm font-medium text-white">{username}</p>
            <p className="mt-1 text-[11px] text-[#858190]">Twoje konto Lunexa</p>
            <div className="mt-3 border-t border-white/[0.08] pt-3">
              <SignOutButton />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-white/[0.08] px-5 py-5 sm:px-8 md:px-10">
            <Link href="/home" className="text-2xl font-semibold tracking-[-0.075em] md:hidden">
              lunexa<span className="text-[#B99AFF]">.</span>
            </Link>
            <div className="hidden md:block">
              <p className="text-xs text-[#8D8998]">Twoja przestrzeń</p>
              <p className="mt-1 text-sm font-medium text-white">Strona główna</p>
            </div>
            <div className="md:hidden">
              <SignOutButton />
            </div>
            <div className="hidden items-center gap-3 md:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-xs text-[#A6A1B0]">Konto aktywne</span>
            </div>
          </header>

          <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16 md:px-10 md:py-20">
            <section>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#B99AFF]">
                Twoja przestrzeń
              </p>
              <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] sm:text-5xl lg:text-6xl">
                Witaj w Lunexie, <span className="text-[#C4A9FF]">{username}</span>.
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-[#A5A1AE] sm:text-base">
                Twoje konto jest aktywne. To początek Twojej własnej przestrzeni społecznościowej.
              </p>
            </section>

            <section className="mt-14 grid gap-4 sm:grid-cols-2">
              <div className="glass soft-shadow rounded-2xl p-6 sm:p-7">
                <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-xl bg-[#B99AFF]/15 text-lg text-[#C7AEFF]">✦</div>
                <h2 className="text-lg font-medium tracking-tight">Twoje miejsce w sieci</h2>
                <p className="mt-2 text-sm leading-6 text-[#96919F]">
                  Wkrótce znajdziesz tutaj posty, aktualności i osoby, które warto poznać.
                </p>
              </div>
              <div className="glass rounded-2xl p-6 sm:p-7">
                <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400/10 text-lg text-sky-300">⌘</div>
                <h2 className="text-lg font-medium tracking-tight">Dostosuj Lunexę</h2>
                <p className="mt-2 text-sm leading-6 text-[#96919F]">
                  Personalizacja profilu i kolorystycznego motywu będzie dostępna w ustawieniach.
                </p>
              </div>
            </section>

            <p className="mt-10 text-xs text-[#686473]">
              Lunexa <span className="text-[#B99AFF]">·</span> Your world. Your colors. Your people.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
