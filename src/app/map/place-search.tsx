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
    <div className="absolute left-4 right-4 top-[72px] z-30 w-auto sm:left-1/2 sm:right-auto sm:top-4 sm:w-[min(420px,calc(100%-180px))] sm:-translate-x-1/2">
      <form onSubmit={search} className="flex h-11 items-center gap-2 rounded-xl border border-white/80 bg-white/95 px-3 text-[#20232c] shadow-[0_12px_35px_rgba(24,30,40,0.2)] backdrop-blur-xl">
        <MapPin size={16} className="shrink-0 text-[#7167e8]" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Znajdź miejsce lub adres" placeholder="Znajdź miejsce lub adres..." className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#858995]" />
        {query && <button type="button" onClick={() => { setQuery(""); setPlaces([]); setError(""); }} aria-label="Wyczyść wyszukiwanie" className="rounded-md p-1 text-[#777b88] hover:bg-black/5"><X size={14}/></button>}
        <button type="submit" disabled={loading || query.trim().length < 2} aria-label="Szukaj miejsca" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#8178ff] text-white transition hover:bg-[#7167e8] disabled:opacity-40">{loading ? <LoaderCircle size={15} className="animate-spin"/> : <Search size={15}/>}</button>
      </form>
      {(places.length > 0 || error) && (
        <div className="mt-2 overflow-hidden rounded-xl border border-[#e5e5e9] bg-white text-[#20232c] shadow-[0_16px_40px_rgba(24,30,40,0.22)]">
          {places.map((place) => (
            <button key={place.id} type="button" onClick={() => { onSelect({ latitude: place.latitude, longitude: place.longitude }); setQuery(place.name); setPlaces([]); setError(""); }} className="flex w-full items-start gap-3 border-b border-[#ececf0] px-3 py-3 text-left last:border-0 hover:bg-[#f4f2ff]">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#7167e8]"/>
              <span className="min-w-0"><span className="block truncate text-xs font-semibold">{place.name}</span><span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-[#777b88]">{place.detail}</span></span>
            </button>
          ))}
          {error && <p role="status" className="px-3 py-3 text-xs text-[#777b88]">{error}</p>}
          <p className="border-t border-[#ececf0] px-3 py-2 text-[9px] text-[#9296a0]">Wyniki wyszukiwania: OpenStreetMap · Photon</p>
        </div>
      )}
    </div>
  );
}
