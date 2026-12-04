import { useEffect, useState } from 'react';
import { kit } from './lib/assets';
import { useT } from './lib/i18n';
import { navigate, usePath } from './lib/router';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Welcome } from './pages/Welcome';
import { eventRoutes } from './pages/Events';
import { clubRoutes } from './pages/Clubs';
import { peopleRoutes } from './pages/People';
import { authRoutes } from './pages/Auth';
import { messageRoutes } from './pages/Messages';
import { ticketRoutes } from './pages/Tickets';
import { startSync, useStore } from './lib/store';
import { SearchPage } from './pages/Search';
import { StudioPage } from './pages/Studio';
import { HelpPage, NotFound } from './pages/Help';
import { DemoCheckPage, DemoPage } from './pages/Demo';
import { PinguPage } from './pages/Pingu';

function route(path: string) {
  const p = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (p === '/') return <Home />;
  if (p === '/welcome') return <Welcome />;
  if (p === '/search') return <SearchPage />;
  if (p === '/studio') return <StudioPage />;
  if (p === '/help') return <HelpPage />;
  if (p === '/demo') return <DemoPage />;
  if (p === '/pingu') return <PinguPage />;
  if (p === '/demo/check') return <DemoCheckPage />;
  return authRoutes(p) ?? eventRoutes(path) ?? clubRoutes(path) ?? messageRoutes(path) ?? ticketRoutes(path) ?? peopleRoutes(path) ?? <NotFound />;
}

/** Brandak launch screen, shown briefly when Wasla is opened from the home screen. */
function Splash() {
  const [show, setShow] = useState(() => window.matchMedia('(display-mode: standalone)').matches && !sessionStorage.getItem('wasla.splash'));
  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem('wasla.splash', '1');
    const id = setTimeout(() => setShow(false), 900);
    return () => clearTimeout(id);
  }, [show]);
  return show ? <div className="fixed inset-0 z-[80] bg-teal bg-cover bg-center" style={{ backgroundImage: `url(${kit('splash')})` }} aria-hidden /> : null;
}

export default function App() {
  const path = usePath();
  const { lang } = useT();
  const auth = useStore((s) => s.auth);
  const onboarded = useStore((s) => s.onboarded);
  useEffect(() => { startSync(); }, []);
  // first visit, signed out, arriving on the home page: show the onboarding once.
  // Shared links (/e/, /t/, /demo, …) always open directly.
  useEffect(() => {
    if (auth === 'out' && !onboarded && path.split('?')[0].replace(/\/+$/, '') === '') navigate('/welcome', { replace: true });
  }, [auth, onboarded, path]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = 'ltr'; }, [lang]);
  return <><Splash /><Layout>{route(path)}</Layout></>;
}
