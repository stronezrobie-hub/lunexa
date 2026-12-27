import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HomeFeed from "./feed-client";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const [{ data: profile }, { data: theme }, { data: rows }, { data: likedRows }, { data: savedRows }, { data: storyRows }] = await Promise.all([
    supabase.from("profiles").select("username,display_name,avatar_url,is_private").eq("id",user.id).single(),
    supabase.from("user_themes").select("theme_name,mode,background_color,surface_color,text_color,accent_color,secondary_color,tertiary_color,preferences").eq("user_id",user.id).maybeSingle(),
    supabase.from("posts").select("id,user_id,caption,media_path,media_type,visibility,created_at,profiles!posts_user_id_fkey(username,display_name,avatar_url),likes(count),comments(count)").order("created_at",{ascending:false}).limit(40),
    supabase.from("likes").select("post_id").eq("user_id",user.id),
    supabase.from("saved_posts").select("post_id").eq("user_id",user.id),
    supabase.from("stories").select("id,user_id,media_path,media_type,caption,created_at,profiles!stories_user_id_fkey(username,avatar_url)").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(40),
  ]);
  if (!profile) redirect("/");
  const liked = new Set((likedRows??[]).map(row=>row.post_id));
  const saved = new Set((savedRows??[]).map(row=>row.post_id));
  const posts = await Promise.all((rows??[]).map(async (post:any)=>({
    id:post.id,user_id:post.user_id,username:post.profiles?.username??"użytkownik",
    display_name:post.profiles?.display_name??post.profiles?.username??"Użytkownik",
    avatar_url:post.profiles?.avatar_url??null,created_at:post.created_at,caption:post.caption,
    media_url:post.media_path?(await supabase.storage.from("post-media").createSignedUrl(post.media_path,3600)).data?.signedUrl??null:null,
    media_path:post.media_path,media_type:post.media_type,visibility:post.visibility??"public",likes_count:post.likes?.[0]?.count??0,comments_count:post.comments?.[0]?.count??0,
    liked:liked.has(post.id),saved:saved.has(post.id),
  })));
  const stories=await Promise.all((storyRows??[]).map(async (story:any)=>({id:story.id,user_id:story.user_id,username:story.profiles?.username??"użytkownik",avatar_url:story.profiles?.avatar_url??null,media_url:(await supabase.storage.from("post-media").createSignedUrl(story.media_path,3600)).data?.signedUrl??"",media_type:story.media_type,caption:story.caption,created_at:story.created_at})));
  return <HomeFeed username={profile.username} currentUserId={user.id} profile={profile} theme={theme} initialPosts={posts} initialStories={stories}/>;
}