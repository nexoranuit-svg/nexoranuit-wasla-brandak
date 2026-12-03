import type { Lang } from './i18n';

const loc = (l: Lang) => (l === 'fr' ? 'fr-FR' : 'en-GB');
const parse = (date: string) => new Date(date + 'T12:00:00');

export const fmtDate = (date: string, l: Lang, long = false) =>
  date ? new Intl.DateTimeFormat(loc(l), long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' }).format(parse(date)) : '';

export const fmtDay = (date: string, l: Lang) => {
  if (!date) return { day: '', month: '' };
  const d = parse(date);
  return { day: String(d.getDate()), month: new Intl.DateTimeFormat(loc(l), { month: 'short' }).format(d).replace('.', '') };
};

export function fmtTime(time: string, l: Lang) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  if (l === 'fr') return `${h} h ${String(m).padStart(2, '0')}`.replace(' h 00', ' h');
  return new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(2000, 0, 1, h, m)).replace(':00', '');
}

export function todayIso() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function plusDays(n: number) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
/** Whole days from today to the date (negative when past). */
export function daysUntil(date: string) {
  if (!date) return NaN;
  const a = parse(todayIso()).getTime(), b = parse(date).getTime();
  return Math.round((b - a) / 864e5);
}
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || 'W';
