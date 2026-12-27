"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,Search,Send,MessageCircle,Plus,X} from "lucide-react";
import {createClient} from "@/lib/supabase/client";

type Person={id:string;username:string;display_name:string|null;avatar_url:string|null};
type Thread={id:string;person:Person;last:string;created_at:string};
type Message={id:string;conversation_id:string;sender_id:string;body:string;created_at:string};
export default function MessagesPage(){
 const supabase=createClient();
 const [userId,setUserId]=useState("");
 const [threads,setThreads]=useState<Thread[]>([]);
 const [active,setActive]=useState<Thread|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState("");
 const [query,setQuery]=useState("");
 const [matches,setMatches]=useState<Person[]>([]);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [showInbox,setShowInbox]=useState(true);
 async function loadThreads(uid:string){
  if(!supabase)return;
  const {data}=await supabase.from("conversation_members").select("conversation_id,conversations(id,created_at,conversation_members(user_id,profiles(id,username,display_name,avatar_url)))").eq("user_id",uid);
  const items:Thread[]=[];
  for(const row of data??[]){
   const conv:any=row.conversations;
   if(!conv)continue;
   const other=(conv.conversation_members??[]).find((m:any)=>m.user_id!==uid)?.profiles;
   if(!other)continue;
   const {data:last}=await supabase.from("messages").select("body,created_at").eq("conversation_id",conv.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
   items.push({id:conv.id,person:other,last:last?.body??"Rozpocznij rozmowę",created_at:last?.created_at??conv.created_at});
  }
  items.sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime());
  setThreads(items);
 }
 async function loadMessages(thread:Thread){
  if(!supabase)return;
  setActive(thread);
  setShowInbox(false);
  const {data,error}=await supabase.from("messages").select("id,conversation_id,sender_id,body,created_at").eq("conversation_id",thread.id).order("created_at",{ascending:true}).limit(200);
  if(error){setNotice(error.message);return;}
  setMessages(data??[]);
 }
 useEffect(()=>{if(!supabase)return;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)return;setUserId(user.id);await loadThreads(user.id);})();},[]);
 async function findPeople(value:string){
  setQuery(value);
  if(!supabase)return;
  if(value.trim().length<2){setMatches([]);return;}
  const {data}=await supabase.from("profiles").select("id,username,display_name,avatar_url").ilike("username","%"+value.trim()+"%").neq("id",userId).limit(8);
  setMatches(data??[]);
 }
 async function startChat(person:Person){
  if(!supabase)return;
  setBusy(true);setNotice("");
  const {data:conv,error}=await supabase.from("conversations").insert({created_by:userId}).select("id,created_at").single();
  if(error||!conv){setBusy(false);setNotice(error?.message??"Nie udało się utworzyć rozmowy.");return;}
  const {error:selfError}=await supabase.from("conversation_members").insert({conversation_id:conv.id,user_id:userId});
  if(selfError){setBusy(false);setNotice(selfError.message);return;}
  const {error:memberError}=await supabase.from("conversation_members").insert({conversation_id:conv.id,user_id:person.id});
  setBusy(false);
  if(memberError){setNotice(memberError.message);return;}
  const thread:Thread={id:conv.id,person,last:"Nowa rozmowa",created_at:conv.created_at};
  setThreads(current=>[thread,...current]);setMatches([]);setQuery("");setActive(thread);setMessages([]);setShowInbox(false);
 }
 async function sendMessage(){
  if(!supabase)return;
  const body=draft.trim();if(!body||!active||busy)return;
  setBusy(true);
  const {data,error}=await supabase.from("messages").insert({conversation_id:active.id,sender_id:userId,body}).select("id,conversation_id,sender_id,body,created_at").single();
  setBusy(false);
  if(error){setNotice(error.message);return;}
  setMessages(current=>[...current,data]);setDraft("");
  setThreads(current=>current.map(t=>t.id===active.id?{...t,last:body,created_at:data.created_at}:t).sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime()));
 }
 return <main className="min-h-screen bg-black pb-24 text-white md:pb-0"><header className="flex h-16 items-center gap-4 border-b border-[#262626] px-5"><Link href="/home" aria-label="Wróć"><ArrowLeft size={20}/></Link><img src="/lunexa-mark.svg" alt="" className="h-8 w-8"/><h1 className="text-lg font-bold">Wiadomości</h1></header><div className="mx-auto grid min-h-[calc(100vh-144px)] max-w-6xl md:min-h-[calc(100vh-64px)] md:grid-cols-[320px_1fr]"><aside className={"border-r border-[#262626] " + (showInbox ? "block" : "hidden md:block")}><div className="border-b border-[#262626] p-4"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Rozmowy</h2><MessageCircle size={17} className="text-zinc-500"/></div><div className="relative"><Search size={16} className="absolute left-3 top-3 text-zinc-500"/><input value={query} onChange={e=>void findPeople(e.target.value)} placeholder="Znajdź osobę po nazwie..." className="w-full rounded-lg border border-[#333] bg-[#111] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-zinc-500"/></div>{matches.length>0&&<div className="mt-2 border border-[#333] bg-[#111]">{matches.map(p=><button key={p.id} disabled={busy} onClick={()=>void startChat(p)} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-white/5"><span className="text-xs font-semibold">@{p.username}</span><Plus size={14} className="ml-auto"/></button>)}</div>}</div><div>{threads.map(t=><button key={t.id} onClick={()=>void loadMessages(t)} className={"flex w-full items-center gap-3 border-b border-[#222] p-4 text-left hover:bg-white/5 "+(active?.id===t.id?"bg-white/[0.06]":"")}><img src={t.person.avatar_url||"/lunexa-mark.svg"} alt="" className="h-11 w-11 rounded-full bg-[#181818] object-cover"/><span className="min-w-0 flex-1"><b className="block text-xs">@{t.person.username}</b><span className="mt-1 block truncate text-xs text-zinc-500">{t.last}</span></span></button>)}</div>{threads.length===0&&<p className="p-5 text-xs leading-5 text-zinc-600">Nie masz jeszcze rozmów. Wyszukaj osobę powyżej, aby rozpocząć nową.</p>}</aside><section className={"min-h-[60vh] flex-col " + (showInbox ? "hidden md:flex" : "flex")}>{active?<><div className="flex items-center gap-3 border-b border-[#262626] p-4"><button type="button" onClick={()=>setShowInbox(true)} aria-label="Wróć do rozmów" className="rounded-full p-2 text-zinc-400 hover:bg-white/5 hover:text-white md:hidden"><ArrowLeft size={18}/></button><img src={active.person.avatar_url||"/lunexa-mark.svg"} alt="" className="h-9 w-9 rounded-full object-cover"/><Link href={"/u/"+active.person.username} className="text-sm font-semibold">@{active.person.username}</Link></div><div className="flex-1 space-y-3 overflow-y-auto p-5">{messages.map(m=><div key={m.id} className={"flex "+(m.sender_id===userId?"justify-end":"justify-start")}><p className={"max-w-[78%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm "+(m.sender_id===userId?"bg-white text-black":"bg-[#202020] text-white")}>{m.body}</p></div>)}</div><form onSubmit={e=>{e.preventDefault();void sendMessage();}} className="flex gap-2 border-t border-[#262626] p-4"><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} placeholder="Napisz wiadomość..." className="min-w-0 flex-1 rounded-full border border-[#333] bg-[#111] px-4 py-3 text-sm outline-none focus:border-zinc-500"/><button disabled={busy||!draft.trim()} className="rounded-full bg-white px-4 text-black disabled:opacity-40"><Send size={17}/></button></form></>:<div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><MessageCircle size={42} className="mb-4 text-zinc-600"/><h2 className="text-lg font-semibold">Twoje wiadomości</h2><p className="mt-2 max-w-sm text-sm text-zinc-500">Wybierz rozmowę lub wyszukaj użytkownika, aby napisać pierwszą wiadomość.</p></div>}{notice&&<p role="status" className="border-t border-[#262626] p-3 text-xs text-red-300">{notice}</p>}</section></div></main>;
}
