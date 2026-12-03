import { useEffect, useState, useSyncExternalStore, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link } from '../lib/router';
import { ico } from '../lib/assets';
import { getState } from '../lib/store';
import { navigate as go } from '../lib/router';
import { errCode } from '../lib/supabase';
import type { Dict } from '../lib/i18n';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger' | 'dark';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-teal text-white hover:bg-teal-d shadow-sm',
  accent: 'bg-saffron text-ink hover:brightness-95 shadow-sm',
  dark: 'bg-ink text-paper hover:bg-ink/90 shadow-sm',
  secondary: 'bg-paper text-ink ring-1 ring-inset ring-line hover:bg-white hover:ring-ink/25',
  ghost: 'text-teal hover:bg-teal-l',
  danger: 'text-red-700 hover:bg-red-50',
};
const btnBase = 'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-saffron';
const SIZE = { sm: 'h-9 px-4 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-13 px-7 text-base' };

export function Button({ variant = 'primary', size = 'md', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE }) {
  return <button type="button" className={cx(btnBase, VARIANTS[variant], SIZE[size], className)} {...p} />;
}
export function ButtonLink({ to, variant = 'primary', size = 'md', className, children, external }: { to: string; variant?: Variant; size?: keyof typeof SIZE; className?: string; children: ReactNode; external?: boolean }) {
  const cls = cx(btnBase, VARIANTS[variant], SIZE[size], className);
  return external
    ? <a href={to} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>
    : <Link to={to} className={cls}>{children}</Link>;
}

export function Icon({ n, className }: { n: number; className?: string }) {
  return <img src={ico(n)} alt="" aria-hidden className={cx('inline-block shrink-0 rounded-[28%]', className ?? 'size-6')} />;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-3xl bg-paper ring-1 ring-line shadow-[0_1px_2px_rgb(16_35_58/.04),0_12px_32px_-18px_rgb(16_35_58/.18)]', className)}>{children}</div>;
}

export function PageHeader({ title, lead, actions, eyebrow }: { title: string; lead?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-teal">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {lead && <p className="mt-2 text-muted sm:text-lg">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ img, title, text, children, compact }: { img: string; title: string; text?: string; children?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('mx-auto flex max-w-md flex-col items-center text-center', compact ? 'py-6' : 'py-10')}>
      <img src={img} alt="" className={cx('mb-4 mix-blend-multiply', compact ? 'size-36' : 'size-48 sm:size-56')} />
      <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
      {text && <p className="mt-2 text-muted">{text}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

const fieldCls = 'w-full rounded-2xl border-0 bg-white px-4 py-3 text-[15px] text-ink ring-1 ring-inset ring-line placeholder:text-muted/60 transition focus:outline-none focus:ring-2 focus:ring-teal';
export function Field({ label, hint, children, optional }: { label: string; hint?: string; children: ReactNode; optional?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}{optional && <span className="font-normal text-muted"> ({optional})</span>}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(fieldCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className={cx(fieldCls, 'resize-y', p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(fieldCls, 'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%235D6B7A%22%3E%3Cpath%20d%3D%22M5.3%207.3a1%201%200%200%201%201.4%200L10%2010.6l3.3-3.3a1%201%200%201%201%201.4%201.4l-4%204a1%201%200%200%201-1.4%200l-4-4a1%201%200%200%201%200-1.4z%22/%3E%3C/svg%3E")] bg-[length:20px] bg-[right_14px_center] bg-no-repeat pr-11', p.className)} />;

export function Pill({ children, tone = 'teal', className }: { children: ReactNode; tone?: 'teal' | 'saffron' | 'ink' | 'muted'; className?: string }) {
  const t = { teal: 'bg-teal-l text-teal-d', saffron: 'bg-saffron-l text-[#8A5A12]', ink: 'bg-ink text-paper', muted: 'bg-sand-d/70 text-ink/80' }[tone];
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', t, className)}>{children}</span>;
}

/* ---------- toasts ---------- */
let toasts: { id: number; text: string }[] = [];
const tl = new Set<() => void>();
export function toast(text: string) {
  const id = Date.now() + Math.random();
  toasts = [...toasts, { id, text }]; tl.forEach((l) => l());
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); tl.forEach((l) => l()); }, 3200);
}
export function Toasts() {
  const list = useSyncExternalStore((l) => { tl.add(l); return () => tl.delete(l); }, () => toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-8" role="status" aria-live="polite">
      {list.map((t) => <div key={t.id} className="animate-rise rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper shadow-lg">{t.text}</div>)}
    </div>
  );
}

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

export function Avatar({ name, photo, className }: { name: string; photo?: string; className?: string }) {
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'W';
  return photo
    ? <img src={photo} alt="" className={cx('shrink-0 rounded-full object-cover', className ?? 'size-10')} />
    : <span aria-hidden className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-teal font-display font-bold text-paper', className ?? 'size-10 text-sm')}>{ini}</span>;
}

/* ---------- account helpers ---------- */

/** Sends visitors to sign in (and back here afterwards). Returns true when signed in. */
export function requireAuth(next = location.pathname + location.search) {
  if (getState().auth === 'in') return true;
  go('/signin?next=' + encodeURIComponent(next));
  return false;
}
export const errText = (t: Dict, e: unknown) => t.auth.errors[errCode(e)] ?? t.auth.errors.generic;

export function Spinner({ className }: { className?: string }) {
  return <span role="status" aria-label="Loading" className={cx('inline-block size-6 animate-spin rounded-full border-[3px] border-teal/25 border-t-teal', className)} />;
}
export function Loading({ label }: { label: string }) {
  return <div className="flex flex-col items-center gap-3 py-16 text-muted"><Spinner className="size-8" /><span className="text-sm">{label}</span></div>;
}
