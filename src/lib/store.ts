import { useSyncExternalStore } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { isCategory, type Category } from './assets';
import type { Lang } from './i18n';
import { sb } from './supabase';

/* ---------- shapes used by the pages ---------- */

export interface Profile { id: string; name: string; program: string; bio: string; contact: string; photo?: string }
export interface EventItem {
  id: string; title: string; date: string; time: string; place: string; description: string;
  category: Category; organiser: string; clubId?: string; createdBy?: string; goingCount: number; capacity?: number; createdAt: number;
  /** Only for read-only cards opened from an old share link. */
  shared?: boolean;
}
export interface Club {
  id: string; name: string; description: string; category: Category; contact: string; createdBy?: string; membersCount: number; createdAt: number;
  shared?: boolean;
}
export type Classmate = Profile;

export interface State {
  lang: Lang;
  onboarded: boolean;
  /** 'loading' until the saved session has been read. */
  auth: 'loading' | 'out' | 'in';
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  events: EventItem[];
  clubs: Club[];
  loaded: boolean;
  loadError: boolean;
  going: string[];
  joined: string[];
  classmates: Classmate[];
  unreadMessages: number;
  unreadNotifications: number;
}

const KEY = 'wasla.prefs';

function detectLang(): Lang {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (p.lang === 'en' || p.lang === 'fr') return p.lang;
    const old = localStorage.getItem('wasla.lang');
    if (old === 'en' || old === 'fr') return old;
  } catch { /* ignore */ }
  return (navigator.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';
}
function onboardedBefore() {
  try { return !!JSON.parse(localStorage.getItem(KEY) || '{}').onboarded; } catch { return false; }
}

let state: State = {
  lang: detectLang(), onboarded: onboardedBefore(), auth: 'loading', userId: null, email: null, profile: null,
  events: [], clubs: [], loaded: false, loadError: false, going: [], joined: [], classmates: [], unreadMessages: 0, unreadNotifications: 0,
};
const listeners = new Set<() => void>();

function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify({ lang: state.lang, onboarded: state.onboarded })); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}

export const getState = () => state;
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state));
}

/* ---------- row mapping ---------- */

const pad = (n: number) => String(n).padStart(2, '0');
export function splitStart(iso: string) {
  const d = new Date(iso);
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
export const joinStart = (date: string, time: string) => new Date(`${date}T${time || '09:00'}:00`).toISOString();

type Row = Record<string, unknown>;
const s = (v: unknown) => (typeof v === 'string' ? v : '');
export function toEvent(r: Row): EventItem {
  const { date, time } = splitStart(s(r.starts_at));
  return {
    id: s(r.id), title: s(r.title), date, time, place: s(r.location), description: s(r.description),
    category: isCategory(r.category) ? r.category : 'meeting', organiser: s(r.organiser), clubId: (r.club_id as string) || undefined,
    createdBy: (r.created_by as string) || undefined, goingCount: Number(r.going_count) || 0,
    capacity: typeof r.capacity === 'number' ? r.capacity : undefined, createdAt: Date.parse(s(r.created_at)) || 0,
  };
}
export function toClub(r: Row): Club {
  return {
    id: s(r.id), name: s(r.name), description: s(r.description), category: isCategory(r.category) ? r.category : 'meeting',
    contact: s(r.contact), createdBy: (r.created_by as string) || undefined, membersCount: Number(r.members_count) || 0, createdAt: Date.parse(s(r.created_at)) || 0,
  };
}
export function toProfile(r: Row): Profile {
  return { id: s(r.id), name: s(r.full_name), program: s(r.program), bio: s(r.bio), contact: s(r.contact), photo: s(r.avatar_url) || undefined };
}
export const PROFILE_COLS = 'id, full_name, program, bio, contact, avatar_url';

/* ---------- loading ---------- */

export async function loadPublic() {
  const [ev, cl] = await Promise.all([
    sb.from('events').select('*').eq('is_published', true).order('starts_at', { ascending: true }).limit(500),
    sb.from('clubs').select('*').eq('is_published', true).order('name').limit(500),
  ]);
  if (ev.error || cl.error) { set({ loadError: true, loaded: true }); return; }
  set({ events: (ev.data ?? []).map(toEvent), clubs: (cl.data ?? []).map(toClub), loaded: true, loadError: false });
}

async function loadMine(uid: string) {
  const [p, reg, mem, con] = await Promise.all([
    sb.from('profiles').select(PROFILE_COLS + ', preferred_language').eq('id', uid).maybeSingle(),
    sb.from('event_registrations').select('event_id').eq('user_id', uid).eq('status', 'registered'),
    sb.from('club_members').select('club_id').eq('user_id', uid),
    sb.from('contacts').select(`contact:profiles!contacts_contact_id_fkey(${PROFILE_COLS})`).eq('user_id', uid).order('created_at', { ascending: false }),
  ]);
  const prof = p.data ? toProfile(p.data as unknown as Row) : null;
  set({
    profile: prof && prof.name ? prof : prof ? { ...prof, name: '' } : null,
    going: (reg.data ?? []).map((r) => r.event_id as string),
    joined: (mem.data ?? []).map((r) => r.club_id as string),
    classmates: (con.data ?? []).map((r) => (r as Row).contact).filter(Boolean).map((c) => toProfile(c as Row)),
  });
  refreshCounts();
}

export async function refreshCounts() {
  const uid = state.userId;
  if (!uid) return;
  const [n, c] = await Promise.all([
    sb.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid).is('read_at', null),
    sb.rpc('my_conversations'),
  ]);
  set({
    unreadNotifications: n.count ?? 0,
    unreadMessages: ((c.data ?? []) as { unread: number }[]).reduce((a, r) => a + (r.unread || 0), 0),
  });
}

let channel: RealtimeChannel | null = null;
const inboxListeners = new Set<(kind: 'message' | 'notification', row: Row) => void>();
/** Lets pages react to new messages / notifications without opening their own socket. */
export function onInbox(fn: (kind: 'message' | 'notification', row: Row) => void) { inboxListeners.add(fn); return () => { inboxListeners.delete(fn); }; }

function listen(uid: string) {
  channel?.unsubscribe();
  channel = sb.channel('inbox:' + uid)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, (p) => {
      refreshCounts(); inboxListeners.forEach((f) => f('notification', p.new as Row));
      // A club event or a new member changes public data other students created: refresh it.
      if ((p.new as Row).type === 'club_event' || (p.new as Row).type === 'club_join') loadPublic();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => {
      refreshCounts(); inboxListeners.forEach((f) => f('message', p.new as Row));
    })
    .subscribe();
}

async function applySession(session: Session | null) {
  const uid = session?.user.id ?? null;
  if (uid === state.userId && state.auth !== 'loading') return;
  if (!uid) {
    channel?.unsubscribe(); channel = null;
    set({ auth: 'out', userId: null, email: null, profile: null, going: [], joined: [], classmates: [], unreadMessages: 0, unreadNotifications: 0 });
    return;
  }
  set({ auth: 'in', userId: uid, email: session!.user.email ?? null });
  await loadMine(uid);
  listen(uid);
}

let started = false;
export function startSync() {
  if (started) return;
  started = true;
  loadPublic();
  sb.auth.getSession().then(({ data }) => applySession(data.session));
  sb.auth.onAuthStateChange((_e, session) => { setTimeout(() => applySession(session), 0); });
  window.addEventListener('focus', () => { loadPublic(); refreshCounts(); });
}

/* ---------- preferences ---------- */

export const setLang = (lang: Lang) => {
  set({ lang });
  if (state.userId) sb.from('profiles').update({ preferred_language: lang }).eq('id', state.userId).then(() => {});
};
export const setOnboarded = () => set({ onboarded: true });

/* ---------- profile ---------- */

export async function saveProfile(p: Omit<Profile, 'id'>, photoFile?: Blob | null) {
  const uid = state.userId;
  if (!uid) throw new Error('not_signed_in');
  let avatar_url = p.photo ?? null;
  if (photoFile) {
    const ext = photoFile.type === "image/png" ? "png" : photoFile.type === "image/webp" ? "webp" : "jpg";
    const path = `${uid}/avatar-${Date.now()}.${ext}`;
    const up = await sb.storage.from('avatars').upload(path, photoFile, { contentType: photoFile.type || 'image/jpeg', upsert: false });
    if (up.error) throw up.error;
    avatar_url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  }
  const { data, error } = await sb.from('profiles')
    .update({ full_name: p.name, program: p.program, bio: p.bio, contact: p.contact, avatar_url, preferred_language: state.lang })
    .eq('id', uid).select(PROFILE_COLS).single();
  if (error) throw error;
  set({ profile: toProfile(data as Row), onboarded: true });
}

/* ---------- events ---------- */

export type EventInput = Pick<EventItem, 'title' | 'date' | 'time' | 'place' | 'description' | 'category' | 'organiser' | 'clubId' | 'capacity'>;
const eventRow = (e: EventInput) => ({
  title: e.title, starts_at: joinStart(e.date, e.time), location: e.place, description: e.description, category: e.category,
  organiser: e.organiser, club_id: e.clubId ?? null, capacity: e.capacity ?? null,
});

export async function createEvent(e: EventInput) {
  const { data, error } = await sb.from('events').insert({ ...eventRow(e), is_published: true }).select('*').single();
  if (error) throw error;
  const ev = toEvent(data as Row);
  set((st) => ({ events: [...st.events, ev] }));
  return ev;
}
export async function updateEvent(id: string, e: EventInput) {
  const { data, error } = await sb.from('events').update(eventRow(e)).eq('id', id).select('*').single();
  if (error) throw error;
  const ev = toEvent(data as Row);
  set((st) => ({ events: st.events.map((x) => (x.id === id ? ev : x)) }));
  return ev;
}
export async function deleteEvent(id: string) {
  const { error } = await sb.from('events').delete().eq('id', id);
  if (error) throw error;
  set((st) => ({ events: st.events.filter((x) => x.id !== id), going: st.going.filter((x) => x !== id) }));
}
/** Fetches one event (e.g. opened from a link before the list has loaded). */
export async function fetchEvent(id: string) {
  const { data } = await sb.from('events').select('*').eq('id', id).maybeSingle();
  if (!data) return null;
  const ev = toEvent(data as Row);
  set((st) => ({ events: st.events.some((x) => x.id === id) ? st.events.map((x) => (x.id === id ? ev : x)) : [...st.events, ev] }));
  return ev;
}

export async function setGoing(id: string, on: boolean) {
  const uid = state.userId;
  if (!uid) throw new Error('not_signed_in');
  if (on) {
    const { error } = await sb.from('event_registrations').insert({ event_id: id });
    if (error && error.code !== '23505') throw error; // 23505: already registered
  } else {
    const { error } = await sb.from('event_registrations').delete().eq('event_id', id).eq('user_id', uid);
    if (error) throw error;
  }
  set((st) => ({ going: on ? [...new Set([...st.going, id])] : st.going.filter((x) => x !== id) }));
  await fetchEvent(id); // fresh attendee count
}

export interface Attendee extends Profile { at: string; checkedInAt?: string }
export async function fetchAttendees(eventId: string): Promise<Attendee[]> {
  const { data, error } = await sb.from('event_registrations')
    .select(`created_at, checked_in_at, user:profiles!event_registrations_user_id_fkey(${PROFILE_COLS})`).eq('event_id', eventId).eq('status', 'registered').order('created_at');
  if (error) throw error;
  return (data ?? []).map((r) => ({ ...toProfile((r as Row).user as Row), at: s((r as Row).created_at), checkedInAt: ((r as Row).checked_in_at as string) || undefined }));
}

/* ---------- tickets ---------- */

/** The signed-in student's own registration for an event: its ticket code and check-in state. */
export interface MyTicket { code: string; registeredAt: string; checkedInAt?: string }
export async function fetchMyTicket(eventId: string): Promise<MyTicket | null> {
  if (!state.userId) return null;
  const { data, error } = await sb.from('event_registrations').select('ticket_code, created_at, checked_in_at')
    .eq('event_id', eventId).eq('user_id', state.userId).eq('status', 'registered').maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as Row;
  return { code: s(r.ticket_code), registeredAt: s(r.created_at), checkedInAt: (r.checked_in_at as string) || undefined };
}

export interface TicketCheck {
  status: 'valid' | 'invalid';
  role?: 'organiser' | 'holder' | 'public';
  event?: { id: string; title: string; startsAt: string; location: string; organiser: string };
  checkedIn?: boolean;
  code?: string; registeredAt?: string; checkedInAt?: string;
  attendee?: { id: string; name: string; program: string; photo?: string };
}
export async function verifyTicket(code: string): Promise<TicketCheck> {
  const { data, error } = await sb.rpc('verify_ticket', { p_code: code });
  if (error) throw error;
  const r = (data ?? {}) as Row;
  if (r.status !== 'valid') return { status: 'invalid' };
  const e = r.event as Row, a = r.attendee as Row | undefined;
  return {
    status: 'valid', role: r.role as TicketCheck['role'], checkedIn: !!r.checked_in,
    event: { id: s(e.id), title: s(e.title), startsAt: s(e.starts_at), location: s(e.location), organiser: s(e.organiser) },
    code: (r.code as string) || undefined, registeredAt: (r.registered_at as string) || undefined, checkedInAt: (r.checked_in_at as string) || undefined,
    attendee: a ? { id: s(a.id), name: s(a.name), program: s(a.program), photo: (a.avatar_url as string) || undefined } : undefined,
  };
}
export async function setCheckIn(code: string, on: boolean): Promise<string | null> {
  const { data, error } = await sb.rpc('set_ticket_check_in', { p_code: code, p_in: on });
  if (error) throw error;
  return (data as string | null) ?? null;
}

/* ---------- clubs ---------- */

export type ClubInput = Pick<Club, 'name' | 'description' | 'category' | 'contact'>;
export async function createClub(c: ClubInput) {
  const { data, error } = await sb.from('clubs').insert({ ...c, is_published: true }).select('*').single();
  if (error) throw error;
  const club = toClub(data as Row);
  set((st) => ({ clubs: [...st.clubs, club], joined: [...st.joined, club.id] }));
  await fetchClub(club.id);
  return club;
}
export async function updateClub(id: string, c: ClubInput) {
  const { data, error } = await sb.from('clubs').update(c).eq('id', id).select('*').single();
  if (error) throw error;
  const club = toClub(data as Row);
  set((st) => ({ clubs: st.clubs.map((x) => (x.id === id ? club : x)) }));
}
export async function deleteClub(id: string) {
  const { error } = await sb.from('clubs').delete().eq('id', id);
  if (error) throw error;
  set((st) => ({
    clubs: st.clubs.filter((x) => x.id !== id), joined: st.joined.filter((x) => x !== id),
    events: st.events.map((e) => (e.clubId === id ? { ...e, clubId: undefined } : e)),
  }));
}
export async function fetchClub(id: string) {
  const { data } = await sb.from('clubs').select('*').eq('id', id).maybeSingle();
  if (!data) return null;
  const club = toClub(data as Row);
  set((st) => ({ clubs: st.clubs.some((x) => x.id === id) ? st.clubs.map((x) => (x.id === id ? club : x)) : [...st.clubs, club] }));
  return club;
}
export async function setJoined(id: string, on: boolean) {
  const uid = state.userId;
  if (!uid) throw new Error('not_signed_in');
  const { error } = on
    ? await sb.from('club_members').insert({ club_id: id, user_id: uid, role: 'member' })
    : await sb.from('club_members').delete().eq('club_id', id).eq('user_id', uid);
  if (error && !(on && error.code === '23505')) throw error;
  set((st) => ({ joined: on ? [...new Set([...st.joined, id])] : st.joined.filter((x) => x !== id) }));
  await fetchClub(id);
}
export interface Member extends Profile { role: 'owner' | 'member' }
export async function fetchMembers(clubId: string): Promise<Member[]> {
  const { data, error } = await sb.from('club_members')
    .select(`role, created_at, user:profiles!club_members_user_id_fkey(${PROFILE_COLS})`).eq('club_id', clubId).order('created_at');
  if (error) throw error;
  return (data ?? []).map((r) => ({ ...toProfile((r as Row).user as Row), role: (r as Row).role === 'owner' ? 'owner' : 'member' }));
}

/* ---------- people ---------- */

export async function fetchProfile(id: string): Promise<Profile | null> {
  if (state.userId) {
    const { data } = await sb.from('profiles').select(PROFILE_COLS).eq('id', id).maybeSingle();
    return data && (data as Row).full_name ? toProfile(data as Row) : null;
  }
  const { data } = await sb.rpc('public_profile', { p_id: id });
  const r = (data as Row[] | null)?.[0];
  return r ? { ...toProfile(r), contact: '' } : null;
}
export async function searchPeople(q: string, limit = 40): Promise<Profile[]> {
  let req = sb.from('profiles').select(PROFILE_COLS).neq('full_name', '').order('full_name').limit(limit);
  const term = q.trim().replace(/[%,()]/g, ' ');
  if (term) req = req.or(`full_name.ilike.%${term}%,program.ilike.%${term}%,bio.ilike.%${term}%`);
  const { data, error } = await req;
  if (error) throw error;
  return (data ?? []).map((r) => toProfile(r as Row));
}
export async function addClassmate(p: Profile) {
  const { error } = await sb.from('contacts').insert({ contact_id: p.id });
  if (error && error.code !== '23505') throw error;
  set((st) => ({ classmates: [p, ...st.classmates.filter((x) => x.id !== p.id)] }));
}
export async function removeClassmate(id: string) {
  const { error } = await sb.from('contacts').delete().eq('contact_id', id).eq('user_id', state.userId ?? '');
  if (error) throw error;
  set((st) => ({ classmates: st.classmates.filter((x) => x.id !== id) }));
}

/* ---------- messages ---------- */

export interface Conversation { id: string; other: Profile; lastBody: string; lastSender: string | null; lastAt: string; unread: number }
export async function fetchConversations(): Promise<Conversation[]> {
  const { data, error } = await sb.rpc('my_conversations');
  if (error) throw error;
  return ((data ?? []) as Row[]).map((r) => ({
    id: s(r.conversation_id), other: { id: s(r.other_id), name: s(r.other_name), program: s(r.other_program), bio: '', contact: '', photo: s(r.other_avatar) || undefined },
    lastBody: s(r.last_body), lastSender: (r.last_sender as string) || null, lastAt: s(r.last_at), unread: Number(r.unread) || 0,
  }));
}
export async function startConversation(otherId: string) {
  const { data, error } = await sb.rpc('start_direct_conversation', { p_other: otherId });
  if (error) throw error;
  return data as string;
}
export interface Message { id: string; conversationId: string; sender: string; body: string; at: string; pending?: boolean }
export const toMessage = (r: Row): Message => ({ id: s(r.id), conversationId: s(r.conversation_id), sender: s(r.sender_id), body: s(r.body), at: s(r.created_at) });
export async function fetchMessages(conv: string): Promise<Message[]> {
  const { data, error } = await sb.from('messages').select('*').eq('conversation_id', conv).order('created_at', { ascending: true }).limit(300);
  if (error) throw error;
  return (data ?? []).map((r) => toMessage(r as Row));
}
export async function sendMessage(conv: string, body: string) {
  const { data, error } = await sb.from('messages').insert({ conversation_id: conv, body }).select('*').single();
  if (error) throw error;
  return toMessage(data as Row);
}
export async function markRead(conv: string) {
  if (!state.userId) return;
  await sb.from('conversation_members').update({ last_read_at: new Date().toISOString() }).eq('conversation_id', conv).eq('user_id', state.userId);
  refreshCounts();
}

/* ---------- notifications ---------- */

export interface Notice { id: string; type: 'registration' | 'club_join' | 'club_event' | 'contact_added'; actor?: Profile; eventId?: string; clubId?: string; eventTitle?: string; clubName?: string; at: string; read: boolean }
export async function fetchNotifications(): Promise<Notice[]> {
  const { data, error } = await sb.from('notifications')
    .select(`id, type, event_id, club_id, created_at, read_at, actor:profiles!notifications_actor_id_fkey(${PROFILE_COLS}), event:events(title), club:clubs(name)`)
    .order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []).map((r) => {
    const x = r as Row;
    return {
      id: s(x.id), type: x.type as Notice['type'], actor: x.actor ? toProfile(x.actor as Row) : undefined,
      eventId: (x.event_id as string) || undefined, clubId: (x.club_id as string) || undefined,
      eventTitle: (x.event as Row | null)?.title as string | undefined, clubName: (x.club as Row | null)?.name as string | undefined, at: s(x.created_at), read: !!x.read_at,
    };
  });
}
export async function markAllNotificationsRead() {
  if (!state.userId) return;
  await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', state.userId).is('read_at', null);
  set({ unreadNotifications: 0 });
}

/* ---------- account ---------- */

export async function signOut() {
  await sb.auth.signOut();
}
