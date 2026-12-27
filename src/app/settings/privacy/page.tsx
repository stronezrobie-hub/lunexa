import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PrivacySettings from "./privacy-client";
export default async function PrivacyPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles").select("is_private").eq("id", user.id).maybeSingle();
  return <PrivacySettings initialPrivate={profile?.is_private ?? false}/>;
}