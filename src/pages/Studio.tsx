import { useEffect, useMemo, useRef, useState } from 'react';
import { artUrl } from '../lib/assets';
import { useT } from '../lib/i18n';
import { query } from '../lib/router';
import { getState, useStore } from '../lib/store';
import { blank, fromClub, fromEvent, fromProfile } from '../cards/data';
import { SIZES, type CardData, type TemplateId } from '../cards/templates';
import { CardActions, CardPreview } from '../components/CardPreview';
import { CategoryPicker, PhotoPicker } from '../components/pickers';
import { Card, cx, Field, Input, PageHeader, Select, Textarea } from '../components/ui';

const GROUPS: { key: 'event' | 'club' | 'you'; ids: TemplateId[] }[] = [
  { key: 'event', ids: ['poster', 'post', 'story', 'countdown', 'spots', 'going', 'og'] },
  { key: 'club', ids: ['invite', 'member', 'programme'] },
  { key: 'you', ids: ['profile', 'qr'] },
];
const ALL = GROUPS.flatMap((g) => g.ids);
const isTpl = (v: string | null): v is TemplateId => !!v && (ALL as string[]).includes(v);

type F = 'title' | 'subtitle' | 'date' | 'time' | 'place' | 'by' | 'name' | 'program' | 'link' | 'items' | 'photo' | 'art' | 'spots';
const FIELDS: Record<TemplateId, F[]> = {
  poster: ['title', 'date', 'time', 'place', 'by', 'art', 'link'],
  post: ['title', 'date', 'time', 'place', 'by', 'art'],
  story: ['title', 'date', 'time', 'place', 'by', 'art', 'link'],
  countdown: ['title', 'date', 'time', 'place'],
  spots: ['title', 'date', 'time', 'place', 'spots', 'link'],
  going: ['title', 'date', 'time', 'place', 'name', 'photo'],
  // Tickets and certificates only come from a real registration (see the event page): they are not editable here.
  ticket: [], certificate: [],
  og: ['title', 'date', 'time', 'place', 'art'],
  invite: ['title', 'subtitle', 'art', 'link'],
  member: ['title', 'name', 'program', 'photo', 'art'],
  programme: ['title', 'items', 'place'],
  profile: ['name', 'program', 'subtitle', 'photo', 'link'],
  qr: ['name', 'program', 'link'],
};
/** Which kind of item fills each card best. */
const PREFERS: Record<TemplateId, 'event' | 'club' | 'me'> = {
  poster: 'event', post: 'event', story: 'event', countdown: 'event', spots: 'event', going: 'event', ticket: 'event', certificate: 'event', og: 'event', invite: 'club', member: 'club', programme: 'club', profile: 'me', qr: 'me',
};

function sourceData(src: string, lang: 'en' | 'fr'): CardData {
  const s = getState();
  const [kind, id] = src.split(':');
  if (kind === 'event') { const e = s.events.find((x) => x.id === id); if (e) return fromEvent(e, lang, s.profile); }
  if (kind === 'club') { const c = s.clubs.find((x) => x.id === id); if (c) return fromClub(c, lang, s.profile, s.events); }
  if (kind === 'me' && s.profile) return fromProfile(s.profile, lang, { events: s.going.length, clubs: s.joined.length, classmates: s.classmates.length });
  const b = blank(lang);
  return s.profile ? { ...b, name: s.profile.name, program: s.profile.program, photo: s.profile.photo } : b;
}

export function StudioPage() {
  const { t, lang } = useT();
  const events = useStore((s) => s.events);
  const clubs = useStore((s) => s.clubs);
  const me = useStore((s) => s.profile);
  const [tpl, setTpl] = useState<TemplateId>(() => (isTpl(query('t')) ? (query('t') as TemplateId) : 'poster'));
  const [src, setSrc] = useState<string>(() => query('src') ?? (events[0] ? `event:${events[0].id}` : ''));
  const [d, setD] = useState<CardData>(() => sourceData(src, lang));
  const [customArt, setCustomArt] = useState(false);
  const previewRef = useRef<HTMLElement>(null);
  const [previewSeen, setPreviewSeen] = useState(true);
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    // the preview sits above the form on phones: offer a way back to it once it has scrolled out of view
    const check = () => setPreviewSeen(el.getBoundingClientRect().bottom > 120);
    check();
    addEventListener('scroll', check, { passive: true });
    return () => removeEventListener('scroll', check);
  }, []);

  useEffect(() => { setD(sourceData(src, lang)); setCustomArt(false); }, [src, lang]);
  useEffect(() => { history.replaceState(null, '', `/studio?t=${tpl}${src ? `&src=${src}` : ''}`); }, [tpl, src]);

  const pickTpl = (id: TemplateId) => {
    setTpl(id);
    const want = PREFERS[id];
    const kind = src.split(':')[0];
    if (kind === (want === 'me' ? 'me' : want)) return;
    if (want === 'me' && me) setSrc('me:');
    else if (want === 'club' && clubs[0]) setSrc(`club:${clubs[0].id}`);
    else if (want === 'event' && events[0]) setSrc(`event:${events[0].id}`);
  };
  const up = (p: Partial<CardData>) => setD((x) => ({ ...x, ...p }));
  const fields = FIELDS[tpl];
  const itemsText = useMemo(() => d.items.map((i) => `${i.when} – ${i.label}`).join('\n'), [d.items]);
  const [w, h] = SIZES[tpl];

  return (
    <>
      <PageHeader title={t.studio.title} lead={t.studio.lead} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-x-8">
          {/* 1. card */}
          <Card className="p-5 sm:p-6 lg:col-start-1">
            <h2 className="mb-4 font-display text-lg font-bold">1. {t.studio.template}</h2>
            <div className="space-y-4">
              {GROUPS.map((g) => (
                <div key={g.key}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t.studio.groups[g.key]}</p>
                  <div className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
                    {g.ids.map((id) => (
                      <button key={id} type="button" aria-pressed={tpl === id} onClick={() => pickTpl(id)}
                        className={cx('w-40 shrink-0 snap-start rounded-2xl p-3 text-left ring-1 ring-inset transition sm:w-auto', tpl === id ? 'bg-teal-l ring-2 ring-teal' : 'bg-white ring-line hover:ring-ink/25')}>
                        <b className="block text-sm leading-tight">{t.studio.t[id][0]}</b>
                        <span className="mt-0.5 block text-xs text-muted">{t.studio.t[id][1]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-2xl bg-sand px-4 py-3 text-sm text-ink/80">{t.studio.ticketNote}</p>
          </Card>

          {/* live preview: second on phones, a sticky column on large screens */}
          <aside ref={previewRef} className="scroll-mt-20 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:sticky lg:top-24 lg:self-start">
            <div className="mb-2 flex items-center justify-between text-sm font-semibold text-muted"><span>{t.studio.preview}</span><span>{w} × {h}</span></div>
            <div className={cx('mx-auto', tpl === 'story' ? 'max-w-[300px]' : 'w-full max-w-md')}><CardPreview id={tpl} data={d} /></div>
            <div className="mt-4"><CardActions id={tpl} data={d} name={d.title || d.name} /></div>
          </aside>

          {/* 2. content */}
          <Card className="space-y-5 p-5 sm:p-6 lg:col-start-1">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold">2. {t.studio.fields}</h2>
              {src && <button type="button" onClick={() => { setD(sourceData(src, lang)); setCustomArt(false); }} className="text-sm font-semibold text-teal-d hover:underline">{t.studio.reset}</button>}
            </div>
            <p className="-mt-2 text-sm text-muted">{t.studio.sourceHint}</p>
            <Field label={t.studio.source}>
              <Select value={src} onChange={(e) => setSrc(e.target.value)}>
                <option value="">{t.studio.sourceNone}</option>
                {events.length > 0 && <optgroup label={t.studio.groups.event}>{events.map((e) => <option key={e.id} value={`event:${e.id}`}>{e.title}</option>)}</optgroup>}
                {clubs.length > 0 && <optgroup label={t.studio.groups.club}>{clubs.map((c) => <option key={c.id} value={`club:${c.id}`}>{c.name}</option>)}</optgroup>}
                {me && <optgroup label={t.studio.groups.you}><option value="me:">{me.name}</option></optgroup>}
              </Select>
            </Field>
            {fields.includes('title') && <Field label={tpl === 'invite' || tpl === 'member' || tpl === 'programme' ? t.clubForm.name : t.studio.fTitle}><Input maxLength={90} value={d.title} onChange={(e) => up({ title: e.target.value })} /></Field>}
            {fields.includes('subtitle') && <Field label={tpl === 'profile' ? t.profile.bio : t.clubForm.description}><Textarea rows={2} maxLength={200} value={d.subtitle} onChange={(e) => up({ subtitle: e.target.value })} /></Field>}
            {(fields.includes('date') || fields.includes('time')) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.includes('date') && <Field label={t.studio.fDate}><Input type="date" value={d.date} onChange={(e) => up({ date: e.target.value })} /></Field>}
                {fields.includes('time') && <Field label={t.studio.fTime}><Input type="time" value={d.time} onChange={(e) => up({ time: e.target.value })} /></Field>}
              </div>
            )}
            {fields.includes('spots') && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t.studio.fLeft}><Input type="number" min={0} max={100000} value={d.spots?.left ?? ''} onChange={(e) => up({ spots: { capacity: d.spots?.capacity ?? 0, left: Math.max(0, Number(e.target.value) || 0) } })} /></Field>
                <Field label={t.eventForm.capacity}><Input type="number" min={1} max={100000} value={d.spots?.capacity ?? ''} onChange={(e) => up({ spots: { left: d.spots?.left ?? 0, capacity: Math.max(1, Number(e.target.value) || 1) } })} /></Field>
              </div>
            )}
            {fields.includes('place') && <Field label={t.studio.fPlace}><Input maxLength={80} value={d.place} onChange={(e) => up({ place: e.target.value })} /></Field>}
            {fields.includes('by') && <Field label={t.studio.fBy}><Input maxLength={60} value={d.by} onChange={(e) => up({ by: e.target.value })} /></Field>}
            {(fields.includes('name') || fields.includes('program')) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.includes('name') && <Field label={t.studio.fName}><Input maxLength={60} value={d.name} onChange={(e) => up({ name: e.target.value })} /></Field>}
                {fields.includes('program') && <Field label={t.studio.fProgram}><Input maxLength={60} value={d.program} onChange={(e) => up({ program: e.target.value })} /></Field>}
              </div>
            )}
            {fields.includes('items') && (
              <Field label={t.studio.fItems}>
                <Textarea rows={6} defaultValue={itemsText} key={src + tpl}
                  onChange={(e) => up({ items: e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.split(/\s+[–-]\s+/); return m.length > 1 ? { when: m[0], label: m.slice(1).join(' – ') } : { when: '', label: l }; }) })} />
              </Field>
            )}
            {fields.includes('link') && <Field label={t.studio.fLink} optional={t.common.optional}><Input type="url" value={d.link} onChange={(e) => up({ link: e.target.value })} placeholder="https://" /></Field>}
          </Card>

          {/* 3. image */}
          {(fields.includes('art') || fields.includes('photo')) && (
            <Card className="space-y-5 p-5 sm:p-6 lg:col-start-1">
              <h2 className="font-display text-lg font-bold">3. {t.studio.image}</h2>
              {fields.includes('photo') && (
                <div><p className="mb-1.5 text-sm font-semibold">{t.profile.photo}</p>
                  <PhotoPicker value={d.photo} onChange={(photo) => up({ photo })} label={d.photo ? t.profile.changePhoto : t.studio.upload} removeLabel={t.profile.removePhoto} /></div>
              )}
              {fields.includes('art') && (
                <>
                  <CategoryPicker label={t.studio.illustration} value={d.category} onChange={(category) => { setCustomArt(false); up({ category, art: artUrl(category, d.lang) }); }} />
                  <PhotoPicker value={customArt ? d.art : undefined} onChange={(v) => { setCustomArt(!!v); up({ art: v ?? artUrl(d.category, d.lang) }); }} label={t.studio.upload} removeLabel={t.studio.removeImage} />
                </>
              )}
            </Card>
          )}
      </div>
      {!previewSeen && (
        <button type="button" onClick={() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="fixed bottom-24 right-4 z-30 flex items-center gap-2 rounded-full bg-ink py-2.5 pl-2.5 pr-4 text-sm font-semibold text-paper shadow-xl lg:hidden">
          <span className="w-8 overflow-hidden rounded-md"><CardPreview id={tpl} data={d} className="rounded-md shadow-none ring-0" /></span>{t.studio.preview} ↑
        </button>
      )}
    </>
  );
}
