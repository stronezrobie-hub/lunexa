"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, CheckCheck, Heart, MessageCircle, UserPlus, Send, Sparkles, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type NotificationRow = {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  kind: string;
  post_id: string | null;
  related_id?: string | null;
  read_at: string | null;
  created_at: string;
  actor: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

const copy: Record<string, { label: string; icon: typeof Heart }> = {
  like: { label: "polubił(a) Twój post", icon: Heart },
  comment: { label: "skomentował(a) Twój post", icon: MessageCircle },
  follow: { label: "zaczyna Cię obserwować", icon: UserPlus },
  follow_request: { label: "wysłał(a) Ci prośbę o obserwowanie", icon: UserPlus },
  message: { label: "wysłał(a) Ci wiadomość", icon: Send },
  story_reply: { label: "odpowiedział(a) na Twoją relację", icon: MessageCircle },
  story_reaction: { label: "zareagował(a) na Twoją relację", icon: Heart },
  map_meetup: { label: "zaprasza Cię na spotkanie na mapie", icon: CalendarDays },
};

function timeAgo(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "teraz";
  if (minutes < 60) return `${minutes} min temu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} godz. temu`;
  const days = Math.floor(hours / 24);
  return `${days} dni temu`;
}

export default function NotificationsPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState("");
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (uid: string) => {
    if (!supabase) { setLoading(false); setNotice("Nie można połączyć się z usługą powiadomień."); return; }
    const { data, error } = await supabase
      .from("notifications")
      .select("id,recipient_id,actor_id,kind,post_id,related_id,read_at,created_at,actor:profiles!notifications_actor_id_fkey(username,display_name,avatar_url)")
      .eq("recipient_id", uid)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) { setNotice("Nie udało się pobrać powiadomień: " + error.message); setLoading(false); return; }
    setItems((data ?? []) as unknown as NotificationRow[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setLoading(false); setNotice("Zaloguj się, aby zobaczyć powiadomienia."); return; }
      setUserId(user.id);
      await load(user.id);
      channel = supabase.channel("lunexa-notifications-" + user.id)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "recipient_id=eq." + user.id }, () => { void load(user.id); })
        .subscribe();
    })();
    return () => { active = false; if (channel) void supabase.removeChannel(channel); };
  }, [supabase, load]);

  const unread = useMemo(() => items.filter(item => !item.read_at).length, [items]);
  const visible = filter === "unread" ? items.filter(item => !item.read_at) : items;

  async function markRead(id: string) {
    if (!supabase || !userId) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from("notifications").update({ read_at: now }).eq("id", id).eq("recipient_id", userId).is("read_at", null);
    if (error) { setNotice("Nie udało się oznaczyć powiadomienia."); return; }
    setItems(current => current.map(item => item.id === id ? { ...item, read_at: now } : item));
  }

  async function markAllRead() {
    if (!supabase || !userId || unread === 0) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from("notifications").update({ read_at: now }).eq("recipient_id", userId).is("read_at", null);
    if (error) { setNotice("Nie udało się oznaczyć wszystkich powiadomień."); return; }
    setItems(current => current.map(item => item.read_at ? item : { ...item, read_at: now }));
  }

  function destination(item: NotificationRow) {
    if (item.kind === "message") return "/messages";
    if (item.kind === "map_meetup") return "/map";
    if (item.kind === "story_reply") return "/stories/replies";
    if (item.kind === "story_reaction") return "/home";
    if (item.kind === "follow_request") return "/settings/follow-requests";
    if (item.kind === "follow" && item.actor?.username) return "/u/" + item.actor.username;
    return item.post_id ? "/home" : "/notifications";
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-[#262626] bg-black/90 px-5 backdrop-blur">
        <Link href="/home" aria-label="Wróć" className="rounded-full p-2 text-zinc-300 hover:bg-white/10"><ArrowLeft size={19}/></Link>
        <img src="/lunexa-mark.svg" alt="" className="h-8 w-8"/>
        <div className="min-w-0 flex-1"><h1 className="text-base font-semibold">Powiadomienia</h1><p className="text-[11px] text-zinc-500">{unread ? `${unread} nieprzeczytanych` : "Wszystko nadrobione"}</p></div>
        <button type="button" onClick={() => void markAllRead()} disabled={!unread} className="inline-flex items-center gap-2 rounded-full border border-[#333] px-3 py-2 text-[11px] font-medium text-zinc-300 hover:bg-white/5 disabled:opacity-40"><CheckCheck size={15}/> <span className="hidden sm:inline">Oznacz wszystkie</span></button>
      </header>
      <section className="mx-auto max-w-2xl px-4 pb-24">
        <div className="flex gap-2 border-b border-[#262626] py-4">
          <button type="button" onClick={() => setFilter("all")} className={`rounded-full px-4 py-2 text-xs font-semibold ${filter === "all" ? "bg-white text-black" : "bg-[#171717] text-zinc-400 hover:text-white"}`}>Wszystkie</button>
          <button type="button" onClick={() => setFilter("unread")} className={`rounded-full px-4 py-2 text-xs font-semibold ${filter === "unread" ? "bg-white text-black" : "bg-[#171717] text-zinc-400 hover:text-white"}`}>Nieprzeczytane{unread > 0 ? ` · ${unread}` : ""}</button>
        </div>
        {notice && <p role="status" className="my-4 rounded-xl border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-200">{notice}</p>}
        {loading ? <div className="py-20 text-center text-sm text-zinc-500">Ładowanie powiadomień…</div> : visible.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center"><span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#292929] bg-[#101010]"><Bell size={25} className="text-zinc-500"/></span><h2 className="text-base font-semibold">{filter === "unread" ? "Brak nowych powiadomień" : "Na razie cisza"}</h2><p className="mt-2 max-w-xs text-sm leading-6 text-zinc-500">Gdy ktoś polubi Twój post, skomentuje go, zacznie Cię obserwować, wyśle prośbę o obserwowanie lub napisze wiadomość, zobaczysz to tutaj.</p><Link href="/home" className="mt-5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black">Wróć do aktualności</Link></div>
        ) : (
          <div className="divide-y divide-[#202020]">
            {visible.map(item => {
              const config = copy[item.kind] ?? { label: "wykonał(a) działanie", icon: Sparkles };
              const Icon = config.icon;
              return <Link key={item.id} href={destination(item)} onClick={() => { if (!item.read_at) void markRead(item.id); }} className={`flex items-center gap-3 px-2 py-4 transition hover:bg-white/[0.035] ${!item.read_at ? "bg-white/[0.025]" : ""}`}>
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#1c1c1c]">{item.actor?.avatar_url ? <img src={item.actor.avatar_url} alt="" className="h-full w-full object-cover"/> : <span className="flex h-full w-full items-center justify-center text-sm font-bold text-zinc-400">{item.actor?.username?.slice(0,1).toUpperCase() ?? "L"}</span>}</span>
                <span className="min-w-0 flex-1"><span className="block text-[13px] leading-5"><b className="font-semibold">{item.actor?.username ? "@" + item.actor.username : "Ktoś"}</b> <span className="text-zinc-300">{config.label}</span></span><span className="mt-1 block text-[11px] text-zinc-600">{timeAgo(item.created_at)}</span></span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171717] text-zinc-300"><Icon size={16}/></span>
                {!item.read_at && <span className="h-2 w-2 shrink-0 rounded-full bg-sky-400"/>}
              </Link>;
            })}
          </div>
        )}
      </section>

    </main>
  );
}
