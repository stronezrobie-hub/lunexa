"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { MapPin, Search, X, LoaderCircle } from "lucide-react";

type Place = {
  id: string;
  name: string;
  detail: string;
  latitude: number;
  longitude: number;
};

export default function PlaceSearch({ onSelect }: { onSelect: (place: { latitude: number; longitude: number; name: string; detail: string }) => void }) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("all");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try { const stored = JSON.parse(window.localStorage.getItem("lunexa-map-searches") || "[]"); setRecentSearches(Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string").slice(0, 5) : []); } catch { setRecentSearches([]); }
  }, []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2 || loading) return;
    setLoading(true);
    setError("");
    setPlaces([]);
    try {
      const params = new URLSearchParams({ q: value, category });
      const response = await fetch("/api/map/search?" + params.toString(), {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(16000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "search_unavailable");
      const results: Place[] = (data.features ?? []).map((feature: any, index: number) => {
        const properties = feature.properties ?? {};
        const parts = [properties.street, properties.housenumber, properties.postcode, properties.city || properties.town || properties.village, properties.state, properties.country].filter(Boolean);
        return {
          id: String(properties.osm_id ?? properties.name ?? index) + "-" + index,
          name: properties.name || properties.street || properties.city || properties.locality || "Znalezione miejsce",
          detail: parts.join(", ") || properties.country || "OpenStreetMap",
          longitude: Number(feature.geometry.coordinates[0]),
          latitude: Number(feature.geometry.coordinates[1]),
        };
      }).filter((place: Place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude));
      setPlaces(results.slice(0, 6));
      const nextRecent = [value, ...recentSearches.filter((item) => item.toLocaleLowerCase("pl-PL") !== value.toLocaleLowerCase("pl-PL"))].slice(0, 5);
      setRecentSearches(nextRecent);
      try { window.localStorage.setItem("lunexa-map-searches", JSON.stringify(nextRecent)); } catch { /* local history is optional */ }
      if (results.length === 0) setError("Nie znaleziono miejsca. Spróbuj wpisać dokładniejszą nazwę lub adres.");
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "";
      setError(reason === "search_unavailable" || reason === "TimeoutError"
        ? "Wyszukiwanie jest chwilowo niedostępne. Spróbuj ponownie."
        : "Nie udało się pobrać wyników. Sprawdź połączenie i spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lunexa-map-search absolute left-3 right-[108px] top-[calc(env(safe-area-inset-top)+10px)] z-30 w-auto sm:left-1/2 sm:right-auto sm:top-4 sm:w-[min(440px,calc(100%-180px))] sm:-translate-x-1/2">
      <div className="lunexa-map-search-surface rounded-full border border-white/90 bg-white/95 p-1.5 text-[#222832] shadow-[0_4px_22px_rgba(0,0,0,0.16)] backdrop-blur-2xl transition focus-within:border-[#3478f6]/50 focus-within:shadow-[0_0_0_3px_rgba(52,120,246,0.12)]">
      <form onSubmit={search} className="flex min-h-11 items-center gap-2.5 px-2.5">
        <Search size={17} className="shrink-0 text-[#737b88]" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Znajdź miejsce lub adres" placeholder="Znajdź miejsce lub adres..." className="min-w-0 flex-1 bg-transparent text-[14px] text-[#202630] outline-none placeholder:text-[#7c8490]" />
        {query && <button type="button" onClick={() => { setQuery(""); setPlaces([]); setError(""); }} aria-label="Wyczyść wyszukiwanie" className="flex h-11 w-11 items-center justify-center rounded-full text-[#7c8490] hover:bg-black/5 hover:text-[#202630]"><X size={14}/></button>}
        <button type="submit" disabled={loading || query.trim().length < 2} aria-label="Szukaj miejsca" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#3478f6] text-white transition hover:brightness-110 disabled:opacity-40">{loading ? <LoaderCircle size={15} className="animate-spin"/> : <Search size={15}/>}</button>
      </form>
      <div className="hidden items-center justify-between gap-2 px-2 pb-1 pt-2 sm:flex"><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Kategoria miejsca" className="max-w-[150px] rounded-lg border border-black/[0.08] bg-white px-2 py-1.5 text-[10px] text-[#444b55] outline-none"><option value="all">Wszystkie miejsca</option><option value="food">Restauracje</option><option value="coffee">Kawiarnie</option><option value="shopping">Sklepy</option><option value="sightseeing">Atrakcje</option></select><span className="text-[9px] text-[#7b8490]">Photon · OpenStreetMap</span></div>
      </div>
      {query.trim().length === 0 && recentSearches.length > 0 && <div className="mt-2 rounded-2xl border border-white bg-white/95 p-3 text-[#242a33] shadow-xl backdrop-blur-xl"><p className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-[#7d8590]">Ostatnie wyszukiwania</p><div className="flex flex-wrap gap-1.5">{recentSearches.map((item) => <button key={item} type="button" onClick={() => setQuery(item)} className="rounded-full border border-black/10 bg-black/[0.035] px-2.5 py-1.5 text-[10px] text-[#444b55] hover:bg-black/[0.08]">{item}</button>)}</div></div>}
      {(places.length > 0 || error) && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-white bg-white/[0.98] text-[#202630] shadow-[0_12px_36px_rgba(0,0,0,0.18)] backdrop-blur-2xl">
          {places.map((place) => (
            <button key={place.id} type="button" onClick={() => { onSelect({ latitude: place.latitude, longitude: place.longitude, name: place.name, detail: place.detail }); setQuery(place.name); setPlaces([]); setError(""); }} className="flex min-h-14 w-full items-start gap-3 border-b border-black/[0.07] px-4 py-3.5 text-left last:border-0 hover:bg-black/[0.035]">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#3478f6]"/>
              <span className="min-w-0"><span className="block truncate text-xs font-semibold">{place.name}</span><span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-[#747d89]">{place.detail}</span></span>
            </button>
          ))}
          {error && <p role="status" className="px-3 py-3 text-xs text-[#747d89]">{error}</p>}
          <p className="border-t border-black/[0.07] px-4 py-2.5 text-[9px] text-[#7b8490]">Wyniki wyszukiwania: OpenStreetMap · Photon</p>
        </div>
      )}
    </div>
  );
}
