import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { artUrl, ICON, kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { daysUntil, fmtDate, fmtDay, fmtTime, plusDays } from '../lib/format';
import { Link, match, navigate, query } from '../lib/router';
import { decodeEvent, downloadBlob, eventUrl, icsFor, isUuid, shareLink, slug } from '../lib/share';
import { createEvent, deleteEvent, fetchAttendees, fetchEvent, loadPublic, setGoing, updateEvent, useStore, type Attendee, type EventInput, type EventItem } from '../lib/store';
import { fromEvent, fromTicket } from '../cards/data';
import { CardActions, CardGallery, CardPreview } from '../components/CardPreview';
import { CategoryPicker } from '../components/pickers';
import { Avatar, Button, ButtonLink, Card, cx, EmptyState, errText, Field, Icon, Input, Loading, PageHeader, Pill, requireAuth, Select, Textarea, toast } from '../components/ui';
import { NotFound } from './Help';
import { MyTicketSection, useMyTicket } from './Tickets';

export function useDayLabel() {
  const { t } = useT();
  return (date: string) => {
    const n = daysUntil(date);
    if (isNaN(n)) return '';
    if (n < 0) return t.events.ended;
    if (n === 0) return t.events.today;
    if (n === 1) return t.events.tomorrow;
    return fill(t.events.inDays, { n });
  };
}

/** The event from the cache, fetched from the server when it isn't there yet. */
export function useEvent(id: string) {
  const e = useStore((st) => st.events.find((x) => x.id === id));
  const [state, setState] = useState<'idle' | 'loading' | 'missing'>('idle');
  useEffect(() => {
    if (e || !isUuid(id)) { if (!e) setState('missing'); return; }
    let live = true;
    setState('loading');
    fetchEvent(id).then((r) => { if (live) setState(r ? 'idle' : 'missing'); });
    return () => { live = false; };
  }, [id, !!e]); // eslint-disable-line react-hooks/exhaustive-deps
  return { e, loading: !e && state !== 'missing', missing: !e && state === 'missing' };
}

export const byDate = (a: EventItem, b: EventItem) => (a.date + a.time).localeCompare(b.date + b.time);

export function EventCard({ e }: { e: EventItem }) {
  const { t, lang } = useT();
  const going = useStore((s) => s.going.includes(e.id));
  const dayLabel = useDayLabel();
  const { day, month } = fmtDay(e.date, lang);
  const past = daysUntil(e.date) < 0;
  return (
    <Link to={`/events/${e.id}`} className={cx('group flex gap-4 rounded-3xl bg-paper p-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-ink/20 sm:p-4', past && 'opacity-70')}>
      <div className="relative shrink-0">
        <div className="size-24 rounded-2xl bg-teal-l p-1 sm:size-28"><img src={artUrl(e.category, lang)} alt="" className="size-full object-contain mix-blend-multiply" /></div>
        <div className="absolute -bottom-2 -right-2 rounded-xl bg-ink px-2 py-1 text-center leading-none text-paper shadow">
          <b className="block font-display text-lg">{day}</b><span className="text-[10px] uppercase tracking-wide">{month}</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 py-1">
        <div className="mb-1 flex flex-wrap gap-1.5">
          <Pill tone="muted">{t.cat[e.category]}</Pill>
          {going && <Pill tone="teal">✓ {t.events.goingBadge}</Pill>}
          {e.shared && <Pill tone="saffron">{t.common.shared}</Pill>}
        </div>
        <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-ink group-hover:text-teal-d">{e.title}</h3>
        <p className="mt-1 text-sm text-muted">{[fmtDate(e.date, lang), fmtTime(e.time, lang)].filter(Boolean).join(' · ')} — <span className="font-semibold text-ink/80">{dayLabel(e.date)}</span></p>
        <p className="truncate text-sm text-muted">{e.place}{e.organiser ? ` · ${e.organiser}` : ''}</p>
        {(e.goingCount > 0 || e.capacity) && <p className="mt-1 text-xs font-semibold text-teal-d">{fill(t.events.goingCount, { n: e.goingCount })}{e.capacity ? ` · ${e.goingCount >= e.capacity ? t.events.full : (e.capacity - e.goingCount === 1 ? t.events.spotLeft1 : fill(t.events.spotsLeft, { n: e.capacity - e.goingCount }))}` : ''}</p>}
      </div>
    </Link>
  );
}

export function EventsPage() {
  const { t } = useT();
  const events = useStore((s) => s.events);
  const going = useStore((s) => s.going);
  const loaded = useStore((s) => s.loaded);
  const loadError = useStore((s) => s.loadError);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'going' | 'past' | 'all'>('upcoming');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return events
      .filter((e) => tab === 'all' || (tab === 'going' ? going.includes(e.id) : tab === 'past' ? daysUntil(e.date) < 0 : daysUntil(e.date) >= 0))
      .filter((e) => !s || [e.title, e.place, e.organiser, e.description, t.cat[e.category]].join(' ').toLowerCase().includes(s))
      .sort(tab === 'past' ? (a, b) => byDate(b, a) : byDate);
  }, [events, going, q, tab, t]);

  return (
    <>
      <PageHeader title={t.events.title} lead={t.events.lead} actions={<ButtonLink to="/events/new">+ {t.events.new}</ButtonLink>} />
      {!loaded ? <Loading label={t.common.loading} /> : loadError && events.length === 0 ? (
        <Card className="px-6"><EmptyState img={kit('offline')} title={t.common.loadError}><Button onClick={() => loadPublic()}>{t.common.retry}</Button></EmptyState></Card>
      ) : events.length === 0 ? (
        <Card className="px-6"><EmptyState img={kit('art-planning')} title={t.events.emptyTitle} text={t.events.emptyText}>
          <ButtonLink to="/events/new">+ {t.events.new}</ButtonLink><ButtonLink to="/clubs" variant="secondary">{t.home.ctaClubs}</ButtonLink>
        </EmptyState></Card>
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Icon n={ICON.search} className="pointer-events-none absolute left-2.5 top-1/2 size-7 -translate-y-1/2" />
              <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.events.search} aria-label={t.events.search} className="pl-12" />
            </div>
            <div role="tablist" className="flex gap-1 overflow-x-auto rounded-full bg-sand-d/60 p-1">
              {(['upcoming', 'going', 'past', 'all'] as const).map((k) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={cx('whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition', tab === k ? 'bg-paper text-ink shadow' : 'text-ink/70 hover:text-ink')}>
                  {t.events[k]}
                </button>
              ))}
            </div>
          </div>
          {list.length ? (
            <div className="grid gap-3 md:grid-cols-2">{list.map((e) => <EventCard key={e.id} e={e} />)}</div>
          ) : (
            <EmptyState compact img={kit('empty-search')} title={t.events.noMatch}>
              {(q || tab !== 'all') && <Button variant="secondary" onClick={() => { setQ(''); setTab('all'); }}>{t.events.all}</Button>}
            </EmptyState>
          )}
        </>
      )}
    </>
  );
}

export function EventForm({ id }: { id?: string }) {
  const { t, lang } = useT();
  const auth = useStore((s) => s.auth);
  const userId = useStore((s) => s.userId);
  const { e: existing, loading } = useEvent(id ?? '');
  const clubs = useStore((s) => s.clubs);
  const myClubs = useMemo(() => clubs.filter((c) => c.createdBy && c.createdBy === userId), [clubs, userId]);
  const me = useStore((s) => s.profile);
  const loaded = useStore((s) => s.loaded);
  useEffect(() => { if (auth === 'out') requireAuth(); }, [auth]);
  // Wait for the club list so a ?club= link preselects the club on a fresh page load.
  if (auth !== 'in' || !loaded || (id && loading)) return <Loading label={t.common.loading} />;
  if (id && (!existing || existing.createdBy !== userId)) return <NotFound title={t.event.notFound} text={t.event.notFoundText} />;
  return <EventFormInner key={id ?? 'new'} existing={existing} myClubs={myClubs} lang={lang} meName={me?.name ?? ''} />;
}

function EventFormInner({ existing, myClubs, lang, meName }: { existing?: EventItem; myClubs: { id: string; name: string; category: EventItem['category'] }[]; lang: 'en' | 'fr'; meName: string }) {
  const { t } = useT();
  const me = useStore((s) => s.profile);
  const preClub = myClubs.find((c) => c.id === query('club'));
  const [f, setF] = useState<EventInput>(() => existing ? { ...existing } : {
    title: '', date: plusDays(7), time: '18:00', place: '', description: '', category: preClub?.category ?? 'workshop',
    organiser: preClub?.name ?? meName, clubId: preClub?.id, capacity: undefined,
  });
  const [busy, setBusy] = useState(false);
  const up = (p: Partial<EventInput>) => setF((x) => ({ ...x, ...p }));
  const submit = async (ev: FormEvent) => {
    ev.preventDefault(); setBusy(true);
    const clean = { ...f, title: f.title.trim(), place: f.place.trim(), organiser: f.organiser.trim(), description: f.description.trim() };
    try {
      const saved = existing ? await updateEvent(existing.id, clean) : await createEvent(clean);
      if (!existing) toast(t.eventForm.published);
      navigate(`/events/${saved.id}`, { replace: !!existing });
    } catch (e) { toast(errText(t, e)); setBusy(false); }
  };
  const preview: EventItem = { id: existing?.id ?? 'preview', goingCount: 0, createdAt: 0, ...f, title: f.title || t.eventForm.namePh };
  return (
    <>
      <PageHeader title={existing ? t.eventForm.editTitle : t.eventForm.newTitle} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={submit} className="space-y-5">
          <Card className="space-y-5 p-5 sm:p-6">
            <Field label={t.eventForm.name}><Input required minLength={3} maxLength={90} value={f.title} onChange={(e) => up({ title: e.target.value })} placeholder={t.eventForm.namePh} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t.eventForm.date}><Input type="date" required value={f.date} onChange={(e) => up({ date: e.target.value })} /></Field>
              <Field label={t.eventForm.time}><Input type="time" required value={f.time} onChange={(e) => up({ time: e.target.value })} /></Field>
            </div>
            <Field label={t.eventForm.place}><Input required maxLength={80} value={f.place} onChange={(e) => up({ place: e.target.value })} placeholder={t.eventForm.placePh} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.eventForm.organiser} optional={t.common.optional}><Input maxLength={60} value={f.organiser} onChange={(e) => up({ organiser: e.target.value })} placeholder={t.eventForm.organiserPh} /></Field>
              <Field label={t.eventForm.capacity} optional={t.common.optional} hint={t.eventForm.capacityHint}>
                <Input type="number" min={1} max={5000} inputMode="numeric" value={f.capacity ?? ''} onChange={(e) => up({ capacity: e.target.value ? Math.max(1, Number(e.target.value)) : undefined })} />
              </Field>
            </div>
            {myClubs.length > 0 && (
              <Field label={t.eventForm.club} optional={t.common.optional} hint={t.eventForm.clubHint}>
                <Select value={f.clubId ?? ''} onChange={(e) => { const c = myClubs.find((x) => x.id === e.target.value); up({ clubId: c?.id, organiser: c ? c.name : f.organiser }); }}>
                  <option value="">{t.eventForm.noClub}</option>
                  {myClubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
            )}
            <CategoryPicker label={t.eventForm.category} value={f.category} onChange={(category) => up({ category })} />
            <Field label={t.eventForm.description} optional={t.common.optional}><Textarea maxLength={2000} value={f.description} onChange={(e) => up({ description: e.target.value })} placeholder={t.eventForm.descriptionPh} /></Field>
          </Card>
          <div className="flex gap-2">
            <Button type="submit" size="lg" disabled={busy}>{busy ? t.common.saving : existing ? t.eventForm.update : t.eventForm.submit}</Button>
            <Button size="lg" variant="secondary" onClick={() => history.back()}>{t.common.cancel}</Button>
          </div>
        </form>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-muted">{t.eventForm.preview}</p>
          <CardPreview id="poster" data={fromEvent(preview, lang, me)} />
        </aside>
      </div>
    </>
  );
}

function EventFacts({ e }: { e: EventItem }) {
  const { t, lang } = useT();
  const dayLabel = useDayLabel();
  const rows = [
    [ICON.calendar, t.event.when, `${fmtDate(e.date, lang, true)}${e.time ? ' · ' + fmtTime(e.time, lang) : ''}`, dayLabel(e.date)],
    [ICON.pin, t.event.where, e.place, ''],
    ...(e.organiser ? [[ICON.star, t.event.by, e.organiser, '']] : []),
  ] as [number, string, string, string][];
  return (
    <dl className="grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr]">
      {rows.map(([icon, k, v, extra]) => (
        <div key={k} className="flex items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
          <Icon n={icon} className="size-9" />
          <div className="min-w-0"><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{k}</dt><dd className="font-semibold text-ink">{v}</dd>{extra && <dd className="text-sm text-teal-d">{extra}</dd>}</div>
        </div>
      ))}
    </dl>
  );
}

function EventHero({ e, children }: { e: EventItem; children?: ReactNode }) {
  const { t, lang } = useT();
  return (
    <Card className="overflow-hidden">
      <div className="grid gap-0 md:grid-cols-[1.4fr_1fr]">
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-start gap-2"><Pill tone="ink">{t.cat[e.category]}</Pill>{e.shared && <Pill tone="saffron">{t.common.shared}</Pill>}<span className="-mt-3 ml-auto rounded-2xl bg-teal-l p-1 md:hidden"><img src={artUrl(e.category, lang)} alt="" className="size-16 mix-blend-multiply" /></span></div>
          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">{e.title}</h1>
          <div className="mt-6"><EventFacts e={e} /></div>
          {children}
        </div>
        <div className="hidden items-center justify-center bg-teal-l p-6 md:flex"><img src={artUrl(e.category, lang)} alt="" className="w-full max-w-72 mix-blend-multiply" /></div>
      </div>
    </Card>
  );
}

function Attendees({ id, count }: { id: string; count: number }) {
  const { t } = useT();
  const [list, setList] = useState<Attendee[] | null>(null);
  useEffect(() => {
    const load = () => fetchAttendees(id).then(setList).catch(() => setList([]));
    load();
    // tickets are checked in from another page (or phone): refresh when coming back
    const f = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [id, count]);
  const inCount = list?.filter((a) => a.checkedInAt).length ?? 0;
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><h2 className="font-display text-lg font-bold">{t.event.attendees}</h2>
        <span className="text-sm font-semibold text-teal-d">{fill(t.events.goingCount, { n: count })}{list && list.length > 0 ? ` · ${fill(t.ticket.checkedCount, { n: inCount })}` : ''}</span></div>
      <p className="text-xs text-muted">{t.event.organiserOnly}</p>
      <p className="mb-4 mt-2 flex items-start gap-2 rounded-2xl bg-sand px-3 py-2.5 text-sm text-ink/80"><Icon n={ICON.camera} className="size-9 shrink-0" />{t.ticket.scanHint}</p>
      {!list ? <Loading label={t.common.loading} /> : list.length === 0 ? <p className="text-muted">{t.event.noAttendees}</p> : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {list.map((a) => (
            <li key={a.id}><Link to={`/people/${a.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-line hover:ring-teal">
              <Avatar name={a.name} photo={a.photo} className="size-10 text-sm" />
              <span className="min-w-0 flex-1"><b className="block truncate text-sm">{a.name}</b><span className="block truncate text-xs text-muted">{a.program}</span></span>
              {a.checkedInAt && <Pill tone="teal" className="shrink-0">✓ {t.ticket.checkedIn}</Pill>}
            </Link></li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function EventDetail({ id }: { id: string }) {
  const { t, lang } = useT();
  const { e, loading } = useEvent(id);
  const going = useStore((s) => s.going.includes(id));
  const userId = useStore((s) => s.userId);
  const club = useStore((s) => s.clubs.find((c) => c.id === e?.clubId));
  const me = useStore((s) => s.profile);
  const [busy, setBusy] = useState(false);
  const tk = useMyTicket(id, going);
  const data = useMemo(() => (e ? fromEvent(e, lang, me) : null), [e, lang, me]);
  if (loading) return <Loading label={t.common.loading} />;
  if (!e || !data) return <NotFound title={t.event.notFound} text={t.event.notFoundText} />;
  const mine = !!userId && e.createdBy === userId;
  const past = daysUntil(e.date) < 0;
  const full = !!e.capacity && e.goingCount >= e.capacity;
  const url = eventUrl(e);
  const share = async () => {
    const r = await shareLink(url, e.title, `${e.title} — ${fmtDate(e.date, lang, true)}, ${e.place}`);
    if (r === 'copied') toast(t.common.linkCopied);
  };
  const register = async (on: boolean) => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      await setGoing(id, on);
      if (on) navigate(`/events/${id}/going`); else toast(t.event.cancelled);
    } catch (err) { toast(errText(t, err)); }
    setBusy(false);
  };
  return (
    <div className="space-y-8">
      <Link to="/events" className="text-sm font-semibold text-teal-d hover:underline">← {t.nav.events}</Link>
      <EventHero e={e}>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {mine && <Pill tone="saffron" className="h-11 px-4 text-sm">{t.event.yourEvent}</Pill>}
          {going ? (
            <><Button size="lg" onClick={() => document.getElementById('my-ticket')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{t.ticket.show}</Button>
              <Pill tone="teal" className="h-11 px-4 text-sm">✓ {t.event.youGo}</Pill><Button variant="ghost" disabled={busy} onClick={() => register(false)}>{t.event.notGoing}</Button></>
          ) : !mine && !past && (
            <Button size="lg" disabled={busy || full} onClick={() => register(true)}>{full ? t.events.full : busy ? t.common.loading : t.event.going}</Button>
          )}
          <Button size="lg" variant="secondary" onClick={() => downloadBlob(new Blob([icsFor(e, url)], { type: 'text/calendar' }), `${slug(e.title)}.ics`)}>{t.event.calendar}</Button>
          <Button size="lg" variant="secondary" onClick={share}>{t.event.shareEvent}</Button>
        </div>
        <p className="mt-4 text-sm font-semibold text-teal-d">{fill(t.events.goingCount, { n: e.goingCount })}{e.capacity ? ` · ${full ? t.events.full : (e.capacity - e.goingCount === 1 ? t.events.spotLeft1 : fill(t.events.spotsLeft, { n: e.capacity - e.goingCount }))}` : ''}</p>
      </EventHero>

      {going && <MyTicketSection e={e} tk={tk} />}

      {(e.description || club) && (
        <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
          {e.description && <Card className="p-6"><h2 className="mb-2 font-display text-lg font-bold">{t.event.about}</h2><p className="whitespace-pre-line text-ink/85">{e.description}</p></Card>}
          {club && <Link to={`/clubs/${club.id}`} className="flex items-center gap-4 rounded-3xl bg-paper p-5 ring-1 ring-line hover:ring-ink/25"><img src={artUrl(club.category, lang)} alt="" className="size-16 mix-blend-multiply" /><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">{t.event.by}</p><b className="font-display text-lg">{club.name}</b></div></Link>}
        </section>
      )}

      {mine && <Attendees id={id} count={e.goingCount} />}

      <section>
        <h2 className="font-display text-2xl font-bold">{t.event.cards}</h2>
        <p className="mb-5 mt-1 text-muted">{t.event.cardsLead}</p>
        <Card className="p-4 sm:p-6"><CardGallery ids={['poster', 'post', 'story', 'countdown', ...(e.capacity ? ['spots' as const] : []), 'going', 'og']} data={data} name={e.title} studioBase={`/studio?src=event:${e.id}`} /></Card>
      </section>

      {mine && (
        <div className="flex gap-2 border-t border-line pt-6">
          <ButtonLink variant="secondary" size="sm" to={`/events/${id}/edit`}>{t.common.edit}</ButtonLink>
          <Button variant="danger" size="sm" onClick={async () => {
            if (!confirm(t.common.confirmDelete)) return;
            try { await deleteEvent(id); toast(t.common.deleted); navigate('/events', { replace: true }); } catch (err) { toast(errText(t, err)); }
          }}>{t.common.delete}</Button>
        </div>
      )}
    </div>
  );
}

export function EventGoing({ id }: { id: string }) {
  const { t, lang } = useT();
  const { e, loading } = useEvent(id);
  const me = useStore((s) => s.profile);
  const going = useStore((s) => s.going);
  const tk = useMyTicket(id, going.includes(id));
  const data = useMemo(() => (e ? fromEvent(e, lang, me) : null), [e, lang, me]);
  const ticketData = useMemo(() => (e && tk ? fromTicket(e, lang, me, tk) : null), [e, lang, me, tk]);
  if (loading) return <Loading label={t.common.loading} />;
  if (!e || !data) return <NotFound title={t.event.notFound} text={t.event.notFoundText} />;
  const first = going.length === 1 && going[0] === id;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <div className="space-y-4">
        <Card className="p-6 text-center sm:p-10">
          <img src={kit('sent')} alt="" className="mx-auto size-44 mix-blend-multiply" />
          <h1 className="mt-2 font-display text-3xl font-extrabold">{t.confirm.title}</h1>
          <p className="mx-auto mt-3 max-w-lg text-lg text-ink/85">{fill(t.confirm.text, { event: e.title })}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button size="lg" onClick={() => downloadBlob(new Blob([icsFor(e, eventUrl(e))], { type: 'text/calendar' }), `${slug(e.title)}.ics`)}>{t.event.calendar}</Button>
            <ButtonLink size="lg" variant="secondary" to={`/events/${id}`}>{t.confirm.back}</ButtonLink>
          </div>
        </Card>
        {first && (
          <Card className="flex items-center gap-4 p-5">
            <img src={kit('badge', lang)} alt="" className="size-20" />
            <div><b className="font-display text-lg">{t.confirm.badge}</b><p className="text-muted">{t.confirm.badgeText}</p></div>
          </Card>
        )}
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">{t.confirm.ticket}</h2>
          <p className="mb-4 mt-1 text-sm text-muted">{t.confirm.note}</p>
          <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
            <div className="mx-auto w-44 sm:w-full"><CardPreview id="going" data={data} /></div>
            <CardActions id="going" data={data} name={e.title} studioHref={`/studio?src=event:${id}&t=going`} compact />
          </div>
        </Card>
      </div>
      <aside className="space-y-3">
        <h2 className="font-display text-lg font-bold">{t.ticket.yours}</h2>
        <p className="text-sm text-muted">{t.ticket.yoursLead}</p>
        {ticketData ? (
          <>
            <CardPreview id="ticket" data={ticketData} />
            <CardActions id="ticket" data={ticketData} name={e.title} compact />
          </>
        ) : tk === undefined ? <Loading label={t.common.loading} /> : null}
      </aside>
    </div>
  );
}

/** Old links carried the event inside the URL; new ones carry its id. */
export function SharedEvent({ payload }: { payload: string }) {
  const { t } = useT();
  const p = useMemo(() => (isUuid(payload) ? null : decodeEvent(payload)), [payload]);
  useEffect(() => { if (isUuid(payload)) navigate(`/events/${payload}`, { replace: true }); }, [payload]);
  if (isUuid(payload)) return <Loading label={t.common.loading} />;
  if (!p) return <NotFound />;
  const e: EventItem = { id: 'link', title: p.n, date: p.d, time: p.h, place: p.p, description: p.x, category: p.c, organiser: p.o, goingCount: 0, shared: true, createdAt: 0 };
  return (
    <div className="space-y-6">
      <p className="rounded-2xl bg-saffron-l px-4 py-3 text-sm font-semibold text-ink">{t.event.sharedBanner}</p>
      <EventHero e={e}>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => downloadBlob(new Blob([icsFor(e, location.href)], { type: 'text/calendar' }), `${slug(e.title)}.ics`)}>{t.event.calendar}</Button>
          <ButtonLink size="lg" variant="secondary" to="/events">{t.home.ctaEvents}</ButtonLink>
        </div>
      </EventHero>
      {e.description && <Card className="p-6"><h2 className="mb-2 font-display text-lg font-bold">{t.event.about}</h2><p className="whitespace-pre-line">{e.description}</p></Card>}
    </div>
  );
}

export function eventRoutes(path: string) {
  let m;
  if (path.split('?')[0] === '/events') return <EventsPage />;
  if ((m = match('/events/new', path))) return <EventForm />;
  if ((m = match('/events/:id/edit', path))) return <EventForm id={m.id} />;
  if ((m = match('/events/:id/going', path))) return <EventGoing id={m.id} />;
  if ((m = match('/events/:id', path))) return <EventDetail id={m.id} />;
  if ((m = match('/e/:p', path))) return <SharedEvent payload={m.p} />;
  return null;
}
