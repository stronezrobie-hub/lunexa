import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, ChevronRight, ShieldCheck, UserRound } from "lucide-react";

export default async function AccountSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles")
    .select("username,display_name,is_private,created_at")
    .eq("id", user.id).maybeSingle();

  const joined = user.created_at ? new Date(user.created_at).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" }) : "—";

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-5 pb-24 pt-8 md:px-10 md:pt-12">
      <Link href="/profile" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"><ArrowLeft size={16}/> Wróć do profilu</Link>
      <div className="mb-9">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Ustawienia</p>
        <h1 className="text-3xl font-semibold tracking-tight">Informacje o koncie</h1>
        <p className="mt-2 text-sm text-zinc-500">Podstawowe informacje i kontrola Twojego konta Lunexa.</p>
      </div>
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0b]">
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4"><UserRound size={18} className="text-violet-300"/><div><h2 className="text-sm font-semibold">Dane profilu</h2><p className="text-xs text-zinc-500">Informacje widoczne na Twoim koncie</p></div></div>
        <div className="divide-y divide-white/[0.06]">
          <div className="flex items-center justify-between gap-4 px-5 py-4"><span className="text-sm text-zinc-500">Nazwa użytkownika</span><span className="text-sm font-medium">@{profile?.username ?? "—"}</span></div>
          <div className="flex items-center justify-between gap-4 px-5 py-4"><span className="text-sm text-zinc-500">Nazwa wyświetlana</span><span className="text-right text-sm font-medium">{profile?.display_name || "Nie ustawiono"}</span></div>
          <div className="flex items-center justify-between gap-4 px-5 py-4"><span className="text-sm text-zinc-500">Adres e-mail</span><span className="max-w-[60%] break-all text-right text-sm font-medium">{user.email || "—"}</span></div>
          <div className="flex items-center justify-between gap-4 px-5 py-4"><span className="text-sm text-zinc-500">Konto utworzone</span><span className="text-sm font-medium">{joined}</span></div>
          <div className="flex items-center justify-between gap-4 px-5 py-4"><span className="text-sm text-zinc-500">Widoczność profilu</span><span className="text-sm font-medium">{profile?.is_private ? "Prywatny" : "Publiczny"}</span></div>
        </div>
      </section>
      <section className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0b]">
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4"><ShieldCheck size={18} className="text-violet-300"/><div><h2 className="text-sm font-semibold">Zarządzanie kontem</h2><p className="text-xs text-zinc-500">Ustawienia i bezpieczeństwo</p></div></div>
        <Link href="/settings" className="flex items-center justify-between px-5 py-4 text-sm transition hover:bg-white/[0.035]"><span>Centrum wszystkich ustawień</span><ChevronRight size={17} className="text-zinc-500"/></Link>
        <Link href="/settings/security" className="flex items-center justify-between border-t border-white/[0.06] px-5 py-4 text-sm transition hover:bg-white/[0.035]"><span>Bezpieczeństwo i sesje</span><ChevronRight size={17} className="text-zinc-500"/></Link>
        <Link href="/profile" className="flex items-center justify-between border-t border-white/[0.06] px-5 py-4 text-sm transition hover:bg-white/[0.035]"><span>Edytuj profil</span><ChevronRight size={17} className="text-zinc-500"/></Link>
      </section>
      <p className="mt-5 text-xs leading-5 text-zinc-600">Zmiana adresu e-mail, hasła i usunięcie konta wymagają osobnych, bezpiecznych procesów weryfikacji. Nie udostępniamy tu niepodłączonych jeszcze przycisków, które udawałyby działające funkcje.</p>
    </main>
  );
}
