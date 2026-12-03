import sora600 from '@fontsource/sora/files/sora-latin-600-normal.woff2?url';
import sora700 from '@fontsource/sora/files/sora-latin-700-normal.woff2?url';
import sora800 from '@fontsource/sora/files/sora-latin-800-normal.woff2?url';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import inter500 from '@fontsource/inter/files/inter-latin-500-normal.woff2?url';
import inter600 from '@fontsource/inter/files/inter-latin-600-normal.woff2?url';
import inter700 from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';

const FONTS: [string, number, string][] = [
  ['Sora', 600, sora600], ['Sora', 700, sora700], ['Sora', 800, sora800],
  ['Inter', 400, inter400], ['Inter', 500, inter500], ['Inter', 600, inter600], ['Inter', 700, inter700],
];

const cache = new Map<string, Promise<string>>();
function dataUrl(url: string) {
  if (!cache.has(url)) {
    cache.set(url, (async () => {
      const r = await fetch(url);
      if (!r.ok) throw new Error('Missing asset ' + url);
      const blob = await r.blob();
      return await new Promise<string>((ok, no) => {
        const fr = new FileReader();
        fr.onload = () => ok(String(fr.result));
        fr.onerror = () => no(fr.error);
        fr.readAsDataURL(blob);
      });
    })().catch((e) => { cache.delete(url); throw e; }));
  }
  return cache.get(url)!;
}

/** Makes the SVG self-contained: images and fonts are embedded, so it renders the same anywhere. */
export async function standalone(svg: string) {
  const hrefs = [...new Set([...svg.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !h.startsWith('data:')))];
  let out = svg;
  const urls = await Promise.all(hrefs.map((h) => dataUrl(h.replace(/&amp;/g, '&'))));
  hrefs.forEach((h, i) => { out = out.split(`href="${h}"`).join(`href="${urls[i]}"`); });
  const fonts = await Promise.all(FONTS.map(async ([f, w, u]) => `@font-face{font-family:'${f}';font-weight:${w};src:url(${await dataUrl(u)}) format('woff2')}`));
  return out.replace(/^(<svg[^>]*>)/, `$1<style>${fonts.join('')}</style>`);
}

export async function svgBlob(svg: string) {
  return new Blob([await standalone(svg)], { type: 'image/svg+xml;charset=utf-8' });
}

export async function pngBlob(svg: string, w: number, h: number) {
  const url = URL.createObjectURL(await svgBlob(svg));
  try {
    const image = new Image();
    image.decoding = 'async';
    await new Promise<void>((ok, no) => { image.onload = () => ok(); image.onerror = () => no(new Error('Could not draw the card')); image.src = url; });
    await new Promise((r) => setTimeout(r, 60)); // let embedded fonts settle
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(image, 0, 0, w, h);
    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('PNG export failed'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Shrinks a picked photo so it can be stored on the device and embedded in cards. */
export async function photoFromFile(file: File, max = 720): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    await new Promise<void>((ok, no) => { im.onload = () => ok(); im.onerror = () => no(new Error('Unreadable image')); im.src = url; });
    const k = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
