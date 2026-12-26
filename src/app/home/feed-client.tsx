"use client";

import { useState } from "react";
import {
  Bookmark, Check, Compass, Heart, Home, ImagePlus, MessageCircle, MoreHorizontal, Plus, PlusSquare, Search, Send, SlidersHorizontal, UserRound, X
} from "lucide-react";
import SignOutButton from "./sign-out-button";

type Post = {
  id: number;
  username: string;
  name: string;
  verified?: boolean;
  time: string;
  text: string;
  likes: number;
  comments: number;
  image?: string;
  imageAlt?: string;
};

const initialPosts: Post[] = [
  {
    id: 3,
    username: "mateuszek11",
    name: "Mateusz",
    time: "teraz",
    text: `Siema! Przepraszam, że tak długo mnie nie było, ale nie oznacza to, że nic się nie dzieje!

Pracuję nad zupełnie nowym projektem, który będzie inspirowany platformami społecznościowymi, takimi jak Instagram, ale będzie miał swój własny, wyjątkowy charakter.

Na razie nie chcę zdradzać zbyt wielu szczegółów. Mogę jednak powiedzieć, że będzie to coś naprawdę wyjątkowego! Pierwsze szkice i wizualizacje powinny pojawić się już za kilka dni, więc możecie powoli zacząć wyczekiwać!

Chcę stworzyć miejsce, które będzie przede wszystkim WASZYM światem, a nie tylko moim projektem. Nie chcę, żebyście byli jedynie użytkownikami strony. Chcę, żebyście mieli realny wpływ na jej rozwój!

Będziecie mogli tworzyć własne motywy kolorystyczne, personalizować wygląd strony i dostosowywać ją do własnych upodobań. Wasze pomysły i sugestie również będą mile widziane!

I co najważniejsze – WSZYSTKO BĘDZIE CAŁKOWICIE DARMOWE!

Nie chcę budować tego projektu wyłącznie samodzielnie. Chcę, żebyście Wy również byli jego częścią. Żebyśmy wspólnie tworzyli miejsce, w którym każdy będzie mógł poczuć się dobrze.

Dlatego zostawiajcie komentarze, dzielcie się pomysłami i piszcie, co chcielibyście zobaczyć na takiej platformie!

To dopiero początek, ale mam nadzieję, że wspólnie stworzymy coś naprawdę wyjątkowego.

DO ZOBACZENIA JUŻ NIEDŁUGO!`,
    likes: 0,
    comments: 0,
  },
  {
    id: 1,
    username: "lunexa",
    name: "Lunexa",
    verified: true,
    time: "2 godz.",
    text: "Witaj w Lunexie. To miejsce na Twoje pomysły, codzienne chwile i rozmowy z ludźmi, którzy nadają im znaczenie. Dobrze, że jesteś.",
    likes: 128,
    comments: 18,
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Spokojny górski krajobraz nad jeziorem o zachodzie słońca",
  },
  {
    id: 2,
    username: "kuba.jpg",
    name: "Kuba",
    time: "5 godz.",
    text: "Mała ucieczka od codzienności. Czasem wystarczy znaleźć spokojną drogę i po prostu iść przed siebie.",
    likes: 46,
    comments: 7,
    image: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Leśny krajobraz i dzika przyroda",
  },
];

const people = {
  lunexa: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=85",
  ola: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=160&h=160&q=85",
  kuba: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=85",
  marta: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=160&h=160&q=85",
  daily: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&h=160&q=85",
};

const stories = [
  { username: "Twoja relacja", own: true, avatar: undefined },
  { username: "lunexa", own: false, avatar: people.lunexa },
  { username: "ola.nowak", own: false, avatar: people.ola },
  { username: "kuba.jpg", own: false, avatar: people.kuba },
  { username: "marta.w", own: false, avatar: people.marta },
  { username: "daily.frames", own: false, avatar: people.daily },
];

const suggestions = [
  { username: "ola.nowak", detail: "Twórca", avatar: people.ola },
  { username: "kuba.jpg", detail: "Fotografia i podróże", avatar: people.kuba },
  { username: "marta.w", detail: "Oficjalny profil", avatar: people.marta },
  { username: "daily.frames", detail: "Magazyn kreatywny", avatar: people.daily },
];

const navItems = [
  { label: "Strona główna", icon: Home, active: true },
  { label: "Personalizacja", icon: SlidersHorizontal },
  { label: "Szukaj", icon: Search },
  { label: "Odkrywaj", icon: Compass },
  { label: "Wiadomości", icon: Send },
  { label: "Powiadomienia", icon: Heart },
  { label: "Utwórz", icon: PlusSquare },
  { label: "Profil", icon: UserRound },
];

function Avatar({
  src,
  initials,
  small = false,
  alt = "",
}: {
  src?: string;
  initials: string;
  small?: boolean;
  alt?: string;
}) {
  const size = small ? "h-8 w-8" : "h-10 w-10";
  return (
    <div className={"flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#242424] font-medium text-[#e7e7e7] ring-1 ring-white/10 " + size}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <span className={small ? "text-[10px]" : "text-xs"}>{initials}</span>
      )}
    </div>
  );
}

function postAvatar(username: string) {
  if (username === "lunexa") return people.lunexa;
  if (username === "kuba.jpg") return people.kuba;
  if (username === "ola.nowak") return people.ola;
  if (username === "marta.w") return people.marta;
  return undefined;
}

type ThemeData = { mode?: "dark" | "light" | "system"; background_color?: string; surface_color?: string; text_color?: string; accent_color?: string; secondary_color?: string; preferences?: Record<string, unknown> };

export default function HomeFeed({ username, theme }: { username: string; theme: ThemeData | null }) {
  const preferences = theme?.preferences ?? {};
  const rootStyle = {
    "--lx-bg": theme?.background_color ?? "#000000",
    "--lx-surface": theme?.surface_color ?? "#171717",
    "--lx-text": theme?.text_color ?? "#f5f5f5",
    "--lx-accent": theme?.accent_color ?? "#8b5cf6",
    "--lx-secondary": theme?.secondary_color ?? "#38bdf8",
    "--lx-post-radius": preferences.cornerRadius === "small" ? "8px" : preferences.cornerRadius === "large" ? "22px" : "14px",
    "--lx-post-bg": preferences.postStyle === "soft" ? (theme?.surface_color ?? "#171717") : "transparent",
    "--lx-density": preferences.density === "compact" ? "12px" : preferences.density === "spacious" ? "28px" : "20px",
    "--lx-radius": preferences.cornerRadius === "small" ? "6px" : preferences.cornerRadius === "large" ? "22px" : "12px",
    "--lx-font": preferences.fontFamily === "serif" ? "Georgia, serif" : preferences.fontFamily === "rounded" ? "ui-rounded, system-ui, sans-serif" : "Arial, Helvetica, sans-serif",
  } as React.CSSProperties;
  const [posts, setPosts] = useState(initialPosts);
  const [liked, setLiked] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [followed, setFollowed] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [toast, setToast] = useState("");
  const [toastOpen, setToastOpen] = useState(false);

  function notify(message: string) {
    setToast(message);
    setToastOpen(true);
    window.setTimeout(() => setToastOpen(false), 2600);
  }

  function navigate(label: string) {
    if (label === "Personalizacja") { window.location.href = "/settings/appearance"; return; }
    if (label !== "Strona główna") notify("Ta funkcja pojawi się wkrótce.");
  }

  function publish() {
    const text = draft.trim();
    if (!text) return;
    setPosts((current) => [
      { id: Date.now(), username, name: username, time: "teraz", text, likes: 0, comments: 0 },
      ...current,
    ]);
    setDraft("");
    notify("Post dodano do podglądu. Publikowanie w bazie danych nie jest jeszcze podłączone.");
  }

  function toggleLike(id: number) {
    setLiked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleSave(id: number) {
    const wasSaved = saved.includes(id);
    setSaved((current) => wasSaved ? current.filter((item) => item !== id) : [...current, id]);
    notify(wasSaved ? "Usunięto z zapisanych." : "Zapisano post w tym podglądzie.");
  }

  return (
    <main className="lunexa-theme min-h-screen bg-black pb-16 text-[#f5f5f5] md:pb-0" style={rootStyle} data-mode={theme?.mode ?? "dark"} data-sidebar={preferences.sidebarPosition ?? "left"}>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-[#262626] bg-black px-5 py-8 md:flex">
        <a href="/home" className="mb-10 px-3 text-[29px] font-semibold tracking-[-0.08em] text-white">lunexa.</a>
        <nav aria-label="Nawigacja główna" className="space-y-2">
          {navItems.map(({ label, icon: Icon, active }) => (
            <button key={label} type="button" onClick={() => navigate(label)} aria-current={active ? "page" : undefined} className={"flex w-full items-center gap-4 rounded-lg px-3 py-3.5 text-left text-[15px] transition-colors hover:bg-[#121212] " + (active ? "font-semibold text-white" : "text-[#e7e7e7]")}>
              <Icon size={23} strokeWidth={active ? 2.2 : 1.7} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto px-3 pt-8 xl:hidden">
          <div className="mb-4 flex items-center gap-3">
            <Avatar initials={username.slice(0, 2).toUpperCase()} small />
            <div className="min-w-0"><p className="truncate text-sm font-medium">@{username}</p><p className="text-xs text-[#8e8e8e]">Twoje konto</p></div>
          </div>
          <SignOutButton />
        </div>
        <div className="mt-auto hidden pt-8 xl:block"><SignOutButton /></div>
      </aside>

      <div className="min-w-0 md:ml-[240px]">
        <div className={"mx-auto grid grid-cols-1 xl:gap-16 " + (preferences.contentWidth === "wide" ? "max-w-[1500px] xl:grid-cols-[minmax(0,780px)_300px]" : preferences.contentWidth === "narrow" ? "max-w-[1050px] xl:grid-cols-[minmax(0,560px)_280px]" : "max-w-[1240px] xl:grid-cols-[minmax(0,630px)_300px]")}>
          <section className="min-w-0 border-x border-[#262626]">
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4 md:hidden">
              <a href="/home" className="text-2xl font-semibold tracking-[-0.08em]">lunexa.</a>
              <div className="flex items-center gap-3"><span className="text-xs text-[#a8a8a8]">@{username}</span><SignOutButton /></div>
            </div>

            <div className={"flex gap-5 overflow-x-auto border-b border-[#262626] px-5 py-5 [scrollbar-width:none] " + (preferences.showStories === false ? "hidden" : "")}>
              {stories.map((story) => (
                <button key={story.username} type="button" onClick={() => notify(story.own ? "Dodawanie relacji pojawi się wkrótce." : "Relacje pojawią się wkrótce.")} className="flex w-[66px] shrink-0 flex-col items-center gap-2">
                  <span className={"flex h-[66px] w-[66px] items-center justify-center rounded-full p-[2px] " + (story.own ? "border border-dashed border-[#777]" : "bg-gradient-to-tr from-[#777] via-[#e5e5e5] to-[#555]")}>
                    <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[2px] border-black bg-[#202020]">
                      {story.own ? <Plus size={22} /> : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={story.avatar} alt={"Relacja " + story.username} className="h-full w-full object-cover" />
                      )}
                    </span>
                  </span>
                  <span className="w-full truncate text-center text-[11px] text-[#c5c5c5]">{story.username}</span>
                </button>
              ))}
            </div>

            <div className="border-b border-[#262626] px-5 py-5">
              <div className="flex gap-3">
                <Avatar initials={username.slice(0, 2).toUpperCase()} />
                <div className="min-w-0 flex-1">
                  <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Co słychać?" rows={2} className="w-full resize-none bg-transparent pt-1 text-[15px] text-white outline-none placeholder:text-[#777]" />
                  <div className="mt-3 flex items-center justify-between pt-2">
                    <button type="button" onClick={() => notify("Dodawanie zdjęć pojawi się wkrótce.")} aria-label="Dodaj zdjęcie" className="rounded-full p-2 text-[#a8a8a8] transition hover:bg-[#171717] hover:text-white"><ImagePlus size={19} strokeWidth={1.7} /></button>
                    <button type="button" onClick={publish} disabled={!draft.trim()} className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-colors hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:bg-[#292929] disabled:text-[#777]">Opublikuj</button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              {posts.map((post) => {
                const isLiked = liked.includes(post.id);
                const isSaved = saved.includes(post.id);
                return (
                  <article key={post.id} className="border-b border-[#262626] px-5 py-5">
                    <div className="flex items-center gap-3">
                      <Avatar src={postAvatar(post.username)} initials={post.name.slice(0, 2).toUpperCase()} small alt={"Awatar " + post.username} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5"><span className="text-[13px] font-semibold">{post.username}</span>{post.verified && <Check size={13} className="rounded-full bg-white p-[2px] text-black" />}<span className="text-xs text-[#777]">· {post.time}</span></div>
                      </div>
                      <button type="button" onClick={() => notify("Więcej opcji pojawi się wkrótce.")} aria-label="Więcej opcji" className="rounded-full p-2 text-[#a8a8a8] transition hover:bg-[#171717] hover:text-white"><MoreHorizontal size={20} /></button>
                    </div>
                    <p className="whitespace-pre-wrap py-3 text-[14px] leading-[1.65] text-[#e8e8e8]">{post.text}</p>
                    {post.image && (
                      <div className="mt-1 overflow-hidden rounded-[3px] border border-[#262626] bg-[#121212]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={post.image} alt={post.imageAlt || ""} className="aspect-[4/5] max-h-[520px] w-full object-cover" />
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-3">
                      <div className="flex items-center gap-4">
                        <button type="button" onClick={() => toggleLike(post.id)} aria-label={isLiked ? "Usuń polubienie" : "Polub"} className={"flex items-center gap-1.5 transition hover:text-[#aaa] " + (isLiked ? "text-[#ff5b78]" : "text-[#e8e8e8]")}>
                          <Heart size={23} strokeWidth={1.7} fill={isLiked ? "currentColor" : "none"} />
                          <span className="text-xs">{post.likes + (isLiked ? 1 : 0)}</span>
                        </button>
                        <button type="button" onClick={() => notify("Komentarze pojawią się wkrótce.")} aria-label="Komentarze" className="flex items-center gap-1.5 text-[#e8e8e8] transition hover:text-[#aaa]"><MessageCircle size={22} strokeWidth={1.7} /><span className="text-xs">{post.comments}</span></button>
                        <button type="button" onClick={() => notify("Udostępnianie pojawi się wkrótce.")} aria-label="Udostępnij" className="rounded-full text-[#e8e8e8] transition hover:text-[#aaa]"><Send size={21} strokeWidth={1.7} /></button>
                      </div>
                      <button type="button" onClick={() => toggleSave(post.id)} aria-label={isSaved ? "Usuń zapisany post" : "Zapisz post"} className="text-[#e8e8e8] transition hover:text-[#aaa]"><Bookmark size={22} strokeWidth={1.7} fill={isSaved ? "currentColor" : "none"} /></button>
                    </div>
                    <p className="mt-3 text-xs font-semibold">{post.likes + (isLiked ? 1 : 0)} polubień</p>
                    <p className="mt-1 text-[13px] leading-5 text-[#dedede]"><span className="mr-1 font-semibold text-white">{post.username}</span>{post.text}</p>
                    {post.comments > 0 && <button type="button" onClick={() => notify("Komentarze pojawią się wkrótce.")} className="mt-1.5 text-xs text-[#8e8e8e] transition hover:text-[#cfcfcf]">Zobacz wszystkie komentarze</button>}
                  </article>
                );
              })}
            </div>
          </section>

          <aside className={"hidden pt-8 xl:block " + (preferences.showRightPanel === false ? "xl:!hidden" : "")}>
            <div className="mb-8 flex items-center gap-3">
              <Avatar initials={username.slice(0, 2).toUpperCase()} />
              <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold">@{username}</p><p className="text-xs text-[#8e8e8e]">Twoje konto</p></div>
              <button type="button" onClick={() => notify("Profil pojawi się wkrótce.")} className="text-xs font-semibold text-[#d5d5d5] transition hover:text-white">Profil</button>
            </div>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-[13px] font-semibold text-[#a8a8a8]">Proponowani dla Ciebie</h2><button type="button" onClick={() => notify("Więcej propozycji pojawi się wkrótce.")} className="text-xs font-semibold text-white transition hover:text-[#aaa]">Zobacz wszystkich</button></div>
            <div className={"space-y-4 " + (preferences.showSuggestions === false ? "hidden" : "")}>
              {suggestions.map((person) => {
                const isFollowed = followed.includes(person.username);
                return (
                  <div key={person.username} className="flex items-center gap-3">
                    <Avatar src={person.avatar} initials={person.username.slice(0, 2).toUpperCase()} small alt={"Awatar " + person.username} />
                    <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{person.username}</p><p className="truncate pt-0.5 text-[11px] text-[#8e8e8e]">{person.detail}</p></div>
                    <button type="button" onClick={() => setFollowed((current) => isFollowed ? current.filter((name) => name !== person.username) : [...current, person.username])} className={"text-xs font-semibold transition-colors " + (isFollowed ? "text-[#a8a8a8]" : "text-[#6ea9ff] hover:text-[#a7caff]")}>{isFollowed ? "Obserwujesz" : "Obserwuj"}</button>
                  </div>
                );
              })}
            </div>
            <p className="mt-10 text-[10px] leading-5 text-[#555]">Informacje · Pomoc · Prywatność · Regulamin</p>
          </aside>
        </div>
      </div>

      <nav aria-label="Nawigacja dolna" className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#262626] bg-black/95 px-2 py-2 pb-[max(8px,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {navItems.filter((item) => ["Strona główna", "Szukaj", "Utwórz", "Wiadomości", "Profil"].includes(item.label)).map(({ label, icon: Icon, active }) => (
          <button key={label} type="button" onClick={() => navigate(label)} aria-label={label} className={"rounded-lg p-2.5 transition hover:bg-[#171717] " + (active ? "text-white" : "text-[#a8a8a8]")}><Icon size={23} strokeWidth={active ? 2.2 : 1.7} /></button>
        ))}
        <button type="button" onClick={() => notify("Powiadomienia pojawią się wkrótce.")} aria-label="Powiadomienia" className="rounded-lg p-2.5 text-[#a8a8a8] transition hover:bg-[#171717]"><Heart size={23} strokeWidth={1.7} /></button>
      </nav>

      {toastOpen && <div role="status" className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-[#333] bg-[#171717] px-4 py-3 text-sm text-white shadow-2xl md:bottom-8"><span>{toast}</span><button type="button" onClick={() => setToastOpen(false)} aria-label="Zamknij komunikat" className="text-[#999] transition hover:text-white"><X size={15} /></button></div>}
    </main>
  );
}
