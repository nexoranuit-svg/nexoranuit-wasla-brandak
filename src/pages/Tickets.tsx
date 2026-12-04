import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { fmtDate, fmtTime } from '../lib/format';
import { Link, match } from '../lib/router';
import { fetchMyTicket, onInbox, setCheckIn, useStore, verifyTicket, type EventItem, type MyTicket, type TicketCheck } from '../lib/store';
import { fromTicket } from '../cards/data';
import { fmtCode } from '../cards/templates';
import { CardActions, CardPreview } from '../components/CardPreview';
import { Avatar, Button, Card, cx, errText, Loading, Pill, toast } from '../components/ui';

/** The signed-in student's registration for an event (null when not registered). */
export function useMyTicket(eventId: string, registered: boolean) {
  const [tk, setTk] = useState<MyTicket | null | undefined>(undefined);
  const load = useCallback(() => { fetchMyTicket(eventId).then(setTk).catch(() => setTk(null)); }, [eventId]);
  useEffect(() => { if (registered) load(); else setTk(null); }, [registered, load]);
  // a check-in at the door changes the ticket: refresh when the page comes back into view
  useEffect(() => {
    if (!registered) return;
    const f = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [registered, load]);
  return tk;
}

/** Entry ticket + certificate of attendance, generated from the student's real registration. */
export function MyTicketSection({ e, tk }: { e: EventItem; tk: MyTicket | null | undefined }) {
  const { t, lang } = useT();
  const me = useStore((s) => s.profile);
  const data = useMemo(() => (tk ? fromTicket(e, lang, me, tk) : null), [e, lang, me, tk]);
  if (tk === undefined) return <Card className="p-6"><Loading label={t.common.loading} /></Card>;
  if (!tk || !data) return null;
  return (
    <section id="my-ticket" className="grid scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">{t.ticket.yours}</h2>
            <p className="mt-1 text-sm text-muted">{t.ticket.yoursLead}</p>
          </div>
          {tk.checkedInAt ? <Pill tone="teal">✓ {t.ticket.checkedIn}</Pill> : null}
        </div>
        <div className="mx-auto max-w-sm"><CardPreview id="ticket" data={data} /></div>
        <p className="mt-3 text-center font-mono text-xs font-semibold tracking-wider text-muted">{t.ticket.code} {fmtCode(tk.code)}</p>
        <div className="mt-4 flex justify-center"><CardActions id="ticket" data={data} name={e.title} compact /></div>
        <p className="mt-3 text-center text-sm"><Link to={`/t/${tk.code}`} className="font-semibold text-teal-d hover:underline">{t.ticket.openPage} →</Link></p>
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">{t.ticket.certificate}</h2>
        {tk.checkedInAt ? (
          <>
            <p className="mb-4 mt-1 text-sm text-muted">{t.ticket.certificateLead}</p>
            <CardPreview id="certificate" data={data} />
            <div className="mt-4"><CardActions id="certificate" data={data} name={e.title} compact /></div>
          </>
        ) : (
          <div className="mt-4 rounded-2xl bg-sand p-5 text-center">
            <img src={kit('trophy')} alt="" className="mx-auto size-28 opacity-60 mix-blend-multiply grayscale-[40%]" />
            <p className="mx-auto mt-2 max-w-xs text-sm text-ink/80">{t.ticket.certificateLocked}</p>
          </div>
        )}
      </Card>
    </section>
  );
}

/** /t/:code — what the QR code on a ticket opens. The server decides what each visitor may see. */
export function TicketPage({ code }: { code: string }) {
  const { t, lang } = useT();
  const auth = useStore((s) => s.auth);
  const [r, setR] = useState<TicketCheck | null>(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { verifyTicket(code).then((x) => { setR(x); setErr(false); }).catch(() => setErr(true)); }, [code]);
  useEffect(() => { if (auth !== 'loading') load(); }, [auth, load]);
  useEffect(() => onInbox(() => load()), [load]);

  if (err) return <Card className="mx-auto max-w-lg p-8 text-center"><img src={kit('offline')} alt="" className="mx-auto size-40 mix-blend-multiply" /><p className="mt-3">{t.common.loadError}</p><Button className="mt-4" onClick={load}>{t.common.retry}</Button></Card>;
  if (!r) return <Loading label={t.common.loading} />;

  if (r.status === 'invalid') {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center sm:p-10">
        <img src={kit('err-404')} alt="" className="mx-auto size-44 mix-blend-multiply" />
        <Pill tone="saffron" className="mt-2">✕ {t.ticket.invalid}</Pill>
        <h1 className="mt-3 font-display text-2xl font-extrabold">{t.ticket.title}</h1>
        <p className="mt-2 text-ink/80">{t.ticket.invalidText}</p>
        <p className="mt-3 font-mono text-sm text-muted">{fmtCode(code.toUpperCase().replace(/[^0-9A-F]/g, '')) || '—'}</p>
      </Card>
    );
  }

  const toggle = async (on: boolean) => {
    setBusy(true);
    try { await setCheckIn(code, on); toast(on ? t.ticket.done : t.ticket.undone); load(); }
    catch (e) { toast(errText(t, e)); }
    setBusy(false);
  };
  return <TicketCheckView r={r} busy={busy} onToggle={toggle}
    signInHref={auth === 'out' ? `/signin?next=${encodeURIComponent(`/t/${code}`)}` : undefined} eventHref={`/events/${r.event!.id}`} />;
}

/** The verification card itself: shared by the real ticket page and the guided demo. */
export function TicketCheckView({ r, busy, onToggle, signInHref, eventHref, note }: {
  r: TicketCheck; busy?: boolean; onToggle?: (on: boolean) => void; signInHref?: string; eventHref?: string; note?: ReactNode;
}) {
  const { t, lang } = useT();
  const ev = r.event!;
  const d = ev.startsAt ? new Date(ev.startsAt) : null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '';
  const time = d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '';
  const checkedTime = r.checkedInAt ? new Date(r.checkedInAt).toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
  // visitors are only told the ticket is valid; check-in state is for the organiser and the holder
  const status = r.role === 'public' ? t.ticket.registered : r.checkedIn ? (checkedTime ? fill(t.ticket.checkedInAt, { time: checkedTime }) : t.ticket.checkedIn) : t.ticket.notYet;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {note}
      <Card className={cx('overflow-hidden p-0', r.checkedIn ? 'ring-2 ring-teal' : '')}>
        <div className={cx('flex items-center gap-3 px-5 py-4 text-paper', r.checkedIn ? 'bg-teal' : 'bg-ink')}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper/15 text-xl font-bold">✓</span>
          <div>
            <p className="font-display text-lg font-bold leading-tight">{t.ticket.valid}</p>
            <p className="text-sm text-paper/80">{status}</p>
          </div>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t.ticket.title}</p>
            <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight">{ev.title}</h1>
            <p className="mt-1 text-ink/80">{[fmtDate(date, lang, true), fmtTime(time, lang)].filter(Boolean).join(' · ')}</p>
            <p className="text-ink/80">{ev.location}</p>
          </div>

          {r.attendee && (
            <div className="flex items-center gap-4 rounded-2xl bg-sand p-4">
              <Avatar name={r.attendee.name} photo={r.attendee.photo} className="size-16 text-xl" />
              <div className="min-w-0">
                <b className="block truncate font-display text-lg">{r.attendee.name}</b>
                <span className="block truncate text-sm text-muted">{r.attendee.program}</span>
                {r.code && <span className="mt-1 block font-mono text-xs font-semibold tracking-wider text-ink/70">{t.ticket.code} <span className="whitespace-nowrap">{fmtCode(r.code)}</span></span>}
              </div>
            </div>
          )}

          {r.role === 'organiser' && (
            <>
              <p className="text-sm text-muted">{t.ticket.organiserText}</p>
              {r.checkedIn
                ? <Button variant="secondary" size="lg" className="w-full" disabled={busy} onClick={() => onToggle?.(false)}>{t.ticket.undo}</Button>
                : <Button size="lg" className="w-full" disabled={busy} onClick={() => onToggle?.(true)}>{busy ? t.common.saving : t.ticket.checkIn}</Button>}
            </>
          )}
          {r.role === 'holder' && <p className="text-sm text-muted">{t.ticket.holderText}</p>}
          {r.role === 'public' && (
            <>
              <p className="text-sm text-muted">{t.ticket.publicText}</p>
              {signInHref && <p className="rounded-2xl bg-sand px-4 py-3 text-sm"><Link to={signInHref} className="font-semibold text-teal-d hover:underline">{t.ticket.signIn} →</Link></p>}
            </>
          )}
          {eventHref && <p className="text-center text-sm"><Link to={eventHref} className="font-semibold text-teal-d hover:underline">{t.ticket.openEvent} →</Link></p>}
        </div>
      </Card>
    </div>
  );
}

export function ticketRoutes(path: string) {
  const m = match('/t/:code', path);
  return m ? <TicketPage code={m.code} /> : null;
}
