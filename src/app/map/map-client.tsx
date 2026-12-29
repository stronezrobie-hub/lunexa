"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, LocateFixed, Navigation, ShieldCheck, Users, Clock3, X, Plus, Minus, RefreshCw, Radio, LockKeyhole, Maximize2, Minimize2, Focus, CarFront, Route as RouteIcon, XCircle, Bell, Home, MessageCircle, UserRound, Bookmark, CalendarDays } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import PlaceSearch from "./place-search";
import MapSocialTools, { type MapMapItem } from "./map-social-tools";

type Friend = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  latitude: number | null;
  longitude: number | null;
  updated_at: string | null;
};

type Coordinate = { latitude: number; longitude: number };
type Tile = { key: string; url: string; fallbackUrl: string; left: number; top: number };
type DrivingStep = { instruction: string; distance: number; duration: number; location: Coordinate };
type DrivingRoute = { coordinates: Coordinate[]; distance: number; duration: number; steps: DrivingStep[] };

const TILE_SIZE = 256;
const INITIAL_CENTER = { latitude: 51.8194, longitude: 19.3038 };

function project({ latitude, longitude }: Coordinate, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const lat = Math.max(-85.0511, Math.min(85.0511, latitude));
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function unproject(x: number, y: number, zoom: number): Coordinate {
  const scale = TILE_SIZE * 2 ** zoom;
  const longitude = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const latitude = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return { latitude, longitude };
}

function formatDistance(meters: number) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1).replace(".", ",")} km` : `${Math.round(meters)} m`;
}
function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} godz. ${rest} min` : `${hours} godz.`;
}
function distanceBetween(a: Coordinate, b: Coordinate) {
  const rad = (value: number) => value * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude), dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
function maneuverText(type: string, modifier?: string, road?: string) {
  const directions: Record<string, string> = {
    depart: "Ruszaj", turn: "Skręć", "new name": "Kontynuuj", continue: "Jedź dalej",
    merge: "Włącz się", "on ramp": "Wjedź na łącznicę", "off ramp": "Zjedź z łącznicy",
    fork: "Na rozwidleniu", "end of road": "Na końcu drogi", "use lane": "Zajmij pas",
    roundabout: "Na rondzie", rotary: "Na rondzie", arrive: "Dotrzesz do celu",
    "exit roundabout": "Zjedź z ronda", notification: "Kontynuuj",
  };
  const modifiers: Record<string, string> = {
    left: "w lewo", right: "w prawo", straight: "prosto", slight_left: "lekko w lewo",
    slight_right: "lekko w prawo", sharp_left: "ostro w lewo", sharp_right: "ostro w prawo",
    uturn: "zawróć",
  };
  const base = directions[type] || "Kontynuuj";
  const direction = modifier ? modifiers[modifier] : "";
  return [base, direction, road ? `w ${road}` : ""].filter(Boolean).join(" ");
}

function timeAgo(value: string | null) {
  if (!value) return "Brak aktualnej lokalizacji";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "Teraz";
  if (minutes === 1) return "Minutę temu";
  return `${minutes} min temu`;
}

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 15000,
      timeout: 20000,
    });
  });
}

export default function MapClient({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [center, setCenter] = useState<Coordinate>(INITIAL_CENTER);
  const [myPosition, setMyPosition] = useState<Coordinate | null>(null);
  const [zoom, setZoom] = useState(14);
  const [viewport, setViewport] = useState({ width: 900, height: 620 });
  const [friends, setFriends] = useState<Friend[]>([]);
  const [mapItems, setMapItems] = useState<MapMapItem[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<{ latitude: number; longitude: number; name: string; detail: string } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [mapVisibility, setMapVisibility] = useState<"mutuals" | "selected" | "nobody">("mutuals");
  const [shareDuration, setShareDuration] = useState("0");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [showOnlyOnline, setShowOnlyOnline] = useState(false);
  const [friendQuery, setFriendQuery] = useState("");
  const [mapExpanded, setMapExpanded] = useState(false);
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const [fallbackTiles, setFallbackTiles] = useState<Set<string>>(() => new Set());
  const [drivingRoute, setDrivingRoute] = useState<DrivingRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [navigationActive, setNavigationActive] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const navWatchId = useRef<number | null>(null);
  const watchId = useRef<number | null>(null);
  const heartbeatId = useRef<ReturnType<typeof setInterval> | null>(null);
  const expiryId = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{ x: number; y: number; worldX: number; worldY: number } | null>(null);
  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const lastSentAt = useRef(0);

  const refreshFriends = useCallback(async () => {
    if (!supabase) return;
    const [{ data: following }, { data: followers }] = await Promise.all([
      supabase.from("follows").select("following_id").eq("follower_id", userId),
      supabase.from("follows").select("follower_id").eq("following_id", userId),
    ]);
    const followerIds = new Set((followers ?? []).map((row: any) => row.follower_id));
    const mutualIds = [...new Set((following ?? []).map((row: any) => row.following_id))]
      .filter((id) => followerIds.has(id) && id !== userId);

    if (mutualIds.length === 0) {
      setFriends([]);
      setLoadingFriends(false);
      return;
    }

    const [{ data: profiles }, { data: locations }] = await Promise.all([
      supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", mutualIds),
      supabase.from("friend_locations").select("user_id,latitude,longitude,updated_at").in("user_id", mutualIds),
    ]);
    const locationByUser = new Map((locations ?? []).map((location: any) => [location.user_id, location]));
    const nextFriends = (profiles ?? []).map((profile: any) => {
      const location = locationByUser.get(profile.id) as any;
      return {
        id: profile.id,
        username: profile.username,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        updated_at: location?.updated_at ?? null,
      };
    });
    setFriends(nextFriends);
    setLoadingFriends(false);
  }, [supabase, userId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const latitude = Number(params.get("lat"));
    const longitude = Number(params.get("lng"));
    const name = params.get("place");
    const detail = params.get("detail") || "";
    if (Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
      setCenter({ latitude, longitude });
      setZoom(15);
      if (name) setSelectedPlace({ latitude, longitude, name, detail });
    }
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const node = mapRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setViewport({ width: Math.max(320, rect.width), height: Math.max(420, rect.height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const staleBefore = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    void supabase.from("friend_locations").delete().eq("user_id", userId).lt("updated_at", staleBefore);
    void supabase.from("map_privacy_settings").select("visibility,share_enabled,active_until").eq("user_id", userId).maybeSingle().then(({ data }) => {
      if (data?.visibility === "mutuals" || data?.visibility === "selected" || data?.visibility === "nobody") setMapVisibility(data.visibility);
    });
  }, [supabase, userId]);

  const updateMapVisibility = async (value: "mutuals" | "selected" | "nobody") => {
    setMapVisibility(value);
    if (!supabase) return;
    const activeUntil = sharing && shareDuration !== "0" ? new Date(Date.now() + Number(shareDuration) * 60000).toISOString() : null;
    const { error } = await supabase.from("map_privacy_settings").upsert({ user_id: userId, visibility: value, share_enabled: sharing, active_until: activeUntil, updated_at: new Date().toISOString() });
    if (error) setNotice("Nie udało się zapisać ustawień prywatności mapy.");
  };

  useEffect(() => {
    void refreshFriends();

    // Realtime keeps the map responsive when a friend starts or stops sharing.
    // The polling fallback remains in place for projects where Realtime is not enabled.
    const channel = supabase?.channel("lunexa-map-locations-" + userId)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "friend_locations",
      }, () => {
        void refreshFriends();
      })
      .subscribe();

    const interval = setInterval(() => void refreshFriends(), 45000);
    return () => {
      clearInterval(interval);
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [refreshFriends, supabase, userId]);

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation?.clearWatch(watchId.current);
    if (heartbeatId.current) clearInterval(heartbeatId.current);
    if (expiryId.current) clearTimeout(expiryId.current);
  }, []);

  const sendPosition = useCallback(async (position: GeolocationPosition, recenter = false) => {
    if (!supabase) return false;
    const now = Date.now();
    if (now - lastSentAt.current < 12000) return true;
    lastSentAt.current = now;
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const { error } = await supabase.from("friend_locations").upsert({
      user_id: userId,
      latitude,
      longitude,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) {
      setNotice("Nie udało się odświeżyć lokalizacji. Sprawdź połączenie.");
      return false;
    }
    setMyPosition({ latitude, longitude });
    if (recenter) {
      setCenter({ latitude, longitude });
      setZoom((value) => Math.max(value, 14));
    }
    setNotice("");
    void refreshFriends();
    return true;
  }, [supabase, userId, refreshFriends]);

  const scheduleShareExpiry = (duration: string) => {
    if (expiryId.current) clearTimeout(expiryId.current);
    expiryId.current = duration === "0" ? null : setTimeout(() => { void stopSharing(); }, Number(duration) * 60000);
  };

  const changeShareDuration = async (duration: string) => {
    setShareDuration(duration);
    if (!sharing || !supabase) return;
    const activeUntil = duration === "0" ? null : new Date(Date.now() + Number(duration) * 60000).toISOString();
    const { error } = await supabase.from("map_privacy_settings").upsert({ user_id: userId, share_enabled: true, visibility: mapVisibility, active_until: activeUntil, updated_at: new Date().toISOString() });
    if (error) setNotice("Nie udało się zaktualizować limitu udostępniania.");
    else scheduleShareExpiry(duration);
  };

  const startSharing = async () => {
    if (!supabase || busy) return;
    if (!("geolocation" in navigator)) {
      setNotice("Ta przeglądarka nie obsługuje lokalizacji.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const position = await getCurrentPosition();
      lastSentAt.current = 0;
      const saved = await sendPosition(position, true);
      if (!saved) throw new Error("Nie udało się zapisać lokalizacji.");
      const activeUntil = shareDuration === "0" ? null : new Date(Date.now() + Number(shareDuration) * 60000).toISOString();
      const { error: privacyError } = await supabase.from("map_privacy_settings").upsert({ user_id: userId, share_enabled: true, visibility: mapVisibility, active_until: activeUntil, updated_at: new Date().toISOString() });
      if (privacyError) throw new Error("Nie udało się zapisać ustawień udostępniania.");
      watchId.current = navigator.geolocation.watchPosition(
        (nextPosition) => void sendPosition(nextPosition),
        () => setNotice("Utracono dostęp do lokalizacji. Sprawdź uprawnienia przeglądarki."),
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 },
      );
      heartbeatId.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (nextPosition) => void sendPosition(nextPosition),
          () => setNotice("Nie udało się odświeżyć lokalizacji."),
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
        );
      }, 60000);
      setSharing(true);
      scheduleShareExpiry(shareDuration);
      setNotice("Lokalizacja jest udostępniana zgodnie z ustawieniami prywatności.");
    } catch (error) {
      const geoError = error as GeolocationPositionError;
      setNotice(geoError.code === 1
        ? "Nie przyznano dostępu do lokalizacji. Zmień uprawnienia w przeglądarce."
        : "Nie udało się pobrać lokalizacji. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  };

  const stopSharing = async () => {
    if (!supabase || busy) return;
    setBusy(true);
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    if (heartbeatId.current) clearInterval(heartbeatId.current);
    if (expiryId.current) clearTimeout(expiryId.current);
    watchId.current = null;
    heartbeatId.current = null;
    const { error } = await supabase.from("friend_locations").delete().eq("user_id", userId);
    await supabase.from("map_privacy_settings").upsert({ user_id: userId, share_enabled: false, visibility: mapVisibility, active_until: null, updated_at: new Date().toISOString() });
    setSharing(false);
    setBusy(false);
    setNotice(error ? "Udostępnianie zatrzymane w tej karcie, ale nie udało się usunąć ostatniej pozycji." : "Udostępnianie wyłączone. Ostatnia pozycja została usunięta.");
  };

  const locateMe = async () => {
    if (!("geolocation" in navigator)) {
      setNotice("Ta przeglądarka nie obsługuje lokalizacji.");
      return;
    }
    setBusy(true);
    try {
      const position = await getCurrentPosition();
      const positionValue = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setMyPosition(positionValue);
      setCenter(positionValue);
      setZoom(15);
      setNotice("Wyśrodkowano mapę na Twojej pozycji. Nie została ona udostępniona.");
    } catch {
      setNotice("Nie udało się ustalić Twojej lokalizacji. Sprawdź uprawnienia przeglądarki.");
    } finally {
      setBusy(false);
    }
  };

  const stopNavigation = useCallback(() => {
    if (navWatchId.current !== null) navigator.geolocation.clearWatch(navWatchId.current);
    navWatchId.current = null;
    setNavigationActive(false);
    setNotice("Nawigacja została zakończona.");
  }, []);

  const startDrivingRoute = async () => {
    if (!selectedPlace || routeLoading) return;
    if (!("geolocation" in navigator)) {
      setNotice("Ta przeglądarka nie obsługuje lokalizacji GPS.");
      return;
    }
    setRouteLoading(true);
    setNotice("");
    try {
      let origin = myPosition;
      if (!origin) {
        const position = await getCurrentPosition();
        origin = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setMyPosition(origin);
      }
      const destination = { latitude: selectedPlace.latitude, longitude: selectedPlace.longitude };
      const url = `https://router.project-osrm.org/route/v1/driving/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson&steps=true&alternatives=false`;
      const response = await fetch(url, { signal: AbortSignal.timeout(18000), headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("routing");
      const data = await response.json();
      const rawRoute = data.routes?.[0];
      if (!rawRoute || !Array.isArray(rawRoute.geometry?.coordinates)) throw new Error("no-route");
      const legs = rawRoute.legs ?? [];
      const steps: DrivingStep[] = (legs.flatMap((leg: any) => leg.steps ?? [])).map((step: any) => ({
        instruction: maneuverText(step.maneuver?.type || "continue", step.maneuver?.modifier, step.name),
        distance: Number(step.distance) || 0,
        duration: Number(step.duration) || 0,
        location: { longitude: Number(step.maneuver?.location?.[0]), latitude: Number(step.maneuver?.location?.[1]) },
      })).filter((step: DrivingStep) => Number.isFinite(step.location.latitude) && Number.isFinite(step.location.longitude));
      const nextRoute: DrivingRoute = {
        coordinates: rawRoute.geometry.coordinates.map((point: number[]) => ({ longitude: point[0], latitude: point[1] })),
        distance: Number(rawRoute.distance) || 0,
        duration: Number(rawRoute.duration) || 0,
        steps,
      };
      setDrivingRoute(nextRoute);
      setActiveStep(0);
      setNavigationActive(true);
      setCenter(origin);
      setZoom(16);
      if (navWatchId.current !== null) navigator.geolocation.clearWatch(navWatchId.current);
      navWatchId.current = navigator.geolocation.watchPosition((position) => {
        const current = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setMyPosition(current);
        setCenter(current);
        setZoom((value) => Math.max(value, 16));
        setActiveStep((currentStep) => {
          const next = nextRoute.steps[currentStep];
          if (next && distanceBetween(current, next.location) < 45) return Math.min(currentStep + 1, nextRoute.steps.length - 1);
          return currentStep;
        });
      }, () => setNotice("Utracono sygnał GPS. Sprawdź uprawnienia lokalizacji."), {
        enableHighAccuracy: true, maximumAge: 3000, timeout: 15000,
      });
      setNotice("Trasa samochodowa gotowa. Jedź zgodnie ze wskazówkami i obserwuj drogę.");
    } catch (error) {
      setNotice(error instanceof Error && error.message === "no-route"
        ? "Nie znaleziono trasy samochodowej do tego miejsca."
        : "Nie udało się wyznaczyć trasy. Sprawdź GPS i spróbuj ponownie.");
    } finally {
      setRouteLoading(false);
    }
  };

  const centerWorld = useMemo(() => project(center, zoom), [center, zoom]);
  const topLeft = useMemo(() => ({
    x: centerWorld.x - viewport.width / 2,
    y: centerWorld.y - viewport.height / 2,
  }), [centerWorld, viewport]);
  const routeLine = useMemo(() => drivingRoute?.coordinates.map((point) => {
    const world = project(point, zoom);
    return `${world.x - topLeft.x},${world.y - topLeft.y}`;
  }).join(" ") ?? "", [drivingRoute, zoom, topLeft]);
  const tiles = useMemo<Tile[]>(() => {
    const worldTiles = 2 ** zoom;
    const firstX = Math.floor(topLeft.x / TILE_SIZE) - 1;
    const lastX = Math.floor((topLeft.x + viewport.width) / TILE_SIZE) + 1;
    const firstY = Math.floor(topLeft.y / TILE_SIZE) - 1;
    const lastY = Math.floor((topLeft.y + viewport.height) / TILE_SIZE) + 1;
    const result: Tile[] = [];
    for (let x = firstX; x <= lastX; x++) {
      for (let y = firstY; y <= lastY; y++) {
        if (y < 0 || y >= worldTiles) continue;
        const wrappedX = ((x % worldTiles) + worldTiles) % worldTiles;
        result.push({
          key: `${zoom}-${wrappedX}-${y}`,
          url: `https://basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${wrappedX}/${y}.png`,
          fallbackUrl: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${y}.png`,
          left: x * TILE_SIZE - topLeft.x,
          top: y * TILE_SIZE - topLeft.y,
        });
      }
    }
    return result;
  }, [zoom, topLeft, viewport]);

  const isLocationFresh = (friend: Friend) =>
    Boolean(friend.updated_at && Date.now() - new Date(friend.updated_at).getTime() < 3 * 60 * 1000);

  const visibleFriends = friends.filter((friend) =>
    friend.latitude !== null && friend.longitude !== null &&
    (!showOnlyOnline || isLocationFresh(friend))
  );
  const listedFriends = friends.filter((friend) => {
    const matchesStatus = !showOnlyOnline || isLocationFresh(friend);
    const query = friendQuery.trim().toLocaleLowerCase("pl-PL");
    const matchesQuery = !query || `${friend.display_name || ""} ${friend.username}`.toLocaleLowerCase("pl-PL").includes(query);
    return matchesStatus && matchesQuery;
  });
  const onlineCount = friends.filter(isLocationFresh).length;

  const handleMapDataChange = useCallback((items: MapMapItem[]) => setMapItems(items), []);

  const friendPosition = (friend: Friend) => {
    if (friend.latitude === null || friend.longitude === null) return null;
    const point = project({ latitude: friend.latitude, longitude: friend.longitude }, zoom);
    return { left: point.x - topLeft.x, top: point.y - topLeft.y };
  };

  const myMarkerPosition = myPosition ? (() => { const point = project(myPosition, zoom); return { left: point.x - topLeft.x, top: point.y - topLeft.y }; })() : null;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (activePointers.current.size === 2) {
      const [a, b] = [...activePointers.current.values()];
      pinchStart.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      drag.current = null;
      return;
    }
    drag.current = { x: event.clientX, y: event.clientY, worldX: centerWorld.x, worldY: centerWorld.y };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointers.current.has(event.pointerId)) activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointers.current.size >= 2 && pinchStart.current) {
      const [a, b] = [...activePointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const scale = distance / Math.max(1, pinchStart.current.distance);
      setZoom(Math.max(3, Math.min(18, Math.round(pinchStart.current.zoom + Math.log2(scale)))));
      return;
    }
    if (!drag.current) return;
    const next = unproject(
      drag.current.worldX - (event.clientX - drag.current.x),
      drag.current.worldY - (event.clientY - drag.current.y),
      zoom,
    );
    setCenter(next);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(event.pointerId);
    if (activePointers.current.size < 2) pinchStart.current = null;
    drag.current = null;
    if (activePointers.current.size === 1) {
      const [remaining] = [...activePointers.current.values()];
      drag.current = { x: remaining.x, y: remaining.y, worldX: centerWorld.x, worldY: centerWorld.y };
    }
  };

  const changeZoom = (delta: number) => setZoom((value) => Math.max(3, Math.min(18, value + delta)));

  const fitFriends = () => {
    const points = friends
      .filter((friend) => friend.latitude !== null && friend.longitude !== null && isLocationFresh(friend))
      .map((friend) => project({ latitude: friend.latitude as number, longitude: friend.longitude as number }, 0));
    if (points.length === 0) {
      setNotice("Żaden znajomy nie udostępnia teraz aktualnej lokalizacji.");
      return;
    }
    const minX = Math.min(...points.map((point) => point.x));
    const maxX = Math.max(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxY = Math.max(...points.map((point) => point.y));
    const spanX = Math.max(0.0001, maxX - minX);
    const spanY = Math.max(0.0001, maxY - minY);
    const availableWidth = Math.max(240, viewport.width - 180);
    const availableHeight = Math.max(240, viewport.height - 180);
    const nextZoom = Math.max(3, Math.min(16, Math.floor(Math.log2(Math.min(availableWidth / spanX, availableHeight / spanY)))));
    setZoom(nextZoom);
    setCenter(unproject((minX + maxX) / 2, (minY + maxY) / 2, 0));
    setSelectedFriend(null);
    setNotice(`Pokazuję ${points.length} ${points.length === 1 ? "aktywną lokalizację" : "aktywnych lokalizacji"} znajomych.`);
  };

  return (
    <main className="lunexa-map-page relative min-h-screen overflow-hidden bg-[#070910] px-0 pb-0 pt-0 text-white sm:px-5 sm:pb-5 sm:pt-5 lg:px-7 before:pointer-events-none before:absolute before:left-[-12rem] before:top-[-14rem] before:h-[34rem] before:w-[34rem] before:rounded-full before:bg-[#766bff]/[0.10] before:blur-[110px] after:pointer-events-none after:absolute after:bottom-[-18rem] after:right-[-12rem] after:h-[34rem] after:w-[34rem] after:rounded-full after:bg-[#3f91c9]/[0.07] after:blur-[120px]">
      <div className="relative z-[1] mx-auto max-w-[1500px]">
        <header className="mb-3 hidden flex-col gap-3 sm:mb-4 sm:flex sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#a49cff]/20 bg-[#8b83ff]/[0.07] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.22em] text-[#c5c0ff] shadow-[0_0_30px_rgba(139,131,255,0.08)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#a5a9ff] shadow-[0_0_10px_#a5a9ff]" /> LUNEXA / MAPA
            </div>
            <h1 className="bg-gradient-to-r from-white via-[#e5e2ff] to-[#a9a2ff] bg-clip-text text-[26px] font-semibold tracking-[-0.06em] text-transparent sm:text-[34px]">Mapa znajomych</h1>
            <p className="mt-1 max-w-xl text-xs leading-5 text-[#9298aa] sm:mt-2 sm:text-[13px] sm:leading-6">Znajomi, miejsca i trasy samochodowe — z kontrolą prywatności.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 max-sm:pr-12">
            <button type="button" onClick={locateMe} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.11] bg-white/[0.045] px-4 text-xs font-semibold text-[#e2e3ec] shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.09] disabled:opacity-50">
              <LocateFixed size={15}/> Moja pozycja
            </button>
            {sharing ? (
              <button type="button" onClick={stopSharing} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 text-xs font-semibold text-rose-200 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:bg-rose-400/15 disabled:opacity-50">
                <Radio size={15}/> {busy ? "Zapisywanie..." : "Zatrzymaj udostępnianie"}
              </button>
            ) : (
              <button type="button" onClick={startSharing} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#aaa3ff] to-[#8278ff] px-4 text-xs font-bold text-[#0b0b13] shadow-[0_8px_30px_rgba(139,131,255,0.25)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(139,131,255,0.34)] disabled:opacity-50">
                <Navigation size={15}/> {busy ? "Pobieranie..." : "Udostępnij lokalizację"}
              </button>
            )}
          </div>
        </header>

        {notice && <div role="status" aria-live="polite" className="fixed left-1/2 top-[calc(env(safe-area-inset-top)+68px)] z-[100] flex w-[min(92vw,420px)] -translate-x-1/2 items-center justify-between gap-3 rounded-full border border-white/80 bg-white/95 px-4 py-2.5 text-xs font-medium leading-5 text-[#28313d] shadow-[0_8px_28px_rgba(0,0,0,0.18)] backdrop-blur-xl"><span className="min-w-0">{notice}</span><button type="button" aria-label="Zamknij komunikat" onClick={() => setNotice("")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#596273] hover:bg-black/5"><X size={15}/></button></div>}

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section className={`lunexa-map-frame group relative h-[100dvh] min-h-[480px] overflow-hidden rounded-none border-0 bg-[#e8e6e1] shadow-none ring-0 sm:h-[min(72vh,850px)] sm:min-h-[520px] sm:rounded-[26px] sm:border sm:border-white/[0.12] sm:shadow-[0_30px_100px_rgba(0,0,0,0.48)] sm:ring-1 sm:ring-white/[0.04] xl:h-[calc(100vh-150px)] ${mapExpanded ? "fixed inset-2 z-[70] !h-auto !min-h-0 !rounded-2xl" : ""}`}>
            <div
              ref={mapRef}
              className="lunexa-map-viewport absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={(event) => { event.preventDefault(); changeZoom(event.deltaY < 0 ? 1 : -1); }}
            >
              <div className="lunexa-map-tiles absolute inset-0 overflow-hidden bg-[#e8edf2]">
                {tiles.map((tile) => <img key={tile.key} src={fallbackTiles.has(tile.key) ? tile.fallbackUrl : tile.url} onError={() => { if (!fallbackTiles.has(tile.key)) setFallbackTiles((current) => new Set(current).add(tile.key)); }} alt="" draggable={false} className="lunexa-map-tile pointer-events-none absolute h-64 w-64 max-w-none select-none" style={{ left: tile.left, top: tile.top }} />)}
                {drivingRoute && routeLine && <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[8] h-full w-full overflow-visible"><polyline points={routeLine} fill="none" stroke="#111827" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/><polyline points={routeLine} fill="none" stroke="#9188ff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                {visibleFriends.map((friend) => {
                  const point = friendPosition(friend);
                  if (!point || point.left < -80 || point.top < -90 || point.left > viewport.width + 80 || point.top > viewport.height + 80) return null;
                  const selected = selectedFriend?.id === friend.id;
                  return (
                    <button key={friend.id} type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => { setSelectedFriend(friend); setSelectedPlace(null); }} aria-label={`Pokaż ${friend.display_name || friend.username}`} className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1" style={{ left: point.left, top: point.top }}>
                      <span className={`relative flex h-[48px] w-[48px] items-center justify-center rounded-full border-[3px] bg-white p-[2px] shadow-[0_2px_12px_rgba(0,0,0,0.28)] transition-transform duration-200 ${selected ? "scale-110 border-[#3478f6] ring-4 ring-[#3478f6]/20" : "border-white hover:scale-105"} ${isLocationFresh(friend) ? "" : "opacity-75"}`}>
                        <img src={friend.avatar_url || "/lunexa-mark.svg"} alt="" className="h-full w-full rounded-full object-cover"/>
                        <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white ${isLocationFresh(friend) ? "bg-[#5bd69a]" : "bg-[#a0a4ad]"}`}/>
                      </span>
                      <span className="max-w-[120px] truncate rounded-full border border-white/80 bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-[0.01em] text-[#20242b] shadow-[0_2px_8px_rgba(0,0,0,0.18)]">{friend.display_name || friend.username}</span>
                    </button>
                  );
                })}
                {mapItems.map((item) => {
                  const point = project({ latitude: item.latitude, longitude: item.longitude }, zoom);
                  const left = point.x - topLeft.x, top = point.y - topLeft.y;
                  if (left < -36 || top < -36 || left > viewport.width + 36 || top > viewport.height + 36) return null;
                  const isMeetup = item.kind === "meetup";
                  return <button key={item.kind + "-" + item.id} type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => { setCenter({ latitude: item.latitude, longitude: item.longitude }); setSelectedFriend(null); setSelectedPlace({ latitude: item.latitude, longitude: item.longitude, name: item.name, detail: item.detail }); }} aria-label={(isMeetup ? "Spotkanie: " : "Zapisane miejsce: ") + item.name} className="absolute z-[9] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1" style={{ left, top }}>
                    <span className={"flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-white shadow-[0_3px_12px_rgba(0,0,0,0.28)] " + (isMeetup ? "bg-[#e56b47]" : "bg-[#3478f6]")}>{isMeetup ? <CalendarDays size={16}/> : <Bookmark size={16}/>}</span>
                    <span className="max-w-[116px] truncate rounded-full border border-white/90 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#202630] shadow-[0_2px_8px_rgba(0,0,0,0.16)]">{item.name}</span>
                  </button>;
                })}
                {myMarkerPosition && myMarkerPosition.left > -30 && myMarkerPosition.top > -30 && myMarkerPosition.left < viewport.width + 30 && myMarkerPosition.top < viewport.height + 30 && (
                  <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: myMarkerPosition.left, top: myMarkerPosition.top }}>
                    {sharing && <span className="absolute -inset-4 animate-ping rounded-full bg-[#8178ff]/20"/>}
                    <span className="relative block h-5 w-5 rounded-full border-[4px] border-white bg-[#3478f6] shadow-[0_2px_10px_rgba(0,0,0,0.35)]"/>
                  </div>
                )}
              </div>
            </div>

            
            <div className="absolute right-3 top-[calc(env(safe-area-inset-top)+10px)] z-30 flex flex-row items-center gap-2 sm:hidden">
              <Link href="/profile" aria-label="Twój profil" className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/90 bg-white/95 text-[#333943] shadow-[0_3px_12px_rgba(25,35,50,0.16)]"><UserRound size={23}/></Link>
              <Link href="/notifications" aria-label="Powiadomienia" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/90 bg-white/95 text-[#333943] shadow-[0_3px_12px_rgba(25,35,50,0.16)]"><Bell size={23}/></Link>
            </div>
            <div className="lunexa-map-controls-mobile absolute bottom-[calc(174px+env(safe-area-inset-bottom))] right-3 z-30 flex flex-col overflow-hidden rounded-full border border-white/90 bg-white/95 text-[#343a43] shadow-[0_3px_14px_rgba(25,35,50,0.18)] sm:hidden">
              <button type="button" onClick={() => changeZoom(1)} aria-label="Przybliż mapę" disabled={zoom >= 18} className="flex h-11 w-11 items-center justify-center disabled:opacity-35"><Plus size={19}/></button>
              <span className="mx-2 h-px bg-black/10"/>
              <button type="button" onClick={() => changeZoom(-1)} aria-label="Oddal mapę" disabled={zoom <= 3} className="flex h-11 w-11 items-center justify-center disabled:opacity-35"><Minus size={19}/></button>
            </div>
            <div className="lunexa-map-locate-mobile absolute bottom-[calc(118px+env(safe-area-inset-bottom))] right-3 z-30 flex flex-col gap-2 sm:hidden">
              <button type="button" onClick={() => void locateMe()} aria-label="Pokaż moją lokalizację" className="flex h-11 w-11 items-center justify-center rounded-full border border-white bg-white/95 text-[#343a43] shadow-[0_2px_12px_rgba(0,0,0,0.2)]"><LocateFixed size={24}/></button>
            </div>
            <button type="button" onClick={() => { setShowMobilePanel((value) => !value); setFriendQuery(""); }} aria-expanded={showMobilePanel} aria-controls="map-tools" className="lunexa-map-tools-toggle absolute bottom-[calc(88px+env(safe-area-inset-bottom))] left-3 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/90 bg-white/95 px-3.5 text-[11px] font-semibold text-[#28313d] shadow-[0_3px_14px_rgba(25,35,50,0.17)] sm:hidden"><Users size={16} className="text-[#3478f6]"/><span>Znajomi i opcje</span><span className="rounded-full bg-[#3478f6]/10 px-2 py-0.5 text-[10px] tabular-nums text-[#245fca]">{onlineCount}</span></button>
            <nav aria-label="Skróty mapy" className="lunexa-map-shortcuts absolute bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/90 bg-white/95 p-1.5 shadow-[0_4px_22px_rgba(25,35,50,0.18)] backdrop-blur-2xl sm:hidden">
              <Link href="/home" aria-label="Strona główna" className="flex h-12 w-14 items-center justify-center rounded-full text-[#333943] transition active:bg-black/5"><Home size={30} /></Link>
              <Link href="/messages" aria-label="Wiadomości" className="flex h-12 w-14 items-center justify-center rounded-full text-[#333943] transition active:bg-black/5"><MessageCircle size={24} /></Link>
              <Link href="/home#create" aria-label="Utwórz post" className="flex h-12 w-14 items-center justify-center rounded-full bg-[#3478f6] text-white shadow-[0_2px_8px_rgba(52,120,246,0.35)] transition active:scale-95"><Plus size={34} strokeWidth={3}/></Link>
            </nav>
            <PlaceSearch onSelect={(place) => { setCenter({ latitude: place.latitude, longitude: place.longitude }); setZoom(15); setSelectedFriend(null); setSelectedPlace(place); setNotice("Mapa wyśrodkowana na wybranym miejscu."); }} />

            <div className="lunexa-map-brand pointer-events-none absolute left-4 top-4 z-20 hidden items-center gap-3 rounded-2xl border px-3.5 py-3 text-white backdrop-blur-2xl sm:flex">
              <span className="lunexa-map-brand-mark flex h-10 w-10 items-center justify-center rounded-[14px] text-lg font-black">L</span>
              <span><span className="block text-[10px] font-black uppercase tracking-[0.2em] text-white">Lunexa <span className="text-[#aaa4ff]">Atlas</span></span><span className="mt-1 block text-[10px] text-white/65">{friends.length} znajomych <span className="mx-1 text-white/25">·</span> {onlineCount} aktywnych</span></span>
            </div>

            <div className="lunexa-map-controls-desktop absolute right-4 top-4 z-20 hidden flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101522]/90 text-white shadow-[0_12px_35px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:flex">
              <button type="button" aria-label={mapExpanded ? "Zamknij pełny ekran mapy" : "Rozwiń mapę na pełny ekran"} aria-pressed={mapExpanded} onClick={() => setMapExpanded(value => !value)} className="flex h-11 w-11 items-center justify-center transition duration-150 hover:bg-[#8178ff]/20 hover:text-[#c7c1ff] active:scale-95">{mapExpanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button>
              <span className="mx-2 h-px bg-white/10"/>
              <button type="button" aria-label="Przybliż mapę" onClick={() => changeZoom(1)} className="flex h-11 w-11 items-center justify-center transition duration-150 hover:bg-[#8178ff]/10 hover:text-[#7167e8] active:scale-95"><Plus size={17}/></button>
              <span className="mx-2 h-px bg-black/10"/>
              <button type="button" aria-label="Oddal mapę" onClick={() => changeZoom(-1)} className="flex h-10 w-10 items-center justify-center transition hover:bg-white/10"><Minus size={17}/></button>
            </div>

            <div className="absolute bottom-14 right-4 z-20 hidden flex-col gap-2 sm:flex">
              {navigationActive && <button type="button" onClick={stopNavigation} className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-300/20 bg-[#24151d]/95 px-3 text-[10px] font-bold text-rose-200 shadow-xl backdrop-blur-xl"><XCircle size={14}/> Zakończ trasę</button>}
              <button type="button" onClick={fitFriends} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#101522]/90 px-3 text-[10px] font-bold text-white shadow-[0_12px_35px_rgba(0,0,0,0.4)] backdrop-blur-2xl transition hover:border-[#a69eff]/40 hover:bg-[#27243f]"><Focus size={14}/> Pokaż znajomych</button>
            </div>

            {drivingRoute && <div className="absolute bottom-[108px] left-4 z-20 w-[min(390px,calc(100%-32px))] sm:bottom-4 rounded-2xl border border-[#aaa4ff]/25 bg-[#0e1220]/[0.96] p-3.5 text-white shadow-[0_18px_55px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#aaa4ff]"><CarFront size={14}/> Trasa samochodowa {navigationActive ? "· GPS aktywny" : ""}</div><p className="mt-1 text-lg font-bold">{formatDuration(drivingRoute.duration)} <span className="text-sm font-medium text-[#aeb3c1]">· {formatDistance(drivingRoute.distance)}</span></p></div>
                <button type="button" onClick={() => { stopNavigation(); setDrivingRoute(null); }} aria-label="Zamknij trasę" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/65 hover:bg-white/10"><X size={15}/></button>
              </div>
              {drivingRoute.steps[activeStep] && <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/[0.06] p-3"><RouteIcon size={20} className="shrink-0 text-[#b8b1ff]"/><div className="min-w-0"><p className="text-xs font-semibold">{drivingRoute.steps[activeStep].instruction}</p><p className="mt-1 text-[10px] text-[#9298aa]">Za {formatDistance(drivingRoute.steps[activeStep].distance)}</p></div></div>}
              <div className="mt-2 flex items-center justify-between text-[9px] text-[#858b9b]"><span>Krok {Math.min(activeStep + 1, drivingRoute.steps.length)} z {drivingRoute.steps.length}</span><span>Nawigacja działa przy otwartej stronie i aktywnym GPS.</span></div>
            </div>}
            {selectedPlace && !selectedFriend && !drivingRoute && (
              <div className="absolute bottom-[108px] left-4 z-20 flex w-[min(360px,calc(100%-32px))] sm:bottom-4 items-start gap-3 rounded-2xl border border-white/15 bg-[#101522]/95 p-3.5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8b83ff]/15 text-[#aaa4ff]"><MapPin size={18}/></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{selectedPlace.name}</p><p className="mt-1 text-[11px] leading-5 text-[#9298aa]">{selectedPlace.detail}</p><div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void startDrivingRoute()} disabled={routeLoading} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#9188ff] px-3 py-2 text-[11px] font-bold text-[#10101a] disabled:opacity-50"><CarFront size={15}/>{routeLoading ? "Wyznaczam trasę..." : "Jedź tutaj"}</button>
                  <button type="button" onClick={() => { const url = `${window.location.origin}/map?lat=${selectedPlace.latitude}&lng=${selectedPlace.longitude}&place=${encodeURIComponent(selectedPlace.name)}&detail=${encodeURIComponent(selectedPlace.detail)}`; if (!navigator.clipboard?.writeText) { setNotice("Ta przeglądarka nie pozwala skopiować linku."); return; } void navigator.clipboard.writeText(url).then(() => setNotice("Link do miejsca skopiowany.")).catch(() => setNotice("Nie udało się skopiować linku.")); }} className="inline-flex min-h-10 items-center rounded-xl border border-white/10 px-3 py-2 text-[10px] font-semibold text-[#c8c4ff]">Kopiuj link</button>
                </div></div>
                <button type="button" aria-label="Zamknij szczegóły miejsca" onClick={() => setSelectedPlace(null)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X size={16}/></button>
              </div>
            )}
            {selectedFriend && (
              <div className="absolute bottom-[108px] left-4 z-20 flex w-[min(330px,calc(100%-32px))] sm:bottom-4 items-center gap-3 rounded-2xl border border-white/15 bg-[#101522]/95 p-3.5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
                <img src={selectedFriend.avatar_url || "/lunexa-mark.svg"} alt="" className="h-11 w-11 rounded-full border border-white/15 object-cover"/>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{selectedFriend.display_name || selectedFriend.username}</p><p className="mt-0.5 text-[11px] text-[#777b88]">@{selectedFriend.username} · {timeAgo(selectedFriend.updated_at)}</p><a href={`/u/${selectedFriend.username}`} className="mt-1 inline-flex text-[10px] font-semibold text-[#aaa4ff] hover:text-white">Otwórz profil</a></div>
                <button type="button" aria-label="Zamknij szczegóły" onClick={() => setSelectedFriend(null)} className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X size={16}/></button>
              </div>
            )}
            <div className="absolute bottom-[calc(72px+env(safe-area-inset-bottom))] right-3 z-10 rounded-full border border-white/85 bg-white/90 px-2.5 py-1.5 text-[10px] font-medium text-[#4c5664] shadow-[0_2px_10px_rgba(25,35,50,0.12)] sm:bottom-3">© OpenStreetMap · CARTO · OSRM</div>
          </section>

          <aside className={`lunexa-map-sidebar fixed inset-x-2 bottom-[72px] z-[60] flex max-h-[58dvh] flex-col gap-4 overflow-y-auto rounded-[26px] border border-white/10 bg-[#0d101a]/[0.98] p-3 shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-2xl transition-transform duration-300 sm:static sm:max-h-none sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none sm:transition-none ${showMobilePanel ? "translate-y-0" : "translate-y-[calc(100%+100px)] sm:translate-y-0"}`}>
            <div className="flex items-center justify-between px-1 pb-1 sm:hidden"><span className="text-sm font-bold text-white">Panel mapy</span><button type="button" onClick={() => setShowMobilePanel(false)} aria-label="Zamknij panel mapy" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.07] text-white/75"><X size={16}/></button></div>
            <section id="map-tools" className="rounded-[24px] border border-[#aaa4ff]/20 bg-gradient-to-br from-[#211f36] via-[#151522] to-[#0d0e13] p-4 shadow-[0_18px_55px_rgba(0,0,0,0.22)]">
              <div className="mb-3 flex items-center gap-2"><MapPin size={16} className="text-[#aaa4ff]"/><h2 className="text-sm font-semibold">Narzędzia mapy</h2></div>
              <p className="mb-3 text-[11px] leading-5 text-[#aeb3c1]">Tutaj znajdziesz zapisane miejsca, ustawienia widoczności lokalizacji i planowanie spotkań.</p>
                          <MapSocialTools userId={userId} point={center} myPosition={myPosition} friends={friends} onSelectPoint={(point) => { setCenter(point); setZoom(15); setSelectedFriend(null); setSelectedPlace(null); }} onMapDataChange={handleMapDataChange} visibility={mapVisibility} onVisibilityChange={updateMapVisibility}/>
            </section>
            <section className="rounded-[24px] border border-white/[0.09] bg-gradient-to-br from-[#171722] via-[#111218] to-[#0d0e13] p-5 shadow-[0_18px_55px_rgba(0,0,0,0.18)]">
              <div className="mb-4 flex items-center justify-between"><div><p className="text-sm font-semibold">Twoja prywatność</p><p className="mt-1 text-[11px] text-[#818797]">Ty decydujesz, kto Cię widzi.</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#aaa4ff]/15 bg-gradient-to-br from-[#8b83ff]/20 to-[#8b83ff]/[0.04] text-[#aaa4ff]"><ShieldCheck size={18}/></span></div>
              <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <LockKeyhole size={15} className="mt-0.5 shrink-0 text-[#aaa4ff]"/>
                <p className="text-[11px] leading-[1.65] text-[#aeb3c1]">Pozycję zobaczą tylko osoby, które obserwują Ciebie i które Ty obserwujesz. Wyłącz udostępnianie jednym kliknięciem.</p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs"><span className="text-[#8f95a4]">Udostępnianie</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${sharing ? "bg-emerald-400/10 text-emerald-300" : "bg-white/[0.06] text-[#9298a7]"}`}>{sharing ? "WŁĄCZONE" : "WYŁĄCZONE"}</span></div>
            </section>

            <section className="min-h-[320px] rounded-[24px] border border-white/[0.09] bg-gradient-to-br from-[#171722] via-[#111218] to-[#0d0e13] p-5 shadow-[0_18px_55px_rgba(0,0,0,0.18)]">
              <div className="mb-4 flex items-center justify-between gap-2"><div><h2 className="text-sm font-semibold">Twoi znajomi</h2><p className="mt-1 text-[11px] text-[#818797]">Wzajemne obserwowanie</p></div><button type="button" onClick={() => { setLoadingFriends(true); void refreshFriends(); }} aria-label="Odśwież listę znajomych" className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.025] text-[#9298a7] transition duration-200 hover:border-[#aaa4ff]/30 hover:bg-[#8b83ff]/10 hover:text-[#c7c2ff]"><RefreshCw size={14}/></button></div>
              <div className="mb-3 flex h-10 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 text-[#9298a7] focus-within:border-[#aaa4ff]/30"><Users size={14}/><input value={friendQuery} onChange={(event) => setFriendQuery(event.target.value)} placeholder="Szukaj znajomego..." aria-label="Szukaj znajomego" className="min-w-0 flex-1 bg-transparent text-[11px] text-[#e5e7ee] outline-none placeholder:text-[#777d8e]"/>{friendQuery && <button type="button" onClick={() => setFriendQuery("")} aria-label="Wyczyść wyszukiwanie znajomych" className="text-[#9298a7] hover:text-white"><X size={13}/></button>}</div>
              <button type="button" onClick={() => setShowOnlyOnline((value) => !value)} className={`mb-3 flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-[11px] font-semibold transition ${showOnlyOnline ? "border-[#8b83ff]/30 bg-[#8b83ff]/10 text-[#c8c3ff]" : "border-white/[0.07] bg-white/[0.025] text-[#9ba1b0] hover:bg-white/[0.05]"}`}><span>Pokazuj tylko aktywnych</span><span className={`h-4 w-7 rounded-full p-0.5 ${showOnlyOnline ? "bg-[#8b83ff]" : "bg-white/15"}`}><span className={`block h-3 w-3 rounded-full bg-white transition-transform ${showOnlyOnline ? "translate-x-3" : ""}`}/></span></button>
              <div className="space-y-2">
                {loadingFriends && <div className="py-8 text-center text-xs text-[#818797]">Ładowanie znajomych...</div>}
                {!loadingFriends && friends.length === 0 && <div className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center"><Users size={22} className="mx-auto mb-2 text-[#777d8e]"/><p className="text-xs font-semibold text-[#d6d9e3]">Tu pojawią się Twoi znajomi</p><p className="mt-1.5 text-[11px] leading-5 text-[#818797]">Na mapie zobaczysz osoby, które obserwują Ciebie i które Ty obserwujesz.</p></div>}
                {!loadingFriends && friends.length > 0 && listedFriends.length === 0 && <div className="py-7 text-center text-xs leading-5 text-[#818797]">{friendQuery ? "Nie znaleziono znajomego o takiej nazwie." : showOnlyOnline ? "Nikt ze znajomych nie udostępnia teraz aktualnej lokalizacji." : "Brak znajomych do wyświetlenia."}</div>}
                {listedFriends.map((friend) => {
                  const hasPosition = friend.latitude !== null && friend.longitude !== null;
                  const fresh = isLocationFresh(friend);
                  return <button key={friend.id} type="button" onClick={() => { setSelectedFriend(friend); if (hasPosition) { setCenter({ latitude: friend.latitude as number, longitude: friend.longitude as number }); setZoom(15); } }} className="group/friend flex w-full items-center gap-3 rounded-2xl border border-white/[0.055] bg-white/[0.025] p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#aaa4ff]/25 hover:bg-[#8b83ff]/[0.07]"><img src={friend.avatar_url || "/lunexa-mark.svg"} alt="" className="h-10 w-10 rounded-full border border-white/10 object-cover shadow-md transition duration-200 group-hover/friend:scale-105"/><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-[#e5e7ee]">{friend.display_name || friend.username}</span><span className="mt-1 block truncate text-[10px] text-[#858b9b]">{hasPosition ? timeAgo(friend.updated_at) : "Nie udostępnia lokalizacji"}</span></span><span className={`h-2 w-2 shrink-0 rounded-full ${fresh ? "bg-emerald-400" : "bg-[#777d8e]"}`}/></button>;
                })}
              </div>
            </section>
            <section className="rounded-[24px] border border-white/[0.09] bg-gradient-to-br from-[#171722] via-[#111218] to-[#0d0e13] p-5 shadow-[0_18px_55px_rgba(0,0,0,0.18)]">
              <div className="mb-3 flex items-center justify-between"><div><p className="text-sm font-semibold">Czas udostępniania</p><p className="mt-1 text-[11px] text-[#818797]">Automatyczne wyłączenie lokalizacji</p></div><Clock3 size={17} className="text-[#aaa4ff]"/></div>
              <select value={shareDuration} onChange={(event) => void changeShareDuration(event.target.value)} className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#171722] px-3 text-xs outline-none">
                <option value="0">Bez limitu (do ręcznego wyłączenia)</option><option value="60">1 godzina</option><option value="180">3 godziny</option><option value="1440">24 godziny</option>
              </select>
              <p className="mt-2 text-[10px] leading-4 text-[#858b9b]">Po upływie wybranego czasu baza przestanie udostępniać Twoją lokalizację.</p>
            </section>

            <p className="px-1 text-[10px] leading-5 text-[#858b9b]"><Clock3 size={11} className="mr-1 inline"/> Pozycje znajomych są widoczne tylko przez 3 minuty od ostatniego odświeżenia. Udostępnianie działa, gdy ta karta jest otwarta.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
