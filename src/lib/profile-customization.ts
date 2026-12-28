export type BannerStyle = "natural" | "dim" | "blur" | "vignette";
export type ProfileBackground = "aurora" | "midnight-grid" | "obsidian-flow" | "soft-mesh" | "minimal" | "photo";
export type ProfileNameStyle = "clean" | "cloud" | "gradient" | "glow" | "outlined" | "retro-tag";
export type ProfileNameFont = "sans" | "mono" | "serif";
export type ProfileSection = "pinned" | "posts" | "saved" | "about" | "links" | "badges" | "music";

export type ProfileCustomization = {
  accent: string;
  bannerPositionY: number;
  bannerStyle: BannerStyle;
  background: ProfileBackground;
  nameStyle: ProfileNameStyle;
  nameFont: ProfileNameFont;
  layout: "grid" | "list";
  visibleSections: Record<ProfileSection, boolean>;
  music: { url: string; title: string; artist: string };
};

export const DEFAULT_PROFILE_CUSTOMIZATION: ProfileCustomization = {
  accent: "#8B83FF",
  bannerPositionY: 50,
  bannerStyle: "natural",
  background: "aurora",
  nameStyle: "clean",
  nameFont: "sans",
  layout: "grid",
  visibleSections: {
    pinned: true,
    posts: true,
    saved: true,
    about: true,
    links: true,
    badges: false,
    music: false,
  },
  music: { url: "", title: "", artist: "" },
};

export const PROFILE_BANNER_PRESETS = [
  { id: "aurora", label: "Aurora", description: "Spokojne, wielowarstwowe światło." },
  { id: "midnight-grid", label: "Siatka północy", description: "Delikatna, geometryczna struktura." },
  { id: "obsidian-flow", label: "Obsydianowy przepływ", description: "Ciemne, płynne przejścia." },
  { id: "soft-mesh", label: "Miękka siatka", description: "Subtelne, rozproszone plamy koloru." },
  { id: "minimal", label: "Minimalne", description: "Jednolite, spokojne tło." },
] as const;

export const PROFILE_NAME_PRESETS = [
  { id: "clean", label: "Klasyczna biel" },
  { id: "cloud", label: "Szklana chmurka" },
  { id: "gradient", label: "Kolor akcentu" },
  { id: "glow", label: "Miękka poświata" },
  { id: "outlined", label: "Obwódka" },
  { id: "retro-tag", label: "Etykieta retro" },
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const oneOf = <T extends string>(value: unknown, values: readonly T[], fallback: T): T =>
  typeof value === "string" && values.includes(value as T) ? value as T : fallback;
const validAccent = (value: unknown): string =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : DEFAULT_PROFILE_CUSTOMIZATION.accent;

/** Odporny parser JSONB. Obsługuje też wcześniejsze klucze z user_themes.preferences. */
export function parseProfileCustomization(value: unknown): ProfileCustomization {
  const source = isRecord(value) ? value : {};
  const oldSections = isRecord(source.visibleSections) ? source.visibleSections : {};
  const defaults = DEFAULT_PROFILE_CUSTOMIZATION;
  const rawPosition = Number(source.bannerPositionY);
  const rawMusic = isRecord(source.music) ? source.music : {};
  return {
    accent: validAccent(source.accent ?? source.profileAccent),
    bannerPositionY: Number.isFinite(rawPosition) ? Math.min(100, Math.max(0, rawPosition)) : defaults.bannerPositionY,
    bannerStyle: oneOf(source.bannerStyle, ["natural", "dim", "blur", "vignette"] as const, defaults.bannerStyle),
    background: oneOf(source.background ?? source.profileBackground, ["aurora", "midnight-grid", "obsidian-flow", "soft-mesh", "minimal", "photo"] as const, defaults.background),
    nameStyle: oneOf(source.nameStyle, ["clean", "cloud", "gradient", "glow", "outlined", "retro-tag"] as const, defaults.nameStyle),
    nameFont: oneOf(source.nameFont, ["sans", "mono", "serif"] as const, defaults.nameFont),
    layout: oneOf(source.layout ?? source.profileLayout, ["grid", "list"] as const, defaults.layout),
    visibleSections: {
      pinned: typeof oldSections.pinned === "boolean" ? oldSections.pinned : defaults.visibleSections.pinned,
      posts: typeof oldSections.posts === "boolean" ? oldSections.posts : defaults.visibleSections.posts,
      saved: typeof oldSections.saved === "boolean" ? oldSections.saved : defaults.visibleSections.saved,
      about: typeof oldSections.about === "boolean" ? oldSections.about : defaults.visibleSections.about,
      links: typeof oldSections.links === "boolean" ? oldSections.links : defaults.visibleSections.links,
      badges: typeof oldSections.badges === "boolean" ? oldSections.badges : defaults.visibleSections.badges,
      music: typeof oldSections.music === "boolean" ? oldSections.music : defaults.visibleSections.music,
    },
    music: {
      url: typeof rawMusic.url === "string" && /^https:\/\//i.test(rawMusic.url) ? rawMusic.url.slice(0, 2048) : "",
      title: typeof rawMusic.title === "string" ? rawMusic.title.slice(0, 120) : "",
      artist: typeof rawMusic.artist === "string" ? rawMusic.artist.slice(0, 120) : "",
    },
  };
}
