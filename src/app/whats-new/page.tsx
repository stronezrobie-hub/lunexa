"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BellRing, Check, CheckCheck, Megaphone, Plus, Sparkles, Wrench, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Announcement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: "feature" | "improvement" | "fix" | "update";
  created_at: string;
  published_at: string | null;
};

const categories = {
  feature: { label: "Nowa funkcja", icon: Zap, color: "text-violet-300 bg-violet-400/10 border-violet-400/20" },
  improvement: { label: "Ulepszenie", icon: Sparkles, color: "text-sky-300 bg-sky-400/10 border-sky-400/20" },
  fix: { label: "Poprawka", icon: Wrench, color: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20" },
  update: { label: "Aktualizacja", icon: Megaphone, color: "text-amber-200 bg-amber-400/10 border-amber-400/20" },
};

export default function WhatsNewPage() {
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState("");
  const [isModerator, setIsModerator] = useState(false);
  const [items, setItems] = useState<Announcement[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<Announcement["category"]>("feature");

  const load = useCallback(async (uid: string, moderator: boolean) => {
    if (!supabase) return;
    let query = supabase.from("announcements").select("id,title,summary,body,category,created_at,published_at").order("created_at", { ascending: false }).limit(50);
    if (!moderator) query = query.not("published_at", "is", null);
    const [{ data: announcements, error: announcementsError }, { data: reads }] = await Promise.all([
      query,
      supabase.from("announcement_reads").select("announcement_id").eq("user_id", uid),
    ]);
    if (announcementsError) {
      setError("Nie udało się wczytać aktualności. Sprawdź, czy migracja systemu aktualizacji została wykonana w Supabase.");
      setLoading(false);
      return;
    }
    setItems((announcements ?? []) as Announcement[]);
    setReadIds((reads ?? []).map(row => row.announcement_id));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setError("Zaloguj się, aby zobaczyć aktualizacje Lunexy."); setLoading(false); return; }
      const moderator = user.app_metadata?.role === "moderator";
      setUserId(user.id);
      setIsModerator(moderator);
      await load(user.id, moderator);
    })();
    return () => { active = false; };
  }, [supabase, load]);

  const unread = items.filter(item => !readIds.includes(item.id)).length;

  async function markRead(id: string) {
    if (!supabase || !userId || readIds.includes(id)) return;
    const { error: saveError } = await supabase.from("announcement_reads").upsert(
      { announcement_id: id, user_id: userId, read_at: new Date().toISOString() },
      { onConflict: "announcement_id,user_id" },
    );
    if (saveError) { setError("Nie udało się zapisać statusu przeczytania."); return; }
    setReadIds(current => [...current, id]);
  }

  async function markAllRead() {
    for (const item of items) {
      if (!readIds.includes(item.id)) await markRead(item.id);
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !isModerator || saving) return;
    setSaving(true);
    setError("");
    const { data, error: insertError } = await supabase.from("announcements").insert({
      title: title.trim(), summary: summary.trim(), body: body.trim(), category,
      created_by: userId, published_at: new Date().toISOString(),
    }).select("id,title,summary,body,category,created_at,published_at").single();
    if (insertError) {
      setError("Nie udało się opublikować aktualizacji: " + insertError.message);
      setSaving(false);
      return;
    }
    setItems(current => [data as Announcement, ...current]);
    setTitle(""); setSummary(""); setBody(""); setCategory("feature");
    setComposerOpen(false); setSaving(false);
  }

  return (
    <main className="min-h-screen bg-[#08080d] text-white">
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#09090f]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <Link href="/home" aria-label="Wróć" className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"><ArrowLeft size={19}/></Link>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-400/10 text-violet-200"><Megaphone size={18}/></span>
          <div className="min-w-0 flex-1"><h1 className="text-sm font-bold">Co nowego?</h1><p className="text-[11px] text-zinc-500">{unread ? `${unread} nieprzeczytanych aktualizacji` : "Nowości i zmiany w Lunexie"}</p></div>
          {unread > 0 && <button onClick={() => void markAllRead()} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-2 text-[11px] text-zinc-300 hover:bg-white/5"><CheckCheck size={14}/><span className="hidden sm:inline">Przeczytane</span></button>}
          {isModerator && <button onClick={() => setComposerOpen(value => !value)} className="inline-flex items-center gap-1.5 rounded-full bg-violet-300 px-3 py-2 text-[11px] font-bold text-[#100d20] hover:bg-violet-200"><Plus size={15}/> Dodaj wpis</button>}
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-8 pb-24">
        <div className="mb-8 rounded-3xl border border-violet-300/10 bg-[radial-gradient(ellipse_at_top_right,rgba(139,125,255,.16),transparent_55%),linear-gradient(135deg,#171522,#0e0e15)] p-6 sm:p-8">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[.22em] text-violet-200/80">Lunexa • Dziennik zmian</p>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Rozwijamy się razem.</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">Tutaj znajdziesz nowe funkcje, ulepszenia i poprawki. Chcemy, żeby było jasne, co zmienia się w Lunexie.</p>
        </div>

        {composerOpen && isModerator && <form onSubmit={publish} className="mb-7 space-y-3 rounded-2xl border border-violet-300/20 bg-[#111019] p-5">
          <div className="flex items-center justify-between"><h3 className="font-bold">Nowa aktualizacja</h3><span className="text-[10px] text-violet-200">Widoczna dla użytkowników od razu po publikacji</span></div>
          <input required minLength={3} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} placeholder="Tytuł, np. Nowa mapa znajomych" className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-violet-300/50"/>
          <input required minLength={3} maxLength={240} value={summary} onChange={event => setSummary(event.target.value)} placeholder="Krótki opis zmian" className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-violet-300/50"/>
          <select value={category} onChange={event => setCategory(event.target.value as Announcement["category"])} className="w-full rounded-xl border border-white/10 bg-[#17171e] px-4 py-3 text-sm"><option value="feature">Nowa funkcja</option><option value="improvement">Ulepszenie</option><option value="fix">Poprawka</option><option value="update">Aktualizacja</option></select>
          <textarea value={body} onChange={event => setBody(event.target.value)} rows={4} placeholder="Szczegóły: co dokładnie dodaliśmy lub poprawiliśmy?" className="w-full resize-y rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none focus:border-violet-300/50"/>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setComposerOpen(false)} className="rounded-xl px-4 py-2.5 text-xs text-zinc-400 hover:bg-white/5">Anuluj</button><button disabled={saving} className="rounded-xl bg-violet-300 px-4 py-2.5 text-xs font-bold text-[#100d20] disabled:opacity-50">{saving ? "Publikowanie…" : "Opublikuj aktualizację"}</button></div>
        </form>}

        {error && <p role="alert" className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>}
        {loading ? <div className="py-20 text-center text-sm text-zinc-500">Wczytywanie aktualizacji…</div> : items.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-6 py-16 text-center"><BellRing size={27} className="mx-auto mb-4 text-zinc-600"/><h3 className="font-semibold">Jeszcze nie ma aktualizacji</h3><p className="mt-2 text-sm text-zinc-500">Gdy opublikujemy nowości, pojawią się właśnie tutaj.</p></div>
        ) : <div className="space-y-4">
          {items.map(item => {
            const meta = categories[item.category] ?? categories.update;
            const Icon = meta.icon;
            const isRead = readIds.includes(item.id);
            return <article key={item.id} className={`rounded-2xl border p-5 transition ${isRead ? "border-white/[0.07] bg-white/[0.02]" : "border-violet-300/20 bg-violet-300/[0.045]"}`}>
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.color}`}><Icon size={18}/></span>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${meta.color}`}>{meta.label}</span>{!isRead && <span className="rounded-full bg-violet-300/15 px-2 py-1 text-[10px] font-bold text-violet-200">NOWE</span>}</div>
                  <h3 className="text-base font-bold tracking-tight">{item.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-zinc-300">{item.summary}</p>
                  {item.body && <p className="mt-3 whitespace-pre-wrap border-t border-white/[0.07] pt-3 text-sm leading-6 text-zinc-400">{item.body}</p>}
                  <div className="mt-4 flex items-center justify-between gap-3"><time className="text-[11px] text-zinc-600" dateTime={item.published_at ?? item.created_at}>{new Date(item.published_at ?? item.created_at).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}</time>{!isRead && <button onClick={() => void markRead(item.id)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-zinc-300 hover:bg-white/5"><Check size={13}/> Oznacz jako przeczytane</button>}</div>
                </div>
              </div>
            </article>;
          })}
        </div>}
      </section>
    </main>
  );
}
