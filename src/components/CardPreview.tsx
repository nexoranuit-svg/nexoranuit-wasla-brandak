import { useId, useMemo, useState } from 'react';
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

/** A set of ready-made cards for one item: tabs, a live preview and the export actions. */
export function CardGallery({ ids, data, name, studioBase }: { ids: TemplateId[]; data: CardData; name: string; studioBase: string }) {
  const { t } = useT();
  const [cur, setCur] = useState<TemplateId>(ids[0]);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
      <div className="order-2 space-y-3 lg:order-1">
        <div role="tablist" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {ids.map((id) => (
            <button
              key={id} role="tab" aria-selected={cur === id} onClick={() => setCur(id)}
              className={cx('flex items-center gap-3 rounded-2xl p-3 text-left ring-1 ring-inset transition', cur === id ? 'bg-teal-l ring-teal' : 'bg-white ring-line hover:ring-ink/25')}
            >
              <span className="w-12 shrink-0"><CardPreview id={id} data={data} className="rounded-md shadow-none" /></span>
              <span><b className="block text-sm text-ink">{t.studio.t[id][0]}</b><span className="text-xs text-muted">{t.studio.t[id][1]}</span></span>
            </button>
          ))}
        </div>
        <CardActions id={cur} data={data} name={name} studioHref={`${studioBase}&t=${cur}`} compact />
      </div>
      <div className="order-1 mx-auto w-full max-w-md lg:order-2"><CardPreview id={cur} data={data} /></div>
    </div>
  );
}
