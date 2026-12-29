"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, Compass, Home, LogOut, MessageCircle, PlusSquare, Search, Settings, ShieldCheck, UserRound, X, Megaphone, Map } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = { username: string; avatar_url: string | null };
type Account = { email: string | null; created_at: string | null };

const mobileLabels: Record<string, string> = { "/home": "Start", "/search": "Znajdź", "/explore": "Odkryj", "/map": "Mapa", "/messages": "Czat", "/notifications": "Alerty", "/home#create": "Utwórz" };

const items = [
  { label: "Start", href: "/home", icon: Home },
  { label: "Znajdź", href: "/search", icon: Search },
  { label: "Odkrywaj", href: "/explore", icon: Compass },
  { label: "Mapa", href: "/map", icon: Map },
  { label: "Wiadomości", href: "/messages", icon: MessageCircle },
  { label: "Powiadomienia", href: "/notifications", icon: Bell },
  { label: "Utwórz", href: "/home#create", icon: PlusSquare },
  { label: "Profil", href: "/profile", icon: UserRound },
  { label: "Ustawienia", href: "/settings", icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [unread, setUnread] = useState(0);
  const [unreadUpdates, setUnreadUpdates] = useState(0);
  const [newMessages, setNewMessages] = useState(0);
  const [isModerator, setIsModerator] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let channel: any = null;
    let messagesChannel: any = null;
    let alive = true;
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) { setProfile(null); setAccount(null); setUnread(0); setUnreadUpdates(0); setIsModerator(false); return; }
      setIsModerator(user.app_metadata?.role === "moderator");
      const [{ data: accountProfile }, { count }, { data: announcements }, { data: announcementReads }] = await Promise.all([
        supabase.from("profiles").select("username,avatar_url").eq("id", user.id).maybeSingle(),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
        supabase.from("announcements").select("id").not("published_at", "is", null),
        supabase.from("announcement_reads").select("announcement_id").eq("user_id", user.id),
      ]);
      if (!alive) return;
      setProfile(accountProfile ?? null);
      setAccount({ email: user.email ?? null, created_at: user.created_at ?? null });
      setUnread(count ?? 0);
      const readAnnouncementIds = new Set((announcementReads ?? []).map(row => row.announcement_id));
      setUnreadUpdates((announcements ?? []).filter(row => !readAnnouncementIds.has(row.id)).length);
      if (!channel) {
        channel = supabase.channel("global-navigation-" + user.id)
          .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: "recipient_id=eq." + user.id }, async () => {
            const { count: nextCount } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null);
            if (alive) setUnread(nextCount ?? 0);
          }).subscribe();
      }
      if (!messagesChannel) {
        messagesChannel = supabase.channel("global-message-indicator-" + user.id)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "sender_id=neq." + user.id }, () => { if (alive && pathname !== "/messages") setNewMessages(value => value + 1); })
          .subscribe();
      }
    };
    void load();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => {
      alive = false;
      authListener.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
      if (messagesChannel) void supabase.removeChannel(messagesChannel);
    };
  }, [supabase, pathname]);

  useEffect(() => { setMenuOpen(false); if (pathname === "/messages") setNewMessages(0); }, [pathname]);

  const navItems = isModerator ? [...items, { label: "Moderacja", href: "/moderation", icon: ShieldCheck }] : items;
  const active = (href: string) => pathname === href || (href !== "/home" && pathname.startsWith(href + "/"));
  const navLink = (item: typeof items[number], mobile = false) => {
    const Icon = item.icon;
    const selected = active(item.href);
    return (
      <Link key={item.href} href={item.href} aria-label={item.label} aria-current={selected ? "page" : undefined}
        className={mobile
          ? "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition duration-200 " + (selected ? "bg-gradient-to-b from-[#8b83ff]/[0.18] to-[#8b83ff]/[0.045] text-[#d7d2ff] shadow-[inset_0_0_0_1px_rgba(170,164,255,0.12)]" : "text-zinc-500 hover:bg-white/[0.035] hover:text-white")
          : "group/nav relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-3 text-[13px] font-medium transition duration-200 " + (selected ? "bg-gradient-to-r from-[#8b83ff]/[0.17] via-[#8b83ff]/[0.07] to-transparent text-white ring-1 ring-[#aaa4ff]/[0.17] shadow-[inset_0_0_24px_rgba(139,131,255,0.035)] before:absolute before:inset-y-2 before:left-0 before:w-[2px] before:rounded-full before:bg-[#aaa4ff] before:shadow-[0_0_12px_#aaa4ff]" : "text-zinc-400 hover:bg-white/[0.045] hover:text-white")}>
        <span className="relative"><Icon size={mobile ? 20 : 19} strokeWidth={selected ? 2.2 : 1.8}/>{item.href === "/notifications" && unread > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-violet-500 px-1 text-center text-[9px] font-bold leading-4 text-white">{unread > 9 ? "9+" : unread}</span>}{item.href === "/messages" && newMessages > 0 && <span className="absolute -right-2 -top-2 h-2.5 w-2.5 rounded-full bg-violet-400 ring-2 ring-[#080808]"/>}{item.href === "/whats-new" && unreadUpdates > 0 && <span className="absolute -right-2 -top-2 h-2.5 w-2.5 rounded-full bg-sky-400 ring-2 ring-[#080808]"/>}</span>
        <span className={mobile ? "max-w-full truncate" : "flex-1"}>{mobile ? (mobileLabels[item.href] || item.label) : item.label}</span>
        {!mobile && item.href === "/notifications" && unread > 0 && <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-200">{unread > 99 ? "99+" : unread}</span>}{!mobile && item.href === "/messages" && newMessages > 0 && <span className="h-2 w-2 rounded-full bg-violet-400"/>}{!mobile && item.href === "/whats-new" && unreadUpdates > 0 && <span className="h-2 w-2 rounded-full bg-sky-400"/>}
      </Link>
    );
  };

  const accountMenu = (
    <div className="w-[min(290px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-white/10 bg-[#151515] p-2 shadow-2xl shadow-black/60">
      <div className="flex items-center gap-3 border-b border-white/[0.08] px-3 py-3">
        <img src={profile?.avatar_url || "/lunexa-mark.svg"} alt="" className="h-10 w-10 rounded-full bg-[#242424] object-cover"/>
        <div className="min-w-0"><p className="truncate text-sm font-semibold">@{profile?.username}</p><p className="truncate text-xs text-zinc-500">{account?.email}</p></div>
      </div>
      <div className="space-y-1 py-2">
        <Link href="/profile" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-200 hover:bg-white/[0.07]"><UserRound size={17}/> Zobacz profil</Link>
        <Link href="/settings/account" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-200 hover:bg-white/[0.07]"><Settings size={17}/> Informacje o koncie</Link>
        <Link href="/settings" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-200 hover:bg-white/[0.07]"><ShieldCheck size={17}/> Ustawienia i prywatność</Link>
        <Link href="/whats-new" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-200 hover:bg-white/[0.07]"><Megaphone size={17}/> Co nowego?{unreadUpdates > 0 && <span className="ml-auto h-2 w-2 rounded-full bg-sky-400"/>}</Link>
      </div>
    </div>
  );

  if (!profile) return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#070709] text-[#F5F5F7]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.08] bg-[#070709] px-5 py-7 md:flex">
        <Link href="/home" className="group mb-10 flex items-center gap-3 px-2" aria-label="Lunexa — strona główna">
          <img src="/lunexa-mark.svg" alt="" className="h-10 w-10 drop-shadow-[0_0_18px_rgba(151,139,255,0.35)] transition duration-300 group-hover:scale-105"/>
          <span className="bg-gradient-to-r from-white via-[#e5e2ff] to-[#aaa1ff] bg-clip-text text-[27px] font-black tracking-[-0.09em] text-transparent">lunexa.</span>
        </Link>
        <nav aria-label="Nawigacja główna" className="space-y-1">{navItems.map(item => navLink(item))}</nav>
        <div className="relative mt-auto">
          {menuOpen && <div className="absolute bottom-full left-0 mb-3">{accountMenu}</div>}
          <button type="button" onClick={() => setMenuOpen(v => !v)} aria-expanded={menuOpen} aria-label="Menu konta" className="flex w-full items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 text-left transition hover:bg-white/[0.06]">
            <img src={profile.avatar_url || "/lunexa-mark.svg"} alt="" className="h-9 w-9 rounded-full bg-[#181818] object-cover"/>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">@{profile.username}</span><span className="mt-0.5 block text-[10px] text-zinc-500">Twoje konto</span></span>
            <ChevronDown size={16} className={"text-zinc-500 transition " + (menuOpen ? "rotate-180" : "")}/>
          </button>
          <button type="button" disabled={signingOut} onClick={async () => {
            if (signingOut || !supabase) return;
            setSigningOut(true);
            const { error } = await supabase.auth.signOut();
            if (error) { setSigningOut(false); return; }
            router.replace("/");
            router.refresh();
          }} className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-zinc-500 transition hover:bg-white/[0.04] hover:text-red-300 disabled:opacity-50"><LogOut size={15}/>{signingOut ? "Wylogowywanie..." : "Wyloguj się"}</button>
        </div>
      </aside>
      <div className={"min-h-screen bg-[#070709] md:pb-0 md:pl-[248px] " + (pathname === "/map" ? "pb-0" : "pb-[76px]")}>{children}</div>
      <div className={"fixed right-3 top-3 z-[60] flex items-center gap-2 md:hidden " + (pathname === "/map" ? "hidden" : "")}>
        {pathname !== "/messages" && <Link href="/messages" aria-label="Wiadomości" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#151515]/95 text-zinc-300 shadow-lg"><MessageCircle size={17}/>{newMessages > 0 && <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-violet-400 ring-2 ring-[#080808]"/>}</Link>}
        {pathname !== "/notifications" && <Link href="/notifications" aria-label="Powiadomienia" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#151515]/95 text-zinc-300 shadow-lg"><Bell size={17}/>{unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-violet-500 px-1 text-center text-[9px] font-bold leading-4 text-white">{unread > 9 ? "9+" : unread}</span>}</Link>}
        {menuOpen && <><button aria-label="Zamknij menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[-1] bg-black/50"/><div className="absolute right-0 top-14">{accountMenu}</div></>}
        <button type="button" onClick={() => setMenuOpen(v => !v)} aria-label="Otwórz menu konta" aria-expanded={menuOpen} className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#151515] shadow-lg">
          {menuOpen ? <X size={18}/> : <img src={profile.avatar_url || "/lunexa-mark.svg"} alt="" className="h-full w-full object-cover"/>}
        </button>
      </div>
      {pathname !== "/map" && <nav aria-label="Nawigacja mobilna" className="fixed inset-x-0 bottom-0 z-50 flex items-stretch justify-around border-t border-white/[0.08] bg-[#070709]/95 px-1 pb-[max(5px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden">
        {[items[0], items[1], items[2], items[6], items[3], items[7]].map(item => navLink(item, true))}
      </nav>}
    </div>
  );
}
