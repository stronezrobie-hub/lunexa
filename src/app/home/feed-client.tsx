"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Bookmark, Compass, Heart, Home, ImagePlus, MessageCircle, PlusSquare, Search, Send, Share2, SlidersHorizontal, Trash2, UserRound, X, Bold, Italic, Code2, Quote, Underline, Strikethrough, MoreHorizontal, Hash, MapPin, RefreshCw, Flag } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { enqueueOfflinePost, readEncryptedDraft, readOfflinePostQueue, removeOfflinePost, saveEncryptedDraft } from "@/lib/local-vault";

type Post = {
  id: string; user_id: string; username: string; display_name: string;
  avatar_url: string | null; created_at: string; caption: string | null;
  media_url: string | null; media_path: string | null; media_type: string | null; visibility: "public" | "followers" | "close_friends" | "private";
  likes_count: number; comments_count: number; liked: boolean; saved: boolean;
};
type CommentItem = { id: string; post_id: string; parent_comment_id: string | null; user_id: string; body: string; created_at: string; username: string; display_name: string; avatar_url: string | null; };
type StoryItem = { id:string; user_id:string; username:string; avatar_url:string|null; media_url:string; media_type:string; caption:string|null; created_at:string; };
type ThemeData = { mode?: "dark" | "light" | "system"; background_color?: string; surface_color?: string; text_color?: string; accent_color?: string; secondary_color?: string; preferences?: Record<string, unknown> };



function Avatar({ src, name, small = false }: { src: string | null; name: string; small?: boolean }) {
  const fallback = people.find(person => person.username === name)?.avatar ?? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces";
  return <div className={"flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#242424] font-semibold text-white ring-1 ring-white/10 " + (small ? "h-9 w-9 text-[10px]" : "h-11 w-11 text-xs")}><img src={src || fallback} alt={name} className="h-full w-full object-cover"/></div>;
}
const people = [
  { username: "ola.nowak", note: "Fotografia i codzienność", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces" },
  { username: "kuba.jpg", note: "Miasto · podróże", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces" },
  { username: "marta.w", note: "Kadry, które zostają", avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=160&h=160&fit=crop&crop=faces" },
  { username: "daily.frames", note: "Inspiracje na każdy dzień", avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&h=160&fit=crop&crop=faces" },
];
const demoPosts: Post[] = [
  { id: "demo-city", user_id: "demo", username: "ola.nowak", display_name: "Ola Nowak", avatar_url: people[0].avatar, created_at: new Date(Date.now()-24*60*1000).toISOString(), caption: "Miasto o tej porze ma zupełnie inny rytm. Mogłabym tak spacerować bez końca.", media_url: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1000&h=1250&fit=crop", media_path: null, media_type: "image", visibility: "public", likes_count: 128, comments_count: 12, liked: false, saved: false },
  { id: "demo-coffee", user_id: "demo", username: "kuba.jpg", display_name: "Kuba", avatar_url: people[1].avatar, created_at: new Date(Date.now()-3*60*60*1000).toISOString(), caption: "Mała przerwa, dobra kawa i kilka zdjęć z dzisiejszego spaceru.", media_url: "https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=1000&h=1000&fit=crop", media_path: null, media_type: "image", visibility: "public", likes_count: 86, comments_count: 7, liked: false, saved: false },
  { id: "demo-nature", user_id: "demo", username: "marta.w", display_name: "Marta W.", avatar_url: people[2].avatar, created_at: new Date(Date.now()-8*60*60*1000).toISOString(), caption: "Czasem najlepszy plan to po prostu znaleźć chwilę dla siebie.", media_url: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1000&h=1250&fit=crop", media_path: null, media_type: "image", visibility: "public", likes_count: 214, comments_count: 19, liked: false, saved: false },
];
function renderCaption(value: string) {
  return value.split("\n").map((line, lineIndex) => {
    const quote = line.startsWith("> ");
    const content = quote ? line.slice(2) : line;
    const parts = content.split(/(\*\*.*?\*\*|__.*?__|~~.*?~~|\*[^*]+\*|`[^`]+`)/g);
    return <div key={lineIndex} className={quote ? "border-l-2 border-white/40 pl-3 italic text-zinc-300" : ""}>{parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2,-2)}</strong>;
      if (part.startsWith("__") && part.endsWith("__")) return <u key={index}>{part.slice(2,-2)}</u>;
      if (part.startsWith("~~") && part.endsWith("~~")) return <del key={index}>{part.slice(2,-2)}</del>;
      if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1,-1)}</em>;
      if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-white/10 px-1.5 py-0.5 text-[.92em]">{part.slice(1,-1)}</code>;
      return <span key={index}>{part}</span>;
    })}</div>;
  });
}
function relativeTime(value: string) {
  const diff = Math.max(0,Date.now()-new Date(value).getTime());
  const minutes = Math.floor(diff/60000);
  if(minutes<1) return "teraz";
  if(minutes<60) return minutes+" min";
  const hours=Math.floor(minutes/60);
  if(hours<24) return hours+" godz.";
  const days=Math.floor(hours/24);
  return days+" dni";
}
export default function HomeFeed({ username, currentUserId, profile, theme, initialPosts, initialStories }: { username: string; currentUserId: string; profile: { display_name: string | null; avatar_url: string | null; is_private: boolean }; theme: ThemeData | null; initialPosts: Post[]; initialStories: StoryItem[] }) {
  const preferences = theme?.preferences ?? {};
  const rootStyle = {
    "--lx-bg": theme?.background_color ?? "#000000",
    "--lx-surface": theme?.surface_color ?? "#171717",
    "--lx-text": theme?.text_color ?? "#f5f5f5",
    "--lx-accent": theme?.accent_color ?? "#8b5cf6",
    "--lx-secondary": theme?.secondary_color ?? "#38bdf8",
    "--lx-post-radius": preferences.cornerRadius === "small" ? "8px" : preferences.cornerRadius === "large" ? "22px" : "14px",
    "--lx-post-bg": preferences.postStyle === "soft" ? (theme?.surface_color ?? "#171717") : "transparent",
    "--lx-density": preferences.density === "compact" ? "12px" : preferences.density === "spacious" ? "28px" : "20px",
    "--lx-radius": preferences.cornerRadius === "small" ? "6px" : preferences.cornerRadius === "large" ? "22px" : "12px",
    "--lx-font": preferences.fontFamily === "serif" ? "Georgia, serif" : preferences.fontFamily === "rounded" ? "ui-rounded, system-ui, sans-serif" : "Arial, Helvetica, sans-serif",
  } as CSSProperties;
  const [posts,setPosts]=useState(initialPosts.length ? initialPosts : demoPosts);
  const [stories,setStories]=useState(initialStories);
  const [activeStory,setActiveStory]=useState<StoryItem|null>(null);
  const [storyReplyDraft,setStoryReplyDraft]=useState("");
  const [storyInteractionBusy,setStoryInteractionBusy]=useState(false);
  const [viewedStories,setViewedStories]=useState<string[]>([]);
  const [feedMode,setFeedMode]=useState<"for-you"|"following"|"latest"|"popular">("for-you");
  const [compactFeed,setCompactFeed]=useState(false);
  const [followingIds,setFollowingIds]=useState<string[]>([]);
  const [moreOpen,setMoreOpen]=useState(false);
  const [postTags,setPostTags]=useState("");
  const [postLocation,setPostLocation]=useState("");
  const [mediaPreview,setMediaPreview]=useState<string|null>(null);
  const [followedSuggestions,setFollowedSuggestions]=useState<string[]>([]);
  const [pendingSuggestions,setPendingSuggestions]=useState<string[]>([]);
  const [suggestions,setSuggestions]=useState(people);
  const [suggestionOffset,setSuggestionOffset]=useState(0);
  const [storyBusy,setStoryBusy]=useState(false);
  const [draft,setDraft]=useState("");
  const [draftRestored,setDraftRestored]=useState(false);
  const [postVisibility,setPostVisibility]=useState<"public"|"followers"|"close_friends"|"private">(profile.is_private?"followers":"public");
  useEffect(() => {
    let active = true;
    void readEncryptedDraft(currentUserId).then(value => {
      if (!active) return;
      if (value) setDraft(value);
      setDraftRestored(true);
    }).catch(() => { if (active) setDraftRestored(true); });
    return () => { active = false; };
  }, [currentUserId]);

  useEffect(() => {
    const flushQueue = async () => {
      if (!supabase || !navigator.onLine) return;
      const queue = await readOfflinePostQueue(currentUserId);
      for (const queued of queue) {
        const { data, error } = await supabase.from("posts").insert({
          user_id: currentUserId,
          client_id: queued.clientId,
          caption: queued.caption,
          visibility: queued.visibility,
          media_path: null,
          media_type: null,
        }).select("id,user_id,caption,media_path,media_type,visibility,created_at").single();
        if (error && error.code !== "23505") break;
        await removeOfflinePost(currentUserId, queued.clientId);
        if (data) {
          setPosts(current => [{
            id: data.id, user_id: currentUserId, username, display_name: profile.display_name || username,
            avatar_url: profile.avatar_url, created_at: data.created_at, caption: data.caption,
            media_url: null, media_path: null, media_type: null, visibility: data.visibility,
            likes_count: 0, comments_count: 0, liked: false, saved: false,
          }, ...current]);
        }
      }
    };
    void flushQueue();
    window.addEventListener("online", flushQueue);
    return () => window.removeEventListener("online", flushQueue);
  }, [currentUserId]);

  useEffect(() => {
    if (!draftRestored) return;
    void saveEncryptedDraft(currentUserId, draft).catch(() => {
      // Local draft persistence is best-effort; publishing remains server-backed.
    });
  }, [currentUserId, draft, draftRestored]);

  const [comments,setComments]=useState<Record<string,CommentItem[]>>({});
  const [openComments,setOpenComments]=useState<Record<string,boolean>>({});
  const [commentDrafts,setCommentDrafts]=useState<Record<string,string>>({});
  const [commentBusy,setCommentBusy]=useState<Record<string,boolean>>({});
  const [replyTargets,setReplyTargets]=useState<Record<string,CommentItem>>({});
  const [media,setMedia]=useState<File|null>(null);
  useEffect(()=>{ if(!media){setMediaPreview(null);return;} const url=URL.createObjectURL(media);setMediaPreview(url);return ()=>URL.revokeObjectURL(url); },[media]);
  useEffect(()=>{ if(!supabase)return; let active=true; void (async()=>{ const {data:followRows}=await supabase.from("follows").select("following_id").eq("follower_id",currentUserId); const ids=(followRows??[]).map((row:any)=>row.following_id); const {data:profiles}=await supabase.from("profiles").select("id,username,display_name,avatar_url").neq("id",currentUserId).limit(20); if(!active)return; setFollowingIds(ids); if(profiles?.length)setSuggestions(profiles.filter((person:any)=>!ids.includes(person.id)).map((person:any)=>({username:person.username,note:person.display_name||"Poznaj tę osobę",avatar:person.avatar_url||"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces"}))); })(); return ()=>{active=false;}; },[currentUserId]);
  const [busy,setBusy]=useState(false);
  const [toast,setToast]=useState("");
  const [toastOpen,setToastOpen]=useState(false);
  const supabase=createClient();
  function notify(value:string){setToast(value);setToastOpen(true);window.setTimeout(()=>setToastOpen(false),3000);}
  function insertFormat(before: string, after = before) { setDraft(current => current + (current ? "\n" : "") + before + "tekst" + after); }
  async function toggleComments(post: Post) {
    const opening = !openComments[post.id];
    setOpenComments(current => ({ ...current, [post.id]: opening }));
    if (!opening || comments[post.id] || post.id.startsWith("demo-") || !supabase) return;
    const { data, error } = await supabase.from("comments").select("id,post_id,parent_comment_id,user_id,body,created_at,profiles(username,display_name,avatar_url)").eq("post_id", post.id).order("created_at", { ascending: true }).limit(100);
    if (error) { notify("Nie udało się pobrać komentarzy: " + error.message); return; }
    const mapped = (data ?? []).map((row: any) => ({ id: row.id, post_id: row.post_id, parent_comment_id: row.parent_comment_id ?? null, user_id: row.user_id, body: row.body, created_at: row.created_at, username: row.profiles?.username ?? "użytkownik", display_name: row.profiles?.display_name ?? row.profiles?.username ?? "Użytkownik", avatar_url: row.profiles?.avatar_url ?? null }));
    setComments(current => ({ ...current, [post.id]: mapped }));
  }
  async function submitComment(post: Post) {
    const body = (commentDrafts[post.id] ?? "").trim();
    if (!body || commentBusy[post.id]) return;
    if (post.id.startsWith("demo-")) { notify("To przykładowy post — komentarze zapisują się tylko pod prawdziwymi publikacjami."); return; }
    if (!supabase) return;
    setCommentBusy(current => ({ ...current, [post.id]: true }));
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setCommentBusy(current => ({ ...current, [post.id]: false })); notify("Zaloguj się ponownie."); return; }
    const { data, error } = await supabase.from("comments").insert({ post_id: post.id, parent_comment_id: replyTargets[post.id]?.id ?? null, user_id: user.id, body }).select("id,post_id,parent_comment_id,user_id,body,created_at,profiles(username,display_name,avatar_url)").single();
    setCommentBusy(current => ({ ...current, [post.id]: false }));
    if (error) { notify("Nie udało się dodać komentarza: " + error.message); return; }
    const row: any = data;
    const added: CommentItem = { id: row.id, post_id: row.post_id, parent_comment_id: row.parent_comment_id ?? null, user_id: row.user_id, body: row.body, created_at: row.created_at, username: row.profiles?.username ?? username, display_name: row.profiles?.display_name ?? profile.display_name ?? username, avatar_url: row.profiles?.avatar_url ?? profile.avatar_url };
    setComments(current => ({ ...current, [post.id]: [...(current[post.id] ?? []), added] }));
    setPosts(current => current.map(item => item.id === post.id ? { ...item, comments_count: item.comments_count + 1 } : item));
    setCommentDrafts(current => ({ ...current, [post.id]: "" }));
    setReplyTargets(current => ({ ...current, [post.id]: undefined as never }));
  }
  async function publishStory(file:File){
    if(!supabase)return;
    if(!file.type.startsWith("image/")&&!file.type.startsWith("video/")){notify("Relacja musi być zdjęciem lub filmem.");return;}
    if(file.size>50*1024*1024){notify("Maksymalny rozmiar relacji to 50 MB.");return;}
    setStoryBusy(true);
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setStoryBusy(false);notify("Zaloguj się ponownie.");return;}
    const ext=file.name.split(".").pop()?.toLowerCase()||"jpg";
    const path=user.id+"/story-"+Date.now()+"."+ext;
    const {error:uploadError}=await supabase.storage.from("post-media").upload(path,file,{contentType:file.type,upsert:false});
    if(uploadError){setStoryBusy(false);notify("Nie udało się dodać relacji: "+uploadError.message);return;}
    const mediaType=file.type.startsWith("video/")?"video":"image";
    const {data,error}=await supabase.from("stories").insert({user_id:user.id,media_path:path,media_type:mediaType}).select("id,user_id,media_path,media_type,caption,created_at").single();
    setStoryBusy(false);
    if(error){await supabase.storage.from("post-media").remove([path]);notify("Nie udało się opublikować relacji: "+error.message);return;}
    const story:StoryItem={id:data.id,user_id:user.id,username,avatar_url:profile.avatar_url,media_url:(await supabase.storage.from("post-media").createSignedUrl(path,3600)).data?.signedUrl??"",media_type:mediaType,caption:null,created_at:data.created_at};
    setStories(current=>[story,...current]);notify("Relacja została dodana. Będzie widoczna przez 24 godziny.");
  }
  async function followSuggestion(person: typeof people[number]) {
    if(!supabase)return;
    if(followedSuggestions.includes(person.username))return;
    const {data:target,error:lookupError}=await supabase.from("profiles").select("id,is_private").eq("username",person.username).maybeSingle();
    if(lookupError||!target){notify("To konto demonstracyjne lub profil jest niedostępny.");return;}
    if(followingIds.includes(target.id)){setFollowedSuggestions(v=>[...v,person.username]);return;}
    const isPrivate=Boolean(target.is_private);
    const result=isPrivate?await supabase.from("follow_requests").insert({requester_id:currentUserId,target_id:target.id}):await supabase.from("follows").insert({follower_id:currentUserId,following_id:target.id});
    if(result.error){if(result.error.code==="23505"){setFollowedSuggestions(v=>[...v,person.username]);notify(isPrivate?"Prośba już oczekuje.":"Już obserwujesz to konto.");}else notify("Nie udało się rozpocząć obserwowania: "+result.error.message);return;}
    if(isPrivate)setPendingSuggestions(v=>[...v,person.username]);else{setFollowedSuggestions(v=>[...v,person.username]);setFollowingIds(v=>[...v,target.id]);}notify(isPrivate?"Wysłano prośbę o obserwowanie.":"Zaczynasz obserwować @"+person.username+".");
  }
  async function refreshSuggestions(){
    if(!supabase)return;
    const {data,error}=await supabase.from("profiles").select("id,username,display_name,avatar_url").neq("id",currentUserId).limit(40);
    if(error){notify("Nie udało się odświeżyć propozycji.");return;}
    const next=(data??[]).filter((person:any)=>!followingIds.includes(person.id)).sort(()=>Math.random()-.5).slice(0,6).map((person:any)=>({username:person.username,note:person.display_name||"Poznaj tę osobę",avatar:person.avatar_url||"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces"}));
    if(next.length)setSuggestions(next);setSuggestionOffset(0);notify("Propozycje zostały odświeżone.");
  }
  async function publish(){
    const composedCaption=[draft.trim(),postTags.trim()?postTags.trim().split(/[ ,]+/).filter(Boolean).map(tag=>tag.startsWith("#")?tag:"#"+tag).join(" "):"",postLocation.trim()?"Lokalizacja: "+postLocation.trim():""].filter(Boolean).join("\n\n");
    if(!supabase || (!composedCaption&&!media)) return;
    setBusy(true);
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setBusy(false);notify("Zaloguj się ponownie.");return;}
    if (!navigator.onLine) {
      if (media) { setBusy(false); notify("Publikacje ze zdjęciem lub filmem wymagają połączenia. Szkic tekstowy możesz opublikować później."); return; }
      try {
        await enqueueOfflinePost(user.id, { clientId: crypto.randomUUID(), caption: composedCaption, visibility: postVisibility });
        setDraft("");setPostTags("");setPostLocation("");setMoreOpen(false);
        setBusy(false);
        notify("Post zapisany w zaszyfrowanej kolejce. Opublikuje się po odzyskaniu połączenia.");
      } catch {
        setBusy(false);
        notify("Nie udało się zapisać posta offline. Treść pozostała w edytorze.");
      }
      return;
    }
    let mediaPath:string|null=null;
    let mediaType:string|null=null;
    if(media){
      const ext=media.name.split(".").pop()?.toLowerCase()||"jpg";
      mediaPath=user.id+"/post-"+Date.now()+"."+ext;
      mediaType=media.type.startsWith("video/")?"video":"image";
      const {error}=await supabase.storage.from("post-media").upload(mediaPath,media,{contentType:media.type,upsert:false});
      if(error){setBusy(false);notify("Nie udało się dodać pliku: "+error.message);return;}
    }
    const {data,error}=await supabase.from("posts").insert({user_id:user.id,client_id:crypto.randomUUID(),caption:composedCaption||null,media_path:mediaPath,media_type:mediaType,visibility:postVisibility}).select("id,user_id,caption,media_path,media_type,visibility,created_at").single();
    setBusy(false);
    if(error){notify("Nie udało się opublikować: "+error.message);return;}
    const mediaUrl=mediaPath?((await supabase.storage.from("post-media").createSignedUrl(mediaPath,3600)).data?.signedUrl??null):null;
    setPosts(current=>[{id:data.id,user_id:user.id,username,display_name:profile.display_name||username,avatar_url:profile.avatar_url,created_at:data.created_at,caption:data.caption,media_url:mediaUrl,media_path:mediaPath,media_type:mediaType,visibility:postVisibility,likes_count:0,comments_count:0,liked:false,saved:false},...current]);
    setDraft("");setMedia(null);setPostTags("");setPostLocation("");setMoreOpen(false);setPostVisibility(profile.is_private?"followers":"public");notify("Post został opublikowany.");
  }
  async function toggleLike(post:Post){
    if(post.id.startsWith("demo-")){setPosts(current=>current.map(item=>item.id===post.id?{...item,liked:!item.liked,likes_count:Math.max(0,item.likes_count+(item.liked?-1:1))}:item));return;}
    if(!supabase)return;
    const next=!post.liked;
    setPosts(current=>current.map(p=>p.id===post.id?{...p,liked:next,likes_count:Math.max(0,p.likes_count+(next?1:-1))}:p));
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return;
    const result=next?await supabase.from("likes").insert({user_id:user.id,post_id:post.id}):await supabase.from("likes").delete().eq("user_id",user.id).eq("post_id",post.id);
    if(result.error){setPosts(current=>current.map(p=>p.id===post.id?{...p,liked:post.liked,likes_count:post.likes_count}:p));notify("Nie udało się zmienić polubienia.");}
  }
  async function toggleRepost(post:Post){
    if(!supabase)return;
    const {data:{user}}=await supabase.auth.getUser();if(!user){notify("Zaloguj się ponownie.");return;}
    const isDemo=post.id.startsWith("demo-");
    const lookup=supabase.from("reposts").select("id").eq("user_id",user.id);
    const {data:existing,error:lookupError}=isDemo
      ? await lookup.eq("source_demo_id",post.id).maybeSingle()
      : await lookup.eq("post_id",post.id).maybeSingle();
    if(lookupError){notify("Nie udało się sprawdzić repostu: "+lookupError.message);return;}
    if(existing){
      const {error}=await supabase.from("reposts").delete().eq("id",existing.id);
      if(error){notify("Nie udało się cofnąć repostu: "+error.message);return;}
      notify("Repost usunięty.");
    } else {
      if (isDemo) {
        const {error}=await supabase.from("reposts").insert({
          user_id:user.id,
          post_id:null,
          source_demo_id:post.id,
          source_username:post.username,
          source_display_name:post.display_name,
          source_avatar_url:post.avatar_url,
          source_caption:post.caption,
          source_media_url:post.media_url,
          source_media_type:post.media_type,
        });
        if(error){notify("Nie udało się repostować: "+error.message);return;}
      } else {
        const {error}=await supabase.from("reposts").insert({user_id:user.id,post_id:post.id});
        if(error){notify("Nie udało się repostować: "+error.message);return;}
      }
      notify("Post udostępniony na Twoim profilu.");
    }
  }
  async function toggleSave(post:Post){
    if(post.id.startsWith("demo-")){setPosts(current=>current.map(item=>item.id===post.id?{...item,saved:!item.saved}:item));notify(post.saved?"Usunięto z zapisanych.":"Post zapisany.");return;}
    if(!supabase)return;
    const next=!post.saved;
    const {data:{user}}=await supabase.auth.getUser();if(!user)return;
    const result=next?await supabase.from("saved_posts").insert({user_id:user.id,post_id:post.id}):await supabase.from("saved_posts").delete().eq("user_id",user.id).eq("post_id",post.id);
    if(result.error){notify("Nie udało się zapisać posta.");return;}
    setPosts(current=>current.map(p=>p.id===post.id?{...p,saved:next}:p));notify(next?"Post zapisany.":"Usunięto z zapisanych.");
  }
  async function deletePost(post:Post){
    if(!supabase||post.user_id===undefined)return;
    if(!window.confirm("Usunąć ten post na stałe? Tej operacji nie można cofnąć."))return;
    const {error}=await supabase.from("posts").delete().eq("id",post.id).eq("user_id",(await supabase.auth.getUser()).data.user?.id);
    if(error){notify("Nie udało się usunąć posta: "+error.message);return;}
    if(post.media_path) await supabase.storage.from("post-media").remove([post.media_path]);
    setPosts(current=>current.filter(p=>p.id!==post.id));notify("Post usunięty.");
  }

  async function reactToStory(reaction:"like"|"love"|"fire"|"laugh"|"wow"){
    if(!supabase||!activeStory||activeStory.user_id===currentUserId)return;
    setStoryInteractionBusy(true);
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setStoryInteractionBusy(false);notify("Zaloguj się ponownie.");return;}
    const {data:existing}=await supabase.from("story_reactions").select("id,reaction").eq("story_id",activeStory.id).eq("user_id",user.id).maybeSingle();
    const result=existing?.reaction===reaction
      ? await supabase.from("story_reactions").delete().eq("id",existing.id)
      : await supabase.from("story_reactions").upsert({story_id:activeStory.id,user_id:user.id,reaction},{onConflict:"story_id,user_id"});
    setStoryInteractionBusy(false);
    if(result.error){notify("Nie udało się zapisać reakcji: "+result.error.message);return;}
    notify(existing?.reaction===reaction?"Reakcja usunięta.":"Reakcja wysłana.");
  }
  async function replyToStory(){
    const body=storyReplyDraft.trim();
    if(!supabase||!activeStory||!body||storyInteractionBusy||activeStory.user_id===currentUserId)return;
    setStoryInteractionBusy(true);
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setStoryInteractionBusy(false);notify("Zaloguj się ponownie.");return;}
    const {error}=await supabase.from("story_replies").insert({story_id:activeStory.id,user_id:user.id,body});
    setStoryInteractionBusy(false);
    if(error){notify("Nie udało się wysłać odpowiedzi: "+error.message);return;}
    setStoryReplyDraft("");notify("Odpowiedź na relację została wysłana.");
  }

  const visiblePosts=(feedMode==="following"?posts.filter(post=>post.user_id===currentUserId||followingIds.includes(post.user_id)):posts).slice().sort((a,b)=>{if(feedMode==="latest")return new Date(b.created_at).getTime()-new Date(a.created_at).getTime();if(feedMode==="popular"){const ageA=Math.max(0,(Date.now()-new Date(a.created_at).getTime())/3600000);const ageB=Math.max(0,(Date.now()-new Date(b.created_at).getTime())/3600000);const scoreA=(a.likes_count*2+a.comments_count*3)/Math.pow(ageA+2,1.3);const scoreB=(b.likes_count*2+b.comments_count*3)/Math.pow(ageB+2,1.3);return scoreB-scoreA;}if(feedMode==="for-you")return b.likes_count-a.likes_count;return 0;});
  const orderedPeople=suggestions.slice(suggestionOffset).concat(suggestions.slice(0,suggestionOffset));
  return <main className="lunexa-theme min-h-screen bg-[#050507] text-[#f5f5f5]" style={rootStyle} data-mode={theme?.mode??"dark"} data-sidebar={preferences.sidebarPosition??"left"}><style>{`@media (prefers-reduced-motion: reduce) {.lunexa-theme *, .lunexa-theme *::before, .lunexa-theme *::after {scroll-behavior:auto !important; animation-duration:0.01ms !important; animation-iteration-count:1 !important; transition-duration:0.01ms !important;}}`}</style>

    <div className="min-w-0 md:ml-[276px] xl:ml-[292px]"><div className={"mx-auto grid grid-cols-1 xl:gap-16 "+(preferences.contentWidth==="wide"?"max-w-[1500px] xl:grid-cols-[minmax(0,780px)_300px]":preferences.contentWidth==="narrow"?"max-w-[1050px] xl:grid-cols-[minmax(0,560px)_280px]":"max-w-[1240px] xl:grid-cols-[minmax(0,630px)_300px]")}>
      <section className="min-w-0 border-x border-[#262626]">
        <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4 md:hidden"><Link href="/home" aria-label="Lunexa" className="flex items-center gap-2 text-2xl font-semibold tracking-[-0.08em]"><img src="/lunexa-mark.svg" alt="" className="h-8 w-8"/>lunexa.</Link><Link href="/profile" className="text-xs text-zinc-300">@{username}</Link></div>
        <div className={"flex gap-5 overflow-x-auto border-b border-[#262626] px-5 py-5 "+(preferences.showStories===false?"hidden":"")}><label className="flex w-[66px] shrink-0 cursor-pointer flex-col items-center gap-2"><span className="relative h-[66px] w-[66px] rounded-full border border-dashed border-zinc-500 p-1"><span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#181818] text-2xl text-white">+</span><input type="file" accept="image/*,video/mp4,video/webm" className="hidden" disabled={storyBusy} onChange={e=>{const file=e.target.files?.[0];if(file)void publishStory(file);e.currentTarget.value="";}}/></span><span className="w-full truncate text-center text-[11px] text-[#c5c5c5]">{storyBusy?"Dodawanie...":"Twoja relacja"}</span></label>{stories.map(story=><button type="button" key={story.id} onClick={()=>{setActiveStory(story);setViewedStories(v=>v.includes(story.id)?v:[...v,story.id]);}} className="flex w-[66px] shrink-0 flex-col items-center gap-2"><span className={"h-[66px] w-[66px] rounded-full p-[2px] "+(viewedStories.includes(story.id)?"bg-zinc-700":"bg-gradient-to-tr from-[#00b9e8] via-[#a33be8] to-[#ff815e]")}><span className="block h-full w-full overflow-hidden rounded-full border-2 border-black"><img src={story.avatar_url||"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces"} alt={story.username} className="h-full w-full object-cover"/></span></span><span className="w-full truncate text-center text-[11px] text-[#c5c5c5]">{story.username}</span></button>)}</div>
        <div id="create" className="border-b border-[#262626] px-5 py-5">
          <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-white">Nowy post</p><span className="text-[11px] text-zinc-600">Podziel się chwilą</span></div>
          <div className="flex gap-3"><Avatar src={profile.avatar_url} name={username}/><div className="min-w-0 flex-1">
            <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Co słychać?" rows={3} maxLength={2200} className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-[15px] leading-7 text-white outline-none placeholder:text-[#777] focus:border-[var(--lx-accent)]"/>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-zinc-400">Widoczność <select value={postVisibility} onChange={e=>setPostVisibility(e.target.value as "public"|"followers"|"close_friends"|"private")} className="rounded-lg border border-white/10 bg-[#111] px-2.5 py-2 text-xs text-white outline-none focus:border-[var(--lx-accent)]"><option value="public">Publiczny</option><option value="followers">Obserwujący</option><option value="close_friends">Bliscy znajomi</option><option value="private">Tylko ja</option></select></label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full p-2 text-sm text-zinc-400 hover:bg-white/5"><ImagePlus size={19}/> Dodaj zdjęcie lub film<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="hidden" onChange={e=>setMedia(e.target.files?.[0]??null)}/></label>
            </div>
            {media&&mediaPreview&&<div className="relative mt-3 overflow-hidden rounded-xl border border-white/10 bg-black/30">{media.type.startsWith("video/")?<video src={mediaPreview} controls className="max-h-[360px] w-full object-contain"/>:<img src={mediaPreview} alt="Podgląd załączonego zdjęcia" className="max-h-[360px] w-full object-contain"/>}<button type="button" onClick={()=>setMedia(null)} className="absolute right-2 top-2 rounded-full bg-black/75 px-3 py-1.5 text-xs text-white">Usuń</button></div>}
            <button type="button" onClick={()=>setMoreOpen(v=>!v)} aria-expanded={moreOpen} className="mt-2 inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"><MoreHorizontal size={16}/> Więcej</button>
            {moreOpen&&<div className="mt-2 space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
              <div className="flex flex-wrap items-center gap-1"><span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">Formatowanie</span><button type="button" title="Pogrubienie" onClick={()=>insertFormat("**")} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Bold size={16}/></button><button type="button" title="Kursywa" onClick={()=>insertFormat("*")} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Italic size={16}/></button><button type="button" title="Podkreślenie" onClick={()=>insertFormat("__")} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Underline size={16}/></button><button type="button" title="Przekreślenie" onClick={()=>insertFormat("~~")} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Strikethrough size={16}/></button><button type="button" title="Kod" onClick={()=>insertFormat("`")} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Code2 size={16}/></button><button type="button" title="Cytat" onClick={()=>setDraft(v=>v+(v?"\n":"")+"> ")} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"><Quote size={16}/></button><span className="ml-auto pr-2 text-[10px] tabular-nums text-zinc-500">{draft.length}/2200</span></div>
              <div className="grid gap-2 sm:grid-cols-2"><label className="flex items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-zinc-400 focus-within:border-[var(--lx-accent)]"><Hash size={14}/><input value={postTags} onChange={e=>setPostTags(e.target.value)} placeholder="Tagi, np. fotografia, lato" className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-zinc-600"/></label><label className="flex items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-zinc-400 focus-within:border-[var(--lx-accent)]"><MapPin size={14}/><input value={postLocation} onChange={e=>setPostLocation(e.target.value)} placeholder="Dodaj lokalizację" className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-zinc-600"/></label></div>
            </div>}
            {draft.trim()&&<div className="mt-3 rounded-xl border border-white/[0.07] bg-black/20 px-4 py-3"><p className="mb-2 text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-600">Podgląd publikacji</p><div className="space-y-1 text-sm leading-6 text-zinc-200">{renderCaption(draft)}</div></div>}
            <div className="mt-3 flex justify-end"><button disabled={busy||(!draft.trim()&&!media)} onClick={publish} className="rounded-full bg-[var(--lx-accent)] px-5 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">{busy?"Publikowanie...":"Opublikuj"}</button></div>
          </div></div>
        </div>
        <div className="border-b border-white/[0.08] px-5 pt-2"><div className="flex items-center gap-3"><div className="relative grid min-w-0 flex-1 grid-cols-4">{([{id:"for-you",label:"Dla Ciebie"},{id:"following",label:"Obserwowani"},{id:"latest",label:"Najnowsze"},{id:"popular",label:"Popularne"}] as const).map((tab,index)=><button key={tab.id} type="button" onClick={()=>setFeedMode(tab.id)} aria-pressed={feedMode===tab.id} className={"relative z-10 min-w-0 px-1 pb-3 pt-2 text-[11px] font-semibold transition-colors duration-200 sm:text-xs "+(feedMode===tab.id?"text-white":"text-zinc-500 hover:text-zinc-200")}>{tab.label}</button>)}<span aria-hidden="true" className="absolute bottom-0 left-0 h-[2px] w-1/4 rounded-full bg-[var(--lx-accent)] transition-transform duration-500 [transition-timing-function:cubic-bezier(.22,1,.36,1)]" style={{transform:"translateX("+(["for-you","following","latest","popular"].indexOf(feedMode)*100)+"%)"}}/></div><button type="button" onClick={()=>setCompactFeed(value=>!value)} aria-pressed={compactFeed} className="shrink-0 rounded-full border border-white/10 px-2.5 py-2 text-[10px] text-zinc-400 transition hover:border-white/25 hover:text-white">{compactFeed?"Standardowy":"Kompaktowy"}</button></div></div>
        <div className="transition-opacity duration-200"><div>{visiblePosts.map(post=><article id={"post-"+post.id} key={post.id} className={"border-b border-white/[0.08] px-5 "+(compactFeed?"py-3":"py-5")}><div className="flex items-center gap-3"><Link href={"/u/"+post.username}><Avatar src={post.avatar_url} name={post.username} small/></Link><div className="min-w-0 flex-1"><Link href={"/u/"+post.username} className="text-[13px] font-semibold hover:underline">{post.username}</Link><p className="text-xs text-[#777]">{relativeTime(post.created_at)}</p></div><div className="flex items-center gap-1">{post.user_id!==currentUserId&&!post.id.startsWith("demo-")&&<Link href={"/report?post_id="+post.id} aria-label="Zgłoś post" title="Zgłoś post" className="rounded-full p-2 text-zinc-500 hover:bg-white/10 hover:text-amber-300"><Flag size={16}/></Link>}{post.user_id===currentUserId&&<button type="button" onClick={()=>deletePost(post)} aria-label="Usuń post" title="Usuń post" className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-red-400"><Trash2 size={17}/></button>}</div></div>
          {post.caption&&<div className="space-y-1 py-3 text-[14px] leading-[1.75] text-[#e8e8e8]">{renderCaption(post.caption)}</div>}
          {post.media_url&&(post.media_type==="video"?<video src={post.media_url} controls className="mt-1 max-h-[560px] w-full rounded-md bg-black"/>:<img src={post.media_url} alt={post.caption||"Zdjęcie w poście"} className={"mt-1 w-full rounded-md border border-white/[0.08] object-contain bg-[#0a0a0d] "+(compactFeed?"aspect-square max-h-[420px]":"aspect-[4/5] max-h-[650px]")}/> )}
          <div className="flex items-center justify-between pt-3"><div className="flex items-center gap-4"><button onClick={()=>toggleLike(post)} aria-label="Polub" className={"flex items-center gap-1.5 transition-transform duration-200 active:scale-125 "+(post.liked?"text-[var(--lx-accent)]":"text-zinc-200")}><Heart size={22} className="transition-transform duration-200" fill={post.liked?"currentColor":"none"}/><span className="text-xs">{post.likes_count}</span></button><button onClick={()=>toggleComments(post)} aria-expanded={!!openComments[post.id]} className={"flex items-center gap-1.5 "+(openComments[post.id]?"text-white":"text-zinc-200")}><MessageCircle size={21}/><span className="text-xs">{post.comments_count}</span></button><button onClick={()=>void toggleRepost(post)} aria-label="Repostuj" title="Repostuj" className="text-zinc-200 hover:text-[var(--lx-accent)]"><RefreshCw size={19}/></button><button onClick={()=>{void navigator.clipboard?.writeText(window.location.origin+"/home#post-"+post.id).then(()=>notify("Link do posta skopiowany.")).catch(()=>notify("Nie udało się skopiować linku."));}} aria-label="Udostępnij" className="text-zinc-200 hover:text-[var(--lx-accent)]"><Share2 size={20}/></button></div><button onClick={()=>toggleSave(post)} aria-label="Zapisz post" className={post.saved?"text-white":"text-zinc-200"}><Bookmark size={21} fill={post.saved?"currentColor":"none"}/></button></div>
          <p className="mt-3 text-xs font-semibold">{post.likes_count} polubień</p>
          <button type="button" onClick={()=>toggleComments(post)} className="mt-1 text-left text-xs text-zinc-500 hover:text-zinc-200">
            {openComments[post.id] ? "Ukryj komentarze" : `Zobacz komentarze (${post.comments_count})`}
          </button>
          {openComments[post.id] && (
            <div className="mt-4 space-y-3 border-t border-white/[0.07] pt-4">
              <div className="space-y-3">
                {(comments[post.id] ?? []).filter(comment => !comment.parent_comment_id).map(comment => (
                  <div key={comment.id}>
                    <div className="flex items-start gap-2.5">
                      <Avatar src={comment.avatar_url} name={comment.username} small />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-5">
                          <Link href={"/u/" + comment.username} className="mr-2 font-semibold text-white hover:underline">{comment.username}</Link>
                          <span className="whitespace-pre-wrap text-zinc-300">{comment.body}</span>
                        </p>
                        <div className="mt-1 flex items-center gap-3">
                          <span className="text-[10px] text-zinc-600">{relativeTime(comment.created_at)}</span>
                          <button type="button" onClick={() => setReplyTargets(current => ({...current, [post.id]: comment}))} className="text-[10px] font-semibold text-zinc-400 hover:text-white">Odpowiedz</button>
                          <Link href={"/report?comment_id=" + comment.id} className="text-[10px] font-semibold text-zinc-500 hover:text-amber-300">Zgłoś</Link>
                        </div>
                      </div>
                    </div>
                    <div className="ml-10 mt-2 space-y-2">
                      {(comments[post.id] ?? []).filter(reply => reply.parent_comment_id === comment.id).map(reply => (
                        <div key={reply.id} className="flex items-start gap-2">
                          <Avatar src={reply.avatar_url} name={reply.username} small />
                          <p className="min-w-0 text-xs leading-5">
                            <Link href={"/u/" + reply.username} className="mr-2 font-semibold text-white hover:underline">{reply.username}</Link>
                            <span className="whitespace-pre-wrap text-zinc-300">{reply.body}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {!(comments[post.id]?.length) && (
                  <p className="text-xs text-zinc-600">{post.id.startsWith("demo-") ? "To przykładowa publikacja." : "Jeszcze nikt nie skomentował. Rozpocznij rozmowę."}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Avatar src={profile.avatar_url} name={username} small />
                <div className="min-w-0 flex-1">
                  {replyTargets[post.id] && (
                    <p className="mb-1 text-[10px] text-violet-300">
                      Odpowiedź do @{replyTargets[post.id].username}
                      <button type="button" onClick={() => setReplyTargets(current => ({...current, [post.id]: undefined as never}))} className="ml-2 text-zinc-500">Anuluj</button>
                    </p>
                  )}
                  <input value={commentDrafts[post.id] ?? ""} onChange={e => setCommentDrafts(current => ({...current, [post.id]: e.target.value}))} onKeyDown={e => {if (e.key === "Enter" && !e.shiftKey) {e.preventDefault(); void submitComment(post);}}} placeholder="Napisz komentarz…" maxLength={1000} className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2.5 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-white/25" />
                  <button type="button" disabled={commentBusy[post.id] || !(commentDrafts[post.id] ?? "").trim() || post.id.startsWith("demo-")} onClick={() => void submitComment(post)} className="rounded-full bg-white px-3.5 py-2.5 text-[11px] font-semibold text-black disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">{commentBusy[post.id] ? "..." : "Wyślij"}</button>
                </div>
                {post.id.startsWith("demo-") && <p className="text-[10px] text-zinc-600">Komentarze w przykładowych postach są wyłączone — opublikuj własny post, aby rozpocząć rozmowę.</p>}
              </div>
            </div>
          )}
        </article>)}</div>
        </div>
      </section>
      <aside className={"hidden pt-8 xl:block "+(preferences.showRightPanel===false?"xl:!hidden":"")}><Link href="/profile" className="mb-8 flex items-center gap-3"><Avatar src={profile.avatar_url} name={username}/><div className="min-w-0"><p className="text-[13px] font-semibold">@{username}</p><p className="text-xs text-zinc-500">Twój profil</p></div></Link><div className="mb-4 flex items-center justify-between"><h2 className="text-[13px] font-semibold text-zinc-400">Proponowani dla Ciebie</h2><Link href="/explore" className="text-xs font-semibold text-zinc-200 hover:text-white">Zobacz wszystko</Link></div><div className="space-y-4">{orderedPeople.map(person=><div key={person.username} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.035]"><Link href={"/u/"+person.username}><Avatar src={person.avatar} name={person.username} small/></Link><Link href={"/u/"+person.username} className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-zinc-200">@{person.username}</p><p className="truncate text-[11px] text-zinc-500">{person.note}</p></Link><button type="button" onClick={()=>void followSuggestion(person)} className={"shrink-0 text-xs font-semibold "+(followedSuggestions.includes(person.username)?"text-zinc-500":"text-[var(--lx-accent)] hover:brightness-125")}>{pendingSuggestions.includes(person.username)?"Prośba wysłana":followedSuggestions.includes(person.username)?"Obserwujesz":"Obserwuj"}</button></div>)}</div><button type="button" onClick={()=>void refreshSuggestions()} className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-white"><RefreshCw size={13}/> Odśwież propozycje</button><p className="mt-10 text-[10px] leading-5 text-zinc-600">Informacje · Prywatność · Regulamin</p></aside>
    </div></div>

    {activeStory&&<div role="dialog" aria-modal="true" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4" onClick={()=>{setActiveStory(null);setStoryReplyDraft("");}}><button type="button" onClick={()=>setActiveStory(null)} className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white"><X size={22}/></button><div className="relative flex max-h-[88vh] max-w-full flex-col items-center justify-center" onClick={e=>e.stopPropagation()}>{activeStory.media_type==="video"?<video src={activeStory.media_url} controls autoPlay playsInline className="max-h-[72vh] max-w-full rounded-xl"/>:<img src={activeStory.media_url} alt="Relacja" className="max-h-[72vh] max-w-full rounded-xl object-contain"/>}<div className="mt-4 w-full max-w-md"><p className="mb-3 text-center text-sm font-semibold text-white">@{activeStory.username}</p>{activeStory.user_id!==currentUserId&&<><div className="mb-3 flex justify-center gap-2">{([{id:"like",label:"Lubię"},{id:"love",label:"Uwielbiam"},{id:"fire",label:"Ogień"},{id:"laugh",label:"Haha"},{id:"wow",label:"Wow"}] as const).map(item=><button key={item.id} type="button" disabled={storyInteractionBusy} onClick={()=>void reactToStory(item.id)} className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] text-white hover:bg-white/20 disabled:opacity-50">{item.label}</button>)}</div><form onSubmit={e=>{e.preventDefault();void replyToStory();}} className="flex gap-2"><input value={storyReplyDraft} onChange={e=>setStoryReplyDraft(e.target.value)} maxLength={1000} placeholder="Odpowiedz na relację..." className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-xs text-white outline-none placeholder:text-zinc-400"/><button disabled={storyInteractionBusy||!storyReplyDraft.trim()} className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-black disabled:opacity-40">Wyślij</button></form></>}</div></div></div>}
    {toastOpen&&<div role="status" className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[#333] bg-[#171717] px-4 py-3 text-sm text-white shadow-2xl md:bottom-8">{toast}<button onClick={()=>setToastOpen(false)} aria-label="Zamknij" className="ml-3 text-zinc-400"><X size={14}/></button></div>}
  </main>;
}
