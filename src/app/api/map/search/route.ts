import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<string, string> = {
  food: "restauracja",
  coffee: "kawiarnia",
  shopping: "sklep",
  sightseeing: "atrakcja turystyczna",
};

let lastNominatimRequestAt = 0;

async function searchPhoton(query: string, category: string) {
  const params = new URLSearchParams({ q: query, limit: "12", lang: "pl" });
  const tags: Record<string, string> = {
    food: "amenity:restaurant",
    coffee: "amenity:cafe",
    shopping: "shop",
    sightseeing: "tourism:attraction",
  };
  if (tags[category]) params.set("osm_tag", tags[category]);

  const response = await fetch("https://photon.komoot.io/api/?" + params.toString(), {
    headers: { Accept: "application/geo+json, application/json" },
    signal: AbortSignal.timeout(6500),
    next: { revalidate: 60 },
  });
  if (!response.ok) throw new Error("Photon returned " + response.status);
  const data = await response.json();
  if (!Array.isArray(data.features)) throw new Error("Photon returned an invalid response");
  return data.features;
}

async function searchNominatim(query: string, category: string) {
  // Nominatim's public service asks applications to stay at or below one request per second.
  const wait = Math.max(0, 1100 - (Date.now() - lastNominatimRequestAt));
  if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
  lastNominatimRequestAt = Date.now();

  const fallbackQuery = [CATEGORY_LABELS[category], query].filter(Boolean).join(" ");
  const params = new URLSearchParams({
    q: fallbackQuery,
    format: "geojson",
    addressdetails: "1",
    limit: "8",
  });
  const response = await fetch("https://nominatim.openstreetmap.org/search?" + params.toString(), {
    headers: {
      Accept: "application/geo+json",
      "Accept-Language": "pl",
      "User-Agent": "Lunexa/0.1 map-search",
    },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Nominatim returned " + response.status);
  const data = await response.json();
  if (!Array.isArray(data.features)) throw new Error("Nominatim returned an invalid response");

  return data.features.map((feature: any) => {
    const address = feature.properties?.address ?? {};
    return {
      type: "Feature",
      geometry: feature.geometry,
      properties: {
        osm_id: feature.properties?.osm_id,
        name: feature.properties?.name || feature.properties?.namedetails?.name || feature.properties?.display_name?.split(",")[0],
        street: address.road,
        housenumber: address.house_number,
        postcode: address.postcode,
        city: address.city || address.town || address.village || address.municipality,
        state: address.state,
        country: address.country,
      },
    };
  });
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const query = (request.nextUrl.searchParams.get("q") || "").trim();
  const category = request.nextUrl.searchParams.get("category") || "all";
  if (query.length < 2 || query.length > 120) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }
  if (!["all", ...Object.keys(CATEGORY_LABELS)].includes(category)) {
    return NextResponse.json({ error: "invalid_category" }, { status: 400 });
  }

  try {
    let features: any[] = [];
    try {
      features = await searchPhoton(query, category);
    } catch {
      // Photon can be temporarily unavailable; try the OpenStreetMap fallback below.
    }

    if (features.length === 0) {
      features = await searchNominatim(query, category);
    }

    return NextResponse.json(
      { features, provider: features.length ? "openstreetmap" : "none" },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "search_unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
