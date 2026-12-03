// Shared by the link-preview functions: reads the payload that a Wasla share link carries.
export type Kind = 'e' | 'c' | 'u';
export type Lang = 'en' | 'fr';
const CATS = ['workshop', 'meeting', 'visit', 'competition', 'social', 'announcement'] as const;
type Cat = (typeof CATS)[number];
export const ART: Record<Cat, string> = { workshop: 'art-ideas', meeting: 'art-planning', visit: 'art-places', competition: 'trophy', social: 'onb-share', announcement: 'onb-notify' };
export const CAT_LABEL: Record<Lang, Record<Cat, string>> = {
  en: { workshop: 'Workshop', meeting: 'Meeting', visit: 'Visit & trip', competition: 'Competition', social: 'Social', announcement: 'Announcement' },
  fr: { workshop: 'Atelier', meeting: 'Réunion', visit: 'Visite & sortie', competition: 'Compétition', social: 'Rencontre', announcement: 'Annonce' },
};

export interface Preview { kind: Kind; lang: Lang; title: string; line: string; description: string; label: string; art: string }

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
