import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileClient from "@/app/profile/profile-client";

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles").select("*").eq("username",username.toLowerCase()).maybeSingle();
  if (!profile) notFound();
  const [{ data: rows }, { count: followers }, { count: following }, { data: relation }, { data: pendingRequest }] = await Promise.all([
    supabase.from("posts").select("id,caption,media_path,media_type,visibility,created_at,likes(count),comments(count)").eq("user_id",profile.id).order("created_at",{ascending:false}),
    supabase.from("follows").select("*",{count:"exact",head:true}).eq("following_id",profile.id),
    supabase.from("follows").select("*",{count:"exact",head:true}).eq("follower_id",profile.id),
    supabase.from("follows").select("follower_id").eq("follower_id",user.id).eq("following_id",profile.id).maybeSingle(),
    supabase.from("follow_requests").select("id").eq("requester_id",user.id).eq("target_id",profile.id).eq("status","pending").maybeSingle(),
  ]);
  const posts = await Promise.all((rows ?? []).map(async (post: any) => ({
    id: post.id, caption: post.caption, media_path: post.media_path, media_type: post.media_type, visibility: post.visibility ?? "public",
    media_url: post.media_path ? ((await supabase.storage.from("post-media").createSignedUrl(post.media_path,86400)).data?.signedUrl ?? null) : null,
    created_at: post.created_at, likes_count: post.likes?.[0]?.count ?? 0, comments_count: post.comments?.[0]?.count ?? 0,
  })));
  return <ProfileClient profile={profile} posts={posts} savedPosts={[]} isOwner={profile.id===user.id} initialFollowers={followers??0} initialFollowing={following??0} initialFollowed={Boolean(relation)} initialFollowRequestPending={Boolean(pendingRequest)}/>;
}