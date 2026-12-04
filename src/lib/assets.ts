const B = import.meta.env.BASE_URL;

/** Pack designs with French words drawn in them (#1, #4, #5, #20, #21, #57): each has an English version, `<name>-en` (localise.py). */
const LOCALISED = new Set(['onb-welcome', 'onb-share', 'onb-notify', 'help', 'tip', 'badge']);
/** A Brandak design exported for the Wasla brand (public/kit). Pass the language for the illustrations that carry words. */
export const kit = (name: string, lang?: 'en' | 'fr') => `${B}kit/${name}${lang === 'en' && LOCALISED.has(name) ? '-en' : ''}.webp`;
/** One tile of the Brandak recolourable icon sheet. */
export const ico = (i: number) => `${B}kit/ico-${i}.webp`;

export const LOGO = `${B}brand/logo-light-en.png`; // dark wordmark, for light backgrounds
export const LOGO_ON_DARK = `${B}brand/logo-dark-en.png`; // light wordmark, for dark backgrounds
export const MARK = `${B}brand/logo-mark.png`;

export const ICON = {
  home: 1, search: 2, bell: 3, user: 4, chat: 5, heart: 6, star: 7, gear: 8,
  calendar: 9, pin: 10, card: 12, camera: 13, lock: 14, bolt: 15, rocket: 16,
} as const;

/** Event / club categories, each illustrated by a Brandak illustration. */
export const CATEGORIES = ['workshop', 'meeting', 'visit', 'competition', 'social', 'announcement'] as const;
export type Category = (typeof CATEGORIES)[number];
export const ART: Record<Category, string> = {
  workshop: 'art-ideas',
  meeting: 'art-planning',
  visit: 'art-places',
  competition: 'trophy',
  social: 'onb-share',
  announcement: 'onb-notify',
};
export const artUrl = (c: Category, lang: 'en' | 'fr') => kit(ART[c], lang);
export const isCategory = (v: unknown): v is Category => typeof v === 'string' && (CATEGORIES as readonly string[]).includes(v);
