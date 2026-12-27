"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, LockKeyhole, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
export default function PrivacySettings({initialPrivate}:{initialPrivate:boolean}) {
 const [isPrivate,setIsPrivate]=useState(initialPrivate); const [saving,setSaving]=useState(false); const [message,setMessage]=useState("");
 async function save(){
  const supabase=createClient(); if(!supabase){setMessage("Brak połączenia z bazą.");return;}
  setSaving(true);setMessage("");const {data:{user}}=await supabase.auth.getUser();
  if(!user){setMessage("Sesja wygasła. Zaloguj się ponownie.");setSaving(false);return;}
  const {error}=await supabase.from("profiles").update({is_private:isPrivate,updated_at:new Date().toISOString()}).eq("id",user.id);
  setSaving(false);setMessage(error?"Nie udało się zapisać: "+error.message:"Ustawienia prywatności zostały zapisane.");
 }
 return <main className="mx-auto min-h-screen max-w-3xl px-5 pb-24 pt-8 md:px-10 md:pt-12">
 <Link href="/settings" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white"><ArrowLeft size={16}/> Wszystkie ustawienia</Link>
 <div className="mb-8"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Kontrola widoczności</p><h1 className="text-3xl font-semibold">Prywatność</h1><p className="mt-2 text-sm text-zinc-500">Zdecyduj, kto może oglądać Twoje publikacje.</p></div>
 <section className="rounded-2xl border border-white/10 bg-[#0b0b0b] p-5"><div className="flex items-start gap-3"><span className="rounded-xl bg-violet-400/10 p-3 text-violet-300"><LockKeyhole size={20}/></span><div className="flex-1"><h2 className="font-semibold">Konto prywatne</h2><p className="mt-1 text-sm leading-5 text-zinc-500">Po włączeniu tylko zaakceptowani obserwujący zobaczą Twoje posty i relacje. Podstawowe informacje o profilu nadal mogą być widoczne w wynikach wyszukiwania.</p></div><input aria-label="Konto prywatne" type="checkbox" checked={isPrivate} onChange={e=>setIsPrivate(e.target.checked)} className="mt-1 h-5 w-5 accent-violet-500"/></div><div className="mt-5 flex justify-end"><button disabled={saving} onClick={save} className="rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?"Zapisywanie…":"Zapisz ustawienia"}</button></div></section>
 {message&&<p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-zinc-300">{message}</p>}
 <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 p-4 text-sm text-zinc-500"><Shield size={18} className="shrink-0 text-violet-300"/><p>Ustawienie zapisuje się bezpośrednio w profilu i korzysta z istniejących reguł dostępu do prywatnych publikacji.</p></div>
 </main>;
}