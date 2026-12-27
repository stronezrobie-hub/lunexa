import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Bell, ChevronRight, Palette, Shield, ShieldCheck, SlidersHorizontal, UserRound } from "lucide-react";

const sections = [
  { title: "Konto", description: "Dane profilu, adres e-mail i podstawowe informacje.", href: "/settings/account", icon: UserRound },
  { title: "Wygląd i personalizacja", description: "Motywy, kolory, układ feedu i wygląd profilu.", href: "/settings/appearance", icon: Palette },
  { title: "Prywatność", description: "Widoczność profilu i kontrola nad odkrywaniem konta.", href: "/settings/privacy", icon: Shield },
  { title: "Bliscy znajomi", description: "Zarządzaj listą osób, które widzą Twoje publikacje dla bliskich znajomych.", href: "/settings/close-friends", icon: UserRound },
  { title: "Grupy i społeczności", description: "Odkrywaj społeczności, dołączaj do nich i twórz własne miejsca dyskusji.", href: "/communities", icon: UserRound },
  { title: "Prośby o obserwowanie", description: "Akceptuj lub odrzucaj osoby proszące o dostęp do prywatnego profilu.", href: "/settings/follow-requests", icon: ShieldCheck },
  { title: "Powiadomienia", description: "Wybierz, o czym chcesz otrzymywać informacje.", href: "/settings/notifications", icon: Bell },
  { title: "Bezpieczeństwo", description: "Zmień hasło, adres e-mail i zarządzaj sesjami.", href: "/settings/security", icon: ShieldCheck },
  { title: "Preferencje", description: "Dostosuj sposób korzystania z Lunexy.", href: "/settings/appearance#preferences", icon: SlidersHorizontal },
];

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  return <main className="mx-auto min-h-screen w-full max-w-4xl px-5 pb-24 pt-8 md:px-10 md:pt-12">
    <Link href="/home" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"><ArrowLeft size={16}/> Wróć do Lunexy</Link>
    <div className="mb-9"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Centrum konta</p><h1 className="text-3xl font-semibold tracking-tight">Ustawienia</h1><p className="mt-2 text-sm text-zinc-500">Twoje konto, Twoje zasady. Skonfiguruj Lunexę tak, jak chcesz.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">{sections.map(({title,description,href,icon:Icon})=><Link key={title} href={href} className="group flex min-h-32 items-start gap-4 rounded-2xl border border-white/10 bg-[#0b0b0b] p-5 transition hover:border-violet-400/40 hover:bg-white/[0.035]"><span className="rounded-xl border border-violet-400/20 bg-violet-400/10 p-3 text-violet-300"><Icon size={20}/></span><span className="min-w-0 flex-1"><span className="block font-semibold text-white">{title}</span><span className="mt-1 block text-sm leading-5 text-zinc-500">{description}</span></span><ChevronRight size={17} className="mt-1 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-white"/></Link>)}</div>
    <p className="mt-7 text-xs leading-5 text-zinc-600">Część ustawień jest zapisywana na Twoim koncie i synchronizowana między urządzeniami. Zmiany bezpieczeństwa wymagają potwierdzenia przez Supabase Auth.</p>
  </main>;
}