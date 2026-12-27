"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw, Save, SlidersHorizontal, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Preferences = {
  density: "compact" | "comfortable" | "spacious";
  contentWidth: "narrow" | "standard" | "wide";
  feedLayout: "single" | "wide";
  sidebarPosition: "left" | "right";
  showStories: boolean;
  showSuggestions: boolean;
  showRightPanel: boolean;
  postStyle: "classic" | "soft" | "minimal";
  fontFamily: "system" | "rounded" | "serif";
  cornerRadius: "small" | "medium" | "large";
  profileLayout: "grid" | "list";
  profileHeaderStyle: "cover" | "minimal";
  profileShowBio: boolean;
  profileShowLinks: boolean;
};
type Theme = {
  theme_name: string; mode: "dark" | "light" | "system";
  background_color: string; surface_color: string; text_color: string;
  accent_color: string; secondary_color: string; tertiary_color: string;
  gradient: string[]; preferences: Preferences;
};
const defaultPreferences: Preferences = {
  density: "comfortable", contentWidth: "standard", feedLayout: "single",
  sidebarPosition: "left", showStories: true, showSuggestions: true,
  showRightPanel: true, postStyle: "classic", fontFamily: "system",
  cornerRadius: "medium", profileLayout: "grid", profileHeaderStyle: "cover",
  profileShowBio: true, profileShowLinks: true,
};
const defaults: Theme = {
  theme_name: "Midnight", mode: "dark", background_color: "#09090b",
  surface_color: "#18181b", text_color: "#f4f4f5", accent_color: "#8b5cf6",
  secondary_color: "#38bdf8", tertiary_color: "#f472b6", gradient: [],
  preferences: defaultPreferences,
};
const presets = [
  { name: "Midnight", bg: "#09090b", surface: "#18181b", text: "#f4f4f5", accent: "#8b5cf6", secondary: "#38bdf8", tertiary: "#f472b6", mode: "dark" as const },
  { name: "Ocean", bg: "#071923", surface: "#102b38", text: "#e8f7fb", accent: "#22c1c3", secondary: "#60a5fa", tertiary: "#a78bfa", mode: "dark" as const },
  { name: "Rose", bg: "#1c1018", surface: "#2b1925", text: "#fff1f7", accent: "#f472b6", secondary: "#c084fc", tertiary: "#fb7185", mode: "dark" as const },
  { name: "Paper", bg: "#f4f4f5", surface: "#ffffff", text: "#18181b", accent: "#7c3aed", secondary: "#0284c7", tertiary: "#db2777", mode: "light" as const },
  { name: "Forest", bg: "#0d1712", surface: "#18271e", text: "#effaf1", accent: "#4ade80", secondary: "#a3e635", tertiary: "#fbbf24", mode: "dark" as const },
];
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-2 text-sm"><span className="font-medium text-zinc-300">{label}</span>{children}</label>;
}
function Select({ value, onChange, children }: { value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400">{children}</select>;
}
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-200"><span>{label}</span><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-violet-500" /></label>;
}
export default function AppearanceSettings({ initialTheme, username }: { initialTheme: Partial<Theme> | null; username: string }) {
  const [theme, setTheme] = useState<Theme>(() => ({
    ...defaults, ...(initialTheme ?? {}),
    preferences: { ...defaultPreferences, ...(initialTheme?.preferences ?? {}) },
    gradient: Array.isArray(initialTheme?.gradient) ? initialTheme.gradient : [],
  }));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const update = <K extends keyof Theme>(key: K, value: Theme[K]) => setTheme((current) => ({ ...current, [key]: value }));
  const updatePreference = <K extends keyof Preferences>(key: K, value: Preferences[K]) => setTheme((current) => ({ ...current, preferences: { ...current.preferences, [key]: value } }));
  const previewStyle = useMemo(() => ({ background: theme.background_color, color: theme.text_color, borderColor: theme.accent_color }), [theme.background_color, theme.text_color, theme.accent_color]);
  function applyPreset(p: typeof presets[number]) {
    setTheme((current) => ({ ...current, theme_name: p.name, mode: p.mode, background_color: p.bg, surface_color: p.surface, text_color: p.text, accent_color: p.accent, secondary_color: p.secondary, tertiary_color: p.tertiary }));
  }
  async function save() {
    const supabase = createClient();
    if (!supabase) { setMessage("Brak konfiguracji połączenia z bazą."); return; }
    setSaving(true); setMessage("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setMessage("Sesja wygasła. Zaloguj się ponownie."); setSaving(false); return; }
    const { error } = await supabase.from("user_themes").upsert({
      user_id: user.id, theme_name: theme.theme_name.slice(0, 40), mode: theme.mode,
      background_color: theme.background_color, surface_color: theme.surface_color,
      text_color: theme.text_color, accent_color: theme.accent_color,
      secondary_color: theme.secondary_color, tertiary_color: theme.tertiary_color,
      gradient: theme.gradient, preferences: theme.preferences, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    setSaving(false);
    setMessage(error ? "Błąd zapisu: " + error.message : "Ustawienia zapisane na Twoim koncie.");
  }
  function reset() { setTheme(defaults); setMessage("Przywrócono domyślne wartości. Zapisz, aby je utrwalić."); }
  const colors = [
    ["background_color", "Tło strony"], ["surface_color", "Powierzchnie i karty"],
    ["text_color", "Tekst"], ["accent_color", "Kolor główny"],
    ["secondary_color", "Kolor dodatkowy"], ["tertiary_color", "Kolor wyróżnienia"],
  ] as const;
  return <main className="min-h-screen bg-[#09090b] px-4 py-6 text-zinc-100 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><Link href="/home" className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"><ArrowLeft size={16}/> Wróć do Lunexy</Link><div className="flex items-center gap-3"><div className="rounded-xl bg-violet-500/15 p-3 text-violet-300"><SlidersHorizontal size={23}/></div><div><h1 className="text-2xl font-semibold sm:text-3xl">Wygląd i personalizacja</h1><p className="mt-1 text-sm text-zinc-400">Stwórz własną przestrzeń, @{username}.</p></div></div></div><div className="flex gap-2"><button onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm"><RotateCcw size={16}/> Resetuj</button><button disabled={saving} onClick={save} className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save size={16}/>{saving ? "Zapisywanie..." : "Zapisz zmiany"}</button></div></header>
    {message && <p role="status" className="mb-5 rounded-xl border border-violet-400/20 bg-violet-400/10 px-4 py-3 text-sm text-violet-100">{message}</p>}
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"><div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><div className="mb-5 flex items-center gap-2"><Sparkles size={18} className="text-violet-300"/><h2 className="text-lg font-semibold">Gotowe motywy</h2></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{presets.map((p) => <button key={p.name} onClick={() => applyPreset(p)} className={"rounded-xl border p-3 text-left " + (theme.theme_name === p.name ? "border-violet-400 bg-violet-400/10" : "border-white/10 hover:border-white/30")}><div className="mb-3 flex h-10 overflow-hidden rounded-lg"><span className="flex-1" style={{background:p.bg}}/><span className="flex-1" style={{background:p.surface}}/><span className="flex-1" style={{background:p.accent}}/></div><span className="text-sm font-medium">{p.name}</span></button>)}</div></section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="mb-5 text-lg font-semibold">Kolory i motyw</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Nazwa motywu"><input value={theme.theme_name} maxLength={40} onChange={(e)=>update("theme_name",e.target.value)} className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm"/></Field><Field label="Tryb"><Select value={theme.mode} onChange={(v)=>update("mode",v as Theme["mode"])}><option value="dark">Ciemny</option><option value="light">Jasny</option><option value="system">Zgodny z systemem</option></Select></Field>{colors.map(([key,label])=><Field key={key} label={label}><div className="flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2"><input type="color" value={theme[key]} onChange={(e)=>update(key,e.target.value)} className="h-8 w-10 cursor-pointer bg-transparent"/><span className="font-mono text-xs text-zinc-400">{theme[key]}</span></div></Field>)}</div></section>
      <section id="preferences" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="mb-5 text-lg font-semibold">Układ platformy</h2><div className="grid gap-4 sm:grid-cols-2">
        <Field label="Gęstość"><Select value={theme.preferences.density} onChange={(v)=>updatePreference("density",v as Preferences["density"])}><option value="compact">Kompaktowy</option><option value="comfortable">Wygodny</option><option value="spacious">Przestronny</option></Select></Field>
        <Field label="Szerokość treści"><Select value={theme.preferences.contentWidth} onChange={(v)=>updatePreference("contentWidth",v as Preferences["contentWidth"])}><option value="narrow">Wąska</option><option value="standard">Standardowa</option><option value="wide">Szeroka</option></Select></Field>
        <Field label="Układ feedu"><Select value={theme.preferences.feedLayout} onChange={(v)=>updatePreference("feedLayout",v as Preferences["feedLayout"])}><option value="single">Pojedyncza kolumna</option><option value="wide">Szeroki feed</option></Select></Field>
        <Field label="Pozycja menu"><Select value={theme.preferences.sidebarPosition} onChange={(v)=>updatePreference("sidebarPosition",v as Preferences["sidebarPosition"])}><option value="left">Lewa strona</option><option value="right">Prawa strona</option></Select></Field>
        <Field label="Styl postów"><Select value={theme.preferences.postStyle} onChange={(v)=>updatePreference("postStyle",v as Preferences["postStyle"])}><option value="classic">Klasyczny</option><option value="soft">Miękkie karty</option><option value="minimal">Minimalistyczny</option></Select></Field>
        <Field label="Typografia"><Select value={theme.preferences.fontFamily} onChange={(v)=>updatePreference("fontFamily",v as Preferences["fontFamily"])}><option value="system">Systemowa</option><option value="rounded">Zaokrąglona</option><option value="serif">Szeryfowa</option></Select></Field>
        <Field label="Zaokrąglenia"><Select value={theme.preferences.cornerRadius} onChange={(v)=>updatePreference("cornerRadius",v as Preferences["cornerRadius"])}><option value="small">Małe</option><option value="medium">Średnie</option><option value="large">Duże</option></Select></Field>
      </div><div className="mt-5 grid gap-2 sm:grid-cols-2"><Toggle label="Pokazuj relacje" checked={theme.preferences.showStories} onChange={(v)=>updatePreference("showStories",v)}/><Toggle label="Pokazuj panel boczny" checked={theme.preferences.showRightPanel} onChange={(v)=>updatePreference("showRightPanel",v)}/><Toggle label="Pokazuj propozycje profili" checked={theme.preferences.showSuggestions} onChange={(v)=>updatePreference("showSuggestions",v)}/></div></section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="mb-5 text-lg font-semibold">Wygląd profilu</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Układ postów"><Select value={theme.preferences.profileLayout} onChange={(v)=>updatePreference("profileLayout",v as Preferences["profileLayout"])}><option value="grid">Siatka</option><option value="list">Lista</option></Select></Field><Field label="Nagłówek profilu"><Select value={theme.preferences.profileHeaderStyle} onChange={(v)=>updatePreference("profileHeaderStyle",v as Preferences["profileHeaderStyle"])}><option value="cover">Ze zdjęciem w tle</option><option value="minimal">Minimalistyczny</option></Select></Field></div><div className="mt-5 grid gap-2 sm:grid-cols-2"><Toggle label="Pokazuj bio" checked={theme.preferences.profileShowBio} onChange={(v)=>updatePreference("profileShowBio",v)}/><Toggle label="Pokazuj linki" checked={theme.preferences.profileShowLinks} onChange={(v)=>updatePreference("profileShowLinks",v)}/></div><p className="mt-4 text-xs leading-5 text-zinc-500">Preferencje profilu zapisują się na koncie. Zostaną wykorzystane przez rozbudowany widok profilu.</p></section>
    </div><aside className="h-fit lg:sticky lg:top-6"><div className="rounded-2xl border p-4" style={previewStyle}><div className="mb-4 flex items-center justify-between"><span className="text-lg font-bold">lunexa.</span><span className="rounded-full px-2 py-1 text-[10px]" style={{background:theme.accent_color,color:"#fff"}}>{theme.theme_name}</span></div><div className="mb-4 rounded-xl p-4" style={{background:theme.surface_color}}><div className="mb-3 flex items-center gap-2"><div className="h-8 w-8 rounded-full" style={{background:theme.secondary_color}}/><div><div className="text-xs font-semibold">@{username}</div><div className="text-[10px] opacity-60">Twoja przestrzeń</div></div></div><div className="mb-2 text-sm font-semibold">Twój świat. Twoje zasady.</div><div className="text-xs leading-5 opacity-70">Tak może wyglądać Twoja Lunexa po zapisaniu ustawień.</div><button className="mt-4 rounded-full px-4 py-2 text-xs font-semibold text-white" style={{background:theme.accent_color}}>Przykładowy przycisk</button></div><div className="flex gap-2"><span className="h-2 flex-1 rounded-full" style={{background:theme.accent_color}}/><span className="h-2 flex-1 rounded-full" style={{background:theme.secondary_color}}/><span className="h-2 flex-1 rounded-full" style={{background:theme.tertiary_color}}/></div><p className="mt-3 text-[10px] opacity-60">Podgląd motywu · {theme.mode}</p></div><p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-5 text-zinc-400">Zmiany są przypisane do konta i dostępne po zalogowaniu na innym urządzeniu.</p></aside></div>
  </div></main>;
}
