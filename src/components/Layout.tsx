import type { ReactNode } from 'react';
import { Link, usePath } from '../lib/router';
import { ICON, kit, LOGO, LOGO_ON_DARK } from '../lib/assets';
import { useT, type Lang } from '../lib/i18n';
import { useStore } from '../lib/store';
import { Avatar, cx, Icon, Toasts, useOnline } from './ui';
import { PinguMark } from './PinguMark';

function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang, t } = useT();
  return (
    <div role="group" aria-label="Language" className={cx('inline-flex rounded-full bg-sand-d/70 p-0.5 text-xs font-bold', className)}>
      {(['en', 'fr'] as Lang[]).map((l) => (
        <button key={l} lang={l} aria-pressed={l === lang} onClick={() => setLang(l)} title={l === lang ? t.langName : undefined}
          className={cx('h-8 rounded-full px-3 transition', l === lang ? 'bg-ink text-paper shadow' : 'text-ink/70 hover:text-ink')}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

const section = (path: string) => '/' + (path.split('?')[0].split('/')[1] ?? '');

function Badge({ n }: { n: number }) {
  return <span className="absolute -right-1.5 -top-1 grid min-w-5 place-items-center rounded-full bg-saffron px-1 text-[11px] font-bold leading-5 text-ink ring-2 ring-paper">{n > 99 ? '99+' : n}</span>;
}

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useT();
  const path = usePath();
  const profile = useStore((s) => s.profile);
  const auth = useStore((s) => s.auth);
  const unreadM = useStore((s) => s.unreadMessages);
  const unreadN = useStore((s) => s.unreadNotifications);
  const online = useOnline();
  const cur = section(path);
  const NAV = [
    { to: '/', label: t.nav.home, icon: ICON.home, match: ['/'] },
    { to: '/events', label: t.nav.events, icon: ICON.calendar, match: ['/events', '/e'] },
    { to: '/clubs', label: t.nav.clubs, icon: ICON.star, match: ['/clubs', '/c'] },
    { to: '/messages', label: t.nav.messages, icon: ICON.chat, match: ['/messages', '/people', '/u'], badge: unreadM },
    { to: '/studio', label: t.nav.studio, icon: ICON.bolt, match: ['/studio'] },
  ];
  const onPingu = cur === '/pingu';
  const TABS = [NAV[0], NAV[1], NAV[2], NAV[3], { to: auth === 'in' ? '/profile' : '/signin', label: auth === 'in' ? t.nav.profile : t.nav.signIn, icon: ICON.user, match: ['/profile', '/signin', '/signup'] }];
  const active = (m: string[]) => m.includes(cur);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line bg-sand/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="mr-2 shrink-0" aria-label="Wasla"><img src={LOGO} alt="Wasla" className="h-8 w-auto sm:h-9" /></Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} aria-current={active(n.match) ? 'page' : undefined}
                className={cx('relative rounded-full px-2.5 py-2 text-sm font-semibold transition lg:px-3.5', active(n.match) ? 'bg-ink text-paper' : 'text-ink/75 hover:bg-sand-d/60 hover:text-ink')}>
                {n.label}{n.badge ? <Badge n={n.badge} /> : null}
              </Link>
            ))}
            <Link to="/pingu" aria-current={onPingu ? 'page' : undefined}
              title={t.nav.pingu} aria-label={t.nav.pingu}
              className={cx('flex items-center gap-1.5 rounded-full p-1.5 text-sm font-semibold transition lg:pl-2 lg:pr-3.5', onPingu ? 'bg-ink text-paper' : 'text-ink/75 ring-1 ring-inset ring-saffron/60 hover:bg-saffron-l hover:text-ink')}>
              <PinguMark className="size-6" /><span className="hidden lg:inline">{t.nav.pingu}</span>
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Link to="/search" aria-label={t.nav.search} className={cx('rounded-full p-1.5 transition hover:bg-sand-d/60', cur === '/search' && 'bg-sand-d/70')}><Icon n={ICON.search} className="size-7" /></Link>
            <Link to="/studio" aria-label={t.nav.studio} className={cx('rounded-full p-1.5 transition hover:bg-sand-d/60 md:hidden', cur === '/studio' && 'bg-sand-d/70')}><Icon n={ICON.bolt} className="size-7" /></Link>
            <Link to="/pingu" aria-label={t.nav.pingu} title={t.nav.pingu} className={cx('rounded-full p-1 transition hover:bg-sand-d/60 md:hidden', onPingu && 'bg-sand-d/70')}><PinguMark className="size-8" /></Link>
            {auth === 'in' && <Link to="/notifications" aria-label={t.nav.notifications + (unreadN ? ` (${unreadN})` : '')} className={cx('relative rounded-full p-1.5 transition hover:bg-sand-d/60', cur === '/notifications' && 'bg-sand-d/70')}><Icon n={ICON.bell} className="size-7" />{unreadN ? <Badge n={unreadN} /> : null}</Link>}
            <Link to="/help" aria-label={t.nav.help} className="hidden rounded-full px-3 py-2 text-sm font-semibold text-ink/75 hover:bg-sand-d/60 hover:text-ink lg:inline-block">{t.nav.help}</Link>
            <LangSwitch className="ml-1" />
            {auth === 'in' ? (
              <Link to="/profile" aria-label={t.nav.profile} className="ml-1 hidden rounded-full ring-2 ring-transparent transition hover:ring-teal md:block">
                {profile ? <Avatar name={profile.name || '?'} photo={profile.photo} className="size-9 text-xs" /> : <Icon n={ICON.user} className="size-9" />}
              </Link>
            ) : auth === 'out' && (
              <Link to="/signin" className="ml-1 hidden rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-d md:inline-block">{t.nav.signIn}</Link>
            )}
          </div>
        </div>
        {!online && (
          <div className="border-t border-line bg-ink text-paper">
            <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm sm:px-6">
              <img src={kit('offline')} alt="" className="size-9 rounded-lg bg-white" />
              <p><b>{t.offline.title}.</b> <span className="text-paper/80">{t.offline.text}</span></p>
            </div>
          </div>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-10 md:pb-16">
        <div key={path.split('?')[0]} className="animate-rise">{children}</div>
      </main>

      <footer className="hidden border-t border-line bg-ink text-paper md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-8 text-sm">
          <img src={LOGO_ON_DARK} alt="Wasla" className="h-8 w-auto" />
          <p className="text-paper/80">{t.footer.tagline}</p>
          <nav className="ml-auto flex gap-5 text-paper/80">
            <Link to="/pingu" className="hover:text-paper">{t.nav.pingu}</Link>
            <Link to="/demo" className="hover:text-paper">{t.demo.nav}</Link>
            <Link to="/help" className="hover:text-paper">{t.nav.help}</Link>
            <Link to="/search" className="hover:text-paper">{t.nav.search}</Link>
          </nav>
          <p className="w-full text-xs text-paper/55">{t.footer.credit}</p>
        </div>
      </footer>

      <nav aria-label="Tabs" data-tabs className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {TABS.map((n) => {
            const on = active(n.match);
            return (
              <Link key={n.to} to={n.to} aria-current={on ? 'page' : undefined} className="relative flex flex-col items-center gap-1 py-2">
                <span className="relative"><Icon n={n.icon} className={cx('size-7 transition', on ? '' : 'opacity-45 grayscale')} />{'badge' in n && n.badge ? <Badge n={n.badge} /> : null}</span>
                <span className={cx('text-[11px] font-semibold', on ? 'text-teal-d' : 'text-muted')}>{n.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <Toasts />
    </div>
  );
}
