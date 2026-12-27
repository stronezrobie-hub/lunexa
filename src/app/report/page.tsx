"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Flag, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const reasons = [
  ["spam","Spam lub fałszywe informacje"],
  ["harassment","Nękanie lub prześladowanie"],
  ["hate","Mowa nienawiści"],
  ["nudity","Nagość lub treści seksualne"],
  ["violence","Przemoc lub niebezpieczne treści"],
  ["scam","Oszustwo lub podszywanie się"],
  ["copyright","Naruszenie praw autorskich"],
  ["other","Inny powód"],
] as const;

export default function ReportPage() {
  const router = useRouter();
  const [target,setTarget] = useState<{postId:string|null;userId:string|null;commentId:string|null}>({postId:null,userId:null,commentId:null});
  useEffect(() => { const params = new URLSearchParams(window.location.search); setTarget({postId:params.get("post_id"),userId:params.get("user_id"),commentId:params.get("comment_id")}); }, []);
  const postId = target.postId;
  const userId = target.userId;
  const commentId = target.commentId;
  const [reason,setReason] = useState<(typeof reasons)[number][0]>("other");
  const [details,setDetails] = useState("");
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [done,setDone] = useState(false);
  const targetType = postId ? "post" : userId ? "profile" : commentId ? "comment" : null;

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!targetType) { setNotice("Brakuje identyfikatora zgłaszanego elementu."); return; }
    const supabase = createClient();
    if (!supabase) { setNotice("Brak połączenia z usługą."); return; }
    setBusy(true); setNotice("");
    const {data:{user}} = await supabase.auth.getUser();
    if (!user) { setBusy(false); setNotice("Zaloguj się ponownie."); return; }
    const payload = {
      reporter_id:user.id, target_type:targetType, reason, details:details.trim() || null,
      ...(postId ? {post_id:postId} : {}),
      ...(userId ? {target_user_id:userId} : {}),
      ...(commentId ? {comment_id:commentId} : {}),
    };
    const {error} = await supabase.from("reports").insert(payload);
    setBusy(false);
    if (error) { setNotice("Nie udało się wysłać zgłoszenia: "+error.message); return; }
    setDone(true);
  }

  return <main className="min-h-screen bg-black px-4 py-8 text-white">
    <div className="mx-auto max-w-xl">
      <Link href="/home" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"><ArrowLeft size={17}/> Wróć</Link>
      <section className="mt-8 rounded-2xl border border-white/10 bg-[#101014] p-6 sm:p-8">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><ShieldAlert size={23}/></div>
        <h1 className="text-2xl font-semibold tracking-tight">Zgłoś naruszenie</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Zgłoszenie jest prywatne. Nie informujemy zgłaszanego użytkownika, kto je wysłał.</p>
        {done ? <div className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] p-4"><p className="text-sm font-semibold text-emerald-200">Zgłoszenie zostało przyjęte.</p><p className="mt-1 text-xs text-zinc-400">Dziękujemy za pomoc w dbaniu o bezpieczeństwo społeczności Lunexy.</p><button onClick={()=>router.back()} className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black">Wróć</button></div> : <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block"><span className="mb-2 block text-xs font-semibold text-zinc-300">Powód zgłoszenia</span><select value={reason} onChange={e=>setReason(e.target.value as typeof reason)} className="w-full rounded-xl border border-white/10 bg-[#19191f] px-4 py-3 text-sm text-white outline-none focus:border-violet-400">{reasons.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-zinc-300">Dodatkowe informacje (opcjonalnie)</span><textarea value={details} onChange={e=>setDetails(e.target.value)} maxLength={1200} rows={5} placeholder="Opisz, dlaczego zgłaszasz tę treść..." className="w-full resize-y rounded-xl border border-white/10 bg-[#19191f] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-400"/></label>
          {notice&&<p role="alert" className="text-xs text-red-300">{notice}</p>}
          <button disabled={busy||!targetType} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-400 disabled:opacity-50"><Flag size={16}/>{busy?"Wysyłanie...":"Wyślij zgłoszenie"}</button>
        </form>}
      </section>
    </div>
  </main>;
}
