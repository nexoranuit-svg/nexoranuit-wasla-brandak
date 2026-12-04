import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { kit } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { Link, match } from '../lib/router';
import {
  fetchConversations, fetchMessages, fetchNotifications, markAllNotificationsRead, markRead, onInbox, sendMessage, toMessage, useStore,
  type Conversation, type Message, type Notice,
} from '../lib/store';
import { sb } from '../lib/supabase';
import { Avatar, Button, ButtonLink, Card, cx, EmptyState, errText, Loading, PageHeader, requireAuth, toast } from '../components/ui';
import { NotFound } from './Help';

function useSignedIn() {
  const auth = useStore((s) => s.auth);
  useEffect(() => { if (auth === 'out') requireAuth(); }, [auth]);
  return auth === 'in';
}

function when(iso: string, lang: 'en' | 'fr', t: { today: string; yesterday: string }) {
  const d = new Date(iso), now = new Date();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 864e5);
  const loc = lang === 'fr' ? 'fr-FR' : 'en-GB';
  if (diff === 0) return new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit' }).format(d);
  if (diff === 1) return t.yesterday;
  return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' }).format(d);
}

export function MessagesPage() {
  const { t, lang } = useT();
  const ok = useSignedIn();
  const me = useStore((s) => s.userId);
  const [list, setList] = useState<Conversation[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!ok) return;
    const load = () => fetchConversations().then((r) => { setList(r); setErr(false); }).catch(() => setErr(true));
    load();
    return onInbox((k) => { if (k === 'message') load(); });
  }, [ok]);
  if (!ok) return <Loading label={t.common.loading} />;
  return (
    <>
      <PageHeader title={t.messages.title} lead={t.messages.lead} actions={<ButtonLink to="/people">{t.messages.findPeople}</ButtonLink>} />
      {err ? <Card className="p-6 text-muted">{t.common.loadError}</Card> : !list ? <Loading label={t.common.loading} /> : list.length === 0 ? (
        <Card className="px-6"><EmptyState img={kit('empty-messages')} title={t.messages.emptyTitle} text={t.messages.emptyText}>
          <ButtonLink to="/people">{t.messages.findPeople}</ButtonLink><ButtonLink variant="secondary" to="/profile#qr">{t.messages.addByQr}</ButtonLink>
        </EmptyState></Card>
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {list.map((c) => (
            <Link key={c.id} to={`/messages/${c.id}`} className="flex items-center gap-3 p-4 transition hover:bg-white">
              <Avatar name={c.other.name} photo={c.other.photo} className="size-12 text-base" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <b className={cx('truncate', c.unread > 0 && 'text-ink')}>{c.other.name}</b>
                  <span className={cx('shrink-0 text-xs', c.unread ? 'font-bold text-teal-d' : 'text-muted')}>{when(c.lastAt, lang, t.messages)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className={cx('truncate text-sm', c.unread ? 'font-semibold text-ink' : 'text-muted')}>
                    {c.lastBody ? (c.lastSender === me ? t.messages.youPrefix : '') + c.lastBody : c.other.program}
                  </p>
                  {c.unread > 0 && <span className="grid min-w-6 shrink-0 place-items-center rounded-full bg-teal px-1.5 text-xs font-bold text-white">{c.unread}</span>}
                </div>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}

export function ChatPage({ id }: { id: string }) {
  const { t, lang } = useT();
  const ok = useSignedIn();
  const me = useStore((s) => s.userId);
  const [other, setOther] = useState<Conversation['other'] | null | undefined>(undefined);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [failed, setFailed] = useState<Message[]>([]);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ok) return;
    let live = true;
    Promise.all([fetchConversations(), fetchMessages(id)]).then(([cs, m]) => {
      if (!live) return;
      setOther(cs.find((c) => c.id === id)?.other ?? null);
      setMsgs(m);
      markRead(id);
    }).catch(() => live && setOther(null));
    // live delivery for this conversation
    const ch = sb.channel('chat:' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, (p) => {
        const m = toMessage(p.new as Record<string, unknown>);
        setMsgs((x) => (x.some((y) => y.id === m.id) ? x : [...x, m]));
        if (m.sender !== me) markRead(id);
      })
      .subscribe();
    return () => { live = false; ch.unsubscribe(); };
  }, [id, ok, me]);

  useLayoutEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [msgs.length, failed.length]);

  const send = async (body: string) => {
    const tmp: Message = { id: 'tmp' + Date.now(), conversationId: id, sender: me ?? '', body, at: new Date().toISOString(), pending: true };
    setMsgs((x) => [...x, tmp]);
    try {
      const m = await sendMessage(id, body);
      setMsgs((x) => (x.some((y) => y.id === m.id) ? x.filter((y) => y.id !== tmp.id) : x.map((y) => (y.id === tmp.id ? m : y))));
    } catch (err) {
      setMsgs((x) => x.filter((y) => y.id !== tmp.id));
      setFailed((f) => [...f, { ...tmp, pending: false }]);
      toast(errText(t, err));
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText('');
    send(body.slice(0, 2000));
  };

  if (!ok || other === undefined) return <Loading label={t.common.loading} />;
  if (!other) return <NotFound />;
  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <div className="sticky top-16 z-10 -mx-4 mb-2 flex items-center gap-3 border-b border-line bg-sand/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Link to="/messages" aria-label={t.messages.back} className="grid size-9 place-items-center rounded-full text-xl font-bold text-teal-d hover:bg-sand-d/60">←</Link>
        <Link to={`/people/${other.id}`} className="flex min-w-0 items-center gap-3 hover:underline">
          <Avatar name={other.name} photo={other.photo} className="size-10 text-sm" />
          <span className="min-w-0"><b className="block truncate">{other.name}</b><span className="block truncate text-xs text-muted">{other.program}</span></span>
        </Link>
      </div>

      <div className="min-h-[50vh] space-y-1.5 py-3" aria-live="polite">
        {msgs.length === 0 && failed.length === 0 && (
          <div className="py-10 text-center"><img src={kit('empty-messages')} alt="" className="mx-auto size-32 mix-blend-multiply" /><p className="mt-2 text-muted">{fill(t.messages.startHint, { name: other.name.split(' ')[0] })}</p></div>
        )}
        {msgs.map((m, i) => {
          const mine = m.sender === me;
          const prev = msgs[i - 1];
          const gap = !prev || prev.sender !== m.sender || new Date(m.at).getTime() - new Date(prev.at).getTime() > 10 * 60e3;
          return (
            <div key={m.id} className={cx('flex', mine ? 'justify-end' : 'justify-start', gap && 'pt-2')}>
              <div className={cx('max-w-[82%] rounded-3xl px-4 py-2.5 text-[15px] leading-snug shadow-sm', mine ? 'rounded-br-lg bg-teal text-white' : 'rounded-bl-lg bg-white text-ink ring-1 ring-line', m.pending && 'opacity-60')}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={cx('mt-0.5 text-right text-[11px]', mine ? 'text-white/70' : 'text-muted')}>{when(m.at, lang, t.messages)}</p>
              </div>
            </div>
          );
        })}
        {failed.map((m) => (
          <div key={m.id} className="flex justify-end">
            <button onClick={() => { setFailed((f) => f.filter((x) => x.id !== m.id)); send(m.body); }} className="max-w-[82%] rounded-3xl rounded-br-lg bg-red-50 px-4 py-2.5 text-left text-[15px] text-red-900 ring-1 ring-red-200">
              <p className="whitespace-pre-wrap break-words">{m.body}</p><p className="mt-0.5 text-[11px] font-semibold">{t.messages.failed}</p>
            </button>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      <form onSubmit={submit} className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex items-end gap-2 border-t border-line bg-sand/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:bottom-0">
        <label className="sr-only" htmlFor="msg">{t.messages.placeholder}</label>
        <textarea id="msg" rows={1} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.messages.placeholder}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(e); } }}
          className="max-h-36 min-h-12 flex-1 resize-none rounded-3xl border-0 bg-white px-4 py-3 text-[15px] ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-teal" />
        <Button type="submit" className="h-12" disabled={!text.trim()}>{t.messages.send}</Button>
      </form>
    </div>
  );
}

export function NotificationsPage() {
  const { t, lang } = useT();
  const ok = useSignedIn();
  const events = useStore((s) => s.events);
  const clubs = useStore((s) => s.clubs);
  const [list, setList] = useState<Notice[] | null>(null);
  useEffect(() => {
    if (!ok) return;
    const load = () => fetchNotifications().then((r) => { setList(r); markAllNotificationsRead(); }).catch(() => setList([]));
    load();
    return onInbox((k) => { if (k === 'notification') load(); });
  }, [ok]);
  if (!ok || !list) return <Loading label={t.common.loading} />;
  const evName = (id?: string) => events.find((e) => e.id === id)?.title ?? t.notif.removedItem;
  const clubName = (id?: string) => clubs.find((c) => c.id === id)?.name ?? t.notif.removedItem;
  const href = (n: Notice) => n.type === 'registration' || n.type === 'club_event' ? `/events/${n.eventId}` : n.type === 'club_join' ? `/clubs/${n.clubId}` : `/people/${n.actor?.id}`;
  return (
    <>
      <PageHeader title={t.notif.title} />
      {list.length === 0 ? (
        <Card className="px-6"><EmptyState img={kit('onb-notify', lang)} title={t.notif.empty} /></Card>
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {list.map((n) => (
            <Link key={n.id} to={href(n)} className={cx('flex items-center gap-3 p-4 transition hover:bg-white', !n.read && 'bg-teal-l/50')}>
              <Avatar name={n.actor?.name ?? 'W'} photo={n.actor?.photo} className="size-11 text-sm" />
              <p className="min-w-0 flex-1 text-[15px]">
                {fill(t.notif[n.type], { name: n.actor?.name || t.notif.someone, event: n.eventTitle ?? evName(n.eventId), club: n.clubName ?? clubName(n.clubId) })}
                <span className="block text-xs text-muted">{when(n.at, lang, t.messages)}</span>
              </p>
              {!n.read && <span className="size-2.5 shrink-0 rounded-full bg-teal" aria-hidden />}
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}

export function messageRoutes(path: string) {
  let m;
  const p = path.split('?')[0];
  if (p === '/messages') return <MessagesPage />;
  if (p === '/notifications') return <NotificationsPage />;
  if ((m = match('/messages/:id', path))) return <ChatPage id={m.id} />;
  return null;
}
