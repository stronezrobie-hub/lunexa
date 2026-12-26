"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      className="flex w-full items-center gap-4 rounded-lg px-3 py-3.5 text-left text-[15px] text-[#a8a8a8] transition-colors hover:bg-[#121212] hover:text-white disabled:cursor-wait disabled:opacity-50"
    >
      <LogOut size={22} strokeWidth={1.7} />
      <span>{busy ? "Wylogowywanie..." : "Wyloguj się"}</span>
    </button>
  );
}
