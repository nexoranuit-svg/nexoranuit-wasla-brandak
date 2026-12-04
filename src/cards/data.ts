import { artUrl, kit, LOGO, LOGO_ON_DARK, MARK } from '../lib/assets';
import type { Lang } from '../lib/i18n';
import { daysUntil, fmtDate, fmtTime } from '../lib/format';
import { clubUrl, eventUrl, personUrl, ticketUrl } from '../lib/share';
import type { Club, EventItem, MyTicket, Profile } from '../lib/store';
import type { CardData } from './templates';

export function blank(lang: Lang): CardData {
  return {
    lang, title: '', subtitle: '', date: '', time: '', place: '', by: '', category: 'meeting', art: artUrl('meeting', lang),
    name: '', program: '', link: '', items: [], logo: LOGO, logoOnDark: LOGO_ON_DARK, mark: MARK,
  };
}

export function fromEvent(e: EventItem, lang: Lang, me: Profile | null): CardData {
  return {
    ...blank(lang), title: e.title, date: e.date, time: e.time, place: e.place, by: e.organiser, category: e.category, art: artUrl(e.category, lang),
    link: eventUrl(e), name: me?.name ?? '', program: me?.program ?? '', photo: me?.photo,
    spots: e.capacity ? { left: Math.max(0, e.capacity - e.goingCount), capacity: e.capacity } : undefined,
  };
}

/** The student's real registration ticket (and certificate): the QR code opens this ticket's verification page. */
export function fromTicket(e: EventItem, lang: Lang, me: Profile | null, tk: MyTicket): CardData {
  return { ...fromEvent(e, lang, me), ticket: { code: tk.code, url: ticketUrl(tk.code), checkedInAt: tk.checkedInAt } };
}

export function programmeItems(events: EventItem[], lang: Lang) {
  return events
    .filter((e) => daysUntil(e.date) >= 0)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((e) => ({ when: [fmtDate(e.date, lang), fmtTime(e.time, lang)].filter(Boolean).join(' · '), label: e.title }));
}

export function fromClub(c: Club, lang: Lang, me: Profile | null, events: EventItem[]): CardData {
  return {
    ...blank(lang), title: c.name, subtitle: c.description, category: c.category, art: artUrl(c.category, lang), link: clubUrl(c),
    name: me?.name ?? '', program: me?.program ?? '', photo: me?.photo, items: programmeItems(events.filter((e) => e.clubId === c.id), lang), place: 'FST Nouakchott',
  };
}

export function fromProfile(p: Profile, lang: Lang, stats?: CardData['stats']): CardData {
  return { ...blank(lang), name: p.name, program: p.program, subtitle: p.bio, photo: p.photo, link: personUrl(p), category: 'social', art: kit('onb-share', lang), stats };
}
