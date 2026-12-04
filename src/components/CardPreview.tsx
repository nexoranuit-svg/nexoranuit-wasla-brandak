import { useId, useMemo, useState, type CSSProperties } from 'react';
import { renderCard, SIZES, type CardData, type TemplateId } from '../cards/templates';
import { pngBlob, svgBlob } from '../cards/render';
import { downloadBlob, shareFile, slug } from '../lib/share';
import { useT } from '../lib/i18n';
import { Button, ButtonLink, cx, toast } from './ui';

export function CardPreview({ id, data, className }: { id: TemplateId; data: CardData; className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const svg = useMemo(() => renderCard(id, data, u), [id, data, u]);
  const [w, h] = SIZES[id];
  return (
    <div
      role="img"
      aria-label={data.title || data.name}
      className={cx('overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-20px_rgb(16_35_58/.45)] ring-1 ring-line [&>svg]:block [&>svg]:h-auto [&>svg]:w-full', className)}
      style={{ aspectRatio: `${w} / ${h}` }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function useCardExport(id: TemplateId, data: CardData, name: string) {
  const { t } = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const file = `wasla-${slug(name || data.title || data.name)}-${id}`;
  async function run(kind: 'png' | 'svg' | 'share') {
    setBusy(kind);
    try {
      const svg = renderCard(id, data, 'x');
      const [w, h] = SIZES[id];
      if (kind === 'svg') { downloadBlob(await svgBlob(svg), file + '.svg'); toast(t.studio.ready); }
      else {
        const png = await pngBlob(svg, w, h);
        if (kind === 'png') { downloadBlob(png, file + '.png'); toast(t.studio.ready); }
        else {
          const r = await shareFile(png, file + '.png', data.title || data.name || 'Wasla');
          if (r === 'downloaded') toast(t.common.shareFallback);
          if (r === 'shared') toast(t.studio.shared);
        }
      }
    } catch { toast(t.common.error); }
    finally { setBusy(null); }
  }
  return { busy, run };
}

export function CardActions({ id, data, name, studioHref, compact }: { id: TemplateId; data: CardData; name: string; studioHref?: string; compact?: boolean }) {
  const { t } = useT();
  const { busy, run } = useCardExport(id, data, name);
  return (
    <div className="flex flex-wrap gap-2">
      <Button size={compact ? 'sm' : 'md'} onClick={() => run('png')} disabled={!!busy}>{busy === 'png' ? t.common.working : t.common.downloadPng}</Button>
      <Button size={compact ? 'sm' : 'md'} variant="secondary" onClick={() => run('share')} disabled={!!busy}>{busy === 'share' ? t.common.working : t.common.share}</Button>
      <Button size={compact ? 'sm' : 'md'} variant="secondary" onClick={() => run('svg')} disabled={!!busy}>{busy === 'svg' ? t.common.working : t.common.exportSvg}</Button>
      {studioHref && <ButtonLink size={compact ? 'sm' : 'md'} variant="ghost" to={studioHref}>{t.common.openStudio} →</ButtonLink>}
    </div>
  );
}

/** A set of ready-made cards for one item: a scrollable picker, a live preview and the export actions right under it. */
export function CardGallery({ ids, data, name, studioBase }: { ids: TemplateId[]; data: CardData; name: string; studioBase?: string }) {
  const { t } = useT();
  const [cur, setCur] = useState<TemplateId>(ids[0]);
  const actions = <CardActions id={cur} data={data} name={name} studioHref={studioBase ? `${studioBase}&t=${cur}` : undefined} compact />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-6">
      <div className="min-w-0 space-y-3">
        <div role="tablist" aria-label={t.studio.template}
          className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 sm:scroll-px-6 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-1 lg:overflow-visible lg:px-0">
          {ids.map((id) => (
            <button
              key={id} role="tab" aria-selected={cur === id} onClick={() => setCur(id)}
              className={cx('flex w-28 shrink-0 snap-start flex-col gap-2 rounded-2xl p-2 text-left ring-1 ring-inset transition lg:w-auto lg:flex-row lg:items-center lg:gap-3 lg:p-3',
                cur === id ? 'bg-teal-l ring-2 ring-teal' : 'bg-white ring-line hover:ring-ink/25')}
            >
              <span className="flex h-20 items-center justify-center lg:h-auto lg:w-12 lg:shrink-0">
                <span className="block w-[var(--tw)] lg:w-full" style={{ '--tw': `${Math.round((80 * SIZES[id][0]) / SIZES[id][1])}px` } as CSSProperties}><CardPreview id={id} data={data} className="rounded-md shadow-none" /></span>
              </span>
              <span className="min-w-0"><b className="block text-xs leading-tight text-ink lg:text-sm">{t.studio.t[id][0]}</b><span className="hidden text-xs text-muted lg:block">{t.studio.t[id][1]}</span></span>
            </button>
          ))}
        </div>
        <div className="hidden lg:block">{actions}</div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <p className="mb-2 text-sm text-muted lg:hidden">{t.studio.t[cur][1]}</p>
        <div className={cx('mx-auto', SIZES[cur][1] > SIZES[cur][0] * 1.5 && 'max-w-[280px]')}><CardPreview id={cur} data={data} /></div>
        <div className="mt-4 lg:hidden">{actions}</div>
      </div>
    </div>
  );
}
