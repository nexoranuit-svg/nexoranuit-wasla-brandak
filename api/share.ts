// Serves the app for /e/…, /c/… and /u/… links with meta tags that describe the shared item,
// so messengers and social networks show a proper preview card instead of a bare link.
import { loadPreview } from './_payload.js';

/** Short, stable FNV-1a hash of a string. */
const hash = (str: string) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get('k');
  const p = url.searchParams.get('p');
  const origin = `${url.protocol}//${url.host}`;
  const res = await fetch(`${origin}/index.html`);
  let html = await res.text();
  const v = await loadPreview(kind, p, request.headers.get('accept-language'));
  if (v && p && kind) {
    const title = `${v.title} — Wasla`;
    const page = `${origin}/${kind}/${p}`;
    // The version changes whenever what the card shows changes, so an edited event gets a fresh preview image.
    const ver = hash(['3', v.title, v.line, v.label, v.art, v.lang].join('|')); // '2': layout version, bump when api/og changes
    const image = `${origin}/api/og?k=${kind}&p=${encodeURIComponent(p)}&l=${v.lang}&v=${ver}`;
    const desc = v.description || v.line;
    const set = (re: RegExp, tag: string) => { html = re.test(html) ? html.replace(re, tag) : html.replace('</head>', tag + '</head>'); };
    set(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
    set(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`);
    set(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(page)}" />`);
    set(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`);
    set(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}" />`);
    set(/<meta property="og:image" [^>]*>/, `<meta property="og:image" content="${esc(image)}" />`);
    set(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(title)}" />`);
    set(/<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${esc(image)}" />`);
    html = html.replace(/<html lang="[a-z]+"/, `<html lang="${v.lang}"`);
  }
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=300' } });
}
