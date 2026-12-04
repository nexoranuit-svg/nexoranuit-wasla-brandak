import { useEffect, useMemo, useRef, useState } from 'react';
import { kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { Link, navigate, query } from '../lib/router';
import { useStore } from '../lib/store';
import { demoCards, demoCheck, readDemo, writeDemo, type DemoState } from '../lib/demo';
import { CardActions, CardGallery, CardPreview } from '../components/CardPreview';
import { Button, ButtonLink, Card, cx, Pill } from '../components/ui';
import { TicketCheckView } from './Tickets';

type Role = 'organiser' | 'holder' | 'public';

/** Sample data, kept in this tab only. */
function useDemo() {
  const [s, setS] = useState<DemoState>(readDemo);
  const set = (n: DemoState) => { writeDemo(n); setS(n); };
  return [s, set] as const;
}

function Banner() {
  const { t } = useT();
  return (
    <div role="note" className="flex items-center gap-3 rounded-2xl bg-saffron-l px-4 py-3 text-sm font-medium text-ink ring-1 ring-saffron/50">
      <Pill tone="saffron" className="shrink-0">{t.demo.sample}</Pill><span>{t.demo.banner}</span>
    </div>
  );
}

/** The verification page as each kind of visitor sees it; check-in only changes local state. */
function DemoCheck({ s, set, initial = 'organiser' }: { s: DemoState; set: (n: DemoState) => void; initial?: Role }) {
  const { t, lang } = useT();
  const [role, setRole] = useState<Role>(initial);
  const [busy, setBusy] = useState(false);
  const r = useMemo(() => demoCheck(lang, s, role), [lang, s, role]);
  const toggle = (on: boolean) => {
    setBusy(true);
    setTimeout(() => { set({ ...s, registered: true, checkedInAt: on ? new Date().toISOString() : undefined }); setBusy(false); }, 250);
  };
  const roles: [Role, string][] = [['organiser', t.demo.asOrganiser], ['holder', t.demo.asHolder], ['public', t.demo.asPublic]];
  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-lg">
        <p className="mb-2 text-sm font-semibold">{t.demo.viewAs}</p>
        <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-sand p-1">
          {roles.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={role === k} onClick={() => setRole(k)}
              className={cx('rounded-xl px-2 py-2 text-sm font-semibold transition', role === k ? 'bg-paper text-ink shadow-sm' : 'text-muted hover:text-ink')}>{l}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">{t.demo.roleNote} {t.demo.local}</p>
      </div>
      <TicketCheckView r={r} busy={busy} onToggle={toggle} />
    </div>
  );
}

const STEPS = 6;

export function DemoPage() {
  const { t, lang } = useT();
  const auth = useStore((s) => s.auth);
  const [s, set] = useDemo();
  const step = Math.min(STEPS, Math.max(1, Number(query('step')) || 1));
  const go = (n: number) => { navigate(`/demo?step=${n}`); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const c = useMemo(() => demoCards(lang, s), [lang, s]);
  const [title, lead] = t.demo.steps[step - 1];
  useEffect(() => { document.title = `${t.demo.title} · Wasla`; }, [t]);
  // keep the current step visible in the step bar on small screens (horizontal scroll only)
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = bar.current, cur = n?.querySelector<HTMLElement>('[aria-current="step"]');
    if (n && cur) n.scrollLeft = cur.offsetLeft - (n.clientWidth - cur.offsetWidth) / 2;
  }, [step]);

  let body: React.ReactNode = null;
  if (step === 1) body = <CardGallery key="ev" ids={['poster', 'post', 'story', 'countdown', 'spots', 'og']} data={c.event} name={c.event.title} />;
  if (step === 2) body = !s.registered ? (
    <Card className="mx-auto max-w-lg p-6 text-center">
      <img src={kit('art-ideas')} alt="" className="mx-auto size-36 mix-blend-multiply" />
      <h2 className="mt-2 font-display text-xl font-bold">{c.event.title}</h2>
      <p className="mt-1 text-sm text-muted">{c.event.place} · {c.event.by}</p>
      <Button size="lg" className="mt-5" onClick={() => set({ registered: true })}>{t.demo.register}</Button>
    </Card>
  ) : (
    <div className="space-y-4">
      <p className="text-center font-semibold text-teal-d">✓ {t.demo.registered}</p>
      <CardGallery key="tk" ids={['ticket', 'going']} data={c.ticket} name={c.event.title} />
      <p className="text-center text-sm text-muted">{t.demo.ticketLead}</p>
    </div>
  );
  if (step === 3) body = <DemoCheck s={{ ...s, registered: true }} set={set} />;
  if (step === 4) body = s.checkedInAt ? (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-display text-xl font-bold">{t.ticket.certificate}</h2>
        <CardPreview id="certificate" data={c.ticket} />
        <div className="mt-4"><CardActions id="certificate" data={c.ticket} name={c.event.title} compact /></div>
      </Card>
      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-display text-xl font-bold">{t.ticket.yours}</h2><Pill tone="teal">✓ {t.ticket.checkedIn}</Pill></div>
        <div className="mx-auto max-w-xs"><CardPreview id="ticket" data={c.ticket} /></div>
      </Card>
    </div>
  ) : (
    <Card className="mx-auto max-w-lg p-6 text-center">
      <img src={kit('trophy')} alt="" className="mx-auto size-32 opacity-60 mix-blend-multiply grayscale-[40%]" />
      <p className="mx-auto mt-2 max-w-xs text-ink/80">{t.demo.locked}</p>
      <Button className="mt-4" onClick={() => go(3)}>{t.demo.goCheck}</Button>
    </Card>
  );
  if (step === 5) body = <CardGallery key="club" ids={['invite', 'programme', 'member']} data={c.club} name={c.club.title} />;
  if (step === 6) body = (
    <div className="space-y-10">
      <CardGallery key="me" ids={['profile', 'qr']} data={c.profile} name={c.profile.name} />
      <Card className="flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-left">
        <img src={kit('onb-welcome', lang)} alt="" className="size-28 shrink-0 mix-blend-multiply" />
        <div className="flex-1">
          <h2 className="font-display text-xl font-bold">{t.demo.finishTitle}</h2>
          <p className="mt-1 text-ink/80">{t.demo.finishText}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            {auth !== 'in' && <ButtonLink to="/signup">{t.home.ctaProfile}</ButtonLink>}
            <ButtonLink variant="secondary" to="/events">{t.demo.explore}</ButtonLink>
            <Button variant="ghost" onClick={() => { set({ registered: false }); go(1); }}>{t.demo.restart}</Button>
          </div>
        </div>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6">
      <Banner />
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">{t.demo.title} · {fill(t.demo.step, { n: step, total: STEPS })}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-ink/80">{lead}</p>
      </header>
      <nav ref={bar} aria-label={t.demo.title} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ol className="flex min-w-max gap-2">
          {t.demo.steps.map(([name], i) => (
            <li key={name}>
              <Link to={`/demo?step=${i + 1}`} aria-current={step === i + 1 ? 'step' : undefined}
                className={cx('flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition',
                  step === i + 1 ? 'bg-ink text-paper ring-ink' : i + 1 < step ? 'bg-teal-l text-teal-d ring-teal/30' : 'bg-paper text-muted ring-line hover:text-ink')}>
                <span className="grid size-5 place-items-center rounded-full bg-current/15 text-xs">{i + 1 < step ? '✓' : i + 1}</span>{name}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <section>{body}</section>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
        {step > 1 ? <Button variant="secondary" onClick={() => go(step - 1)}>← {t.demo.prev}</Button> : <span />}
        {step < STEPS ? <Button onClick={() => go(step + 1)}>{t.demo.next} →</Button> : <Pill tone="teal">✓ {t.demo.done}</Pill>}
      </div>
    </div>
  );
}

/** What the QR code on the sample ticket opens. */
export function DemoCheckPage() {
  const { t } = useT();
  const [s, set] = useDemo();
  return (
    <div className="space-y-6">
      <Banner />
      <h1 className="text-center font-display text-2xl font-extrabold">{t.demo.checkPage}</h1>
      <DemoCheck s={{ ...s, registered: true }} set={set} initial="public" />
      <p className="mx-auto max-w-lg text-center text-sm text-muted">{t.demo.checkNote}</p>
      <p className="text-center"><ButtonLink variant="secondary" to="/demo?step=3">← {t.demo.back}</ButtonLink></p>
    </div>
  );
}
