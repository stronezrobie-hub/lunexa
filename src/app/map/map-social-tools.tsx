"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bookmark, CalendarDays, MapPin, Users, Navigation, Check, X, Clock3, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type MapMapItem = { id: string; kind: "saved" | "meetup"; name: string; detail: string; latitude: number; longitude: number; startsAt?: string };

type Point = { latitude: number; longitude: number };
type Friend = { id: string; username: string; display_name: string | null; avatar_url: string | null; latitude: number | null; longitude: number | null; updated_at: string | null };
type SavedPlace = { id: string; name: string; detail: string; category: string; latitude: number; longitude: number };
type Meetup = { id: string; title: string; place_name: string; place_detail: string; latitude: number; longitude: number; starts_at: string; organizer_id: string };

function distanceKm(a: Point, b: Point) {
  const rad = (v: number) => v * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude), dLon = rad(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export default function MapSocialTools({ userId, point, myPosition, friends, onSelectPoint, onMapDataChange, visibility, onVisibilityChange }: {
  userId: string; point: Point; myPosition: Point | null; friends: Friend[];
  onSelectPoint: (point: Point) => void; onMapDataChange: (items: MapMapItem[]) => void; visibility: "mutuals" | "selected" | "nobody"; onVisibilityChange: (value: "mutuals" | "selected" | "nobody") => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [incoming, setIncoming] = useState<Array<{ id: string; meetup_id: string; status: string; meetup?: Meetup }>>([]);
  const [title, setTitle] = useState("");
  const [savedPlaceName, setSavedPlaceName] = useState("");
  const [savedPlaceDetail, setSavedPlaceDetail] = useState("");
  const [meetupPlaceName, setMeetupPlaceName] = useState("");
  const [meetupPlaceDetail, setMeetupPlaceDetail] = useState("");
  const [allowedIds, setAllowedIds] = useState<string[]>([]);
  const [startsAt, setStartsAt] = useState("");
  const [selectedInvitees, setSelectedInvitees] = useState<string[]>([]);
  const [placeCategory, setPlaceCategory] = useState("other");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [savedResult, hostedResult, invitesResult] = await Promise.all([
      supabase.from("map_saved_places").select("id,name,detail,category,latitude,longitude").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
      supabase.from("map_meetups").select("id,title,place_name,place_detail,latitude,longitude,starts_at,organizer_id").eq("organizer_id", userId).gte("starts_at", new Date().toISOString()).order("starts_at").limit(20),
      supabase.from("map_meetup_invites").select("id,meetup_id,status").eq("invitee_id", userId).in("status", ["pending", "accepted"]).limit(30),
    ]);
    const savedRows = (savedResult.data ?? []) as SavedPlace[];
    const hostedRows = (hostedResult.data ?? []) as Meetup[];
    setSaved(savedRows);
    setMeetups(hostedRows);
    const invites = invitesResult.data ?? [];
    let invitedMeetups: Meetup[] = [];
    if (invites.length) {
      const ids = invites.map((item: any) => item.meetup_id);
      const { data: meetupRows } = await supabase.from("map_meetups").select("id,title,place_name,place_detail,latitude,longitude,starts_at,organizer_id").in("id", ids);
      invitedMeetups = (meetupRows ?? []) as Meetup[];
      const byId = new Map(invitedMeetups.map((item) => [item.id, item]));
      setIncoming(invites.filter((item: any) => item.status === "pending").map((item: any) => ({ ...item, meetup: byId.get(item.meetup_id) as Meetup | undefined })));
    } else setIncoming([]);
    const allMeetups = [...hostedRows, ...invitedMeetups].filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index);
    onMapDataChange([
      ...savedRows.map((item) => ({ id: item.id, kind: "saved" as const, name: item.name, detail: item.detail || item.category, latitude: item.latitude, longitude: item.longitude })),
      ...allMeetups.map((item) => ({ id: item.id, kind: "meetup" as const, name: item.title, detail: item.place_name + " · " + new Date(item.starts_at).toLocaleString("pl-PL"), latitude: item.latitude, longitude: item.longitude, startsAt: item.starts_at })),
    ]);
  }, [supabase, userId, onMapDataChange]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (!supabase) return; void supabase.from("map_location_permissions").select("viewer_id").eq("owner_id", userId).then(({ data }) => setAllowedIds((data ?? []).map((row: any) => row.viewer_id))); }, [supabase, userId]);
  async function toggleAllowed(id: string, checked: boolean) {
    if (!supabase) return;
    const previous = allowedIds;
    const next = checked ? [...previous, id] : previous.filter((value) => value !== id);
    setAllowedIds(next);
    const result = checked ? await supabase.from("map_location_permissions").upsert({ owner_id: userId, viewer_id: id }) : await supabase.from("map_location_permissions").delete().eq("owner_id", userId).eq("viewer_id", id);
    if (result.error) { setAllowedIds(previous); setNotice("Nie udało się zmienić listy osób z dostępem."); }
  }

  const nearby = useMemo(() => {
    if (!myPosition) return [];
    return friends.filter((friend) => friend.latitude !== null && friend.longitude !== null && friend.id !== userId)
      .map((friend) => ({ ...friend, distance: distanceKm(myPosition, { latitude: friend.latitude as number, longitude: friend.longitude as number }) }))
      .filter((friend) => friend.distance <= 10 && friend.updated_at && Date.now() - new Date(friend.updated_at).getTime() < 3 * 60 * 1000)
      .sort((a, b) => a.distance - b.distance).slice(0, 6);
  }, [friends, myPosition, userId]);

  async function saveCurrentPlace() {
    if (!supabase || busy) return;
    const name = savedPlaceName.trim();
    if (!name) { setNotice("Wpisz nazwę miejsca przed zapisaniem."); return; }
    setBusy(true); setNotice("");
    const { error } = await supabase.from("map_saved_places").insert({ user_id: userId, name, detail: savedPlaceDetail.trim(), category: placeCategory, latitude: point.latitude, longitude: point.longitude });
    if (error) setNotice("Nie udało się zapisać miejsca. Spróbuj ponownie.");
    else { setSavedPlaceName(""); setSavedPlaceDetail(""); setNotice("Miejsce zapisane."); await refresh(); }
    setBusy(false);
  }

  async function removePlace(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from("map_saved_places").delete().eq("id", id).eq("user_id", userId);
    if (error) setNotice("Nie udało się usunąć zapisanego miejsca.");
    else await refresh();
  }

  async function createMeetup() {
    if (!supabase || busy) return;
    if (!title.trim() || !meetupPlaceName.trim() || !startsAt) { setNotice("Uzupełnij nazwę spotkania, miejsce i termin."); return; }
    const start = new Date(startsAt);
    if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) { setNotice("Wybierz termin w przyszłości."); return; }
    setBusy(true); setNotice("");
    const { data, error } = await supabase.from("map_meetups").insert({
      organizer_id: userId, title: title.trim(), place_name: meetupPlaceName.trim(), place_detail: meetupPlaceDetail.trim(),
      latitude: point.latitude, longitude: point.longitude, starts_at: start.toISOString(),
    }).select("id").single();
    if (error || !data) { setNotice("Nie udało się utworzyć spotkania."); setBusy(false); return; }
    if (selectedInvitees.length) {
      const { error: inviteError } = await supabase.from("map_meetup_invites").insert(selectedInvitees.map((invitee_id) => ({ meetup_id: data.id, inviter_id: userId, invitee_id })));
      if (inviteError) setNotice("Spotkanie utworzone, ale nie udało się wysłać wszystkich zaproszeń.");
      else {
        const { error: notificationError } = await supabase.from("notifications").insert(selectedInvitees.map((recipient_id) => ({ recipient_id, actor_id: userId, kind: "map_meetup", related_id: data.id })));
        setNotice(notificationError ? "Zaproszenia wysłane. Nie udało się dodać powiadomień do centrum alertów." : "Spotkanie utworzone, zaproszenia wysłane i powiadomienia dodane.");
      }
    } else setNotice("Spotkanie utworzone.");
    setTitle(""); setMeetupPlaceName(""); setMeetupPlaceDetail(""); setStartsAt(""); setSelectedInvitees([]);
    await refresh(); setBusy(false);
  }

  async function respond(inviteId: string, status: "accepted" | "declined") {
    if (!supabase) return;
    const { error } = await supabase.from("map_meetup_invites").update({ status }).eq("id", inviteId).eq("invitee_id", userId);
    if (error) setNotice("Nie udało się zapisać odpowiedzi.");
    else { setIncoming((items) => items.filter((item) => item.id !== inviteId)); setNotice(status === "accepted" ? "Potwierdzono udział." : "Odrzucono zaproszenie."); await refresh(); }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-[22px] border border-white/[0.09] bg-gradient-to-br from-[#171722] to-[#0d0e13] p-4">
        <div className="mb-3 flex items-center gap-2"><Navigation size={15} className="text-[#aaa4ff]"/><h3 className="text-sm font-semibold">Znajomi w pobliżu</h3></div>
        {!myPosition && <p className="text-[11px] leading-5 text-[#858b9b]">Użyj przycisku „Moja pozycja”, aby zobaczyć znajomych w promieniu 10 km. Twoja pozycja nie zostanie udostępniona.</p>}
        {myPosition && nearby.length === 0 && <p className="text-[11px] leading-5 text-[#858b9b]">Nie ma teraz aktywnych znajomych w promieniu 10 km.</p>}
        {nearby.map((friend) => <button key={friend.id} onClick={() => onSelectPoint({ latitude: friend.latitude as number, longitude: friend.longitude as number })} className="mt-2 flex w-full items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2 text-left hover:bg-white/[0.06]">
          <img src={friend.avatar_url || "/lunexa-mark.svg"} alt="" className="h-8 w-8 rounded-full object-cover"/>
          <span className="min-w-0 flex-1 truncate text-xs font-medium">{friend.display_name || friend.username}</span>
          <span className="text-[10px] text-[#aaa4ff]">{friend.distance.toFixed(1)} km</span>
        </button>)}
      </section>

      <section className="rounded-[22px] border border-white/[0.09] bg-gradient-to-br from-[#171722] to-[#0d0e13] p-4">
        <div className="mb-3 flex items-center gap-2"><Users size={15} className="text-[#aaa4ff]"/><h3 className="text-sm font-semibold">Kto widzi Twoją lokalizację</h3></div>
        <select value={visibility} onChange={(e) => onVisibilityChange(e.target.value as "mutuals" | "selected" | "nobody")} className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#171722] px-3 text-xs outline-none">
          <option value="mutuals">Wzajemni znajomi</option><option value="selected">Tylko wybrane osoby</option><option value="nobody">Nikt (ukryta lokalizacja)</option>
        </select>
        {visibility === "selected" && <div className="mt-3 max-h-36 space-y-1 overflow-y-auto">
          {friends.map((friend) => <label key={friend.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-white/[0.04]"><input type="checkbox" checked={allowedIds.includes(friend.id)} onChange={(e) => void toggleAllowed(friend.id, e.target.checked)} className="accent-[#9188ff]"/><span>{friend.display_name || friend.username}</span></label>)}
          {friends.length === 0 && <p className="text-[10px] text-[#858b9b]">Najpierw dodaj wzajemnych znajomych.</p>}
        </div>}
        <p className="mt-2 text-[10px] leading-4 text-[#858b9b]">Dostęp jest egzekwowany przez polityki RLS w bazie, nie tylko przez interfejs.</p>
      </section>

      <section className="rounded-[22px] border border-white/[0.09] bg-gradient-to-br from-[#171722] to-[#0d0e13] p-4">
        <div className="mb-3 flex items-center gap-2"><Bookmark size={15} className="text-[#aaa4ff]"/><h3 className="text-sm font-semibold">Zapisane miejsca</h3></div>
        <input value={savedPlaceName} onChange={(e) => setSavedPlaceName(e.target.value)} placeholder="Nazwa miejsca na środku mapy" className="mb-2 h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs outline-none focus:border-[#aaa4ff]/40"/>
        <input value={savedPlaceDetail} onChange={(e) => setSavedPlaceDetail(e.target.value)} placeholder="Adres lub krótki opis (opcjonalnie)" className="mb-2 h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs outline-none focus:border-[#aaa4ff]/40"/>
        <select value={placeCategory} onChange={(e) => setPlaceCategory(e.target.value)} className="mb-2 h-10 w-full rounded-xl border border-white/[0.08] bg-[#171722] px-3 text-xs outline-none"><option value="other">Inne</option><option value="food">Restauracja</option><option value="coffee">Kawiarnia</option><option value="shopping">Zakupy</option><option value="sightseeing">Atrakcja</option></select>
        <button disabled={busy} onClick={saveCurrentPlace} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#9188ff] text-xs font-bold text-[#10101a] disabled:opacity-50"><Bookmark size={14}/> Zapisz środek mapy</button>
        <div className="mt-3 space-y-2">
          {saved.map((place) => <div key={place.id} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2">
            <button onClick={() => onSelectPoint({ latitude: place.latitude, longitude: place.longitude })} className="flex min-w-0 flex-1 items-center gap-2 text-left"><MapPin size={14} className="shrink-0 text-[#aaa4ff]"/><span className="min-w-0"><span className="block truncate text-xs font-medium">{place.name}</span><span className="block truncate text-[10px] text-[#858b9b]">{place.detail || place.category}</span></span></button>
            <button onClick={() => void removePlace(place.id)} aria-label="Usuń zapisane miejsce" className="rounded-lg p-2 text-[#858b9b] hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={13}/></button>
          </div>)}
          {saved.length === 0 && <p className="py-2 text-[11px] text-[#858b9b]">Twoje zapisane miejsca pojawią się tutaj.</p>}
        </div>
      </section>

      <section className="rounded-[22px] border border-white/[0.09] bg-gradient-to-br from-[#171722] to-[#0d0e13] p-4">
        <div className="mb-3 flex items-center gap-2"><CalendarDays size={15} className="text-[#aaa4ff]"/><h3 className="text-sm font-semibold">Zaplanuj spotkanie</h3></div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nazwa spotkania" className="mb-2 h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs outline-none focus:border-[#aaa4ff]/40"/>
        <input value={meetupPlaceName} onChange={(e) => setMeetupPlaceName(e.target.value)} placeholder="Miejsce spotkania" className="mb-2 h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs outline-none focus:border-[#aaa4ff]/40"/>
        <input value={meetupPlaceDetail} onChange={(e) => setMeetupPlaceDetail(e.target.value)} placeholder="Adres / szczegóły" className="mb-2 h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs outline-none focus:border-[#aaa4ff]/40"/>
        <label className="mb-1 block text-[10px] text-[#858b9b]">Data i godzina</label>
        <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="mb-3 h-10 w-full rounded-xl border border-white/[0.08] bg-[#171722] px-3 text-xs outline-none"/>
        <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-[#aeb3c1]"><Users size={13}/> Zaproś wzajemnych znajomych</p>
        <div className="mb-3 max-h-32 space-y-1 overflow-y-auto">
          {friends.map((friend) => <label key={friend.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-white/[0.04]"><input type="checkbox" checked={selectedInvitees.includes(friend.id)} onChange={(e) => setSelectedInvitees((ids) => e.target.checked ? [...ids, friend.id] : ids.filter((id) => id !== friend.id))} className="accent-[#9188ff]"/><span>{friend.display_name || friend.username}</span></label>)}
          {friends.length === 0 && <p className="text-[10px] text-[#858b9b]">Brak wzajemnych znajomych do zaproszenia.</p>}
        </div>
        <button disabled={busy} onClick={createMeetup} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#9188ff] text-xs font-bold text-[#10101a] disabled:opacity-50"><CalendarDays size={14}/> Utwórz spotkanie i zaproś</button>
        {meetups.map((meetup) => <button key={meetup.id} onClick={() => onSelectPoint({ latitude: meetup.latitude, longitude: meetup.longitude })} className="mt-2 flex w-full items-center gap-2 rounded-xl border border-white/[0.06] p-2 text-left"><Clock3 size={14} className="text-[#aaa4ff]"/><span className="min-w-0"><span className="block truncate text-xs font-medium">{meetup.title}</span><span className="block text-[10px] text-[#858b9b]">{new Date(meetup.starts_at).toLocaleString("pl-PL")}</span></span></button>)}
        {incoming.map((invite) => invite.meetup && <div key={invite.id} className="mt-2 rounded-xl border border-[#aaa4ff]/20 bg-[#9188ff]/[0.06] p-3">
          <p className="text-xs font-semibold">{invite.meetup.title}</p><p className="mt-1 text-[10px] text-[#858b9b]">{invite.meetup.place_name} · {new Date(invite.meetup.starts_at).toLocaleString("pl-PL")}</p>
          <div className="mt-2 flex gap-2"><button onClick={() => void respond(invite.id,"accepted")} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-400/15 py-2 text-[10px] font-bold text-emerald-300"><Check size={12}/> Przyjmij</button><button onClick={() => void respond(invite.id,"declined")} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-white/[0.06] py-2 text-[10px] font-bold text-[#aeb3c1]"><X size={12}/> Odrzuć</button></div>
        </div>)}
      </section>
      {notice && <p role="status" className="rounded-xl border border-[#aaa4ff]/15 bg-[#9188ff]/[0.06] p-3 text-[11px] leading-5 text-[#d9d6ff]">{notice}</p>}
    </div>
  );
}
