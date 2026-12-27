"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type RequestItem = {
  id: string;
  requester_id: string;
  created_at: string;
  profiles: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

export default function FollowRequestsPage() {
  const supabase = createClient();
  const [items, setItems] = useState<RequestItem[]>([]);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from("follow_requests")
      .select("id,requester_id,created_at,profiles!follow_requests_requester_id_fkey(username,display_name,avatar_url)")
      .eq("target_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    if (error) { setNotice(error.message); return; }
    setItems((data ?? []) as unknown as RequestItem[]);
  }

  useEffect(() => { void load(); }, []);

  async function decide(item: RequestItem, status: "accepted" | "declined") {
    if (!supabase) return;
    setBusyId(item.id);
    setNotice("");
    const { error } = await supabase
      .from("follow_requests")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", item.id)
      .eq("status", "pending");
    setBusyId("");
    if (error) { setNotice(error.message); return; }
    setItems(current => current.filter(request => request.id !== item.id));
    setNotice(status === "accepted" ? "Prośba zaakceptowana. Użytkownik może teraz obserwować Twój profil." : "Prośba odrzucona.");
  }

  return (
    <main className="min-h-screen bg-black px-5 pb-24 pt-8 text-white md:ml-[276px]">
      <div className="mx-auto max-w-2xl">
        <Link href="/settings" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white"><ArrowLeft size={16}/> Ustawienia</Link>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Prywatność</p>
        <h1 className="text-3xl font-semibold">Prośby o obserwowanie</h1>
        <p className="mt-2 text-sm text-zinc-500">Decydujesz, kto może obserwować Twoje prywatne konto.</p>
        <section className="mt-7 divide-y divide-white/10 rounded-2xl border border-white/10">
          {items.map(item => (
            <div key={item.id} className="flex items-center gap-3 p-4">
              <img src={item.profiles?.avatar_url || "/lunexa-mark.svg"} alt="" className="h-11 w-11 rounded-full bg-zinc-900 object-cover"/>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">@{item.profiles?.username ?? "użytkownik"}</p>
                <p className="text-xs text-zinc-500">{item.profiles?.display_name || "Prosi o możliwość obserwowania"}</p>
              </div>
              <button disabled={busyId === item.id} onClick={() => void decide(item, "accepted")} aria-label="Zaakceptuj" className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black disabled:opacity-50"><Check size={16}/></button>
              <button disabled={busyId === item.id} onClick={() => void decide(item, "declined")} aria-label="Odrzuć" className="rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 disabled:opacity-50"><X size={16}/></button>
            </div>
          ))}
          {items.length === 0 && <p className="p-6 text-sm text-zinc-500">Nie masz oczekujących próśb o obserwowanie.</p>}
        </section>
        {notice && <p role="status" className="mt-4 rounded-xl border border-white/10 p-3 text-sm text-zinc-300">{notice}</p>}
      </div>
    </main>
  );
}
