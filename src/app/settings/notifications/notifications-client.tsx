"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Heart, MessageCircle, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
type Values={likes:boolean;comments:boolean;follows:boolean;messages:boolean};
export default function NotificationSettings({initial}:{initial:Values}) {
 const [values,setValues]=useState(initial);const [saving,setSaving]=useState(false);const [message,setMessage]=useState("");
 const items:[keyof Values,string,string,typeof Heart][]=[["likes","Polubienia","Informacje o polubieniach Twoich publikacji.",Heart],["comments","Komentarze","Informacje o nowych komentarzach.",MessageCircle],["follows","Nowi obserwujący","Informacje o nowych obserwujących.",UserPlus],["messages","Wiadomości","Informacje o nowych wiadomościach.",Bell]];
 async function save(){
  const supabase=createClient();if(!supabase){setMessage("Brak połączenia z bazą.");return;}
  setSaving(true);setMessage("");const {data:{user}}=await supabase.auth.getUser();
  if(!user){setSaving(false);setMessage("Sesja wygasła.");return;}
  const {data:existing,error:readError}=await supabase.from("user_themes").select("preferences").eq("user_id",user.id).maybeSingle();
  if(readError){setSaving(false);setMessage("Nie udało się odczytać ustawień: "+readError.message);return;}
  const preferences={...(existing?.preferences??{}),notifications:values};
  const {error}=await supabase.from("user_themes").upsert({user_id:user.id,preferences,updated_at:new Date().toISOString()},{onConflict:"user_id"});
  setSaving(false);setMessage(error?"Nie udało się zapisać: "+error.message:"Preferencje powiadomień zapisane.");
 }
 return <main className="mx-auto min-h-screen max-w-3xl px-5 pb-24 pt-8 md:px-10 md:pt-12">
 <Link href="/settings" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white"><ArrowLeft size={16}/> Wszystkie ustawienia</Link>
 <div className="mb-8"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Twoje alerty</p><h1 className="text-3xl font-semibold">Powiadomienia</h1><p className="mt-2 text-sm text-zinc-500">Wybierz typy aktywności, które chcesz mieć włączone.</p></div>
 <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0b]">{items.map(([key,title,description,Icon],i)=><div key={key} className={"flex items-center gap-4 px-5 py-4 "+(i?"border-t border-white/[0.07]":"")}><span className="rounded-xl bg-violet-400/10 p-3 text-violet-300"><Icon size={19}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs text-zinc-500">{description}</span></span><input aria-label={title} type="checkbox" checked={values[key]} onChange={e=>setValues(v=>({...v,[key]:e.target.checked}))} className="h-5 w-5 accent-violet-500"/></div>)}</section>
 <div className="mt-5 flex justify-end"><button disabled={saving} onClick={save} className="rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?"Zapisywanie…":"Zapisz preferencje"}</button></div>
 {message&&<p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-zinc-300">{message}</p>}
 <p className="mt-5 text-xs leading-5 text-zinc-600">Preferencje zapisują się na koncie. Na tym etapie nie wyłączają jeszcze generowania zdarzeń w bazie ani powiadomień systemowych.</p>
 </main>;
}