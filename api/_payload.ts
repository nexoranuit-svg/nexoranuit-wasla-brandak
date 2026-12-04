// Shared by the link-preview functions: reads the payload that a Wasla share link carries.
export type Kind = 'e' | 'c' | 'u';
export type Lang = 'en' | 'fr';
const CATS = ['workshop', 'meeting', 'visit', 'competition', 'social', 'announcement'] as const;
type Cat = (typeof CATS)[number];
export const ART: Record<Cat, string> = { workshop: 'art-ideas', meeting: 'art-planning', visit: 'art-places', competition: 'trophy', social: 'onb-share', announcement: 'onb-notify' };
/** Illustrations #4 and #5 have French words drawn in them; English previews use their English version. */
export const ogArt = (v: { art: string; lang: Lang }) => (v.lang === 'en' && (v.art === 'onb-share' || v.art === 'onb-notify') ? `${v.art}-en` : v.art);
export const CAT_LABEL: Record<Lang, Record<Cat, string>> = {
  en: { workshop: 'Workshop', meeting: 'Meeting', visit: 'Visit & trip', competition: 'Competition', social: 'Social', announcement: 'Announcement' },
  fr: { workshop: 'Atelier', meeting: 'Réunion', visit: 'Visite & sortie', competition: 'Compétition', social: 'Rencontre', announcement: 'Annonce' },
};

export interface Preview { kind: Kind | 'home'; lang: Lang; title: string; line: string; description: string; label: string; art: string }

const s = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');

function fmtDate(d: string, l: Lang) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  return new Intl.DateTimeFormat(l === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
}
function fmtTime(t: string, l: Lang) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return '';
  const h = +m[1], mm = m[2];
  if (l === 'fr') return mm === '00' ? `${h} h` : `${h} h ${mm}`;
  return `${h % 12 || 12}${mm === '00' ? '' : ':' + mm} ${h < 12 ? 'am' : 'pm'}`;
}

export function readPayload(kind: string | null, p: string | null): Preview | null {
  if (!p || (kind !== 'e' && kind !== 'c' && kind !== 'u')) return null;
  let o: Record<string, unknown>;
  try { o = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')); } catch { return null; }
  if (!o || typeof o !== 'object' || !s(o.n, 1)) return null;
  const lang: Lang = o.l === 'en' ? 'en' : 'fr';
  const cat: Cat = (CATS as readonly string[]).includes(o.c as string) ? (o.c as Cat) : 'social';
  if (kind === 'e') {
    const line = [fmtDate(s(o.d, 10), lang) + (fmtTime(s(o.h, 5), lang) ? ' · ' + fmtTime(s(o.h, 5), lang) : ''), s(o.p, 80)].filter(Boolean).join(' — ');
    return { kind, lang, title: s(o.n, 90), line, description: s(o.x, 200) || [line, s(o.o, 60)].filter(Boolean).join(' · '), label: CAT_LABEL[lang][cat], art: ART[cat] };
  }
  if (kind === 'c') {
    return { kind, lang, title: s(o.n, 60), line: s(o.x, 120), description: s(o.x, 200), label: lang === 'fr' ? 'Club' : 'Club', art: ART[cat] };
  }
  return { kind, lang, title: s(o.n, 60), line: s(o.g, 60), description: [s(o.g, 60), s(o.b, 160)].filter(Boolean).join(' · '), label: lang === 'fr' ? 'Profil étudiant' : 'Student profile', art: 'onb-share' };
}

/* ---------- live items: /e/<uuid>, /c/<uuid>, /u/<uuid> ---------- */

const SB_URL = process.env.VITE_SUPABASE_URL || 'https://hqulaiwziwkoenghhumg.supabase.co';
const SB_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_nYvswZOqDlY_Wtlk36Wdkg_Mz_lkRx2';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rest(path: string, init?: RequestInit) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  if (!r.ok) return null;
  const j = await r.json();
  return Array.isArray(j) ? (j[0] ?? null) : j;
}

/** Reads a shared item: from the database for id links, from the URL for older links. */
/** The site's own link preview (home page, guided tour, ticket pages): English Wasla logo + pack illustration #46 (no baked-in text). */
export function homePreview(lang: Lang): Preview {
  return lang === 'fr'
    ? { kind: 'home', lang, title: 'Ta vie de campus, dans une seule appli.', line: 'Événements · Clubs · Camarades', description: '', label: 'FST Nouakchott', art: 'art-planning' }
    : { kind: 'home', lang, title: 'Your campus life, in one app.', line: 'Events · Clubs · Classmates', description: '', label: 'FST Nouakchott', art: 'art-planning' };
}

export async function loadPreview(kind: string | null, p: string | null, acceptLanguage: string | null): Promise<Preview | null> {
  if (!p || !UUID.test(p)) return readPayload(kind, p);
  const lang: Lang = (acceptLanguage ?? '').toLowerCase().startsWith('en') ? 'en' : 'fr';
  try {
    if (kind === 'e') {
      const o = await rest(`events?id=eq.${p}&is_published=eq.true&select=title,starts_at,location,description,category,organiser`);
      if (!o) return null;
      const cat: Cat = (CATS as readonly string[]).includes(o.category) ? o.category : 'meeting';
      const iso = String(o.starts_at ?? '');
      const line = [fmtDate(iso.slice(0, 10), lang) + (fmtTime(iso.slice(11, 16), lang) ? ' · ' + fmtTime(iso.slice(11, 16), lang) : ''), s(o.location, 80)].filter(Boolean).join(' — ');
      return { kind: 'e', lang, title: s(o.title, 90), line, description: s(o.description, 200) || [line, s(o.organiser, 60)].filter(Boolean).join(' · '), label: CAT_LABEL[lang][cat], art: ART[cat] };
    }
    if (kind === 'c') {
      const o = await rest(`clubs?id=eq.${p}&is_published=eq.true&select=name,description,category`);
      if (!o) return null;
      const cat: Cat = (CATS as readonly string[]).includes(o.category) ? o.category : 'meeting';
      return { kind: 'c', lang, title: s(o.name, 60), line: s(o.description, 120), description: s(o.description, 200), label: 'Club', art: ART[cat] };
    }
    if (kind === 'u') {
      const o = await rest('rpc/public_profile', { method: 'POST', body: JSON.stringify({ p_id: p }) });
      if (!o) return null;
      return { kind: 'u', lang, title: s(o.full_name, 60), line: s(o.program, 60), description: [s(o.program, 60), s(o.bio, 160)].filter(Boolean).join(' · '), label: lang === 'fr' ? 'Profil étudiant' : 'Student profile', art: 'onb-share' };
    }
  } catch { /* fall through */ }
  return null;
}
