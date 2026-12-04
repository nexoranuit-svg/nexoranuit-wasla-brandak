// Link-preview image (1200×630) for shared events, clubs and profiles, in the Wasla × Brandak style.
import { ImageResponse } from '@vercel/og';
import { homePreview, loadPreview, ogArt } from './_payload.js';

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({ type, props: { style, children, ...extra } });

const fonts = new Map<string, Promise<ArrayBuffer>>();
const font = (origin: string, f: string) => {
  if (!fonts.has(f)) fonts.set(f, fetch(`${origin}/fonts/${f}`).then((r) => { if (!r.ok) throw new Error('font ' + f); return r.arrayBuffer(); }));
  return fonts.get(f)!;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = `${url.protocol}//${url.host}`;
  // `l` pins the language the share page was rendered in; crawlers fetch images with their own headers.
  const l = url.searchParams.get('l');
  const k = url.searchParams.get('k');
  const lang = l === 'en' || l === 'fr' ? l : (request.headers.get('accept-language') ?? '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  // the site's own preview, also used when a shared item no longer exists
  const v = (k === 'home' ? null : await loadPreview(k, url.searchParams.get('p'), l === 'en' || l === 'fr' ? l : request.headers.get('accept-language'))) ?? homePreview(lang);
  const [sora, inter5, inter7] = await Promise.all([font(origin, 'sora-800.woff'), font(origin, 'inter-500.woff'), font(origin, 'inter-700.woff')]);
  // same limits as the in-app link preview card: title in at most three lines, one line underneath
  const clip = (t: string, n: number) => (t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
  const title = clip(v.title, 72);
  const size = title.length > 60 ? 48 : title.length > 34 ? 58 : 72;

  const tree = h('div', { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F6EFE3', fontFamily: 'Inter' }, [
    h('div', { display: 'flex', flex: 1, padding: '56px 64px 40px 70px' }, [
      h('div', { display: 'flex', flexDirection: 'column', flex: 1, paddingRight: 40 }, [
        h('img', { width: 200, height: 63 }, undefined, { src: `${origin}/og/logo.png` }),
        h('div', { display: 'flex', marginTop: 34 }, [
          h('div', { display: 'flex', background: '#10233A', color: '#FFFDF9', fontSize: 20, fontWeight: 700, padding: '8px 20px', borderRadius: 999, letterSpacing: 1 }, v.label.toUpperCase()),
        ]),
        h('div', { display: 'flex', marginTop: 26, fontFamily: 'Sora', fontSize: size, lineHeight: 1.08, color: '#10233A', letterSpacing: -1 }, title),
        h('div', { display: 'flex', marginTop: 'auto', fontSize: 28, color: '#55636F', fontWeight: 500 }, clip(v.line, 42)),
      ]),
      h('div', { display: 'flex', width: 400, height: 470, background: '#FFFFFF', borderRadius: 48, alignItems: 'center', justifyContent: 'center' }, [
        h('img', { width: 360, height: 360 }, undefined, { src: `${origin}/og/${ogArt(v)}.png` }),
      ]),
    ]),
    h('div', { display: 'flex', height: 48, background: '#0E7C7B', alignItems: 'center', paddingLeft: 70, color: '#FFFDF9', fontSize: 20, fontWeight: 700 },
      v.lang === 'fr' ? 'Wasla · Votre campus, connecté · FST Nouakchott' : 'Wasla · Your campus, connected · FST Nouakchott'),
  ]);

  return new ImageResponse(tree as never, {
    width: 1200, height: 630,
    fonts: [{ name: 'Sora', data: sora, weight: 800, style: 'normal' }, { name: 'Inter', data: inter5, weight: 500, style: 'normal' }, { name: 'Inter', data: inter7, weight: 700, style: 'normal' }],
    headers: { 'cache-control': url.searchParams.get('v') ? 'public, max-age=86400, s-maxage=604800, immutable' : 'public, max-age=300, s-maxage=300' },
  });
}
