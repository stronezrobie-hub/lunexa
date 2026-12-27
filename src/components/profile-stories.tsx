"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type ProfileStoryItem = {
  id: string;
  media_path: string;
  media_type: "image" | "video";
  media_url: string;
  caption: string | null;
  created_at: string;
};

export default function ProfileStories({
  profileId,
  username,
  avatarUrl,
  isOwner,
  initialStories,
}: {
  profileId: string;
  username: string;
  avatarUrl: string | null;
  isOwner: boolean;
  initialStories: ProfileStoryItem[];
}) {
  const supabase = createClient();
  const [stories, setStories] = useState(initialStories);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (!isOwner && stories.length === 0) return null;

  async function addStory(file: File) {
    if (!supabase || busy) return;
    if (!["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"].includes(file.type)) {
      setMessage("Obsługiwane formaty: JPG, PNG, WebP, MP4 i WebM.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setMessage("Relacja może mieć maksymalnie 50 MB.");
      return;
    }
    setBusy(true);
    setMessage("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id !== profileId) {
      setBusy(false);
      setMessage("Zaloguj się ponownie, aby dodać relację.");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || (file.type.startsWith("video/") ? "mp4" : "jpg");
    const path = profileId + "/story-" + Date.now() + "." + ext;
    const { error: uploadError } = await supabase.storage.from("post-media").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      setBusy(false);
      setMessage("Nie udało się przesłać pliku: " + uploadError.message);
      return;
    }
    const mediaType = file.type.startsWith("video/") ? "video" : "image";
    const { data, error } = await supabase.from("stories").insert({
      user_id: profileId,
      media_path: path,
      media_type: mediaType,
    }).select("id,media_path,media_type,caption,created_at").single();
    if (error || !data) {
      await supabase.storage.from("post-media").remove([path]);
      setBusy(false);
      setMessage("Nie udało się opublikować relacji: " + (error?.message || "brak danych"));
      return;
    }
    const { data: signed } = await supabase.storage.from("post-media").createSignedUrl(path, 3600);
    setStories(current => [{ ...data, media_type: mediaType, media_url: signed?.signedUrl ?? "" }, ...current]);
    setBusy(false);
    setMessage("Relacja opublikowana. Zniknie automatycznie po 24 godzinach.");
  }

  async function deleteActiveStory() {
    if (!supabase || activeIndex === null || !isOwner) return;
    const story = stories[activeIndex];
    if (!story) return;
    setBusy(true);
    const { error } = await supabase.from("stories").delete().eq("id", story.id).eq("user_id", profileId);
    if (error) {
      setBusy(false);
      setMessage("Nie udało się usunąć relacji: " + error.message);
      return;
    }
    await supabase.storage.from("post-media").remove([story.media_path]);
    const next = stories.filter(item => item.id !== story.id);
    setStories(next);
    setActiveIndex(next.length ? Math.min(activeIndex, next.length - 1) : null);
    setBusy(false);
    setMessage("Relacja została usunięta.");
  }

  const activeStory = activeIndex === null ? null : stories[activeIndex];

  return (
    <>
      <div className="flex flex-col items-center gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => stories.length && setActiveIndex(0)}
            aria-label={stories.length ? "Otwórz relacje @" + username : "Brak aktywnych relacji"}
            className={"rounded-full p-[3px] " + (stories.length ? "bg-gradient-to-tr from-amber-400 via-fuchsia-500 to-violet-500" : "bg-[#303036]")}
          >
            <span className="flex h-[98px] w-[98px] items-center justify-center rounded-full border-[3px] border-black bg-[#202027] sm:h-[116px] sm:w-[116px]">
              {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full rounded-full object-cover" /> : <span className="text-2xl font-semibold">{username.slice(0, 2).toUpperCase()}</span>}
            </span>
          </button>
          {isOwner && (
            <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-[3px] border-black bg-white text-black transition hover:scale-105">
              {busy ? <span className="text-[10px]">...</span> : <Plus size={17} />}
              <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="hidden" disabled={busy} onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void addStory(file);
              }} />
            </label>
          )}
        </div>
        <span className="max-w-[120px] truncate text-[11px] text-zinc-400">{isOwner ? "Twoja relacja" : "Relacje"}</span>
      </div>
      {message && <p role="status" className="mt-2 text-xs text-zinc-400">{message}</p>}

      {activeStory && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-3 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label={"Relacja @" + username}>
          <div className="relative flex h-[min(88vh,780px)] w-full max-w-[430px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
            <div className="absolute inset-x-0 top-0 z-20 flex gap-1 p-3">
              {stories.map((story, index) => <span key={story.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35"><span className={"block h-full rounded-full " + (index <= activeIndex! ? "bg-white" : "bg-transparent")} /></span>)}
            </div>
            <header className="absolute inset-x-0 top-5 z-20 flex items-center justify-between px-4 pt-2">
              <div className="flex min-w-0 items-center gap-2">
                {avatarUrl ? <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" /> : null}
                <span className="truncate text-sm font-semibold text-white">@{username}</span>
                <span className="text-xs text-white/60">{new Date(activeStory.created_at).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <div className="flex items-center gap-2">
                {isOwner && <button type="button" onClick={() => void deleteActiveStory()} disabled={busy} aria-label="Usuń relację" className="rounded-full bg-black/40 p-2 text-white hover:bg-white/15"><Trash2 size={17} /></button>}
                <button type="button" onClick={() => setActiveIndex(null)} aria-label="Zamknij relacje" className="rounded-full bg-black/40 p-2 text-white hover:bg-white/15"><X size={19} /></button>
              </div>
            </header>
            {activeStory.media_type === "video" ? <video key={activeStory.id} src={activeStory.media_url} autoPlay controls playsInline className="h-full w-full bg-black object-contain" /> : <img src={activeStory.media_url} alt={activeStory.caption || "Relacja @" + username} className="h-full w-full bg-black object-contain" />}
            {activeStory.caption && <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-5 pb-6 pt-12 text-sm text-white">{activeStory.caption}</p>}
            {activeIndex! > 0 && <button type="button" onClick={() => setActiveIndex(index => index === null ? null : index - 1)} aria-label="Poprzednia relacja" className="absolute left-2 top-1/2 rounded-full bg-black/45 p-2 text-white"><ChevronLeft size={22} /></button>}
            {activeIndex! < stories.length - 1 && <button type="button" onClick={() => setActiveIndex(index => index === null ? null : index + 1)} aria-label="Następna relacja" className="absolute right-2 top-1/2 rounded-full bg-black/45 p-2 text-white"><ChevronRight size={22} /></button>}
          </div>
        </div>
      )}
    </>
  );
}
