import { useSyncExternalStore } from 'react';
import type { Category } from './assets';
import type { Lang } from './i18n';

export interface Profile { name: string; program: string; bio: string; contact: string; photo?: string }
export interface EventItem {
  id: string; title: string; date: string; time: string; place: string; description: string;
  category: Category; organiser: string; clubId?: string; shared?: boolean; createdAt: number;
}
export interface Club { id: string; name: string; description: string; category: Category; contact: string; shared?: boolean; createdAt: number }
export interface Classmate { id: string; name: string; program: string; bio: string; contact: string; addedAt: number }

export interface State {
  lang: Lang;
  onboarded: boolean;
  profile: Profile | null;
  events: EventItem[];
  clubs: Club[];
  going: string[];
  joined: string[];
  classmates: Classmate[];
}

const KEY = 'wasla.v2';

function detectLang(): Lang {
  try {
    const old = localStorage.getItem('wasla.lang');
    if (old === 'en' || old === 'fr') return old;
  } catch { /* ignore */ }
  return (navigator.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';
}

function load(): State {
  const base: State = { lang: detectLang(), onboarded: false, profile: null, events: [], clubs: [], going: [], joined: [], classmates: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<State>;
      return { ...base, ...s, lang: s.lang === 'en' || s.lang === 'fr' ? s.lang : base.lang };
    }
  } catch { /* corrupted storage: start fresh */ }
  return base;
}

let state: State = load();
const listeners = new Set<() => void>();

function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
}

export const getState = () => state;
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state));
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Stable id for an item received through a link, so opening it twice doesn't duplicate it. */
export function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 's' + (h >>> 0).toString(36);
}

export const setLang = (lang: Lang) => set({ lang });
export const setOnboarded = () => set({ onboarded: true });
export const saveProfile = (profile: Profile) => set({ profile, onboarded: true });

export const upsertEvent = (e: EventItem) => set((s) => ({ events: [e, ...s.events.filter((x) => x.id !== e.id)] }));
export const deleteEvent = (id: string) => set((s) => ({ events: s.events.filter((x) => x.id !== id), going: s.going.filter((x) => x !== id) }));
export const setGoing = (id: string, on: boolean) => set((s) => ({ going: on ? [...new Set([...s.going, id])] : s.going.filter((x) => x !== id) }));

export const upsertClub = (c: Club) => set((s) => ({ clubs: [c, ...s.clubs.filter((x) => x.id !== c.id)] }));
export const deleteClub = (id: string) => set((s) => ({
  clubs: s.clubs.filter((x) => x.id !== id), joined: s.joined.filter((x) => x !== id),
  events: s.events.map((e) => (e.clubId === id ? { ...e, clubId: undefined } : e)),
}));
export const setJoined = (id: string, on: boolean) => set((s) => ({ joined: on ? [...new Set([...s.joined, id])] : s.joined.filter((x) => x !== id) }));

export const addClassmate = (c: Classmate) => set((s) => ({ classmates: [c, ...s.classmates.filter((x) => x.id !== c.id)] }));
export const removeClassmate = (id: string) => set((s) => ({ classmates: s.classmates.filter((x) => x.id !== id) }));
