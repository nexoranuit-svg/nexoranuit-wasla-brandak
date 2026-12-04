import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';

const EVT = 'wasla:navigate';

/**
 * Opened as a file (the portable build, index.html double-clicked): the address is
 * file:///…/index.html, so routes live in the hash instead (index.html#/pingu).
 * Served over http(s) nothing changes: routes are real paths (/pingu).
 */
export const HASH_ROUTES = window.location.protocol === 'file:';

/** Current route, path + query, e.g. "/studio?t=poster". */
export function currentPath() {
  if (!HASH_ROUTES) return window.location.pathname + window.location.search;
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/';
}
/** The href to put in a link to a route. */
export const routeHref = (to: string) => (HASH_ROUTES ? `#${to}` : to);

const subscribe = (l: () => void) => {
  window.addEventListener('popstate', l);
  window.addEventListener('hashchange', l);
  window.addEventListener(EVT, l);
  return () => { window.removeEventListener('popstate', l); window.removeEventListener('hashchange', l); window.removeEventListener(EVT, l); };
};

export function usePath() {
  return useSyncExternalStore(subscribe, currentPath);
}

/** Changes the address without a navigation (no re-render, no scroll). */
export function replacePath(to: string) {
  history.replaceState(null, '', routeHref(to));
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (to === currentPath()) return;
  if (opts.replace) history.replaceState(null, '', routeHref(to)); else history.pushState(null, '', routeHref(to));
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
  return new URLSearchParams(currentPath().split('?')[1] ?? '').get(name);
}

export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  return (
    <a
      href={routeHref(to)}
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
