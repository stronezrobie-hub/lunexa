import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NotificationSettings from "./notifications-client";
export default async function NotificationsSettingsPage() {
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/");
 const {data}=await supabase.from("user_themes").select("preferences").eq("user_id",user.id).maybeSingle();
 const prefs=(data?.preferences??{}) as Record<string,any>;const n=(prefs.notifications??{}) as Record<string,unknown>;
 return <NotificationSettings initial={{likes:n.likes!==false,comments:n.comments!==false,follows:n.follows!==false,messages:n.messages!==false}}/>;
}