"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
      className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#D1D1D6] transition hover:border-white/40 hover:text-white disabled:opacity-50"
    >
      {busy ? "Wylogowywanie..." : "Wyloguj się"}
    </button>
  );
}
