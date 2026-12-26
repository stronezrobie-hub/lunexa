import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppearanceSettings from "./settings-client";

export default async function AppearancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: theme } = await supabase.from("user_themes")
    .select("theme_name, mode, background_color, surface_color, text_color, accent_color, secondary_color, tertiary_color, gradient, preferences")
    .eq("user_id", user.id).maybeSingle();
  return <AppearanceSettings initialTheme={theme} username={user.user_metadata?.username ?? user.email?.split("@")[0] ?? "użytkownik"} />;
}