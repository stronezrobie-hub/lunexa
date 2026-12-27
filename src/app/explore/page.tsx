import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Compass, Image as ImageIcon, Search, Video } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

type ExplorePost = {
  id: string;
  caption: string | null;
  media_path: string | null;
  media_type: string | null;
  media_url: string | null;
  created_at: string;
  profiles: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

const filters = [
  { label: "Wszystko", value: "all" },
  { label: "Zdjęcia", value: "image" },
  { label: "Filmy", value: "video" },
  { label: "Teksty", value: "text" },
] as const;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().replace(/[%_]/g, "").slice(0, 80);
  const type = filters.some((item) => item.value === params.type) ? params.type! : "all";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  let request = supabase
    .from("posts")
    .select("id,caption,media_path,media_type,created_at,profiles!posts_user_id_fkey(username,display_name,avatar_url)")
    .order("created_at", { ascending: false })
    .limit(48);

  if (query.length >= 2) request = request.ilike("caption", "%" + query + "%");
  if (type === "image" || type === "video") request = request.eq("media_type", type);
  if (type === "text") request = request.is("media_path", null);

  const { data, error } = await request;
  const posts = await Promise.all((data ?? []).map(async (post: any) => ({ ...post, media_url: post.media_path ? ((await supabase.storage.from("post-media").createSignedUrl(post.media_path,3600)).data?.signedUrl ?? null) : null }))) as ExplorePost[];
  const creators = Array.from(
    new Map(
      posts
        .filter((post) => post.profiles?.username)
        .map((post) => [post.profiles!.username, post.profiles!]),
    ).values(),
  ).slice(0, 8);

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-30 border-b border-[#262626] bg-black/90 px-4 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4">
          <Link href="/home" aria-label="Wróć do strony głównej" className="text-zinc-400 hover:text-white"><ArrowLeft size={19}/></Link>
          <Link href="/home" aria-label="Lunexa" className="flex items-center gap-2"><img src="/lunexa-mark.svg" alt="" className="h-8 w-8"/><span className="text-lg font-bold tracking-tight">lunexa.</span></Link>
          <span className="ml-auto flex items-center gap-2 text-sm font-medium text-zinc-300"><Compass size={17}/> Odkrywaj</span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0d0d12] px-6 py-10 sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl"/>
          <div className="pointer-events-none absolute -bottom-40 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl"/>
          <div className="relative max-w-2xl">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-violet-300">Lunexa / Explore</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Znajdź swój<br/><span className="text-zinc-500">następny zachwyt.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base">Odkrywaj publikacje i twórców spoza swojej bańki. Bez przypadkowych atrap — pokazujemy treści dostępne dla Twojego konta.</p>
            <form action="/explore" className="mt-7 flex max-w-xl items-center gap-3 rounded-2xl border border-white/10 bg-black/60 px-4 py-3 focus-within:border-violet-400/60">
              <Search size={18} className="shrink-0 text-zinc-500"/>
              <input name="q" defaultValue={query} placeholder="Szukaj inspiracji w publikacjach..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-600"/>
              {type !== "all" && <input type="hidden" name="type" value={type}/>}
              <button className="text-sm font-semibold text-white hover:text-violet-200">Szukaj</button>
            </form>
          </div>
        </section>

        {creators.length > 0 && (
          <section className="mt-9">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div><p className="text-[10px] uppercase tracking-[0.24em] text-zinc-600">Ludzie warci poznania</p><h2 className="mt-1 text-xl font-semibold">Twórcy, których możesz odkryć</h2></div>
              <Link href="/search" className="text-xs font-medium text-zinc-400 hover:text-white">Więcej osób</Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {creators.map((creator) => (
                <Link key={creator.username} href={"/u/" + creator.username} className="group rounded-2xl border border-white/10 bg-white/[0.025] p-3 transition hover:border-violet-400/40 hover:bg-white/[0.05]">
                  <img src={creator.avatar_url || "/lunexa-mark.svg"} alt="" className="mx-auto h-14 w-14 rounded-full bg-[#18181b] object-cover ring-1 ring-white/10 transition group-hover:ring-violet-400/60"/>
                  <p className="mt-3 truncate text-center text-xs font-semibold">@{creator.username}</p>
                  <p className="mt-1 truncate text-center text-[10px] text-zinc-500">{creator.display_name || "Twórca Lunexy"}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-[10px] uppercase tracking-[0.24em] text-zinc-600">Świeże spojrzenia</p><h2 className="mt-1 text-xl font-semibold">{query ? "Wyniki odkrywania" : "Odkryj publikacje"}</h2></div>
            <nav aria-label="Filtry publikacji" className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <Link key={filter.value} href={"/explore?" + new URLSearchParams({ ...(query ? { q: query } : {}), type: filter.value })} className={"rounded-full border px-3 py-1.5 text-xs transition " + (type === filter.value ? "border-white bg-white text-black" : "border-white/10 text-zinc-400 hover:border-white/30 hover:text-white")}>{filter.label}</Link>
              ))}
            </nav>
          </div>

          {error ? <div role="status" className="rounded-2xl border border-red-400/20 bg-red-400/5 p-6 text-sm text-red-200">Nie udało się załadować odkrywania. Odśwież stronę za chwilę.</div> : posts.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
              {posts.map((post) => {
                const username = post.profiles?.username;
                const mediaUrl = post.media_url;
                return (
                  <Link key={post.id} href={username ? "/u/" + username : "/home"} className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-white/5 bg-[#111]">
                    {mediaUrl && post.media_type === "video" ? <video src={mediaUrl} muted playsInline preload="metadata" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"/> : mediaUrl ? <img src={mediaUrl} alt={post.caption || "Publikacja na Lunexie"} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"/> : <div className="flex h-full flex-col justify-between bg-[radial-gradient(ellipse_at_80%_0%,rgba(139,92,246,.2),transparent_55%),#111] p-4 sm:p-5"><ImageIcon size={18} className="text-violet-300"/><p className="line-clamp-6 whitespace-pre-wrap text-sm leading-6 text-zinc-200">{post.caption || "Publikacja tekstowa"}</p></div>}
                    {mediaUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/10"/>}
                    {mediaUrl && <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4"><p className="line-clamp-2 text-xs leading-5 text-white">{post.caption || "Publikacja multimedialna"}</p></div>}
                    <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] text-white backdrop-blur">{post.media_type === "video" ? <Video size={11}/> : <ImageIcon size={11}/>}<span>{post.media_type === "video" ? "Wideo" : post.media_path ? "Zdjęcie" : "Tekst"}</span></div>
                    {username && <div className="absolute right-3 top-3 max-w-[65%] truncate rounded-full bg-black/55 px-2.5 py-1 text-[10px] text-white backdrop-blur">@{username}</div>}
                  </Link>
                );
              })}
            </div>
          ) : <div className="rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center"><Compass size={28} className="mx-auto text-zinc-600"/><h3 className="mt-4 text-base font-semibold">Tu jeszcze czeka miejsce na odkrycia</h3><p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">{query ? "Nie znaleźliśmy publikacji pasujących do tego wyszukiwania. Spróbuj innego hasła lub filtra." : "Gdy pojawią się nowe publikacje dostępne dla Ciebie, zobaczysz je właśnie tutaj."}</p><Link href="/search" className="mt-5 inline-flex rounded-full border border-white/15 px-4 py-2 text-xs font-semibold hover:bg-white/5">Przejdź do wyszukiwarki</Link></div>}
        </section>
      </div>
    </main>
  );
}
