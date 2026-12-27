"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, Home, MessageCircle, PlusSquare, Search, SlidersHorizontal, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = { username: string; avatar_url: string | null };

const items = [
  { label: "Start", href: "/home", icon: Home },
  { label: "Odkrywaj", href: "/explore", icon: Compass },
  { label: "Szukaj", href: "/search", icon: Search },
  { label: "Wiadomości", href: "/messages", icon: MessageCircle },
  { label: "Powiadomienia", href: "/notifications", icon: Bell },
  { label: "Personalizacja", href: "/settings/appearance", icon: SlidersHorizontal },
  { label: "Profil", href: "/profile", icon: UserRound },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let alive = true;
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!alive || !user) { setProfile(null); return; }
      const [{ data: account }, { count }] = await Promise.all([
        supabase.from("profiles").select("username,avatar_url").eq("id", user.id).maybeSingle(),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
      ]);
      if (!alive) return;
      setProfile(account ?? null);
      setUnread(count ?? 0);
      channel = supabase.channel("global-navigation-" + user.id)
        .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: "recipient_id=eq." + user.id }, async () => {
          const { count: nextCount } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null);
          if (alive) setUnread(nextCount ?? 0);
        }).subscribe();
    };
    void load();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => {
      alive = false;
      authListener.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    };
  }, [supabase]);

  const active = (href: string) => pathname === href || (href !== "/home" && pathname.startsWith(href + "/"));
  const navLink = (item: typeof items[number], mobile = false) => {
    const Icon = item.icon;
    const selected = active(item.href);
    return (
      <Link key={item.href} href={item.href} aria-label={item.label} aria-current={selected ? "page" : undefined}
        className={mobile
          ? "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition " + (selected ? "bg-white/[0.09] text-white" : "text-zinc-500 hover:text-white")
          : "relative flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition " + (selected ? "bg-white/[0.09] text-white ring-1 ring-white/[0.08]" : "text-zinc-400 hover:bg-white/[0.05] hover:text-white")}>
        <span className="relative"><Icon size={mobile ? 20 : 19} strokeWidth={selected ? 2.2 : 1.8}/>{item.href === "/notifications" && unread > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-violet-500 px-1 text-center text-[9px] font-bold leading-4 text-white">{unread > 9 ? "9+" : unread}</span>}</span>
        <span className={mobile ? "max-w-full truncate" : "flex-1"}>{mobile && item.href === "/home" ? "Start" : item.label}</span>
        {!mobile && item.href === "/notifications" && unread > 0 && <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-200">{unread > 99 ? "99+" : unread}</span>}
      </Link>
    );
  };

  if (!profile) return <>{children}</>;

  return (
    <div className="min-h-screen bg-black text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.08] bg-[#080808] px-5 py-7 md:flex">
        <Link href="/home" className="mb-10 flex items-center gap-3 px-2" aria-label="Lunexa — strona główna">
          <img src="/lunexa-mark.svg" alt="" className="h-10 w-10"/>
          <span className="text-[27px] font-black tracking-[-0.09em]">lunexa.</span>
        </Link>
        <nav aria-label="Nawigacja główna" className="space-y-1">{items.map(item => navLink(item))}</nav>
        <Link href="/profile" className="mt-auto flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:bg-white/[0.06]">
          <img src={profile.avatar_url || "/lunexa-mark.svg"} alt="" className="h-9 w-9 rounded-full bg-[#181818] object-cover"/>
          <span className="min-w-0"><span className="block truncate text-xs font-semibold">@{profile.username}</span><span className="mt-0.5 block text-[10px] text-zinc-500">Twoje konto</span></span>
        </Link>
      </aside>
      <div className="min-h-screen pb-[76px] md:pb-0 md:pl-[248px]">{children}</div>
      <nav aria-label="Nawigacja mobilna" className="fixed inset-x-0 bottom-0 z-50 flex items-stretch justify-around border-t border-white/[0.09] bg-[#080808]/95 px-1 pb-[max(5px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden">
        {[items[0], items[1], { label: "Utwórz", href: "/home#create", icon: PlusSquare }, items[3], items[4], items[6]].map(item => navLink(item, true))}
      </nav>
    </div>
  );
}
