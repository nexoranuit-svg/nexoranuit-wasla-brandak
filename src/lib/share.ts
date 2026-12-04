import { isCategory, type Category } from './assets';
import { getState, type Club, type EventItem, type Profile } from './store';

export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/* ---------- link payloads: everything needed to open an item travels in the URL ---------- */

function b64url(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s: string) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
const clip = (s: string | undefined, n: number) => (s ?? '').slice(0, n);

export interface EventPayload { n: string; d: string; h: string; p: string; x: string; c: Category; o: string; l?: string }
export interface ClubPayload { n: string; x: string; c: Category; m: string; l?: string }
export interface PersonPayload { n: string; g: string; b: string; m: string; l?: string }

export const encodeEvent = (e: EventItem) => b64url(JSON.stringify({ n: clip(e.title, 90), d: e.date, h: e.time, p: clip(e.place, 80), x: clip(e.description, 280), c: e.category, o: clip(e.organiser, 60), l: getState().lang } satisfies EventPayload));
export const encodeClub = (c: Club) => b64url(JSON.stringify({ n: clip(c.name, 60), x: clip(c.description, 280), c: c.category, m: clip(c.contact, 120), l: getState().lang } satisfies ClubPayload));
export const encodePerson = (p: Omit<Profile, 'id'>) => b64url(JSON.stringify({ n: clip(p.name, 60), g: clip(p.program, 60), b: clip(p.bio, 160), m: clip(p.contact, 120), l: getState().lang } satisfies PersonPayload));

function decode<T>(s: string, check: (o: Record<string, unknown>) => boolean): T | null {
  try {
    const o = JSON.parse(unb64url(s));
    return o && typeof o === 'object' && check(o) ? (o as T) : null;
  } catch { return null; }
}
const str = (v: unknown) => typeof v === 'string';
export const decodeEvent = (s: string) => decode<EventPayload>(s, (o) => str(o.n) && !!o.n && str(o.d) && /^\d{4}-\d{2}-\d{2}$/.test(o.d as string) && str(o.h) && str(o.p) && str(o.x) && isCategory(o.c) && str(o.o));
export const decodeClub = (s: string) => decode<ClubPayload>(s, (o) => str(o.n) && !!o.n && str(o.x) && isCategory(o.c) && str(o.m));
export const decodePerson = (s: string) => decode<PersonPayload>(s, (o) => str(o.n) && !!o.n && str(o.g) && str(o.b) && str(o.m));

/** The site's address. Opened as a file (portable build), links and emails point to the live site. */
export const LIVE_SITE = 'https://wasla-brandak.vercel.app';
export const origin = () => (window.location.protocol === 'file:' ? LIVE_SITE : window.location.origin);
/** Short links (/e/:id, /c/:id, /u/:id) get their own link preview image from the server. */
export const eventUrl = (e: EventItem) => `${origin()}/e/${e.shared ? encodeEvent(e) : e.id}`;
export const clubUrl = (c: Club) => `${origin()}/c/${c.shared ? encodeClub(c) : c.id}`;
export const personUrl = (p: Profile) => `${origin()}/u/${p.id || encodePerson(p)}`;
export const ticketUrl = (code: string) => `${origin()}/t/${code}`;

/* ---------- contact links ---------- */

/** Turns what a student typed (phone, email or link) into something that opens a conversation. */
export function contactHref(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  const digits = v.replace(/[^\d+]/g, '');
  if (digits.replace('+', '').length >= 8) {
    let d = digits.replace(/^\+/, '').replace(/^00/, '');
    if (d.length === 8) d = '222' + d; // Mauritanian local number
    return `https://wa.me/${d}`;
  }
  if (/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return `https://${v}`;
  return null;
}

/* ---------- sharing & files ---------- */

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

export async function shareLink(url: string, title: string, text?: string): Promise<ShareResult> {
  if (navigator.share) {
    try { await navigator.share({ url, title, text }); return 'shared'; }
    catch (e) { if (e instanceof Error && e.name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(url); return 'copied'; }
  catch { return 'failed'; }
}

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/** Shares an image file when the device supports it, otherwise downloads it. */
export async function shareFile(blob: Blob, filename: string, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return 'shared'; }
    catch (e) { if (e instanceof Error && e.name === 'AbortError') return 'cancelled'; }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

/* ---------- calendar ---------- */

export function icsFor(e: EventItem, url: string) {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const [y, m, d] = e.date.split('-').map(Number);
  const [hh, mm] = (e.time || '09:00').split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + 2 * 3600e3);
  const fmt = (dt: Date) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wasla//FST Nouakchott//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${e.id}@wasla`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.place)}`, `DESCRIPTION:${esc([e.description, e.organiser, url].filter(Boolean).join('\n\n'))}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'wasla';
