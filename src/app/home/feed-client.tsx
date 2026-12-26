"use client";

import { useState } from "react";
import { Bookmark, Check, Compass, Heart, Home, ImagePlus, MessageCircle, MoreHorizontal, Plus, PlusSquare, Repeat2, Search, Send, UserRound, X } from "lucide-react";
import SignOutButton from "./sign-out-button";

type Post = { id: number; username: string; name: string; verified?: boolean; time: string; text: string; likes: number; comments: number; artwork?: boolean };
const initialPosts: Post[] = [
  { id: 1, username: "lunexa", name: "Lunexa", verified: true, time: "2 godz.", text: "Witaj w Lunexie. To miejsce na Twoje pomysły, codzienne chwile i rozmowy z ludźmi, którzy nadają im znaczenie. Dobrze, że jesteś.", likes: 128, comments: 18, artwork: true },
  { id: 2, username: "daily.frames", name: "Daily Frames", time: "5 godz.", text: "Czasem najlepszy plan na dzień to zwolnić, wyjść na spacer i zobaczyć, dokąd zaprowadzi Cię miasto.", likes: 46, comments: 7 },
];
const stories = [{ username: "twoja relacja", initials: "+", own: true }, { username: "lunexa", initials: "L" }, { username: "ola.nowak", initials: "ON" }, { username: "kuba.jpg", initials: "KJ" }, { username: "marta", initials: "M" }, { username: "daily.frames", initials: "DF" }];
const suggestions = [{ username: "ola.nowak", detail: "Twórca", initials: "ON" }, { username: "kuba.jpg", detail: "Fotografia i podróże", initials: "KJ" }, { username: "marta.w", detail: "Oficjalny profil", initials: "MW" }, { username: "daily.frames", detail: "Magazyn kreatywny", initials: "DF" }];
const navItems = [{ label: "Strona główna", icon: Home, active: true }, { label: "Szukaj", icon: Search }, { label: "Odkrywaj", icon: Compass }, { label: "Wiadomości", icon: Send }, { label: "Powiadomienia", icon: Heart }, { label: "Utwórz", icon: PlusSquare }, { label: "Profil", icon: UserRound }];

function Avatar({ initials, small = false }: { initials: string; small?: boolean }) {
  return <div className={`flex shrink-0 items-center justify-center rounded-full bg-[#242424] font-medium text-[#e7e7e7] ring-1 ring-white/10 ${small ? "h-8 w-8 text-[10px]" : "h-10 w-10 text-xs"}`}>{initials}</div>;
}

export default function HomeFeed({ username }: { username: string }) {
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
    if (label !== "Strona główna") notify("Ta funkcja pojawi się wkrótce.");
  }
  function publish() {
    const text = draft.trim();
    if (!text) return;
    setPosts((current) => [{ id: Date.now(), username, name: username, time: "teraz", text, likes: 0, comments: 0 }, ...current]);
    setDraft("");
    notify("Post dodano do podglądu. Publikowanie w bazie danych nie jest jeszcze podłączone.");
  }
  function toggleLike(id: number) {
    setLiked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  function toggleSave(id: number) {
    setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    notify(saved.includes(id) ? "Usunięto z zapisanych." : "Zapisano post w tym podglądzie.");
  }

  return (
    <main className="min-h-screen bg-black pb-16 text-[#f5f5f5] md:pb-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-[#262626] bg-black px-5 py-8 md:flex">
        <a href="/home" className="mb-10 px-3 text-[29px] font-semibold tracking-[-0.08em] text-white">lunexa.</a>
        <nav aria-label="Nawigacja główna" className="space-y-2">
          {navItems.map(({ label, icon: Icon, active }) => <button key={label} type="button" onClick={() => navigate(label)} aria-current={active ? "page" : undefined} className={`flex w-full items-center gap-4 rounded-lg px-3 py-3.5 text-left text-[15px] transition hover:bg-[#121212] ${active ? "font-semibold text-white" : "text-[#e7e7e7]"}`}>
            <Icon size={23} strokeWidth={active ? 2.2 : 1.7} /><span>{label}</span>
          </button>)}
        </nav>
        <div className="mt-auto px-3 pt-8">
          <div className="mb-4 flex items-center gap-3"><Avatar initials={username.slice(0, 2).toUpperCase()} small /><div className="min-w-0"><p className="truncate text-sm font-medium">@{username}</p><p className="text-xs text-[#8e8e8e]">Twoje konto</p></div></div>
          <SignOutButton />
        </div>
      </aside>

      <div className="min-w-0 md:ml-[240px]">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 xl:grid-cols-[minmax(0,630px)_300px] xl:gap-16">
          <section className="min-w-0 border-x border-[#262626]">
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4 md:hidden"><a href="/home" className="text-2xl font-semibold tracking-[-0.08em]">lunexa.</a><div className="flex items-center gap-3"><span className="text-xs text-[#a8a8a8]">@{username}</span><SignOutButton /></div></div>

            <div className="flex gap-5 overflow-x-auto border-b border-[#262626] px-5 py-5 [scrollbar-width:none]">
              {stories.map((story) => <button key={story.username} type="button" onClick={() => notify(story.own ? "Dodawanie relacji pojawi się wkrótce." : "Relacje pojawią się wkrótce.")} className="flex w-[62px] shrink-0 flex-col items-center gap-2">
                <span className={`flex h-[62px] w-[62px] items-center justify-center rounded-full p-[2px] ${story.own ? "border border-dashed border-[#777]" : "bg-gradient-to-tr from-[#777] via-[#d4d4d4] to-[#555]"}`}>
                  <span className="flex h-full w-full items-center justify-center rounded-full border-[3px] border-black bg-[#202020] text-sm font-medium text-white">{story.own ? <Plus size={21} /> : story.initials}</span>
                </span>
                <span className="w-full truncate text-center text-[11px] text-[#c5c5c5]">{story.username}</span>
              </button>)}
            </div>

            <div className="border-b border-[#262626] px-5 py-5">
              <div className="flex gap-3"><Avatar initials={username.slice(0, 2).toUpperCase()} /><div className="min-w-0 flex-1">
                <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Co słychać?" rows={2} className="w-full resize-none bg-transparent pt-1 text-[15px] text-white outline-none placeholder:text-[#777]" />
                <div className="mt-3 flex items-center justify-between border-t border-[#262626] pt-3">
                  <button type="button" onClick={() => notify("Dodawanie zdjęć pojawi się wkrótce.")} aria-label="Dodaj zdjęcie" className="rounded-full p-2 text-[#a8a8a8] transition hover:bg-[#171717] hover:text-white"><ImagePlus size={19} strokeWidth={1.7} /></button>
                  <button type="button" onClick={publish} disabled={!draft.trim()} className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition hover:bg-[#d9d9d9] disabled:cursor-not-allowed disabled:opacity-40">Opublikuj</button>
                </div>
              </div></div>
            </div>

            <div>{posts.map((post) => {
              const isLiked = liked.includes(post.id);
              const isSaved = saved.includes(post.id);
              return <article key={post.id} className="border-b border-[#262626] px-5 py-5">
                <div className="flex items-center gap-3"><Avatar initials={post.name.slice(0, 2).toUpperCase()} small /><div className="min-w-0 flex-1"><div className="flex items-center gap-1.5"><span className="text-[13px] font-semibold">{post.username}</span>{post.verified && <Check size={13} className="rounded-full bg-white p-[2px] text-black" />}<span className="text-xs text-[#777]">· {post.time}</span></div></div><button type="button" onClick={() => notify("Więcej opcji pojawi się wkrótce.")} aria-label="Więcej opcji" className="rounded-full p-2 text-[#a8a8a8] hover:bg-[#171717] hover:text-white"><MoreHorizontal size={20} /></button></div>
                <p className="whitespace-pre-wrap py-3 text-[14px] leading-[1.65] text-[#e8e8e8]">{post.text}</p>
                {post.artwork && <div className="relative mt-1 flex aspect-[4/5] max-h-[620px] w-full flex-col justify-between overflow-hidden border border-[#303030] bg-[#171717] p-7 sm:p-10">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.28em] text-[#bcbcbc]"><span>Lunexa / 001</span><span>Twoja przestrzeń</span></div>
                  <div><p className="mb-3 text-[11px] uppercase tracking-[0.3em] text-[#a3a3a3]">Nowy rozdział zaczyna się tutaj</p><p className="max-w-[420px] text-[clamp(48px,9vw,88px)] font-semibold leading-[0.88] tracking-[-0.09em] text-white">Bądź<br />u siebie<span className="text-[#777]">.</span></p></div>
                  <div className="flex items-end justify-between border-t border-[#555] pt-4 text-[10px] uppercase tracking-[0.2em] text-[#aaa]"><span>Łączymy ludzi i historie</span><span className="text-xl font-semibold tracking-[-0.08em] text-white">lunexa.</span></div>
                </div>}
                <div className="flex items-center justify-between pt-3">
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => toggleLike(post.id)} aria-label={isLiked ? "Usuń polubienie" : "Polub"} className="rounded-full text-[#e8e8e8] transition hover:scale-105 hover:text-[#aaa]"><Heart size={23} strokeWidth={1.7} fill={isLiked ? "currentColor" : "none"} /></button>
                    <button type="button" onClick={() => notify("Komentarze pojawią się wkrótce.")} aria-label="Komentarze" className="text-[#e8e8e8] transition hover:text-[#aaa]"><MessageCircle size={22} strokeWidth={1.7} /></button>
                    <button type="button" onClick={() => notify("Udostępnianie pojawi się wkrótce.")} aria-label="Udostępnij" className="text-[#e8e8e8] transition hover:text-[#aaa]"><Repeat2 size={22} strokeWidth={1.7} /></button>
                  </div>
                  <button type="button" onClick={() => toggleSave(post.id)} aria-label={isSaved ? "Usuń zapisany post" : "Zapisz post"} className="text-[#e8e8e8] transition hover:text-[#aaa]"><Bookmark size={22} strokeWidth={1.7} fill={isSaved ? "currentColor" : "none"} /></button>
                </div>
                <p className="mt-3 text-xs font-semibold">{post.likes + (isLiked ? 1 : 0)} polubień</p>
                {post.comments > 0 && <button type="button" onClick={() => notify("Komentarze pojawią się wkrótce.")} className="mt-1 text-xs text-[#8e8e8e]">Wyświetl wszystkie komentarze: {post.comments}</button>}
              </article>;
            })}</div>
          </section>

          <aside className="hidden pt-8 xl:block">
            <div className="mb-8 flex items-center gap-3"><Avatar initials={username.slice(0, 2).toUpperCase()} /><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold">@{username}</p><p className="text-xs text-[#8e8e8e]">Twoje konto</p></div><button type="button" onClick={() => notify("Profil pojawi się wkrótce.")} className="text-xs font-semibold text-[#d5d5d5] hover:text-white">Profil</button></div>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-[13px] font-semibold text-[#a8a8a8]">Proponowani dla Ciebie</h2><button type="button" onClick={() => notify("Więcej propozycji pojawi się wkrótce.")} className="text-xs font-semibold text-white hover:text-[#aaa]">Zobacz wszystkich</button></div>
            <div className="space-y-4">{suggestions.map((person) => {
              const isFollowed = followed.includes(person.username);
              return <div key={person.username} className="flex items-center gap-3"><Avatar initials={person.initials} small /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{person.username}</p><p className="truncate pt-0.5 text-[11px] text-[#8e8e8e]">{person.detail}</p></div><button type="button" onClick={() => setFollowed((current) => isFollowed ? current.filter((name) => name !== person.username) : [...current, person.username])} className="text-xs font-semibold text-white hover:text-[#aaa]">{isFollowed ? "Obserwujesz" : "Obserwuj"}</button></div>;
            })}</div>
            <p className="mt-10 text-[10px] leading-5 text-[#555]">Informacje · Pomoc · Prywatność · Regulamin</p>
          </aside>
        </div>
      </div>

      <nav aria-label="Nawigacja dolna" className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#262626] bg-black/95 px-2 py-2 pb-[max(8px,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {navItems.filter((item) => ["Strona główna", "Szukaj", "Utwórz", "Wiadomości", "Profil"].includes(item.label)).map(({ label, icon: Icon, active }) => <button key={label} type="button" onClick={() => navigate(label)} aria-label={label} className={`rounded-lg p-2.5 transition hover:bg-[#171717] ${active ? "text-white" : "text-[#a8a8a8]"}`}><Icon size={23} strokeWidth={active ? 2.2 : 1.7} /></button>)}
        <button type="button" onClick={() => notify("Powiadomienia pojawią się wkrótce.")} aria-label="Powiadomienia" className="rounded-lg p-2.5 text-[#a8a8a8] hover:bg-[#171717]"><Heart size={23} strokeWidth={1.7} /></button>
      </nav>

      {toastOpen && <div role="status" className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-[#333] bg-[#171717] px-4 py-3 text-sm text-white shadow-2xl md:bottom-8"><span>{toast}</span><button type="button" onClick={() => setToastOpen(false)} aria-label="Zamknij komunikat" className="text-[#999] hover:text-white"><X size={15} /></button></div>}
    </main>
  );
}
