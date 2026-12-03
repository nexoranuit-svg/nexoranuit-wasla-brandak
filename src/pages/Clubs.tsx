import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { artUrl, kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { daysUntil } from '../lib/format';
import { Link, match, navigate } from '../lib/router';
import { clubUrl, contactHref, decodeClub, shareLink } from '../lib/share';
import { deleteClub, getState, hashId, setJoined, uid, upsertClub, useStore, type Club } from '../lib/store';
import { fromClub } from '../cards/data';
import { CardActions, CardGallery, CardPreview } from '../components/CardPreview';
import { CategoryPicker } from '../components/pickers';
import { Button, ButtonLink, Card, cx, EmptyState, Field, Icon, Input, PageHeader, Pill, Textarea, toast } from '../components/ui';
import { byDate, EventCard } from './Events';
import { NotFound } from './Help';
import { ICON } from '../lib/assets';

export function ClubCard({ c }: { c: Club }) {
  const { t } = useT();
  const joined = useStore((s) => s.joined.includes(c.id));
  const count = useStore((s) => s.events.filter((e) => e.clubId === c.id && daysUntil(e.date) >= 0).length);
  return (
    <Link to={`/clubs/${c.id}`} className="group flex flex-col rounded-3xl bg-paper p-4 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-ink/20">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="size-20 rounded-2xl bg-teal-l p-1"><img src={artUrl(c.category)} alt="" className="size-full mix-blend-multiply" /></div>
        <div className="flex flex-wrap justify-end gap-1.5">{joined && <Pill tone="teal">✓ {t.clubs.joinedBadge}</Pill>}{c.shared && <Pill tone="saffron">{t.common.shared}</Pill>}</div>
      </div>
      <h3 className="font-display text-lg font-bold leading-snug group-hover:text-teal-d">{c.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{c.description}</p>
      <p className="mt-auto pt-3 text-xs font-semibold text-ink/70">{t.cat[c.category]}{count ? ` · ${fill(t.clubs.upcoming, { n: count })}` : ''}</p>
    </Link>
  );
}

export function ClubsPage() {
  const { t } = useT();
  const clubs = useStore((s) => s.clubs);
  const joined = useStore((s) => s.joined);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return clubs.filter((c) => !s || [c.name, c.description, t.cat[c.category]].join(' ').toLowerCase().includes(s))
      .sort((a, b) => Number(joined.includes(b.id)) - Number(joined.includes(a.id)) || a.name.localeCompare(b.name));
  }, [clubs, joined, q, t]);
  return (
    <>
      <PageHeader title={t.clubs.title} lead={t.clubs.lead} actions={<ButtonLink to="/clubs/new">+ {t.clubs.new}</ButtonLink>} />
      {clubs.length === 0 ? (
        <Card className="px-6"><EmptyState img={kit('onb-share')} title={t.clubs.emptyTitle} text={t.clubs.emptyText}><ButtonLink to="/clubs/new">+ {t.clubs.new}</ButtonLink></EmptyState></Card>
      ) : (
        <>
          <div className="relative mb-5">
            <Icon n={ICON.search} className="pointer-events-none absolute left-2.5 top-1/2 size-7 -translate-y-1/2" />
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.clubs.search} aria-label={t.clubs.search} className="pl-12" />
          </div>
          {list.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <ClubCard key={c.id} c={c} />)}</div>
            : <EmptyState compact img={kit('empty-search')} title={t.clubs.noMatch} />}
        </>
      )}
    </>
  );
}

export function ClubForm({ id }: { id?: string }) {
  const { t, lang } = useT();
  const existing = useStore((s) => s.clubs.find((c) => c.id === id));
  const me = useStore((s) => s.profile);
  const [f, setF] = useState<Club>(() => existing ?? { id: uid(), name: '', description: '', category: 'workshop', contact: me?.contact ?? '', createdAt: Date.now() });
  if (id && !existing) return <NotFound />;
  const up = (p: Partial<Club>) => setF((x) => ({ ...x, ...p }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    upsertClub({ ...f, name: f.name.trim(), description: f.description.trim(), contact: f.contact.trim() });
    navigate(`/clubs/${f.id}`, { replace: !!existing });
  };
  return (
    <>
      <PageHeader title={existing ? t.clubForm.editTitle : t.clubForm.newTitle} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={submit} className="space-y-5">
          <Card className="space-y-5 p-5 sm:p-6">
            <Field label={t.clubForm.name}><Input required maxLength={60} value={f.name} onChange={(e) => up({ name: e.target.value })} placeholder={t.clubForm.namePh} /></Field>
            <Field label={t.clubForm.description}><Textarea required maxLength={280} value={f.description} onChange={(e) => up({ description: e.target.value })} placeholder={t.clubForm.descriptionPh} /></Field>
            <CategoryPicker label={t.clubForm.category} value={f.category} onChange={(category) => up({ category })} />
            <Field label={t.clubForm.contact} optional={t.common.optional} hint={t.clubForm.contactHint}><Input maxLength={120} value={f.contact} onChange={(e) => up({ contact: e.target.value })} placeholder={t.clubForm.contactPh} /></Field>
          </Card>
          <div className="flex gap-2">
            <Button type="submit" size="lg">{existing ? t.clubForm.update : t.clubForm.submit}</Button>
            <Button size="lg" variant="secondary" onClick={() => history.back()}>{t.common.cancel}</Button>
          </div>
        </form>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-muted">{t.eventForm.preview}</p>
          <CardPreview id="invite" data={fromClub({ ...f, name: f.name || t.clubForm.namePh, description: f.description || t.clubForm.descriptionPh }, lang, me, [])} />
        </aside>
      </div>
    </>
  );
}

function ClubHero({ c, children }: { c: Club; children?: ReactNode }) {
  const { t } = useT();
  return (
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-[1.4fr_1fr]">
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-start gap-2"><Pill tone="ink">{t.cat[c.category]}</Pill>{c.shared && <Pill tone="saffron">{t.common.shared}</Pill>}<span className="-mt-3 ml-auto rounded-2xl bg-teal-l p-1 md:hidden"><img src={artUrl(c.category)} alt="" className="size-16 mix-blend-multiply" /></span></div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{c.name}</h1>
          <p className="mt-3 max-w-xl whitespace-pre-line text-lg text-ink/85">{c.description}</p>
          {children}
        </div>
        <div className="hidden items-center justify-center bg-teal-l p-6 md:flex"><img src={artUrl(c.category)} alt="" className="w-full max-w-64 mix-blend-multiply" /></div>
      </div>
    </Card>
  );
}

export function ClubDetail({ id }: { id: string }) {
  const { t, lang } = useT();
  const c = useStore((s) => s.clubs.find((x) => x.id === id));
  const joined = useStore((s) => s.joined.includes(id));
  const allEvents = useStore((s) => s.events);
  const me = useStore((s) => s.profile);
  const events = useMemo(() => allEvents.filter((e) => e.clubId === id).sort(byDate), [allEvents, id]);
  const data = useMemo(() => (c ? fromClub(c, lang, me, allEvents) : null), [c, lang, me, allEvents]);
  if (!c || !data) return <NotFound title={t.club.notFound} />;
  const contact = contactHref(c.contact);
  return (
    <div className="space-y-8">
      <Link to="/clubs" className="text-sm font-semibold text-teal-d hover:underline">← {t.nav.clubs}</Link>
      <ClubHero c={c}>
        <div className="mt-6 flex flex-wrap gap-2">
          {joined ? (<><Pill tone="teal" className="h-11 px-4 text-sm">✓ {t.club.joined}</Pill><Button variant="ghost" onClick={() => setJoined(id, false)}>{t.club.leave}</Button></>)
            : <Button size="lg" onClick={() => { setJoined(id, true); navigate(`/clubs/${id}/joined`); }}>{t.club.join}</Button>}
          {contact && <ButtonLink size="lg" variant="secondary" to={contact} external>{t.club.contact}</ButtonLink>}
          <Button size="lg" variant="secondary" onClick={async () => { if ((await shareLink(clubUrl(c), c.name, c.description)) === 'copied') toast(t.common.linkCopied); }}>{t.club.shareClub}</Button>
        </div>
      </ClubHero>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">{t.club.events}</h2>
          <ButtonLink size="sm" variant="secondary" to={`/events/new?club=${id}`}>+ {t.club.addEvent}</ButtonLink>
        </div>
        {events.length ? <div className="grid gap-3 md:grid-cols-2">{events.map((e) => <EventCard key={e.id} e={e} />)}</div>
          : <Card className="p-6 text-muted">{t.club.noEvents}</Card>}
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">{t.club.cards}</h2>
        <p className="mb-5 mt-1 text-muted">{t.club.cardsLead}</p>
        <Card className="p-4 sm:p-6"><CardGallery ids={['invite', 'member', 'programme', 'og']} data={{ ...data, subtitle: data.subtitle }} name={c.name} studioBase={`/studio?src=club:${id}`} /></Card>
      </section>

      <div className="flex gap-2 border-t border-line pt-6">
        <ButtonLink variant="secondary" size="sm" to={`/clubs/${id}/edit`}>{t.common.edit}</ButtonLink>
        <Button variant="danger" size="sm" onClick={() => { if (confirm(t.common.confirmDelete)) { deleteClub(id); navigate('/clubs', { replace: true }); } }}>{t.common.delete}</Button>
      </div>
    </div>
  );
}

export function ClubJoined({ id }: { id: string }) {
  const { t, lang } = useT();
  const c = useStore((s) => s.clubs.find((x) => x.id === id));
  const me = useStore((s) => s.profile);
  const events = useStore((s) => s.events);
  const data = useMemo(() => (c ? fromClub(c, lang, me, events) : null), [c, lang, me, events]);
  if (!c || !data) return <NotFound title={t.club.notFound} />;
  const contact = contactHref(c.contact);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <Card className="p-6 text-center sm:p-10">
        <img src={kit('trophy')} alt="" className="mx-auto size-44 mix-blend-multiply" />
        <h1 className="mt-2 font-display text-3xl font-extrabold">{fill(t.club.joinedTitle, { club: c.name })}</h1>
        <p className="mx-auto mt-3 max-w-lg text-lg text-ink/85">{t.club.joinedText}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {contact && <ButtonLink size="lg" to={contact} external>{t.club.contact}</ButtonLink>}
          <ButtonLink size="lg" variant="secondary" to={`/clubs/${id}`}>{t.common.back}</ButtonLink>
        </div>
        {!me && <p className="mx-auto mt-6 max-w-md text-sm text-muted"><Link to="/profile/edit" className="font-semibold text-teal-d underline">{t.home.ctaProfile}</Link> — {t.profile.setupLead}</p>}
      </Card>
      <aside className="space-y-3">
        <h2 className="font-display text-lg font-bold">{t.studio.t.member[0]}</h2>
        <CardPreview id="member" data={data} />
        <CardActions id="member" data={data} name={c.name} studioHref={`/studio?src=club:${id}&t=member`} compact />
      </aside>
    </div>
  );
}

export function SharedClub({ payload }: { payload: string }) {
  const { t } = useT();
  const p = useMemo(() => decodeClub(payload), [payload]);
  const id = hashId('c' + payload);
  const saved = useStore((s) => s.clubs.some((c) => c.id === id));
  useEffect(() => { if (saved) navigate(`/clubs/${id}`, { replace: true }); }, [saved, id]);
  if (!p || saved) return p ? null : <NotFound />;
  const c: Club = { id, name: p.n, description: p.x, category: p.c, contact: p.m, shared: true, createdAt: Date.now() };
  const save = (join: boolean) => {
    if (!getState().clubs.some((x) => x.id === id)) upsertClub(c);
    if (join) { setJoined(id, true); navigate(`/clubs/${id}/joined`, { replace: true }); } else navigate(`/clubs/${id}`, { replace: true });
  };
  return (
    <div className="space-y-6">
      <p className="rounded-2xl bg-saffron-l px-4 py-3 text-sm font-semibold">{t.club.sharedBanner}</p>
      <ClubHero c={c}>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => save(true)}>{t.club.join}</Button>
          <Button size="lg" variant="secondary" onClick={() => save(false)}>{t.club.saveShared}</Button>
        </div>
      </ClubHero>
    </div>
  );
}

export function clubRoutes(path: string) {
  let m;
  if (path.split('?')[0] === '/clubs') return <ClubsPage />;
  if ((m = match('/clubs/new', path))) return <ClubForm />;
  if ((m = match('/clubs/:id/edit', path))) return <ClubForm id={m.id} />;
  if ((m = match('/clubs/:id/joined', path))) return <ClubJoined id={m.id} />;
  if ((m = match('/clubs/:id', path))) return <ClubDetail id={m.id} />;
  if ((m = match('/c/:p', path))) return <SharedClub payload={m.p} />;
  return null;
}
