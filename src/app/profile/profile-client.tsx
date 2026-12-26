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

  return <main className="min-h-screen bg-black text-white">
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-white/10 bg-black/90 px-4 backdrop-blur sm:px-8">
      <Link href="/home" className="flex items-center gap-2 text-sm text-zinc-300 hover:text-white"><ArrowLeft size={17}/> Wróć</Link>
      <Link href="/home" className="text-2xl font-bold tracking-[-0.08em]">lunexa.</Link>
      {isOwner ? <Link href="/settings/appearance" aria-label="Ustawienia" className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Settings size={19}/></Link> : <span className="w-8"/>}
    </header>
    <div className="mx-auto max-w-5xl px-4 pb-20 sm:px-8">
      <section className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
        <div className="relative h-40 bg-gradient-to-br from-violet-950 via-[#172333] to-[#111827] sm:h-60">
          {profile.cover_url && <img src={profile.cover_url} alt="Zdjęcie w tle profilu" className="h-full w-full object-cover"/>}
          {isOwner && <label className="absolute bottom-3 right-3 flex cursor-pointer items-center gap-2 rounded-full bg-black/70 px-3 py-2 text-xs text-white backdrop-blur"><Camera size={15}/> Zmień tło<input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadImage(e.target.files[0],"cover")}/></label>}
        </div>
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4 sm:-mt-16">
            <div className="relative"><Avatar src={profile.avatar_url} label={profile.display_name || profile.username}/>{isOwner && <label className="absolute bottom-1 right-1 cursor-pointer rounded-full border-2 border-black bg-violet-600 p-2"><Camera size={15}/><input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadImage(e.target.files[0],"avatar")}/></label>}</div>
            <div className="flex flex-wrap gap-2 pb-1">{isOwner ? <><button onClick={()=>setEditing(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm hover:bg-white/5"><Edit3 size={15}/> Edytuj profil</button><Link href="/settings/appearance" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm hover:bg-white/5">Personalizuj</Link></> : <button onClick={toggleFollow} className={"rounded-xl px-5 py-2.5 text-sm font-semibold " + (followed ? "border border-white/15" : "bg-violet-600 hover:bg-violet-500")}>{followed ? "Obserwujesz" : "Obserwuj"}</button>}</div>
          </div>
          <div className="mt-4"><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{profile.display_name || profile.username}</h1>{profile.is_private && <span className="rounded-full border border-white/15 px-2 py-1 text-[10px] text-zinc-400">Konto prywatne</span>}</div><p className="mt-1 text-sm text-zinc-400">@{profile.username}{profile.pronouns ? " · " + profile.pronouns : ""}</p>
            <div className="mt-5 flex flex-wrap gap-6 text-sm"><span><b>{posts.length}</b> postów</span><span><b>{followers}</b> obserwujących</span><span><b>{following}</b> obserwowanych</span></div>
            {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-zinc-200">{profile.bio}</p>}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">{profile.location && <span className="inline-flex items-center gap-1"><MapPin size={13}/>{profile.location}</span>}{profile.website && <a href={profile.website.startsWith("http") ? profile.website : "https://" + profile.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-300 hover:underline"><Link2 size={13}/>{profile.website}</a>}</div>
          </div>
        </div>
      </section>

      {message && <p role="status" className="mt-4 rounded-xl border border-violet-400/20 bg-violet-400/10 px-4 py-3 text-sm text-violet-100">{message}</p>}
      <nav className="mt-7 flex justify-center border-b border-white/10"><button onClick={()=>setTab("posts")} className={"flex items-center gap-2 border-t-2 px-7 py-4 text-xs font-semibold tracking-widest " + (tab==="posts" ? "border-white text-white" : "border-transparent text-zinc-500")}><Grid3X3 size={15}/> POSTY</button>{isOwner && <button onClick={()=>setTab("saved")} className={"flex items-center gap-2 border-t-2 px-7 py-4 text-xs font-semibold tracking-widest " + (tab==="saved" ? "border-white text-white" : "border-transparent text-zinc-500")}><Bookmark size={15}/> ZAPISANE</button>}<button onClick={()=>setTab("about")} className={"flex items-center gap-2 border-t-2 px-7 py-4 text-xs font-semibold tracking-widest " + (tab==="about" ? "border-white text-white" : "border-transparent text-zinc-500")}><UserRound size={15}/> O MNIE</button></nav>
      {profile.is_private && !isOwner && !followed ? <div className="py-20 text-center"><h2 className="text-lg font-semibold">To konto jest prywatne</h2><p className="mt-2 text-sm text-zinc-500">Zaobserwuj użytkownika, aby zobaczyć jego publikacje.</p></div> : tab==="posts" || tab==="saved" ? (tab==="posts" ? posts : savedPosts).length ? <div className="mt-5 grid grid-cols-2 gap-1 sm:grid-cols-3 sm:gap-3">{(tab==="posts" ? posts : savedPosts).map((post)=><article key={post.id} className="group relative aspect-square overflow-hidden rounded-md bg-[#181818]">{post.media_url ? (post.media_type === "video" ? <video src={post.media_url} className="h-full w-full object-cover" muted playsInline/> : <img src={post.media_url} alt={post.caption || "Post"} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"/>) : <div className="flex h-full flex-col justify-center p-4 sm:p-6"><p className="line-clamp-6 whitespace-pre-wrap text-sm text-zinc-200">{post.caption}</p></div>}<div className="absolute inset-0 flex items-center justify-center gap-5 bg-black/0 text-white opacity-0 transition group-hover:bg-black/50 group-hover:opacity-100"><span className="text-sm font-semibold">♥ {post.likes_count}</span><span className="text-sm font-semibold">● {post.comments_count}</span></div>{isOwner && tab==="posts" && <button onClick={()=>deletePost(post)} aria-label="Usuń post" className="absolute right-2 top-2 rounded-lg bg-black/70 p-2 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={16}/></button>}</article>)}</div> : <div className="py-20 text-center"><Grid3X3 size={35} className="mx-auto mb-4 text-zinc-600"/><h2 className="text-lg font-semibold">{tab==="saved" ? "Brak zapisanych postów" : "Jeszcze nie ma postów"}</h2><p className="mt-2 text-sm text-zinc-500">{tab==="saved" ? "Posty zapisane zakładką pojawią się w tym miejscu." : isOwner ? "Opublikuj pierwszy post, a pojawi się tutaj." : "Ten użytkownik nie opublikował jeszcze żadnego posta."}</p>{isOwner && tab==="posts" && <Link href="/home" className="mt-5 inline-block rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold">Utwórz post</Link>}</div> : <div className="mx-auto max-w-xl py-12 text-center"><h2 className="text-lg font-semibold">O mnie</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-400">{profile.bio || "Ten użytkownik nie dodał jeszcze opisu."}</p>{profile.location && <p className="mt-3 text-sm text-zinc-400">{profile.location}</p>}{profile.website && <p className="mt-2 text-sm text-sky-300">{profile.website}</p>}</div>}
    </div>

    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4"><section role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-[#151515] p-5 shadow-2xl sm:p-7"><div className="mb-6 flex items-center justify-between"><h2 id="edit-profile-title" className="text-xl font-semibold">Edytuj profil</h2><button onClick={()=>setEditing(false)} aria-label="Zamknij" className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X size={18}/></button></div><div className="space-y-4">
      {[["username","Nazwa użytkownika"],["display_name","Nazwa wyświetlana"],["pronouns","Zaimki"],["location","Lokalizacja"],["website","Strona internetowa"]].map(([key,label])=><label key={key} className="block text-sm"><span className="mb-2 block text-zinc-400">{label}</span><input value={String(form[key as keyof typeof form] ?? "")} onChange={(e)=>setForm({...form,[key]:e.target.value})} maxLength={key==="username"?24:200} className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-violet-500"/></label>)}
      <label className="block text-sm"><span className="mb-2 block text-zinc-400">Bio (maks. 160 znaków)</span><textarea value={form.bio} onChange={(e)=>setForm({...form,bio:e.target.value})} maxLength={160} rows={4} className="w-full resize-y rounded-xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-violet-500"/></label>
      <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><span><b className="block">Konto prywatne</b><span className="mt-1 block text-xs text-zinc-500">Tylko obserwujący zobaczą publikacje tego konta.</span></span><input type="checkbox" checked={form.is_private} onChange={(e)=>setForm({...form,is_private:e.target.checked})} className="h-4 w-4 accent-violet-500"/></label>
    </div><div className="mt-6 flex justify-end gap-2"><button onClick={()=>setEditing(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Anuluj</button><button disabled={saving} onClick={saveProfile} className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold disabled:opacity-50">{saving?"Zapisywanie...":"Zapisz profil"}</button></div></section></div>}
  </main>;
}
