"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, Compass, Home, LogOut, MessageCircle, PlusSquare, Search, Settings, ShieldCheck, UserRound, X, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = { username: string; avatar_url: string | null };
type Account = { email: string | null; created_at: string | null };

const items = [
  { label: "Start", href: "/home", icon: Home },
  { label: "Mapa", href: "/map", icon: MapPin },
  { label: "Odkrywaj", href: "/explore", icon: Compass },
  { label: "Szukaj", href: "/search", icon: Search },
  { label: "Wiadomości", href: "/messages", icon: MessageCircle },
  { label: "Powiadomienia", href: "/notifications", icon: Bell },
  { label: "Ustawienia", href: "/settings", icon: Settings },
  { label: "Profil", href: "/profile", icon: UserRound },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [unread, setUnread] = useState(0);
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
      if (!user) { setProfile(null); setAccount(null); setUnread(0); setIsModerator(false); return; }
      setIsModerator(user.app_metadata?.role === "moderator");
      const [{ data: accountProfile }, { count }] = await Promise.all([
        supabase.from("profiles").select("username,avatar_url").eq("id", user.id).maybeSingle(),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
      ]);
      if (!alive) return;
      setProfile(accountProfile ?? null);
      setAccount({ email: user.email ?? null, created_at: user.created_at ?? null });
      setUnread(count ?? 0);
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
          ? "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition " + (selected ? "bg-white/[0.09] text-white" : "text-zinc-500 hover:text-white")
          : "relative flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition " + (selected ? "bg-white/[0.09] text-white ring-1 ring-white/[0.08]" : "text-zinc-400 hover:bg-white/[0.05] hover:text-white")}>
        <span className="relative"><Icon size={mobile ? 20 : 19} strokeWidth={selected ? 2.2 : 1.8}/>{item.href === "/notifications" && unread > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-violet-500 px-1 text-center text-[9px] font-bold leading-4 text-white">{unread > 9 ? "9+" : unread}</span>}{item.href === "/messages" && newMessages > 0 && <span className="absolute -right-2 -top-2 h-2.5 w-2.5 rounded-full bg-violet-400 ring-2 ring-[#080808]"/>}</span>
        <span className={mobile ? "max-w-full truncate" : "flex-1"}>{mobile && item.href === "/home" ? "Start" : item.label}</span>
        {!mobile && item.href === "/notifications" && unread > 0 && <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-200">{unread > 99 ? "99+" : unread}</span>}{!mobile && item.href === "/messages" && newMessages > 0 && <span className="h-2 w-2 rounded-full bg-violet-400"/>}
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
      </div>
      <div className="border-t border-white/[0.08] pt-2">
        <button type="button" disabled={signingOut} onClick={async () => {
          if (signingOut || !supabase) return;
          setSigningOut(true);
          const { error } = await supabase.auth.signOut();
          if (error) { setSigningOut(false); return; }
          setMenuOpen(false);
          router.replace("/");
          router.refresh();
        }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"><LogOut size={17}/>{signingOut ? "Wylogowywanie..." : "Wyloguj się"}</button>
      </div>
    </div>
  );

  if (!profile) return <>{children}</>;

  return (
    <div className="min-h-screen bg-black text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.08] bg-[#080808] px-5 py-7 md:flex">
        <Link href="/home" className="mb-10 flex items-center gap-3 px-2" aria-label="Lunexa — strona główna">
          <img src="/lunexa-mark.svg" alt="" className="h-10 w-10"/>
          <span className="text-[27px] font-black tracking-[-0.09em]">lunexa.</span>
        </Link>
        <nav aria-label="Nawigacja główna" className="space-y-1">{navItems.map(item => navLink(item))}</nav>
        <div className="relative mt-auto">
          {menuOpen && <div className="absolute bottom-full left-0 mb-3">{accountMenu}</div>}
          <button type="button" onClick={() => setMenuOpen(v => !v)} aria-expanded={menuOpen} aria-label="Menu konta" className="flex w-full items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 text-left transition hover:bg-white/[0.06]">
            <img src={profile.avatar_url || "/lunexa-mark.svg"} alt="" className="h-9 w-9 rounded-full bg-[#181818] object-cover"/>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">@{profile.username}</span><span className="mt-0.5 block text-[10px] text-zinc-500">Twoje konto</span></span>
            <ChevronDown size={16} className={"text-zinc-500 transition " + (menuOpen ? "rotate-180" : "")}/>
          </button>
        </div>
      </aside>
      <div className="min-h-screen pb-[76px] md:pb-0 md:pl-[248px]">{children}</div>
      <div className="fixed right-4 top-4 z-[60] md:hidden">
        {menuOpen && <><button aria-label="Zamknij menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[-1] bg-black/50"/><div className="absolute right-0 top-14">{accountMenu}</div></>}
        <button type="button" onClick={() => setMenuOpen(v => !v)} aria-label="Otwórz menu konta" aria-expanded={menuOpen} className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#151515] shadow-lg">
          {menuOpen ? <X size={18}/> : <img src={profile.avatar_url || "/lunexa-mark.svg"} alt="" className="h-full w-full object-cover"/>}
        </button>
      </div>
      <nav aria-label="Nawigacja mobilna" className="fixed inset-x-0 bottom-0 z-50 flex items-stretch justify-around border-t border-white/[0.09] bg-[#080808]/95 px-1 pb-[max(5px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden">
        {[items[0], items[1], items[2], { label: "Utwórz", href: "/home#create", icon: PlusSquare }, items[4], items[5], items[7]].map(item => navLink(item, true))}
      </nav>
    </div>
  );
}
