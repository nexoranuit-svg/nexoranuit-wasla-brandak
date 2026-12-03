import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ICON, kit } from '../lib/assets';
import { useT } from '../lib/i18n';
import { Link, match, navigate, query } from '../lib/router';
import { contactHref, decodePerson, personUrl, shareLink } from '../lib/share';
import { addClassmate, hashId, removeClassmate, saveProfile, useStore, type Classmate, type Profile } from '../lib/store';
import { fromProfile } from '../cards/data';
import { CardGallery, CardPreview } from '../components/CardPreview';
import { PhotoPicker } from '../components/pickers';
import { Avatar, Button, ButtonLink, Card, cx, EmptyState, Field, Icon, Input, PageHeader, Textarea, toast } from '../components/ui';
import { NotFound } from './Help';

export function ProfileForm() {
  const { t, lang } = useT();
  const existing = useStore((s) => s.profile);
  const [f, setF] = useState<Profile>(() => existing ?? { name: '', program: '', bio: '', contact: '' });
  const up = (p: Partial<Profile>) => setF((x) => ({ ...x, ...p }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    saveProfile({ ...f, name: f.name.trim(), program: f.program.trim(), bio: f.bio.trim(), contact: f.contact.trim() });
    const next = query('next');
    navigate(next && next.startsWith('/') ? next : '/profile', { replace: true });
  };
  return (
    <>
      <PageHeader title={existing ? t.common.edit + ' — ' + t.profile.title : t.profile.setupTitle} lead={t.profile.setupLead} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={submit} className="space-y-5">
          <Card className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <Avatar name={f.name || '?'} photo={f.photo} className="size-20 text-2xl" />
              <div><p className="mb-1.5 text-sm font-semibold">{t.profile.photo} <span className="font-normal text-muted">({t.common.optional})</span></p>
                <PhotoPicker value={f.photo} onChange={(photo) => up({ photo })} label={f.photo ? t.profile.changePhoto : t.profile.addPhoto} removeLabel={t.profile.removePhoto} /></div>
            </div>
            <Field label={t.profile.name}><Input required maxLength={60} autoComplete="name" value={f.name} onChange={(e) => up({ name: e.target.value })} placeholder={t.profile.namePh} /></Field>
            <Field label={t.profile.program}><Input required maxLength={60} value={f.program} onChange={(e) => up({ program: e.target.value })} placeholder={t.profile.programPh} /></Field>
            <Field label={t.profile.bio} optional={t.common.optional}><Textarea rows={2} maxLength={160} value={f.bio} onChange={(e) => up({ bio: e.target.value })} placeholder={t.profile.bioPh} /></Field>
            <Field label={t.profile.contact} optional={t.common.optional} hint={t.profile.contactHint}><Input maxLength={120} value={f.contact} onChange={(e) => up({ contact: e.target.value })} placeholder={t.profile.contactPh} /></Field>
            <p className="rounded-2xl bg-teal-l p-3 text-sm text-teal-d">{t.profile.privacy}</p>
          </Card>
          <div className="flex gap-2">
            <Button type="submit" size="lg">{t.profile.save}</Button>
            {existing && <Button size="lg" variant="secondary" onClick={() => history.back()}>{t.common.cancel}</Button>}
          </div>
        </form>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-muted">{t.profile.card}</p>
          <CardPreview id="profile" data={fromProfile({ ...f, name: f.name || t.profile.namePh, program: f.program || t.profile.programPh }, lang)} />
        </aside>
      </div>
    </>
  );
}

export function ClassmateRow({ c }: { c: Classmate }) {
  const { t } = useT();
  const href = contactHref(c.contact);
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
      <Avatar name={c.name} className="size-11 text-sm" />
      <Link to={`/people/${c.id}`} className="min-w-0 flex-1 hover:underline"><b className="block truncate">{c.name}</b><span className="block truncate text-sm text-muted">{c.program}</span></Link>
      {href ? <ButtonLink size="sm" variant="secondary" to={href} external>{t.person.message}</ButtonLink> : <span className="hidden text-xs text-muted sm:block">{t.person.noContact}</span>}
    </div>
  );
}

export function ProfilePage() {
  const { t, lang } = useT();
  const me = useStore((s) => s.profile);
  const going = useStore((s) => s.going.length);
  const joined = useStore((s) => s.joined.length);
  const classmates = useStore((s) => s.classmates);
  const data = useMemo(() => (me ? fromProfile(me, lang) : null), [me, lang]);
  useEffect(() => { if (me && location.hash === '#qr') document.getElementById('qr')?.scrollIntoView({ behavior: 'smooth' }); }, [me]);
  if (!me || !data) return <ProfileForm />;
  const stats = [[going, t.profile.stats.events], [joined, t.profile.stats.clubs], [classmates.length, t.profile.stats.classmates]] as const;
  return (
    <div className="space-y-8">
      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
        <Avatar name={me.name} photo={me.photo} className="size-24 text-3xl" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-extrabold tracking-tight">{me.name}</h1>
          <p className="font-semibold text-teal-d">{me.program}</p>
          {me.bio && <p className="mt-1 text-ink/80">{me.bio}</p>}
          <dl className="mt-4 flex gap-6">{stats.map(([n, l]) => <div key={l}><dt className="sr-only">{l}</dt><dd><b className="font-display text-2xl">{n}</b> <span className="text-sm text-muted">{l}</span></dd></div>)}</dl>
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-col">
          <ButtonLink variant="secondary" to="/profile/edit">{t.common.edit}</ButtonLink>
          <Button onClick={async () => { if ((await shareLink(personUrl(me), me.name)) === 'copied') toast(t.common.linkCopied); }}>{t.profile.shareProfile}</Button>
        </div>
      </Card>

      <section id="qr" className="scroll-mt-24">
        <h2 className="font-display text-2xl font-bold">{t.profile.qr}</h2>
        <p className="mb-5 mt-1 text-muted">{t.profile.qrLead}</p>
        <Card className="p-4 sm:p-6"><CardGallery ids={['qr', 'profile']} data={data} name={me.name} studioBase="/studio?src=me:" /></Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-2xl font-bold">{t.profile.badges}</h2>
          <Card className="flex items-center gap-4 p-5">
            <img src={kit('badge')} alt="" className={cx('size-20 transition', !going && 'opacity-35 grayscale')} />
            <div><b className="font-display text-lg">{t.profile.firstStep}</b><p className="text-sm text-muted">{going ? t.profile.firstStepText : t.profile.firstStepLocked}</p></div>
          </Card>
        </div>
        <div>
          <h2 className="mb-3 font-display text-2xl font-bold">{t.profile.classmates}</h2>
          {classmates.length ? <div className="space-y-2">{classmates.map((c) => <ClassmateRow key={c.id} c={c} />)}</div>
            : <Card className="flex items-center gap-4 p-5"><Icon n={ICON.user} className="size-12" /><p className="text-sm text-muted">{t.profile.noClassmates}</p></Card>}
        </div>
      </section>
    </div>
  );
}

function PersonView({ c, children }: { c: Classmate; children: ReactNode }) {
  const { lang } = useT();
  const data = useMemo(() => fromProfile({ name: c.name, program: c.program, bio: c.bio, contact: c.contact }, lang), [c, lang]);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px] md:items-start">
      <Card className="p-6 sm:p-8">
        <Avatar name={c.name} className="size-20 text-2xl" />
        <h1 className="mt-4 font-display text-3xl font-extrabold">{c.name}</h1>
        <p className="font-semibold text-teal-d">{c.program}</p>
        {c.bio && <p className="mt-2 text-ink/80">{c.bio}</p>}
        <div className="mt-6 flex flex-wrap gap-2">{children}</div>
      </Card>
      <CardPreview id="profile" data={data} />
    </div>
  );
}

export function SharedPerson({ payload }: { payload: string }) {
  const { t } = useT();
  const p = useMemo(() => decodePerson(payload), [payload]);
  const id = hashId('u' + payload);
  const saved = useStore((s) => s.classmates.some((c) => c.id === id));
  if (!p) return <NotFound />;
  const c: Classmate = { id, name: p.n, program: p.g, bio: p.b, contact: p.m, addedAt: Date.now() };
  const href = contactHref(c.contact);
  return (
    <div className="space-y-6">
      <p className="rounded-2xl bg-saffron-l px-4 py-3 text-sm font-semibold">{t.person.sharedBanner}</p>
      <PersonView c={c}>
        {saved ? <ButtonLink to={`/people/${id}`} variant="secondary">✓ {t.person.added}</ButtonLink>
          : <Button size="lg" onClick={() => { addClassmate(c); toast(t.person.added); navigate(`/people/${id}`, { replace: true }); }}>{t.person.add}</Button>}
        {href ? <ButtonLink size="lg" variant="secondary" to={href} external>{t.person.message}</ButtonLink> : <p className="self-center text-sm text-muted">{t.person.noContact}</p>}
      </PersonView>
    </div>
  );
}

export function PersonPage({ id }: { id: string }) {
  const { t } = useT();
  const c = useStore((s) => s.classmates.find((x) => x.id === id));
  if (!c) return <NotFound />;
  const href = contactHref(c.contact);
  return (
    <div className="space-y-6">
      <Link to="/messages" className="text-sm font-semibold text-teal-d hover:underline">← {t.messages.classmates}</Link>
      <PersonView c={c}>
        {href ? <ButtonLink size="lg" to={href} external>{t.person.message}</ButtonLink> : <p className="self-center text-sm text-muted">{t.person.noContact}</p>}
        <Button size="lg" variant="danger" onClick={() => { if (confirm(t.common.confirmDelete)) { removeClassmate(id); navigate('/messages', { replace: true }); } }}>{t.person.remove}</Button>
      </PersonView>
    </div>
  );
}

export function MessagesPage() {
  const { t } = useT();
  const classmates = useStore((s) => s.classmates);
  return (
    <>
      <PageHeader title={t.messages.title} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card className="px-6"><EmptyState img={kit('empty-messages')} title={t.messages.emptyTitle} text={t.messages.emptyText}>
          <ButtonLink to="/profile#qr">{t.messages.addByQr}</ButtonLink>
        </EmptyState></Card>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">{t.messages.classmates}</h2>
          {classmates.length ? <div className="space-y-2">{classmates.map((c) => <ClassmateRow key={c.id} c={c} />)}</div>
            : <Card className="p-5 text-muted">{t.messages.noClassmates}</Card>}
        </section>
      </div>
    </>
  );
}

export function peopleRoutes(path: string) {
  let m;
  const p = path.split('?')[0];
  if (p === '/profile') return <ProfilePage />;
  if (p === '/profile/edit') return <ProfileForm />;
  if (p === '/messages') return <MessagesPage />;
  if ((m = match('/people/:id', path))) return <PersonPage id={m.id} />;
  if ((m = match('/u/:p', path))) return <SharedPerson payload={m.p} />;
  return null;
}
