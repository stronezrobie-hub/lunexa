"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { MapPin, Search, X, LoaderCircle } from "lucide-react";

type Place = {
  id: string;
  name: string;
  detail: string;
  latitude: number;
  longitude: number;
};

export default function PlaceSearch({ onSelect }: { onSelect: (point: { latitude: number; longitude: number }) => void }) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2 || loading) return;
    setLoading(true);
    setError("");
    setPlaces([]);
    try {
      const response = await fetch("https://photon.komoot.io/api/?q=" + encodeURIComponent(value) + "&limit=6&lang=pl", {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Nie udało się wyszukać miejsca.");
      const data = await response.json();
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
      setPlaces(results);
      if (results.length === 0) setError("Nie znaleziono miejsca. Spróbuj wpisać dokładniejszą nazwę lub adres.");
    } catch {
      setError("Wyszukiwanie jest chwilowo niedostępne. Spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="absolute left-4 right-16 top-[72px] z-30 w-auto sm:left-1/2 sm:right-auto sm:top-4 sm:w-[min(440px,calc(100%-180px))] sm:-translate-x-1/2">
      <form onSubmit={search} className="flex h-12 items-center gap-2.5 rounded-2xl border border-white/15 bg-[#101522]/90 px-4 text-white shadow-[0_14px_40px_rgba(0,0,0,0.42)] backdrop-blur-2xl transition focus-within:border-[#a69eff]/50 focus-within:shadow-[0_0_0_3px_rgba(139,131,255,0.12)]">
        <MapPin size={16} className="shrink-0 text-[#aaa2ff]" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Znajdź miejsce lub adres" placeholder="Znajdź miejsce lub adres..." className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-[#82899b]" />
        {query && <button type="button" onClick={() => { setQuery(""); setPlaces([]); setError(""); }} aria-label="Wyczyść wyszukiwanie" className="rounded-md p-1 text-white/55 hover:bg-white/10 hover:text-white"><X size={14}/></button>}
        <button type="submit" disabled={loading || query.trim().length < 2} aria-label="Szukaj miejsca" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#aaa3ff] to-[#8278ff] text-[#11121b] transition hover:brightness-110 disabled:opacity-40">{loading ? <LoaderCircle size={15} className="animate-spin"/> : <Search size={15}/>}</button>
      </form>
      {(places.length > 0 || error) && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#101522]/[0.97] text-white shadow-[0_20px_55px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
          {places.map((place) => (
            <button key={place.id} type="button" onClick={() => { onSelect({ latitude: place.latitude, longitude: place.longitude }); setQuery(place.name); setPlaces([]); setError(""); }} className="flex w-full items-start gap-3 border-b border-white/[0.07] px-4 py-3.5 text-left last:border-0 hover:bg-white/[0.06]">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#aaa2ff]"/>
              <span className="min-w-0"><span className="block truncate text-xs font-semibold">{place.name}</span><span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-[#9299aa]">{place.detail}</span></span>
            </button>
          ))}
          {error && <p role="status" className="px-3 py-3 text-xs text-[#777b88]">{error}</p>}
          <p className="border-t border-white/[0.07] px-4 py-2.5 text-[9px] text-[#747d91]">Wyniki wyszukiwania: OpenStreetMap · Photon</p>
        </div>
      )}
    </div>
  );
}
