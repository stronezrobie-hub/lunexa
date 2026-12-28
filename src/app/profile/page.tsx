import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileClient from "./profile-client";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id",user.id).maybeSingle();
  if (!profile) notFound();
  const [{ data: rows }, { count: followers }, { count: following }, { data: savedRows }, { data: theme }, { data: storyRows }, { data: demoReposts }] = await Promise.all([
    supabase.from("posts").select("id,caption,media_path,media_type,visibility,created_at,likes(count),comments(count)").eq("user_id",user.id).order("created_at",{ascending:false}),
    supabase.from("follows").select("*",{count:"exact",head:true}).eq("following_id",user.id),
    supabase.from("follows").select("*",{count:"exact",head:true}).eq("follower_id",user.id),
    supabase.from("saved_posts").select("posts(id,caption,media_path,media_type,visibility,created_at,likes(count),comments(count))").eq("user_id",user.id),
    supabase.from("user_themes").select("preferences").eq("user_id",user.id).maybeSingle(),
    supabase.from("stories").select("id,media_path,media_type,caption,created_at").eq("user_id",user.id).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}),
    supabase.from("reposts").select("id,source_demo_id,source_username,source_display_name,source_avatar_url,source_caption,source_media_url,source_media_type,created_at").eq("user_id",user.id).not("source_demo_id","is",null).order("created_at",{ascending:false}),
  ]);
  const mapPost = async (post: any) => ({
    id:post.id,caption:post.caption,media_path:post.media_path,media_type:post.media_type,visibility:post.visibility??"public",
    media_url:post.media_path?((await supabase.storage.from("post-media").createSignedUrl(post.media_path,3600)).data?.signedUrl??null):null,
    created_at:post.created_at,likes_count:post.likes?.[0]?.count??0,comments_count:post.comments?.[0]?.count??0,
  });
  const ownPosts=await Promise.all((rows??[]).map(mapPost));
  const demoRepostItems=(demoReposts??[]).map((item:any)=>({
    id:"demo-repost-"+item.id,caption:item.source_caption,media_path:null,media_type:item.source_media_type,
    media_url:item.source_media_url,visibility:"public" as const,created_at:item.created_at,likes_count:0,comments_count:0,
    is_demo_repost:true,source_username:item.source_username,source_display_name:item.source_display_name,
    source_avatar_url:item.source_avatar_url,repost_id:item.id,
  }));
  const posts=[...ownPosts,...demoRepostItems].sort((a:any,b:any)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime());
  const savedPosts=await Promise.all((savedRows??[]).map((row:any)=>row.posts).filter(Boolean).map(mapPost));
  const storyItems=await Promise.all((storyRows??[]).map(async (story:any)=>({ ...story, media_url:(await supabase.storage.from("post-media").createSignedUrl(story.media_path,3600)).data?.signedUrl??"" })));
  const stories=storyItems.filter((story:any)=>Boolean(story.media_url));
  return <ProfileClient profile={profile} posts={posts} savedPosts={savedPosts} stories={stories} preferences={{ ...(profile.profile_theme ?? {}), ...(theme?.preferences ?? {}), ...(profile.customization ?? {}) }} isOwner initialFollowers={followers??0} initialFollowing={following??0} initialFollowed={false}/>;
}