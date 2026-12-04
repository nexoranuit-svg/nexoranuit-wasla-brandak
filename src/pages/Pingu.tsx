import { useEffect, useRef, useState } from 'react';
import { LOGO_ON_DARK } from '../lib/assets';
import { useT } from '../lib/i18n';
import { loadPingu, type PinguApi } from '../lib/pingu';
import { navigate } from '../lib/router';
import { setLang } from '../lib/store';
import { Button, ButtonLink, Card, cx } from '../components/ui';
import { PinguMark } from '../components/PinguMark';

/**
 * Pingu Adventure inside Wasla. The game itself lives in public/games/pingu-html-adventure;
 * pingu-embed.js mounts its HTML elements in the stage below (shadow DOM, no iframe).
 */
export function PinguPage() {
  const { t, lang } = useT();
  const stage = useRef<HTMLDivElement>(null);
  const game = useRef<PinguApi | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [full, setFull] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const small = useSmallScreen();

  // Mount the game when the page opens; keep it (hidden) when leaving, so a game in progress survives.
  useEffect(() => {
    let alive = true;
    setStatus('loading');
    loadPingu()
      .then((api) => api.mount(stage.current!, {
        lang,
        onExit: () => navigate('/'),
        // the player changed language in the game: Wasla follows for English and French
        onLang: (l) => { if (l === 'en' || l === 'fr') setLang(l); },
      }))
      .then((api) => { if (alive) { game.current = api; setStatus('ready'); } })
      .catch(() => { if (alive) setStatus('error'); });
    return () => { alive = false; window.PinguEmbed?.hide(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // Wasla's language → the game's language
  useEffect(() => { game.current?.setLang(lang); }, [lang]);

  // Full screen: lock the page scroll, Escape-free exit via the bar's buttons
  useEffect(() => {
    if (!full) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    html.dataset.pinguFull = '';
    return () => {
      html.style.overflow = prev;
      if (!html.getAttribute('style')) html.removeAttribute('style');
      delete html.dataset.pinguFull;
    };
  }, [full]);

  const coverOnPhone = small && !full && status === 'ready';

  return (
    <div className="space-y-10 sm:space-y-14">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-teal">{t.pingu.eyebrow}</p>
          <h1 className="flex items-center gap-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            <PinguMark className="size-10 shrink-0 sm:size-12" />{t.pingu.title}
          </h1>
          <p className="mt-3 text-muted sm:text-lg">{t.pingu.lead}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/" variant="secondary">← {t.pingu.backToSite}</ButtonLink>
          {!small && <Button variant="dark" onClick={() => setFull(true)} disabled={status !== 'ready'}>{t.pingu.fullscreen}</Button>}
        </div>
      </section>

      {/* The game. Same element in both modes: only its frame changes, so a game in progress is kept. */}
      <section
        aria-label={t.pingu.title}
        className={cx(full
          ? 'fixed inset-x-0 top-0 z-[60] flex h-dvh flex-col bg-ink'
          : 'relative overflow-hidden rounded-3xl bg-ink shadow-[0_24px_60px_-28px_rgb(16_35_58/.55)] ring-1 ring-line')}>
        {full && (
          <div className="flex h-12 shrink-0 items-center gap-2 px-3 pt-[env(safe-area-inset-top)] text-paper sm:px-4">
            <img src={LOGO_ON_DARK} alt="Wasla" className="h-6 w-auto" />
            <span className="hidden text-sm font-semibold text-paper/70 sm:inline">· {t.pingu.title}</span>
            <div className="ml-auto flex gap-1.5">
              <button type="button" onClick={() => navigate('/')} className="h-8 rounded-full px-3 text-sm font-semibold text-paper/85 ring-1 ring-paper/25 transition hover:bg-paper/10">← {t.pingu.backToSite}</button>
              <button type="button" onClick={() => setFull(false)} aria-label={t.pingu.exitFullscreen} title={t.pingu.exitFullscreen} className="grid size-8 place-items-center rounded-full bg-saffron font-bold text-ink transition hover:brightness-95">✕</button>
            </div>
          </div>
        )}
        <div
          ref={stage}
          data-testid="pingu-stage"
          className={cx('relative w-full', full ? 'min-h-0 flex-1' : 'h-[min(74vh,720px)] min-h-[380px] sm:min-h-[460px]')} />

        {status === 'loading' && <Overlay><PinguMark className="size-16 animate-pulse" /><p className="mt-3 font-semibold text-paper/85">{t.pingu.loading}</p></Overlay>}
        {status === 'error' && (
          <Overlay>
            <p className="max-w-sm text-center text-paper/90">{t.pingu.error}</p>
            <Button variant="accent" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>{t.common.retry}</Button>
          </Overlay>
        )}
        {coverOnPhone && (
          <button type="button" onClick={() => setFull(true)} className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-ink/55 text-paper backdrop-blur-[2px]">
            <span className="grid size-20 place-items-center rounded-full bg-saffron text-3xl text-ink shadow-xl">▶</span>
            <span className="font-display text-xl font-bold">{t.pingu.tapToPlay}</span>
            <span className="max-w-[16rem] text-center text-sm text-paper/80">{t.pingu.mobileHint}</span>
          </button>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5 sm:p-7">
          <h2 className="font-display text-2xl font-bold">{t.pingu.howTitle}</h2>
          <p className="mt-1 text-muted">{t.pingu.howLead}</p>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {t.pingu.elements.map(([tag, role]) => (
              <li key={tag} className="flex items-start gap-3 rounded-2xl bg-sand/70 p-3">
                <code className="shrink-0 rounded-lg bg-ink px-2 py-1 font-mono text-xs font-semibold text-saffron">{tag}</code>
                <span className="text-sm text-ink/85">{role}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5 sm:p-7">
          <h2 className="font-display text-2xl font-bold">{t.pingu.factsTitle}</h2>
          <ul className="mt-4 space-y-3">
            {t.pingu.facts.map((f) => <li key={f} className="flex gap-3 text-ink/85"><span className="mt-2 size-2 shrink-0 rounded-full bg-teal" />{f}</li>)}
          </ul>
          <p className="mt-6 border-t border-line pt-4 text-xs text-muted">{t.pingu.credit}</p>
        </Card>
      </section>
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-ink p-6">{children}</div>;
}

function useSmallScreen() {
  const q = '(max-width: 767px), (pointer: coarse) and (max-height: 520px)';
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}
