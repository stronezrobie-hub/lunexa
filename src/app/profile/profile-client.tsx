"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, Camera, Edit3, Grid3X3, Link2, Settings, Share2, Trash2, UserRound, X, Flag, Play, Pause, Volume2, VolumeX, Pin, Award } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ProfileStories, { type ProfileStoryItem } from "@/components/profile-stories";
import { parseProfileCustomization } from "@/lib/profile-customization";

type Profile = {
  id: string; username: string; display_name: string | null; bio: string | null; pinned_post_id?: string | null;
  avatar_url: string | null; cover_url: string | null; website: string | null;
  location: string | null; pronouns: string | null; is_private: boolean;
};
type ProfilePost = { id: string; caption: string | null; media_url: string | null; media_path: string | null; media_type: string | null; visibility: "public" | "followers" | "close_friends" | "private"; created_at: string; likes_count: number; comments_count: number; is_demo_repost?: boolean; source_username?: string; source_display_name?: string; source_avatar_url?: string | null; repost_id?: string };
type ProfilePreferences = { profileLayout?: "grid" | "list"; profileHeaderStyle?: "cover" | "minimal"; profileShowBio?: boolean; profileShowLinks?: boolean; profileAccent?: string; bannerPositionY?: number; bannerStyle?: "natural" | "dim" | "blur" | "vignette"; profileBackground?: "aurora" | "midnight-grid" | "obsidian-flow" | "soft-mesh" | "minimal" | "photo" | "nebula" | "sunset" | "cyber" | "velvet" | "ocean" | "candy"; nameStyle?: "clean" | "cloud" | "gradient" | "glow" | "outlined" | "retro-tag" | "neon" | "chrome" | "sticker" | "pixel" | "handwritten" | "bubble" | "rainbow" | "glitch" | "tape" | "comic" | "glass" | "outline-bold" | "terminal" | "luxury"; nameFont?: "sans" | "mono" | "serif" | "handwritten" | "pixel" };

export default function ProfileClient({ profile: initialProfile, posts: initialPosts, savedPosts: initialSavedPosts, stories = [], preferences, isOwner, initialFollowers, initialFollowing, initialFollowed, initialFollowRequestPending = false }: {
  profile: Profile; posts: ProfilePost[]; savedPosts: ProfilePost[]; stories?: ProfileStoryItem[]; preferences?: ProfilePreferences | null; isOwner: boolean; initialFollowers: number; initialFollowing: number; initialFollowed: boolean; initialFollowRequestPending?: boolean;
}) {
  const router = useRouter();
  const customization = parseProfileCustomization(preferences);
  const profileAccent = customization.accent;
  const [visibleSections, setVisibleSections] = useState(customization.visibleSections);
  const [music, setMusic] = useState(customization.music);
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicTime, setMusicTime] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const [musicVolume, setMusicVolume] = useState(0.7);
  const [appearance, setAppearance] = useState<ProfilePreferences>({
    ...(preferences ?? {}),
    profileAccent: customization.accent,
    bannerPositionY: customization.bannerPositionY,
    bannerStyle: customization.bannerStyle,
    profileBackground: customization.background,
    nameStyle: customization.nameStyle,
    nameFont: customization.nameFont,
    profileLayout: customization.layout,
  });
  const profileLayout = appearance.profileLayout ?? customization.layout;
  const bannerPositionY = Math.min(100, Math.max(0, Number(appearance.bannerPositionY ?? 50)));
  const nameStyle = appearance.nameStyle ?? "clean";
  const nameFont = appearance.nameFont ?? "sans";
  const profileBackground = appearance.profileBackground ?? "aurora";
  const nameStyleClasses: Record<"clean" | "cloud" | "gradient" | "glow" | "outlined" | "retro-tag", string> = {
    clean: "text-[#F5F5F7]",
    cloud: "inline-flex rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 backdrop-blur-md",
    gradient: "bg-gradient-to-r from-[#F5F5F7] to-[var(--profile-accent)] bg-clip-text text-transparent",
    glow: "text-[#F5F5F7] [text-shadow:0_0_16px_color-mix(in_srgb,var(--profile-accent)_38%,transparent)]",
    outlined: "inline-flex rounded-xl border border-[var(--profile-accent)]/60 bg-black/35 px-3 py-1.5 backdrop-blur-md",
    "retro-tag": "inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5",
  };
  const nameClass = nameStyleClasses[nameStyle as keyof typeof nameStyleClasses] ?? nameStyleClasses.clean;
  const nameFontClass = nameFont === "mono" ? "font-mono tracking-tight" : nameFont === "serif" ? "font-serif tracking-normal" : "font-sans tracking-tight";
  const profileStyle = { "--profile-accent": appearance.profileAccent || profileAccent } as CSSProperties;
  const [profile, setProfile] = useState(initialProfile);
  const [posts, setPosts] = useState(initialPosts);
  const [savedPosts] = useState<ProfilePost[]>(initialSavedPosts);
  const [followers, setFollowers] = useState(initialFollowers);
  const [following] = useState(initialFollowing);
  const [followed, setFollowed] = useState(initialFollowed);
  const [followRequestPending, setFollowRequestPending] = useState(initialFollowRequestPending);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"posts" | "saved" | "about" | "badges">("posts");
  const pinnedPost = posts.find(post => post.id === profile.pinned_post_id) ?? null;
  const [form, setForm] = useState({
    username: profile.username, display_name: profile.display_name ?? "",
    bio: profile.bio ?? "", website: profile.website ?? "",
    location: profile.location ?? "", pronouns: profile.pronouns ?? "", is_private: profile.is_private,
  });
  const supabase = createClient();

  async function saveAppearance() {
    if (!supabase) return;
    setSaving(true); setMessage("Zapisywanie wyglądu…");
    const nextCustomization = parseProfileCustomization({
      accent: appearance.profileAccent,
      bannerPositionY: appearance.bannerPositionY,
      bannerStyle: appearance.bannerStyle,
      background: appearance.profileBackground,
      nameStyle: appearance.nameStyle,
      nameFont: appearance.nameFont,
      layout: appearance.profileLayout,
      visibleSections,
      music,
    });
    const { error } = await supabase.from("profiles").update({ customization: nextCustomization }).eq("id", profile.id);
    setSaving(false);
    if (error) { setMessage("Nie udało się zapisać wyglądu: " + error.message); return; }
    setMessage("Zapisano wygląd profilu.");
    router.refresh();
  }

  async function toggleProfileMusic() {
    const audio = musicAudioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try { await audio.play(); setMusicPlaying(true); }
      catch { setMessage("Nie udało się odtworzyć utworu. Sprawdź adres pliku."); }
    } else {
      audio.pause();
      setMusicPlaying(false);
    }
  }

  async function updatePinnedPost(postId: string) {
    if (!supabase || !isOwner) return;
    const { error } = await supabase.from("profiles").update({ pinned_post_id: postId || null }).eq("id", profile.id);
    if (error) { setMessage("Nie udało się zmienić przypiętej publikacji: " + error.message); return; }
    setProfile(current => ({ ...current, pinned_post_id: postId || null }));
    setMessage(postId ? "Publikacja została przypięta." : "Przypięta publikacja została usunięta.");
  }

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
      if (profile.is_private) {
        if (followRequestPending) {
          const { error } = await supabase.from("follow_requests").delete().eq("requester_id", user.id).eq("target_id", profile.id).eq("status", "pending");
          if (error) { setMessage(error.message); return; }
          setFollowRequestPending(false); setMessage("Prośba o obserwowanie została anulowana.");
        } else {
          const { error } = await supabase.from("follow_requests").insert({ requester_id: user.id, target_id: profile.id });
          if (error) { setMessage(error.code === "23505" ? "Prośba już oczekuje na akceptację." : error.message); return; }
          setFollowRequestPending(true); setMessage("Wysłano prośbę o obserwowanie.");
        }
        return;
      }
      const { error } = await supabase.from("follows").insert({ follower_id: user.id, following_id: profile.id });
      if (error) { setMessage(error.message); return; }
      setFollowed(true); setFollowers((n) => n+1);
    }
  }

  async function changePostVisibility(post: ProfilePost, visibility: "public" | "followers" | "close_friends" | "private") {
    if (!supabase || !isOwner || post.visibility === visibility) return;
    const { error } = await supabase.from("posts").update({ visibility }).eq("id", post.id).eq("user_id", profile.id);
    if (error) { setMessage("Nie udało się zmienić widoczności: " + error.message); return; }
    setPosts(current => current.map(item => item.id === post.id ? { ...item, visibility } : item));
    setMessage("Widoczność publikacji została zmieniona.");
  }

  async function deletePost(post: ProfilePost) {
    if (!supabase || !isOwner) return;
    if (!window.confirm(post.is_demo_repost ? "Usunąć repost z profilu?" : "Usunąć ten post na stałe? Tej operacji nie można cofnąć.")) return;
    if(post.is_demo_repost && post.repost_id){
      const {error}=await supabase.from("reposts").delete().eq("id",post.repost_id).eq("user_id",profile.id);
      if(error){setMessage("Nie udało się usunąć repostu: "+error.message);return;}
      setPosts(current=>current.filter(item=>item.id!==post.id));
      setMessage("Repost usunięty z profilu.");
      return;
    }
    const { error } = await supabase.from("posts").delete().eq("id", post.id).eq("user_id", profile.id);
    if (error) { setMessage(error.message); return; }
    if (post.media_path) await supabase.storage.from("post-media").remove([post.media_path]);
    setPosts((current) => current.filter((item) => item.id !== post.id));
    setMessage("Post został usunięty.");
  }

  async function shareProfile() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) await navigator.share({ title: `Profil @${profile.username} na Lunexie`, url });
      else {
        await navigator.clipboard.writeText(url);
        setMessage("Link do profilu skopiowany.");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") setMessage("Nie udało się udostępnić profilu.");
    }
  }

  return <main style={profileStyle} className="min-h-screen bg-[#070709] text-[#F5F5F7] selection:bg-white/20"><style>{`@keyframes lx-backdrop-drift { 0% { background-position: 0% 50%; } 100% { background-position: 100% 50%; } } .profile-backdrop-motion { background-size: 180% 180%; animation: lx-backdrop-drift 32s ease-in-out infinite alternate; } @media (prefers-reduced-motion: reduce) { .profile-backdrop-motion { animation: none !important; } }`}</style>
    <header className="sticky top-0 z-30 grid h-14 grid-cols-3 items-center border-b border-[#262626] bg-black px-4">
      <Link href="/home" className="inline-flex w-fit items-center gap-2 text-sm text-white hover:text-zinc-300"><ArrowLeft size={17}/> Wróć</Link>
      <Link href="/home" aria-label="Lunexa" className="justify-self-center"><img src="/lunexa-mark.svg" alt="" className="h-9 w-9"/></Link>
      {isOwner ? <Link href="/settings/appearance" aria-label="Ustawienia" className="justify-self-end p-2 text-white hover:text-zinc-400"><Settings size={19}/></Link> : <span/>}
    </header>

    <div className="mx-auto max-w-4xl px-4 pb-20">
      <section className="border-b border-white/[0.08] py-7 sm:py-9">
        <div className="relative mb-7 h-48 overflow-hidden border-b border-white/[0.08] bg-[#070709] sm:h-64 md:h-72">
          {profile.cover_url ? <img src={profile.cover_url} alt="Zdjęcie w tle profilu" style={{ objectPosition: "50% " + bannerPositionY + "%", filter: appearance.bannerStyle === "dim" ? "brightness(.68)" : appearance.bannerStyle === "blur" ? "blur(2px) brightness(.82)" : appearance.bannerStyle === "vignette" ? "brightness(.82) contrast(1.05)" : "none" }} className="h-full w-full scale-[1.04] object-cover"/> : <div className={"h-full w-full " + (profileBackground !== "minimal" && profileBackground !== "photo" ? "profile-backdrop-motion " : "") + (profileBackground === "midnight-grid" ? "bg-[linear-gradient(rgba(255,255,255,.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.055)_1px,transparent_1px)] bg-[size:34px_34px]" : profileBackground === "obsidian-flow" ? "bg-[radial-gradient(ellipse_at_20%_20%,color-mix(in_srgb,var(--profile-accent)_22%,transparent),transparent_45%),radial-gradient(ellipse_at_80%_70%,rgba(255,255,255,.045),transparent_48%),#070709]" : profileBackground === "soft-mesh" ? "bg-[radial-gradient(at_15%_25%,color-mix(in_srgb,var(--profile-accent)_28%,transparent),transparent_50%),radial-gradient(at_80%_75%,rgba(255,255,255,.06),transparent_45%),#070709]" : profileBackground === "minimal" ? "bg-[#09090b]" : "bg-[radial-gradient(ellipse_at_20%_20%,color-mix(in_srgb,var(--profile-accent)_26%,transparent),transparent_45%),radial-gradient(ellipse_at_80%_75%,rgba(255,255,255,.05),transparent_48%),#070709]")}/>}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_20%,rgba(7,7,9,0.55)_70%,#070709_100%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(0,0,0,.5),transparent_65%)]" />
          {appearance.bannerStyle === "vignette" && <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_90px_25px_rgba(0,0,0,.55)]" />}
          {isOwner && <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-gradient-to-t from-black/80 to-transparent p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-black/65 px-3 py-2 text-xs font-semibold text-white hover:bg-black/85"><Camera size={14}/>{profile.cover_url ? "Zmień tło" : "Dodaj zdjęcie w tle"}<input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadImage(e.target.files[0],"cover")}/></label>
            {profile.cover_url && <button type="button" onClick={async()=>{if(!supabase)return;setSaving(true);const {error}=await supabase.from("profiles").update({cover_url:null,updated_at:new Date().toISOString()}).eq("id",profile.id);setSaving(false);if(error){setMessage(error.message);return;}setProfile(current=>({...current,cover_url:null}));setMessage("Zdjęcie w tle usunięte.");}} className="rounded-lg border border-white/20 bg-black/65 px-3 py-2 text-xs font-semibold text-white hover:bg-black/85">Usuń tło</button>}
          </div>}
        </div>
        <div className="flex items-start gap-5 sm:gap-10">
          <div className="relative shrink-0">
            <ProfileStories profileId={profile.id} username={profile.username} avatarUrl={profile.avatar_url} isOwner={isOwner} initialStories={stories}/>
            {isOwner && <label aria-label="Zmień zdjęcie profilowe" className="absolute right-0 top-0 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-[#262626] text-white hover:bg-[#363636]"><Camera size={15}/><input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadImage(e.target.files[0],"avatar")}/></label>}
          </div>

          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className={"max-w-full truncate text-xl sm:text-2xl " + nameClass + " " + nameFontClass}>{nameStyle === "retro-tag" && <span aria-hidden="true" className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[var(--profile-accent)] align-middle"/>}{profile.username}</h1>
              {profile.is_private && <span className="text-xs text-zinc-400">Prywatne</span>}
              {isOwner ? <button onClick={()=>setEditing(true)} className="rounded-lg bg-[#262626] px-3 py-1.5 text-xs font-semibold hover:bg-[#363636] sm:text-sm">Edytuj profil</button> : <button onClick={toggleFollow} className={"rounded-lg px-4 py-1.5 text-xs font-semibold sm:text-sm " + (followed || followRequestPending ? "bg-white/10 text-white hover:bg-white/15" : "bg-[var(--profile-accent)] text-white hover:brightness-110")}>{followed ? "Obserwujesz" : followRequestPending ? "Anuluj prośbę" : "Obserwuj"}</button>}
              <button onClick={shareProfile} className="inline-flex items-center gap-1.5 rounded-lg bg-[#262626] px-3 py-1.5 text-xs font-semibold hover:bg-[#363636] sm:text-sm"><Share2 size={14}/> Udostępnij</button>{!isOwner&&<Link href={"/report?user_id="+profile.id} className="inline-flex items-center gap-1.5 rounded-lg bg-[#262626] px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-[#363636]" title="Zgłoś profil"><Flag size={14}/> Zgłoś</Link>}
            </div>


          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span><strong className="font-semibold">{posts.length}</strong> postów</span><span className="text-zinc-600">·</span>
          <span><strong className="font-semibold">{followers}</strong> obserwujących</span><span className="text-zinc-600">·</span>
          <span><strong className="font-semibold">{following}</strong> obserwowanych</span>
        </div>
        {visibleSections.pinned && pinnedPost && <section className="mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.025]">
          <div className="flex items-center gap-2 px-4 pt-3 text-xs font-semibold text-zinc-400"><Pin size={13}/> Przypięte</div>
          {pinnedPost.media_url && (pinnedPost.media_type === "video" ? <video src={pinnedPost.media_url} controls className="mt-3 max-h-[360px] w-full bg-black object-cover"/> : <img src={pinnedPost.media_url} alt={pinnedPost.caption || "Przypięta publikacja"} className="mt-3 max-h-[420px] w-full object-cover"/>)}
          {pinnedPost.caption && <p className="px-4 py-3 text-sm leading-6 text-zinc-300">{pinnedPost.caption}</p>}
        </section>}
        {visibleSections.music && music.url.startsWith("https://") && <section className="mt-5 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
          <audio ref={musicAudioRef} src={music.url} preload="metadata" onTimeUpdate={event=>setMusicTime(event.currentTarget.currentTime)} onLoadedMetadata={event=>{setMusicDuration(event.currentTarget.duration || 0);event.currentTarget.volume=musicVolume;}} onEnded={()=>setMusicPlaying(false)}/>
          <button type="button" onClick={()=>void toggleProfileMusic()} aria-label={musicPlaying ? "Wstrzymaj utwór" : "Odtwórz utwór"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--profile-accent)] text-white">{musicPlaying ? <Pause size={17}/> : <Play size={17}/>}</button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F5F5F7]">{music.title || "Utwór profilowy"}</p>
            <p className="truncate text-[11px] text-[#8E8E98]">{music.artist || "Muzyka profilu"}</p>
            <input aria-label="Pozycja odtwarzania" type="range" min="0" max={musicDuration || 0} step="0.1" value={Math.min(musicTime,musicDuration || 0)} onChange={event=>{const value=Number(event.target.value);if(musicAudioRef.current)musicAudioRef.current.currentTime=value;setMusicTime(value);}} className="mt-1.5 w-full accent-[var(--profile-accent)]"/>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" aria-label={musicVolume===0 ? "Włącz dźwięk" : "Wycisz"} onClick={()=>{const audio=musicAudioRef.current;if(!audio)return;if(audio.muted){audio.muted=false;setMusicVolume(audio.volume||0.7);}else{audio.muted=true;setMusicVolume(0);}}} className="text-zinc-400 hover:text-white">{musicVolume===0 ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button>
            <input aria-label="Głośność" type="range" min="0" max="1" step="0.05" value={musicVolume} onChange={event=>{const value=Number(event.target.value);setMusicVolume(value);if(musicAudioRef.current){musicAudioRef.current.volume=value;musicAudioRef.current.muted=value===0;}}} className="w-12 accent-[var(--profile-accent)] sm:w-16"/>
          </div>
        </section>}
        <div className="mt-4 max-w-2xl text-sm">
          {visibleSections.about && profile.display_name && <p className="font-semibold">{profile.display_name}</p>}
          {visibleSections.about && preferences?.profileShowBio !== false && profile.bio && <p className="mt-1 whitespace-pre-wrap leading-5 text-zinc-200">{profile.bio}</p>}
          {visibleSections.about && profile.location && <p className="mt-1 text-zinc-400">{profile.location}</p>}
          {visibleSections.links && preferences?.profileShowLinks !== false && profile.website && <a href={profile.website.startsWith("http") ? profile.website : "https://" + profile.website} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-[#e0f1ff] hover:underline"><Link2 size={13}/>{profile.website}</a>}
          {visibleSections.about && profile.pronouns && <p className="mt-1 text-xs text-zinc-500">{profile.pronouns}</p>}
        </div>
      </section>

      {message && <p role="status" className="border-b border-[#262626] py-3 text-sm text-zinc-300">{message}</p>}

      <nav aria-label="Sekcje profilu" className="flex h-12 items-center justify-center gap-8 border-b border-[#262626]">
        {visibleSections.posts && <button onClick={()=>setTab("posts")} className={"flex h-full items-center gap-2 text-sm font-semibold " + (tab==="posts" ? "border-b border-white text-white" : "text-zinc-500 hover:text-white")}><Grid3X3 size={14}/> Posty</button>}
        {isOwner && visibleSections.saved && <button onClick={()=>setTab("saved")} className={"flex h-full items-center gap-2 text-sm font-semibold " + (tab==="saved" ? "border-b border-white text-white" : "text-zinc-500 hover:text-white")}><Bookmark size={14}/> Zapisane</button>}
        {visibleSections.about && <button onClick={()=>setTab("about")} className={"flex h-full items-center gap-2 text-sm font-semibold " + (tab==="about" ? "border-b border-white text-white" : "text-zinc-500 hover:text-white")}><UserRound size={14}/> O mnie</button>}
        {visibleSections.badges && <button onClick={()=>setTab("badges")} className={"flex h-full items-center gap-2 text-sm font-semibold " + (tab==="badges" ? "border-b border-white text-white" : "text-zinc-500 hover:text-white")}><Award size={14}/> Odznaki</button>}
      </nav>

      {profile.is_private && !isOwner && !followed ? <div className="py-20 text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#262626]"><UserRound size={27}/></div><h2 className="text-base font-semibold">To konto jest prywatne</h2><p className="mt-2 text-sm text-zinc-500">Obserwuj to konto, aby zobaczyć jego zdjęcia i filmy.</p></div> : tab==="posts" || tab==="saved" ? (tab==="posts" ? posts : savedPosts).length ? <div className={profileLayout === "list" ? "mt-3 grid grid-cols-1 gap-3" : "mt-[2px] grid grid-cols-3 gap-[2px]"}>{(tab==="posts" ? posts : savedPosts).map((post)=><article key={post.id} className={"group relative overflow-hidden bg-[#121212] " + (profileLayout === "list" ? "aspect-[16/5] rounded-xl border border-[#262626]" : "aspect-square")}>{post.media_url ? (post.media_type==="video" ? <video src={post.media_url} className="h-full w-full object-cover" muted playsInline/> : <img src={post.media_url} alt={post.caption || "Post"} className="h-full w-full object-cover transition-opacity group-hover:opacity-80"/>) : <div className="flex h-full items-center justify-center overflow-hidden p-3 text-center"><p className="line-clamp-6 whitespace-pre-wrap text-xs text-zinc-200 sm:text-sm">{post.caption}</p></div>}{post.is_demo_repost&&<span className="absolute left-2 top-2 z-10 rounded-md bg-black/80 px-2 py-1 text-[10px] text-white">Udostępniono ponownie · @{post.source_username}</span>}<div className="absolute inset-0 hidden items-center justify-center gap-5 bg-black/45 text-sm font-semibold text-white group-hover:flex"><span>♥ {post.likes_count}</span><span>● {post.comments_count}</span></div>{isOwner && tab==="posts" && <>{!post.is_demo_repost&&<select aria-label="Widoczność publikacji" value={post.visibility} onChange={e=>void changePostVisibility(post,e.target.value as "public"|"followers"|"close_friends"|"private")} className="absolute bottom-2 left-2 z-10 max-w-[calc(100%-3.5rem)] rounded-md border border-white/15 bg-black/85 px-2 py-1.5 text-[10px] text-white outline-none"><option value="public">Publiczny (konto publiczne)</option><option value="followers">Obserwujący</option><option value="close_friends">Bliscy znajomi</option><option value="private">Tylko ja</option></select>}<button onClick={()=>deletePost(post)} aria-label={post.is_demo_repost?"Usuń repost":"Usuń post"} className="absolute right-2 top-2 z-10 rounded-md bg-black/65 p-2 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={15}/></button></>}</article>)}</div> : <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center"><div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#262626]"><Grid3X3 size={27}/></div><h2 className="text-xl font-semibold">{tab==="saved" ? "Brak zapisanych postów" : "Jeszcze nic nie opublikowano"}</h2><p className="mt-2 max-w-sm text-sm text-zinc-500">{tab==="saved" ? "Zapisane publikacje pojawią się tutaj." : isOwner ? "Gdy opublikujesz zdjęcie lub film, pojawią się tutaj." : "Ten użytkownik nie ma jeszcze żadnych publikacji."}</p></div> : tab==="badges" ? <div className="mx-auto max-w-xl py-10"><h2 className="text-base font-semibold">Odznaki</h2><p className="mt-3 text-sm leading-6 text-zinc-500">Odznaki pojawią się tutaj, gdy zostaną przyznane temu profilowi.</p></div> : <div className="mx-auto max-w-xl py-10"><h2 className="text-base font-semibold">O mnie</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{preferences?.profileShowBio === false ? "Opis jest ukryty w ustawieniach wyglądu." : profile.bio || "Brak opisu."}</p>{visibleSections.about && profile.location && <p className="mt-2 text-sm text-zinc-400">{profile.location}</p>}{visibleSections.links && profile.website && <a href={profile.website.startsWith("http") ? profile.website : "https://" + profile.website} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-[#e0f1ff] hover:underline">{profile.website}</a>}</div>}
    </div>

    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" className="my-auto w-full max-w-xl border border-[#363636] bg-[#121212] p-5 sm:p-7"><div className="mb-6 flex items-center justify-between"><h2 id="edit-profile-title" className="text-xl font-semibold">Edytuj profil</h2><button onClick={()=>setEditing(false)} aria-label="Zamknij" className="p-2 text-zinc-400 hover:text-white"><X size={18}/></button></div><div className="space-y-4">
      {[["username","Nazwa użytkownika"],["display_name","Nazwa wyświetlana"],["pronouns","Zaimki"],["location","Lokalizacja"],["website","Strona internetowa"]].map(([key,label])=><label key={key} className="block text-sm"><span className="mb-2 block text-zinc-400">{label}</span><input value={String(form[key as keyof typeof form] ?? "")} onChange={(e)=>setForm({...form,[key]:e.target.value})} maxLength={key==="username"?24:200} className="w-full border border-[#363636] bg-black px-4 py-3 text-white outline-none focus:border-zinc-400"/></label>)}
      <label className="block text-sm"><span className="mb-2 block text-zinc-400">Opis profilu (maks. 160 znaków)</span><textarea value={form.bio} onChange={(e)=>setForm({...form,bio:e.target.value})} maxLength={160} rows={4} className="w-full resize-y border border-[#363636] bg-black px-4 py-3 text-white outline-none focus:border-zinc-400"/></label>
      <label className="flex items-center justify-between gap-4 border border-[#363636] bg-black px-4 py-3 text-sm"><span><b className="block">Konto prywatne</b><span className="mt-1 block text-xs text-zinc-500">Tylko obserwujący zobaczą publikacje tego konta.</span></span><input type="checkbox" checked={form.is_private} onChange={(e)=>setForm({...form,is_private:e.target.checked})} className="h-4 w-4 accent-white"/></label>
    </div>
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
        <div className="mb-4"><h3 className="text-sm font-semibold">Wygląd profilu</h3><p className="mt-1 text-xs text-zinc-500">Dostosuj tło, kadr i sposób wyświetlania nazwy.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm"><span className="mb-2 block text-zinc-400">Pozycja kadru zdjęcia w tle · {bannerPositionY}%</span><input type="range" min="0" max="100" value={bannerPositionY} onChange={e=>setAppearance(current=>({...current,bannerPositionY:Number(e.target.value)}))} className="w-full accent-[var(--profile-accent)]"/></label>
          <label className="block text-sm"><span className="mb-2 block text-zinc-400">Wykończenie zdjęcia</span><select value={appearance.bannerStyle ?? "natural"} onChange={e=>setAppearance(current=>({...current,bannerStyle:e.target.value as ProfilePreferences["bannerStyle"]}))} className="w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2.5 text-white"><option value="natural">Naturalne</option><option value="dim">Przyciemnienie</option><option value="blur">Subtelne rozmycie</option><option value="vignette">Winieta</option></select></label>
          <label className="block text-sm"><span className="mb-2 block text-zinc-400">Tło profilu</span><select value={profileBackground} onChange={e=>setAppearance(current=>({...current,profileBackground:e.target.value as ProfilePreferences["profileBackground"]}))} className="w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2.5 text-white"><option value="aurora">Aurora</option><option value="midnight-grid">Siatka północy</option><option value="obsidian-flow">Obsydianowy przepływ</option><option value="soft-mesh">Miękka siatka</option><option value="minimal">Minimalne</option><option value="photo">Własne zdjęcie</option></select></label>
          <label className="block text-sm sm:col-span-2"><span className="mb-2 block text-zinc-400">Styl nazwy użytkownika</span><select value={nameStyle} onChange={e=>setAppearance(current=>({...current,nameStyle:e.target.value as ProfilePreferences["nameStyle"]}))} className="w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2.5 text-white"><option value="clean">Klasyczny</option><option value="cloud">Szklana chmurka</option><option value="gradient">Gradient</option><option value="glow">Poświata</option><option value="outlined">Obwódka</option><option value="retro-tag">Retro tag</option></select></label>
          <label className="block text-sm sm:col-span-2"><span className="mb-2 block text-zinc-400">Krój nazwy</span><select value={nameFont} onChange={e=>setAppearance(current=>({...current,nameFont:e.target.value as ProfilePreferences["nameFont"]}))} className="w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2.5 text-white sm:max-w-sm"><option value="sans">Nowoczesny (bezszeryfowy)</option><option value="mono">Techniczny (monospace)</option><option value="serif">Redakcyjny (szeryfowy)</option></select></label>
          <label className="block text-sm"><span className="mb-2 block text-zinc-400">Układ publikacji</span><select value={appearance.profileLayout ?? "grid"} onChange={e=>setAppearance(current=>({...current,profileLayout:e.target.value as "grid"|"list"}))} className="w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2.5 text-white"><option value="grid">Siatka — 3 kolumny</option><option value="list">Lista</option></select></label>
          <label className="block text-sm"><span className="mb-2 block text-zinc-400">Kolor akcentu</span><div className="flex items-center gap-3"><input type="color" value={appearance.profileAccent || "#8B83FF"} onChange={e=>setAppearance(current=>({...current,profileAccent:e.target.value}))} className="h-11 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent p-1"/><span className="font-mono text-xs text-zinc-400">{appearance.profileAccent || "#8B83FF"}</span><button type="button" onClick={()=>setAppearance(current=>({...current,profileAccent:"#8B83FF"}))} className="ml-auto text-xs text-zinc-400 underline">Resetuj</button></div></label>
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm text-zinc-400">Muzyka profilu</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={music.url} onChange={e=>setMusic(current=>({...current,url:e.target.value}))} placeholder="Adres pliku audio HTTPS" className="rounded-lg border border-white/[0.08] bg-black px-3 py-2.5 text-xs text-white outline-none placeholder:text-zinc-600 sm:col-span-2"/>
              <input value={music.title} onChange={e=>setMusic(current=>({...current,title:e.target.value}))} maxLength={120} placeholder="Tytuł utworu" className="rounded-lg border border-white/[0.08] bg-black px-3 py-2.5 text-xs text-white outline-none placeholder:text-zinc-600"/>
              <input value={music.artist} onChange={e=>setMusic(current=>({...current,artist:e.target.value}))} maxLength={120} placeholder="Wykonawca" className="rounded-lg border border-white/[0.08] bg-black px-3 py-2.5 text-xs text-white outline-none placeholder:text-zinc-600"/>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">Odtwarzanie rozpoczyna się wyłącznie po kliknięciu użytkownika.</p>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm"><span className="mb-2 block text-zinc-400">Przypięta publikacja</span><select value={profile.pinned_post_id ?? ""} onChange={e=>void updatePinnedPost(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2.5 text-white"><option value="">Brak przypiętej publikacji</option>{posts.map(post=><option key={post.id} value={post.id}>{(post.caption || "Publikacja bez opisu").slice(0,80)}</option>)}</select></label>
          </div>
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm text-zinc-400">Widoczność sekcji profilu</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {([{id:"pinned",label:"Przypięte"},{id:"posts",label:"Posty"},{id:"saved",label:"Zapisane"},{id:"about",label:"O mnie"},{id:"links",label:"Linki"},{id:"music",label:"Muzyka"},{id:"badges",label:"Odznaki"}] as const).map(item=><label key={item.id} className="flex items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2.5 text-xs text-zinc-300"><input type="checkbox" checked={visibleSections[item.id]} onChange={e=>setVisibleSections(current=>({...current,[item.id]:e.target.checked}))} className="accent-[var(--profile-accent)]"/>{item.label}</label>)}
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-4"><span className="mb-3 block text-[10px] font-semibold tracking-wide text-zinc-500">Podgląd stylu</span><div className="flex min-h-16 items-center justify-center"><span className={"text-2xl font-bold "+nameClass+" "+nameFontClass}>{profile.username}</span></div></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4"><span className="text-xs text-zinc-500">Podgląd zmian jest widoczny od razu. Zapisz, aby zastosować je na profilu.</span><button type="button" onClick={saveAppearance} disabled={saving} className="rounded-xl bg-[var(--profile-accent)] px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50">{saving ? "Zapisywanie…" : "Zapisz wygląd"}</button></div>
      </div><div className="mt-6 flex justify-end gap-2"><button onClick={()=>setEditing(false)} className="border border-[#363636] px-4 py-2.5 text-sm">Anuluj</button><button disabled={saving} onClick={saveProfile} className="bg-white px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-50">{saving?"Zapisywanie...":"Zapisz profil"}</button></div></section></div>}
  </main>;
}
