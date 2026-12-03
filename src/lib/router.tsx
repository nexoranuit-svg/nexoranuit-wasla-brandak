import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';

const EVT = 'wasla:navigate';
const subscribe = (l: () => void) => {
  window.addEventListener('popstate', l);
  window.addEventListener(EVT, l);
  return () => { window.removeEventListener('popstate', l); window.removeEventListener(EVT, l); };
};

export function usePath() {
  return useSyncExternalStore(subscribe, () => window.location.pathname + window.location.search);
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (to === window.location.pathname + window.location.search) return;
  if (opts.replace) history.replaceState(null, '', to); else history.pushState(null, '', to);
  window.dispatchEvent(new Event(EVT));
  window.scrollTo({ top: 0 });
}

export function goBack(fallback: string) {
  if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back();
  else if (history.state !== null || history.length > 1) history.back();
  else navigate(fallback);
}

/** Matches "/events/:id" against a path; returns params or null. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean);
  const s = path.split('?')[0].split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) out[p[i].slice(1)] = decodeURIComponent(s[i]);
    else if (p[i] !== s[i]) return null;
  }
  return out;
}

export function query(name: string) {
  return new URLSearchParams(window.location.search).get(name);
}

export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  return (
    <a
      href={to}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    />
  );
}
