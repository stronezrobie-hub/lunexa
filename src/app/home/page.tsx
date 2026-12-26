import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./sign-out-button";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const username = typeof user.user_metadata?.username === "string"
    ? user.user_metadata.username
    : user.email?.split("@")[0] ?? "użytkowniku";

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-[#F5F5F7]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-white/10 pb-6">
        <a href="/home" className="text-2xl font-semibold tracking-[-0.07em]">lunexa<span className="text-[#86868B]">.</span></a>
        <SignOutButton />
      </div>
      <section className="mx-auto max-w-5xl py-20">
        <p className="mb-3 text-sm text-[#86868B]">Twoja przestrzeń</p>
        <h1 className="text-4xl font-semibold tracking-[-0.055em] sm:text-5xl">Witaj w Lunexie, {username}.</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-[#A1A1A6]">
          Twoje konto jest aktywne. To początek Twojej własnej przestrzeni społecznościowej.
        </p>
      </section>
    </main>
  );
}
