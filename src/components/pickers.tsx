import { useRef, useState } from 'react';
import { ART, CATEGORIES, kit, type Category } from '../lib/assets';
import { useT } from '../lib/i18n';
import { photoFromFile } from '../cards/render';
import { Button, cx, toast } from './ui';

export function CategoryPicker({ value, onChange, label }: { value: Category; onChange: (c: Category) => void; label: string }) {
  const { t, lang } = useT();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-ink">{label}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {CATEGORIES.map((c) => (
          <button type="button" key={c} onClick={() => onChange(c)} aria-pressed={value === c}
            className={cx('flex flex-col items-center gap-1 rounded-2xl bg-white p-2 text-center text-xs font-semibold ring-1 ring-inset transition', value === c ? 'text-teal-d ring-2 ring-teal' : 'text-ink/80 ring-line hover:ring-ink/25')}>
            <img src={kit(ART[c], lang)} alt="" className="aspect-square w-full max-w-16 mix-blend-multiply" />
            {t.cat[c]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PhotoPicker({ value, onChange, label, removeLabel }: { value?: string; onChange: (v?: string) => void; label: string; removeLabel: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={ref} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setBusy(true);
          try { onChange(await photoFromFile(f)); } catch { toast(t.common.error); } finally { setBusy(false); }
        }} />
      <Button size="sm" variant="secondary" onClick={() => ref.current?.click()} disabled={busy}>{busy ? t.common.working : label}</Button>
      {value && <Button size="sm" variant="ghost" onClick={() => onChange(undefined)}>{removeLabel}</Button>}
    </div>
  );
}
