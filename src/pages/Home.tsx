import { useMemo } from 'react';
import { ICON, kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { daysUntil } from '../lib/format';
import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { ButtonLink, Card, cx, Icon, Loading } from '../components/ui';
import { byDate, EventCard } from './Events';
import { PinguMark } from '../components/PinguMark';
import { ClubCard } from './Clubs';

const FEATURE_ART: Record<string, [string, string]> = {
  events: ['onb-explore', '/events'], clubs: ['onb-share', '/clubs'], profile: ['empty-messages', '/messages'], studio: ['sent', '/studio'],
};

export function Home() {
  const { t } = useT();
  const me = useStore((s) => s.profile);
  const events = useStore((s) => s.events);
  const going = useStore((s) => s.going);
  const clubs = useStore((s) => s.clubs);
  const joined = useStore((s) => s.joined);
  const auth = useStore((s) => s.auth);
  const loaded = useStore((s) => s.loaded);
  const campus = useMemo(() => events.filter((e) => daysUntil(e.date) >= 0).sort(byDate).slice(0, 4), [events]);
  const next = useMemo(() => events.filter((e) => going.includes(e.id) && daysUntil(e.date) >= 0).sort(byDate).slice(0, 4), [events, going]);
  const myClubs = useMemo(() => clubs.filter((c) => joined.includes(c.id)).slice(0, 3), [clubs, joined]);
  const active = auth === 'in';

  return (
    <div className="space-y-12 sm:space-y-20">
      {/* What Wasla is, in one look */}
      <section className="grid items-center gap-8 md:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.14em] text-teal">{t.home.eyebrow}</p>
          {me && <p className="mb-2 font-display text-lg font-semibold text-teal-d">{fill(t.home.hello, { name: me.name.split(' ')[0] })} 👋</p>}
          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{t.home.title}</h1>
          <p className="mt-4 max-w-xl text-lg text-ink/80 sm:text-xl">{t.home.lead}</p>
          <div className="mt-7 flex flex-col gap-4">
            <div className="flex flex-wrap gap-3">
              <ButtonLink size="lg" to="/events">{t.home.ctaEvents}</ButtonLink>
              <ButtonLink size="lg" variant="accent" to="/clubs">{t.home.ctaClubs}</ButtonLink>
              {auth === 'out' && <ButtonLink size="lg" variant="secondary" to="/signup">{t.home.ctaProfile}</ButtonLink>}
            </div>
            {auth === 'out' && (
              // above the buttons on phones, so it is visible without scrolling
              <Link to="/demo" className="order-first flex max-w-xl items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-paper shadow-sm transition hover:bg-ink/90 sm:order-none">
                <Icon n={ICON.rocket} className="size-10" />
                <span className="min-w-0 flex-1"><b className="block font-display">{t.demo.cta}</b><span className="block text-sm text-paper/75">{t.demo.ctaLead}</span></span>
                <span aria-hidden className="text-xl">→</span>
              </Link>
            )}
          </div>
          {auth === 'out' ? null : <p className="mt-4 text-sm"><Link to="/demo" className="font-semibold text-teal-d hover:underline">{t.demo.cta} →</Link></p>}
        </div>
        <div className={cx('relative mx-auto w-full max-w-[280px] sm:max-w-md', active && 'hidden md:block')}>
          <div className="absolute inset-6 rounded-full bg-teal-l" aria-hidden />
          <img src={kit('onb-welcome')} alt="" className="relative w-full mix-blend-multiply" />
          <img src={kit('app-icon')} alt="" className="absolute -bottom-2 left-2 size-20 rounded-[28%] shadow-xl sm:size-28" />
        </div>
      </section>

      {/* The person's own campus, once they use the app */}
      {active && (
        <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <div className="mb-3 flex items-end justify-between"><h2 className="font-display text-2xl font-bold">{t.home.upcoming}</h2><Link to="/events" className="text-sm font-semibold text-teal-d hover:underline">{t.common.seeAll} →</Link></div>
            {next.length ? <div className="grid gap-3">{next.map((e) => <EventCard key={e.id} e={e} />)}</div>
              : <Card className="flex items-center gap-4 p-5"><img src={kit('art-planning')} alt="" className="size-16 mix-blend-multiply" /><div><p className="text-muted">{t.home.noUpcoming}</p><Link to="/events" className="font-semibold text-teal-d hover:underline">{t.home.ctaEvents} →</Link></div></Card>}
          </div>
          <div className="space-y-6">
            <div>
              <div className="mb-3 flex items-end justify-between"><h2 className="font-display text-2xl font-bold">{t.home.yourClubs}</h2><Link to="/clubs" className="text-sm font-semibold text-teal-d hover:underline">{t.common.seeAll} →</Link></div>
              {myClubs.length ? <div className="grid gap-3">{myClubs.map((c) => <ClubCard key={c.id} c={c} />)}</div>
                : <Card className="p-5"><p className="text-muted">{t.home.noClubs}</p><Link to="/clubs" className="font-semibold text-teal-d hover:underline">{t.home.ctaClubs} →</Link></Card>}
            </div>
            <div>
              <h2 className="mb-3 font-display text-lg font-bold">{t.home.quick}</h2>
              <div className="grid grid-cols-2 gap-2">
                {([[ICON.calendar, t.home.qNewEvent, '/events/new'], [ICON.star, t.home.qNewClub, '/clubs/new'], [ICON.card, t.home.qQr, '/profile#qr'], [ICON.bolt, t.home.qStudio, '/studio']] as const).map(([i, l, to]) => (
                  <Link key={to} to={to} className="flex items-center gap-2.5 rounded-2xl bg-paper p-3 text-sm font-semibold ring-1 ring-line transition hover:ring-teal"><Icon n={i} className="size-8" />{l}</Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* What's on, for everyone */}
      <section>
        <div className="mb-3 flex items-end justify-between"><h2 className="font-display text-2xl font-bold">{t.home.onCampus}</h2><Link to="/events" className="text-sm font-semibold text-teal-d hover:underline">{t.common.seeAll} →</Link></div>
        {!loaded ? <Loading label={t.common.loading} /> : campus.length ? <div className="grid gap-3 md:grid-cols-2">{campus.map((e) => <EventCard key={e.id} e={e} />)}</div>
          : <Card className="flex flex-wrap items-center gap-4 p-5"><img src={kit('art-planning')} alt="" className="size-16 mix-blend-multiply" /><p className="flex-1 text-muted">{t.home.nothingYet}</p><ButtonLink to="/events/new">+ {t.events.new}</ButtonLink></Card>}
      </section>

      {/* Pingu Adventure (Nuit de l'Info / KPS challenge), playable inside Wasla */}
      <section>
        <Link to="/pingu" className="group flex flex-col items-start gap-4 rounded-[2rem] bg-saffron-l p-5 ring-1 ring-saffron/40 transition hover:-translate-y-0.5 hover:shadow-xl sm:flex-row sm:items-center sm:gap-6 sm:p-7">
          <span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-paper shadow-sm ring-1 ring-line transition group-hover:rotate-[-4deg] sm:size-24"><PinguMark className="size-14 sm:size-16" /></span>
          <span className="flex-1">
            <span className="block text-xs font-semibold uppercase tracking-[.14em] text-teal">{t.pingu.eyebrow}</span>
            <span className="mt-1 block font-display text-2xl font-bold">{t.pingu.homeTitle}</span>
            <span className="mt-1 block text-ink/75">{t.pingu.homeText}</span>
          </span>
          <span className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[15px] font-semibold text-paper transition group-hover:bg-ink/90">{t.pingu.homeCta} →</span>
        </Link>
      </section>

      {/* What you can do */}
      <section>
        <h2 className="mb-6 font-display text-2xl font-bold sm:text-3xl">{t.home.whatTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {t.home.features.map((f) => {
            const [art, to] = FEATURE_ART[f.k];
            return (
              <Link key={f.k} to={to} className="group flex items-center gap-4 rounded-3xl bg-paper p-4 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-xl hover:ring-ink/20 sm:flex-col sm:items-stretch sm:gap-0 sm:p-5">
                <img src={kit(art)} alt="" className="size-20 shrink-0 mix-blend-multiply transition group-hover:scale-105 sm:mx-auto sm:mb-3 sm:size-36" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="font-display text-base font-bold sm:text-lg">{f.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted">{f.text}</p>
                  <span className="mt-2 text-sm font-semibold text-teal-d sm:mt-4">{f.cta} →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="rounded-[2rem] bg-ink p-6 text-paper sm:p-10">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.howTitle}</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {t.home.how.map(([h, p], i) => (
            <li key={h} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-saffron font-display font-bold text-ink">{i + 1}</span>
              <div><b className="font-display text-lg">{h}</b><p className="mt-1 text-paper/75">{p}</p></div>
            </li>
          ))}
        </ol>
        {auth === 'out' && <div className="mt-8 flex flex-wrap gap-3"><ButtonLink to="/signup" variant="accent" size="lg">{t.home.ctaProfile}</ButtonLink><ButtonLink to="/signin" variant="secondary" size="lg">{t.home.ctaSignIn}</ButtonLink></div>}
      </section>
    </div>
  );
}
