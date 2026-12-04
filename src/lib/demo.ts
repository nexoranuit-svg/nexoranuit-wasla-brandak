/* Sample content for the guided tour (/demo). It lives only in the browser:
   nothing here is read from or written to the database. Every card built from it carries a "sample data" band. */
import { artUrl, kit } from './assets';
import { DICTS, type Lang } from './i18n';
import { fmtDate, fmtTime } from './format';
import { origin } from './share';
import { blank } from '../cards/data';
import type { CardData } from '../cards/templates';
import type { TicketCheck } from './store';

export const DEMO_CODE = '5A3B1E00DE30C0DE';
export const demoCheckUrl = () => `${origin()}/demo/check`;
export const demoUrl = () => `${origin()}/demo`;

export interface DemoState { registered: boolean; checkedInAt?: string }
const KEY = 'wasla.demo';
export function readDemo(): DemoState {
  try { return { registered: false, ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch { return { registered: false }; }
}
export function writeDemo(s: DemoState) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }

const pad = (n: number) => String(n).padStart(2, '0');
function dayFromNow(n: number) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function demoCards(lang: Lang, s: DemoState) {
  const D = DICTS[lang].demo;
  const date = dayFromNow(12), time = '15:00';
  const student = { name: D.studentName, program: D.studentProgram };
  const base: CardData = { ...blank(lang), demo: true };
  const event: CardData = {
    ...base, ...student, title: D.eventTitle, date, time, place: D.eventPlace, by: D.eventBy, category: 'workshop', art: artUrl('workshop', lang),
    link: demoUrl(), spots: { left: 7, capacity: 40 },
  };
  const ticket: CardData = { ...event, ticket: { code: DEMO_CODE, url: demoCheckUrl(), checkedInAt: s.checkedInAt } };
  const club: CardData = {
    ...base, ...student, title: D.clubName, subtitle: D.clubDesc, category: 'workshop', art: artUrl('workshop', lang), link: demoUrl(), place: 'FST Nouakchott',
    items: D.programme.map(([label, days]) => ({ label, when: [fmtDate(dayFromNow(12 + days), lang), fmtTime(time, lang)].join(' · ') })),
  };
  const profile: CardData = { ...base, ...student, subtitle: D.studentBio, link: demoUrl(), category: 'social', art: kit('onb-share', lang), stats: { events: 3, clubs: 2, classmates: 14 } };
  return { event, ticket, club, profile, date, time };
}

/** What the verification page would show to each kind of visitor, for the sample ticket. */
export function demoCheck(lang: Lang, s: DemoState, role: 'organiser' | 'holder' | 'public'): TicketCheck {
  const D = DICTS[lang].demo;
  const { date, time } = demoCards(lang, s);
  const event = { id: 'demo', title: D.eventTitle, startsAt: `${date}T${time}:00`, location: D.eventPlace, organiser: D.eventBy };
  if (role === 'public') return { status: 'valid', role, event };
  return {
    status: 'valid', role, event, code: DEMO_CODE, checkedIn: !!s.checkedInAt, checkedInAt: s.checkedInAt,
    attendee: { id: 'demo', name: D.studentName, program: D.studentProgram },
  };
}
