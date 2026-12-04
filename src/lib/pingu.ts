/**
 * Pingu Adventure: the Nuit de l'Info / KPS game, kept in its own folder
 * (public/games/pingu-html-adventure) and mounted inside Wasla pages by its
 * own script, pingu-embed.js. The game's HTML elements are added to Wasla's
 * DOM in a shadow root (no iframe), so the two never share CSS.
 */
import type { Lang } from './i18n';

export const PINGU_BASE = `${import.meta.env.BASE_URL}games/pingu-html-adventure/`;

export type PinguLang = Lang | 'ar';
export interface PinguApi {
  mount(target: HTMLElement, opts?: { lang?: PinguLang; onExit?: () => void; onLang?: (lang: PinguLang) => void }): Promise<PinguApi>;
  show(target?: HTMLElement): void;
  hide(): void;
  setLang(lang: PinguLang): void;
  readonly lang: PinguLang | null;
  readonly mounted: boolean;
}

declare global {
  interface Window { PinguEmbed?: PinguApi }
}

let loading: Promise<PinguApi> | null = null;

/** Loads pingu-embed.js once (API only: Wasla decides where the game is shown). */
export function loadPingu(): Promise<PinguApi> {
  if (window.PinguEmbed) return Promise.resolve(window.PinguEmbed);
  loading ??= new Promise<PinguApi>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `${PINGU_BASE}pingu-embed.js`;
    s.dataset.manual = '';
    s.onload = () => (window.PinguEmbed ? resolve(window.PinguEmbed) : reject(new Error('pingu-embed.js did not start')));
    s.onerror = () => { loading = null; s.remove(); reject(new Error('pingu-embed.js could not be loaded')); };
    document.head.appendChild(s);
  });
  return loading;
}
