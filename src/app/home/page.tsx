import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HomeFeed from "./feed-client";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const username = typeof user.user_metadata?.username === "string"
    ? user.user_metadata.username
    : user.email?.split("@")[0] ?? "użytkowniku";
  const { data: theme } = await supabase.from("user_themes")
    .select("theme_name, mode, background_color, surface_color, text_color, accent_color, secondary_color, tertiary_color, preferences")
    .eq("user_id", user.id).maybeSingle();
  return <HomeFeed username={username} theme={theme} />;
}