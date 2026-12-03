import { useEffect, useMemo, useState } from 'react';
import { ICON, kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { navigate, query } from '../lib/router';
import { searchPeople, useStore, type Profile } from '../lib/store';
import { Link } from '../lib/router';
import { ButtonLink, EmptyState, Icon, Input, PageHeader } from '../components/ui';
import { byDate, EventCard } from './Events';
import { ClubCard } from './Clubs';
import { ClassmateRow } from './People';

export function SearchPage() {
  const { t } = useT();
  const [q, setQ] = useState(() => query('q') ?? '');
  const events = useStore((s) => s.events);
  const clubs = useStore((s) => s.clubs);
  const auth = useStore((s) => s.auth);
  const [people, setPeople] = useState<Profile[]>([]);
  const s = q.trim().toLowerCase();
  useEffect(() => {
    if (auth !== 'in' || !s) { setPeople([]); return; }
    let live = true;
    const id = setTimeout(() => searchPeople(s, 12).then((r) => live && setPeople(r)).catch(() => {}), 220);
    return () => { live = false; clearTimeout(id); };
  }, [s, auth]);
  const has = (...v: string[]) => v.join(' ').toLowerCase().includes(s);
  const r = useMemo(() => s ? {
    events: events.filter((e) => has(e.title, e.place, e.organiser, e.description, t.cat[e.category])).sort(byDate),
    clubs: clubs.filter((c) => has(c.name, c.description, t.cat[c.category])),
    people,
  } : null, [s, events, clubs, people, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = r ? r.events.length + r.clubs.length + r.people.length : 0;
  return (
    <>
      <PageHeader title={t.search.title} />
      <div className="relative mb-8">
        <Icon n={ICON.search} className="pointer-events-none absolute left-3 top-1/2 size-8 -translate-y-1/2" />
        <Input autoFocus type="search" value={q} placeholder={t.search.placeholder} aria-label={t.search.title} className="h-14 pl-14 text-lg"
          onChange={(e) => { setQ(e.target.value); navigate('/search' + (e.target.value ? '?q=' + encodeURIComponent(e.target.value) : ''), { replace: true }); }} />
      </div>
      {!r && <p className="text-center text-muted">{t.search.hint}</p>}
      {auth === 'out' && <p className="mb-6 text-center text-sm text-muted"><Link to="/signin?next=%2Fsearch" className="font-semibold text-teal-d underline">{t.nav.signIn}</Link> — {t.search.signInForPeople}</p>}
      {r && total === 0 && (
        <EmptyState img={kit('empty-search')} title={fill(t.search.noResults, { q: q.trim() })} text={t.search.noResultsText}>
          <ButtonLink to="/events">{t.search.browseEvents}</ButtonLink><ButtonLink to="/clubs" variant="secondary">{t.search.browseClubs}</ButtonLink>
        </EmptyState>
      )}
      {r && total > 0 && (
        <div className="space-y-8">
          {r.events.length > 0 && <section><h2 className="mb-3 font-display text-xl font-bold">{t.search.events} <span className="text-muted">({r.events.length})</span></h2><div className="grid gap-3 md:grid-cols-2">{r.events.map((e) => <EventCard key={e.id} e={e} />)}</div></section>}
          {r.clubs.length > 0 && <section><h2 className="mb-3 font-display text-xl font-bold">{t.search.clubs} <span className="text-muted">({r.clubs.length})</span></h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{r.clubs.map((c) => <ClubCard key={c.id} c={c} />)}</div></section>}
          {r.people.length > 0 && <section><h2 className="mb-3 font-display text-xl font-bold">{t.search.people} <span className="text-muted">({r.people.length})</span></h2><div className="grid gap-2 md:grid-cols-2">{r.people.map((c) => <ClassmateRow key={c.id} c={c} />)}</div></section>}
        </div>
      )}
    </>
  );
}
