"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, Camera, Edit3, Grid3X3, Link2, MapPin, Settings, Trash2, UserRound, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string; username: string; display_name: string | null; bio: string | null;
  avatar_url: string | null; cover_url: string | null; website: string | null;
  location: string | null; pronouns: string | null; is_private: boolean;
};
type ProfilePost = { id: string; caption: string | null; media_url: string | null; media_path: string | null; media_type: string | null; created_at: string; likes_count: number; comments_count: number };

function Avatar({ src, label }: { src: string | null; label: string }) {
  return <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-black bg-[#262626] text-3xl font-semibold text-white sm:h-36 sm:w-36">{src ? <img src={src} alt={label} className="h-full w-full object-cover"/> : label.slice(0,2).toUpperCase()}</div>;
}
export default function ProfileClient({ profile: initialProfile, posts: initialPosts, savedPosts: initialSavedPosts, isOwner, initialFollowers, initialFollowing, initialFollowed }: {
  profile: Profile; posts: ProfilePost[]; savedPosts: ProfilePost[]; isOwner: boolean; initialFollowers: number; initialFollowing: number; initialFollowed: boolean;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [posts, setPosts] = useState(initialPosts);
  const [savedPosts] = useState<ProfilePost[]>(initialSavedPosts);
  const [followers, setFollowers] = useState(initialFollowers);
  const [following] = useState(initialFollowing);
  const [followed, setFollowed] = useState(initialFollowed);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"posts" | "saved" | "about">("posts");
  const [form, setForm] = useState({
    username: profile.username, display_name: profile.display_name ?? "",
    bio: profile.bio ?? "", website: profile.website ?? "",
    location: profile.location ?? "", pronouns: profile.pronouns ?? "", is_private: profile.is_private,
  });
  const supabase = createClient();

  async function saveProfile() {
    if (!supabase) return;
    setSaving(true); setMessage("");
    const username = form.username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(username)) {
      setMessage("Nazwa użytkownika musi mieć 3–24 znaki: litery, cyfry, kropki lub podkreślenia.");
      setSaving(false); return;
    }
    const { error } = await supabase.from("profiles").update({
      username, display_name: form.display_name.trim().slice(0,60) || null,
      bio: form.bio.trim().slice(0,160) || null, website: form.website.trim().slice(0,200) || null,
      location: form.location.trim().slice(0,80) || null, pronouns: form.pronouns.trim().slice(0,40) || null, is_private: form.is_private,
      updated_at: new Date().toISOString(),
    }).eq("id", profile.id);
    setSaving(false);
    if (error) { setMessage(error.code === "23505" ? "Ta nazwa użytkownika jest już zajęta." : error.message); return; }
    setProfile({ ...profile, username, display_name: form.display_name.trim() || null, bio: form.bio.trim() || null, website: form.website.trim() || null, location: form.location.trim() || null, pronouns: form.pronouns.trim() || null, is_private: form.is_private });
    setEditing(false); setMessage("Profil został zaktualizowany."); router.refresh();
  }

  async function uploadImage(file: File, kind: "avatar" | "cover") {
    if (!supabase) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setMessage("Wybierz obraz do 5 MB."); return; }
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = profile.id + "/" + kind + "-" + Date.now() + "." + ext;
    setSaving(true); setMessage("");
    const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: false, contentType: file.type });
    if (uploadError) { setSaving(false); setMessage(uploadError.message); return; }
    const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    const column = kind === "avatar" ? "avatar_url" : "cover_url";
    const { error } = await supabase.from("profiles").update({ [column]: url, updated_at: new Date().toISOString() }).eq("id", profile.id);
    setSaving(false);
    if (error) { setMessage(error.message); return; }
    setProfile((current) => ({ ...current, [column]: url }));
    setMessage(kind === "avatar" ? "Zdjęcie profilowe zmienione." : "Zdjęcie w tle zmienione.");
  }

  async function toggleFollow() {
    if (!supabase || isOwner) return;
    if (followed) {
      const { error } = await supabase.from("follows").delete().eq("follower_id", (await supabase.auth.getUser()).data.user?.id).eq("following_id", profile.id);
      if (error) { setMessage(error.message); return; }
      setFollowed(false); setFollowers((n) => Math.max(0,n-1));
    } else {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;
      const { error } = await supabase.from("follows").insert({ follower_id: user.id, following_id: profile.id });
      if (error) { setMessage(error.message); return; }
      setFollowed(true); setFollowers((n) => n+1);
    }
  }

  async function deletePost(post: ProfilePost) {
    if (!supabase || !isOwner) return;
    if (!window.confirm("Usunąć ten post na stałe? Tej operacji nie można cofnąć.")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id).eq("user_id", profile.id);
    if (error) { setMessage(error.message); return; }
    if (post.media_path) await supabase.storage.from("post-media").remove([post.media_path]);
    setPosts((current) => current.filter((item) => item.id !== post.id));
    setMessage("Post został usunięty.");
  }

  return <main className="relative min-h-screen overflow-hidden bg-[#050610] text-white selection:bg-cyan-300/30">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
      <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-[130px]"/><div className="absolute left-1/2 top-[38rem] h-72 w-72 -translate-x-1/2 rounded-full bg-indigo-500/[0.08] blur-[120px]"/>
      <div className="absolute -right-32 top-72 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-[140px]"/>
      <div className="absolute inset-0 opacity-[0.12]" style={{backgroundImage:"radial-gradient(rgba(255,255,255,.28) .7px, transparent .7px)",backgroundSize:"5px 5px"}}/>
    </div>
    <header className="sticky top-0 z-30 flex h-[4.5rem] items-center justify-between border-b border-white/[0.07] bg-[#080914]/80 px-4 shadow-[0_8px_40px_rgba(0,0,0,.18)] backdrop-blur-2xl sm:px-8">
      <Link href="/home" className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/10 hover:text-white"><ArrowLeft size={16}/> Wróć</Link>
      <Link href="/home" className="bg-gradient-to-r from-cyan-200 via-white to-fuchsia-200 bg-clip-text text-2xl font-black tracking-[-0.09em] text-transparent">lunexa.</Link>
      {isOwner ? <Link href="/settings/appearance" aria-label="Ustawienia" className="rounded-full border border-white/10 bg-white/[0.05] p-2.5 text-zinc-300 backdrop-blur-xl transition hover:border-cyan-200/30 hover:bg-white/10"><Settings size={18}/></Link> : <span className="w-10"/>}
    </header>

    <div className="relative z-10 mx-auto max-w-5xl px-3 pb-24 pt-5 sm:px-6 sm:pt-8">
      <section className="relative isolate overflow-hidden rounded-[2.25rem] border border-white/[0.12] bg-[linear-gradient(145deg,rgba(23,26,48,.94),rgba(10,12,25,.96)_55%,rgba(17,14,34,.96))] shadow-[0_35px_120px_rgba(0,0,0,.58),inset_0_1px_0_rgba(255,255,255,.09)] backdrop-blur-2xl">
        <div className="relative h-56 overflow-hidden sm:h-80">
          {profile.cover_url ? <img src={profile.cover_url} alt="Zdjęcie w tle profilu" className="h-full w-full object-cover"/> : <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_35%,rgba(34,211,238,.24),transparent_35%),radial-gradient(ellipse_at_82%_20%,rgba(168,85,247,.28),transparent_38%),linear-gradient(130deg,#101827,#171329_55%,#101b2c)]"/>}
          <div className="absolute inset-0 bg-gradient-to-b from-[#050610]/5 via-[#080914]/20 to-[#111321]"/>
          <div aria-hidden="true" className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",backgroundSize:"48px 48px",maskImage:"linear-gradient(to bottom,black,transparent)"}}/>
          <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/20 bg-[#090a18]/45 px-4 py-2 text-[10px] font-semibold tracking-[0.24em] text-white/80 shadow-[0_8px_30px_rgba(0,0,0,.22)] backdrop-blur-2xl"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,.9)]"/> YOUR SPACE</div>
          {isOwner && <label className="absolute right-4 top-4 flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3 py-2 text-xs text-white backdrop-blur-xl transition hover:bg-black/55"><Camera size={14}/> Zmień tło<input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadImage(e.target.files[0],"cover")}/></label>}
          <div className="absolute bottom-5 left-5 right-5 hidden items-end justify-between sm:flex">
            <p className="max-w-sm text-xs tracking-wide text-white/55">Twoja przestrzeń. Twoje momenty. Twoi ludzie.</p>
            <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-[11px] text-white/65 backdrop-blur-xl">{profile.is_private ? "Profil prywatny" : "Profil publiczny"}</span>
          </div>
        </div>

        <div className="relative px-5 pb-8 sm:px-10 sm:pb-10">
          <div className="-mt-16 flex flex-wrap items-end justify-between gap-5 sm:-mt-[4.5rem]">
            <div className="relative isolate">
              <div aria-hidden="true" className="absolute -inset-3 -z-10 rounded-full bg-gradient-to-br from-cyan-300/35 via-violet-500/30 to-fuchsia-400/35 blur-xl"/>
              <div className="absolute -right-1 top-4 h-3 w-3 rounded-full bg-cyan-200 shadow-[0_0_18px_5px_rgba(103,232,249,.55)]"/>
              <div className="absolute -left-2 bottom-7 h-2.5 w-2.5 rounded-full bg-fuchsia-200 shadow-[0_0_15px_4px_rgba(232,121,249,.5)]"/>
              <div className="rounded-full bg-gradient-to-br from-cyan-200 via-violet-400 to-fuchsia-300 p-[3px] shadow-[0_0_35px_rgba(139,92,246,.3)]">
                <div className="rounded-full bg-[#111321] p-[4px]"><Avatar src={profile.avatar_url} label={profile.display_name || profile.username}/></div>
              </div>
              {isOwner && <label className="absolute bottom-1 right-1 cursor-pointer rounded-full border border-white/20 bg-[#17182a] p-2.5 text-cyan-100 shadow-xl transition hover:bg-violet-600"><Camera size={15}/><input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadImage(e.target.files[0],"avatar")}/></label>}
            </div>
            <div className="flex flex-wrap gap-2 pb-1">{isOwner ? <><button onClick={()=>setEditing(true)} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2.5 text-sm text-white shadow-lg backdrop-blur-xl transition hover:border-cyan-200/40 hover:bg-white/10"><Edit3 size={15}/> Edytuj profil</button><Link href="/settings/appearance" className="rounded-full border border-white/15 bg-white/[0.07] px-4 py-2.5 text-sm text-white backdrop-blur-xl transition hover:border-fuchsia-200/40 hover:bg-white/10">Personalizuj</Link></> : <button onClick={toggleFollow} className={"rounded-full px-5 py-2.5 text-sm font-semibold shadow-lg transition " + (followed ? "border border-white/15 bg-white/[0.07] text-white backdrop-blur-xl" : "bg-gradient-to-r from-cyan-300 to-violet-400 text-[#10111b] hover:brightness-110")}>{followed ? "Obserwujesz" : "Obserwuj"}</button>}</div>
          </div>

          <div className="mt-7">
            <div className="inline-flex max-w-full items-center rounded-[1.15rem] border border-white/25 bg-[linear-gradient(110deg,rgba(103,232,249,.96),rgba(196,181,253,.96)_58%,rgba(244,114,182,.92))] px-5 py-3 text-[#090b18] shadow-[0_12px_42px_rgba(103,232,249,.18),inset_0_1px_0_rgba(255,255,255,.55)] sm:px-6">
              <h1 className="truncate text-[1.7rem] font-black tracking-[-0.045em] sm:text-4xl">{profile.display_name || profile.username}</h1>
              {profile.is_private && <span className="ml-3 shrink-0 rounded-full border border-black/15 bg-black/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider">Private</span>}
            </div>
            <p className="mt-3 text-sm font-medium tracking-[0.08em] text-cyan-100/70">@{profile.username}{profile.pronouns ? " · " + profile.pronouns : ""}</p>
            {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-zinc-200/90">{profile.bio}</p>}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">{profile.location && <span className="inline-flex items-center gap-1.5"><MapPin size={13} className="text-cyan-200"/>{profile.location}</span>}{profile.website && <a href={profile.website.startsWith("http") ? profile.website : "https://" + profile.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-cyan-200 hover:underline"><Link2 size={13}/>{profile.website}</a>}</div>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-4">
            {[{value:posts.length,label:"Posty"},{value:followers,label:"Obserwujący"},{value:following,label:"Obserwowani"}].map((stat)=><div key={stat.label} className="group rounded-[1.35rem] border border-white/[0.11] bg-[linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.025))] px-2 py-5 text-center shadow-[0_12px_35px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.09)] backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-cyan-100/25 hover:bg-white/[0.09] sm:px-4 sm:py-6"><p className="text-xl font-bold tracking-tight text-white sm:text-2xl">{stat.value}</p><p className="mt-1 text-[10px] font-medium uppercase tracking-[0.13em] text-zinc-400 sm:text-[11px]">{stat.label}</p></div>)}
          </div>
        </div>
      </section>

      {message && <p role="status" className="mt-4 rounded-2xl border border-cyan-200/20 bg-cyan-200/[0.07] px-4 py-3 text-sm text-cyan-100">{message}</p>}
      <nav className="mt-8 flex justify-center gap-1.5 rounded-[1.4rem] border border-white/[0.1] bg-[#111321]/65 p-2 shadow-[0_15px_45px_rgba(0,0,0,.22),inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-2xl">
        <button onClick={()=>setTab("posts")} className={"flex items-center gap-2 rounded-xl px-5 py-3 text-[11px] font-semibold tracking-[0.12em] transition sm:px-7 " + (tab==="posts" ? "bg-white/[0.11] text-cyan-100 shadow-inner" : "text-zinc-500 hover:text-white")}><Grid3X3 size={15}/> POSTY</button>
        {isOwner && <button onClick={()=>setTab("saved")} className={"flex items-center gap-2 rounded-xl px-5 py-3 text-[11px] font-semibold tracking-[0.12em] transition sm:px-7 " + (tab==="saved" ? "bg-white/[0.11] text-cyan-100 shadow-inner" : "text-zinc-500 hover:text-white")}><Bookmark size={15}/> ZAPISANE</button>}
        <button onClick={()=>setTab("about")} className={"flex items-center gap-2 rounded-xl px-5 py-3 text-[11px] font-semibold tracking-[0.12em] transition sm:px-7 " + (tab==="about" ? "bg-white/[0.11] text-cyan-100 shadow-inner" : "text-zinc-500 hover:text-white")}><UserRound size={15}/> O MNIE</button>
      </nav>
      {profile.is_private && !isOwner && !followed ? <div className="relative mt-6 overflow-hidden rounded-[2rem] border border-white/[0.11] bg-[radial-gradient(ellipse_at_50%_0%,rgba(103,232,249,.09),transparent_55%),linear-gradient(145deg,rgba(255,255,255,.055),rgba(255,255,255,.018))] px-5 py-20 text-center shadow-[0_24px_70px_rgba(0,0,0,.24),inset_0_1px_0_rgba(255,255,255,.07)] backdrop-blur-2xl"><h2 className="text-lg font-semibold">To konto jest prywatne</h2><p className="mt-2 text-sm text-zinc-500">Zaobserwuj użytkownika, aby zobaczyć jego publikacje.</p></div> : tab==="posts" || tab==="saved" ? (tab==="posts" ? posts : savedPosts).length ? <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">{(tab==="posts" ? posts : savedPosts).map((post)=><article key={post.id} className="group relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-[#151727] shadow-lg">{post.media_url ? (post.media_type === "video" ? <video src={post.media_url} className="h-full w-full object-cover" muted playsInline/> : <img src={post.media_url} alt={post.caption || "Post"} className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/>) : <div className="flex h-full flex-col justify-center bg-gradient-to-br from-cyan-950/60 via-[#17152a] to-fuchsia-950/50 p-4 sm:p-6"><p className="line-clamp-6 whitespace-pre-wrap text-sm text-zinc-200">{post.caption}</p></div>}<div className="absolute inset-0 flex items-center justify-center gap-5 bg-black/0 text-white opacity-0 transition group-hover:bg-black/55 group-hover:opacity-100"><span className="text-sm font-semibold">♥ {post.likes_count}</span><span className="text-sm font-semibold">● {post.comments_count}</span></div>{isOwner && tab==="posts" && <button onClick={()=>deletePost(post)} aria-label="Usuń post" className="absolute right-2 top-2 rounded-xl border border-white/15 bg-black/55 p-2 text-white opacity-100 backdrop-blur sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={16}/></button>}</article>)}</div> : <div className="mt-5 rounded-3xl border border-white/10 bg-white/[0.035] py-20 text-center backdrop-blur-xl"><Grid3X3 size={35} className="mx-auto mb-4 text-cyan-100/35"/><h2 className="text-lg font-semibold">{tab==="saved" ? "Brak zapisanych postów" : "Jeszcze nie ma postów"}</h2><p className="mt-2 text-sm text-zinc-500">{tab==="saved" ? "Posty zapisane zakładką pojawią się w tym miejscu." : isOwner ? "Opublikuj pierwszy post, a pojawi się tutaj." : "Ten użytkownik nie opublikował jeszcze żadnego posta."}</p>{isOwner && tab==="posts" && <Link href="/home" className="mt-5 inline-block rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 px-5 py-2.5 text-sm font-semibold text-[#10111b]">Utwórz post</Link>}</div> : <div className="mx-auto mt-5 max-w-xl rounded-3xl border border-white/10 bg-white/[0.035] px-6 py-12 text-center backdrop-blur-xl"><h2 className="text-lg font-semibold">O mnie</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-400">{profile.bio || "Ten użytkownik nie dodał jeszcze opisu."}</p>{profile.location && <p className="mt-3 text-sm text-zinc-400">{profile.location}</p>}{profile.website && <p className="mt-2 text-sm text-cyan-200">{profile.website}</p>}</div>}
    </div>

    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#050610]/85 p-4 backdrop-blur-md"><section role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" className="my-auto w-full max-w-xl rounded-[1.75rem] border border-white/15 bg-[#151727]/95 p-5 shadow-[0_30px_100px_rgba(0,0,0,.7)] backdrop-blur-2xl sm:p-7"><div className="mb-6 flex items-center justify-between"><h2 id="edit-profile-title" className="text-xl font-semibold">Edytuj profil</h2><button onClick={()=>setEditing(false)} aria-label="Zamknij" className="rounded-full border border-white/10 p-2 text-zinc-400 transition hover:bg-white/10"><X size={18}/></button></div><div className="space-y-4">
      {[["username","Nazwa użytkownika"],["display_name","Nazwa wyświetlana"],["pronouns","Zaimki"],["location","Lokalizacja"],["website","Strona internetowa"]].map(([key,label])=><label key={key} className="block text-sm"><span className="mb-2 block text-zinc-400">{label}</span><input value={String(form[key as keyof typeof form] ?? "")} onChange={(e)=>setForm({...form,[key]:e.target.value})} maxLength={key==="username"?24:200} className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none transition focus:border-cyan-200/50"/></label>)}
      <label className="block text-sm"><span className="mb-2 block text-zinc-400">Bio (maks. 160 znaków)</span><textarea value={form.bio} onChange={(e)=>setForm({...form,bio:e.target.value})} maxLength={160} rows={4} className="w-full resize-y rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none transition focus:border-cyan-200/50"/></label>
      <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm"><span><b className="block">Konto prywatne</b><span className="mt-1 block text-xs text-zinc-500">Tylko obserwujący zobaczą publikacje tego konta.</span></span><input type="checkbox" checked={form.is_private} onChange={(e)=>setForm({...form,is_private:e.target.checked})} className="h-4 w-4 accent-cyan-300"/></label>
    </div><div className="mt-6 flex justify-end gap-2"><button onClick={()=>setEditing(false)} className="rounded-full border border-white/10 px-4 py-2.5 text-sm">Anuluj</button><button disabled={saving} onClick={saveProfile} className="rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 px-5 py-2.5 text-sm font-semibold text-[#10111b] disabled:opacity-50">{saving?"Zapisywanie...":"Zapisz profil"}</button></div></section></div>}
  </main>;
}
