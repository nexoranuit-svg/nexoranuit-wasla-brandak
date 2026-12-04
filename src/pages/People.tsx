import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ICON, kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { Link, match, navigate, query } from '../lib/router';
import { contactHref, decodePerson, isUuid, personUrl, shareLink } from '../lib/share';
import { addClassmate, fetchProfile, removeClassmate, saveProfile, searchPeople, signOut, startConversation, useStore, type Profile } from '../lib/store';
import { fromProfile } from '../cards/data';
import { CardGallery, CardPreview } from '../components/CardPreview';
import { PhotoPicker } from '../components/pickers';
import { Avatar, Button, ButtonLink, Card, cx, EmptyState, errText, Field, Icon, Input, Loading, PageHeader, requireAuth, Textarea, toast } from '../components/ui';
import { NotFound } from './Help';

/** Pages that only make sense with an account send visitors to sign in first. */
function useSignedIn() {
  const auth = useStore((s) => s.auth);
  useEffect(() => { if (auth === 'out') requireAuth(); }, [auth]);
  return auth === 'in';
}

const dataUrlToBlob = async (u: string) => (await fetch(u)).blob();

export function ProfileForm() {
  const { t } = useT();
  const ok = useSignedIn();
  const existing = useStore((s) => s.profile);
  if (!ok || !existing) return <Loading label={t.common.loading} />;
  return <ProfileFormInner existing={existing} />;
}

function ProfileFormInner({ existing }: { existing: Profile }) {
  const { t, lang } = useT();
  const [f, setF] = useState<Profile>(existing);
  const [busy, setBusy] = useState(false);
  const up = (p: Partial<Profile>) => setF((x) => ({ ...x, ...p }));
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const blob = f.photo?.startsWith('data:') ? await dataUrlToBlob(f.photo) : null;
      await saveProfile({ name: f.name.trim(), program: f.program.trim(), bio: f.bio.trim(), contact: f.contact.trim(), photo: blob ? undefined : f.photo }, blob);
      toast(t.profile.saved);
      const next = query('next');
      navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/profile', { replace: true });
    } catch (err) { toast(errText(t, err)); setBusy(false); }
  };
  const incomplete = !existing.name || !existing.program;
  return (
    <>
      <PageHeader title={incomplete ? t.profile.setupTitle : t.common.edit + ' — ' + t.profile.title} lead={t.profile.setupLead} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={submit} className="space-y-5">
          <Card className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <Avatar name={f.name || '?'} photo={f.photo} className="size-20 text-2xl" />
              <div><p className="mb-1.5 text-sm font-semibold">{t.profile.photo} <span className="font-normal text-muted">({t.common.optional})</span></p>
                <PhotoPicker value={f.photo} onChange={(photo) => up({ photo })} label={f.photo ? t.profile.changePhoto : t.profile.addPhoto} removeLabel={t.profile.removePhoto} /></div>
            </div>
            <Field label={t.profile.name}><Input required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={(e) => up({ name: e.target.value })} placeholder={t.profile.namePh} /></Field>
            <Field label={t.profile.program}><Input required maxLength={80} value={f.program} onChange={(e) => up({ program: e.target.value })} placeholder={t.profile.programPh} /></Field>
            <Field label={t.profile.bio} optional={t.common.optional}><Textarea rows={2} maxLength={300} value={f.bio} onChange={(e) => up({ bio: e.target.value })} placeholder={t.profile.bioPh} /></Field>
            <Field label={t.profile.contact} optional={t.common.optional} hint={t.profile.contactHint}><Input maxLength={160} value={f.contact} onChange={(e) => up({ contact: e.target.value })} placeholder={t.profile.contactPh} /></Field>
            <p className="rounded-2xl bg-teal-l p-3 text-sm text-teal-d">{t.profile.privacy}</p>
          </Card>
          <div className="flex gap-2">
            <Button type="submit" size="lg" disabled={busy}>{busy ? t.common.saving : t.profile.save}</Button>
            {!incomplete && <Button size="lg" variant="secondary" onClick={() => history.back()}>{t.common.cancel}</Button>}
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

/** Opens (or creates) the conversation with a student, then shows it. */
export async function messageStudent(id: string, t: Parameters<typeof errText>[0]) {
  if (!requireAuth()) return;
  try { navigate(`/messages/${await startConversation(id)}`); } catch (err) { toast(errText(t, err)); }
}

export function ClassmateRow({ c, action }: { c: Profile; action?: ReactNode }) {
  const { t } = useT();
  const me = useStore((s) => s.userId);
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
      <Link to={`/people/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={c.name} photo={c.photo} className="size-11 text-sm" />
        <span className="min-w-0"><b className="block truncate hover:underline">{c.name}</b><span className="block truncate text-sm text-muted">{c.program}</span></span>
      </Link>
      {action ?? (c.id !== me && <Button size="sm" variant="secondary" onClick={() => messageStudent(c.id, t)}>{t.person.message}</Button>)}
    </div>
  );
}

export function ProfilePage() {
  const { t, lang } = useT();
  const ok = useSignedIn();
  const me = useStore((s) => s.profile);
  const email = useStore((s) => s.email);
  const going = useStore((s) => s.going.length);
  const joined = useStore((s) => s.joined.length);
  const classmates = useStore((s) => s.classmates);
  const data = useMemo(() => (me ? fromProfile(me, lang, { events: going, clubs: joined, classmates: classmates.length }) : null), [me, lang, going, joined, classmates.length]);
  useEffect(() => { if (me && location.hash === '#qr') setTimeout(() => document.getElementById('qr')?.scrollIntoView({ behavior: 'smooth' }), 50); }, [me]);
  useEffect(() => { if (me && (!me.name || !me.program)) navigate('/profile/edit', { replace: true }); }, [me]);
  if (!ok || !me || !data) return <Loading label={t.common.loading} />;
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
            <img src={kit('badge', lang)} alt="" className={cx('size-20 transition', !going && 'opacity-35 grayscale')} />
            <div><b className="font-display text-lg">{t.profile.firstStep}</b><p className="text-sm text-muted">{going ? t.profile.firstStepText : t.profile.firstStepLocked}</p></div>
          </Card>
        </div>
        <div>
          <div className="mb-3 flex items-end justify-between"><h2 className="font-display text-2xl font-bold">{t.profile.classmates}</h2><Link to="/people" className="text-sm font-semibold text-teal-d hover:underline">{t.messages.findPeople} →</Link></div>
          {classmates.length ? <div className="space-y-2">{classmates.map((c) => <ClassmateRow key={c.id} c={c} />)}</div>
            : <Card className="flex items-center gap-4 p-5"><Icon n={ICON.user} className="size-12" /><p className="text-sm text-muted">{t.profile.noClassmates}</p></Card>}
        </div>
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div><b className="font-display">{t.auth.account}</b><p className="text-sm text-muted">{fill(t.auth.signedInAs, { email: email ?? '' })}</p></div>
        <Button variant="secondary" onClick={async () => { await signOut(); navigate('/', { replace: true }); }}>{t.auth.signOut}</Button>
      </Card>
    </div>
  );
}

export function PeoplePage() {
  const { t } = useT();
  const ok = useSignedIn();
  const [q, setQ] = useState(() => query('q') ?? '');
  const [list, setList] = useState<Profile[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!ok) return;
    let live = true;
    const id = setTimeout(() => { searchPeople(q).then((r) => { if (live) { setList(r); setErr(false); } }).catch(() => live && setErr(true)); }, 220);
    return () => { live = false; clearTimeout(id); };
  }, [q, ok]);
  if (!ok) return <Loading label={t.common.loading} />;
  return (
    <>
      <PageHeader title={t.people.title} lead={t.people.lead} actions={<ButtonLink variant="secondary" to="/profile#qr">{t.messages.addByQr}</ButtonLink>} />
      <div className="relative mb-5">
        <Icon n={ICON.search} className="pointer-events-none absolute left-2.5 top-1/2 size-7 -translate-y-1/2" />
        <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.people.search} aria-label={t.people.search} className="pl-12" />
      </div>
      {err ? <p className="text-muted">{t.common.loadError}</p> : !list ? <Loading label={t.common.loading} />
        : list.length === 0 ? <EmptyState compact img={kit('empty-search')} title={t.people.empty} />
        : <div className="grid gap-2 md:grid-cols-2">{list.map((p) => <ClassmateRow key={p.id} c={p} />)}</div>}
    </>
  );
}

function PersonView({ p, children }: { p: Profile; children: ReactNode }) {
  const { lang } = useT();
  const data = useMemo(() => fromProfile(p, lang), [p, lang]);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px] md:items-start">
      <Card className="p-6 sm:p-8">
        <Avatar name={p.name} photo={p.photo} className="size-20 text-2xl" />
        <h1 className="mt-4 font-display text-3xl font-extrabold">{p.name}</h1>
        <p className="font-semibold text-teal-d">{p.program}</p>
        {p.bio && <p className="mt-2 text-ink/80">{p.bio}</p>}
        <div className="mt-6 flex flex-wrap gap-2">{children}</div>
      </Card>
      <CardPreview id="profile" data={data} />
    </div>
  );
}

export function PersonPage({ id }: { id: string }) {
  const { t } = useT();
  const auth = useStore((s) => s.auth);
  const userId = useStore((s) => s.userId);
  const isClassmate = useStore((s) => s.classmates.some((c) => c.id === id));
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (auth === 'loading') return;
    if (!isUuid(id)) { setP(null); return; }
    let live = true;
    fetchProfile(id).then((r) => live && setP(r));
    return () => { live = false; };
  }, [id, auth]);
  if (p === undefined) return <Loading label={t.common.loading} />;
  if (!p) return <NotFound title={t.person.notFound} />;
  const other = contactHref(p.contact);
  const self = userId === id;
  const toggle = async () => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      if (isClassmate) { await removeClassmate(id); toast(t.person.removed); } else { await addClassmate(p); toast(t.person.added); }
    } catch (err) { toast(errText(t, err)); }
    setBusy(false);
  };
  return (
    <div className="space-y-6">
      <Link to="/people" className="text-sm font-semibold text-teal-d hover:underline">← {t.people.title}</Link>
      <PersonView p={p}>
        {self ? <ButtonLink to="/profile" variant="secondary">{t.person.you}</ButtonLink> : (
          <>
            <Button size="lg" onClick={() => messageStudent(id, t)}>{t.person.message}</Button>
            <Button size="lg" variant="secondary" disabled={busy} onClick={toggle}>{isClassmate ? '✓ ' + t.person.added : t.person.add}</Button>
            {other && <ButtonLink size="lg" variant="ghost" to={other} external>{t.person.otherContact}</ButtonLink>}
          </>
        )}
      </PersonView>
      {isClassmate && !self && <Button variant="danger" size="sm" disabled={busy} onClick={toggle}>{t.person.remove}</Button>}
    </div>
  );
}

/** /u/:id opens a profile; older links carried the profile in the URL. */
export function SharedPerson({ payload }: { payload: string }) {
  const { t } = useT();
  useEffect(() => { if (isUuid(payload)) navigate(`/people/${payload}`, { replace: true }); }, [payload]);
  const p = useMemo(() => (isUuid(payload) ? null : decodePerson(payload)), [payload]);
  if (isUuid(payload)) return <Loading label={t.common.loading} />;
  if (!p) return <NotFound />;
  const href = contactHref(p.m);
  return (
    <PersonView p={{ id: '', name: p.n, program: p.g, bio: p.b, contact: p.m }}>
      {href && <ButtonLink size="lg" to={href} external>{t.person.otherContact}</ButtonLink>}
      <ButtonLink size="lg" variant="secondary" to="/people">{t.messages.findPeople}</ButtonLink>
    </PersonView>
  );
}

export function peopleRoutes(path: string) {
  let m;
  const p = path.split('?')[0];
  if (p === '/profile') return <ProfilePage />;
  if (p === '/profile/edit') return <ProfileForm />;
  if (p === '/people') return <PeoplePage />;
  if ((m = match('/people/:id', path))) return <PersonPage id={m.id} />;
  if ((m = match('/u/:p', path))) return <SharedPerson payload={m.p} />;
  return null;
}
