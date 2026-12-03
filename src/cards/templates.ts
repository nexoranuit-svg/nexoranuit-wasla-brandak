import { DICTS, type Lang } from '../lib/i18n';
import type { Category } from '../lib/assets';
import { daysUntil, fmtDate, fmtTime, initials } from '../lib/format';
import { qrPath } from './qr';

export type TemplateId = 'poster' | 'post' | 'story' | 'countdown' | 'ticket' | 'og' | 'invite' | 'member' | 'programme' | 'profile' | 'qr';

export const SIZES: Record<TemplateId, [number, number]> = {
  poster: [1080, 1350], post: [1080, 1080], story: [1080, 1920], countdown: [1080, 1350], ticket: [1080, 1350], og: [1200, 630],
  invite: [1080, 1350], member: [1080, 1350], programme: [1080, 1350], profile: [1080, 1350], qr: [1080, 1350],
};

export interface CardData {
  lang: Lang;
  title: string;
  subtitle: string;
  date: string;
  time: string;
  place: string;
  by: string;
  category: Category;
  art: string;
  photo?: string;
  name: string;
  program: string;
  link: string;
  items: { when: string; label: string }[];
  logo: string; // wordmark for light backgrounds
  logoOnDark: string; // wordmark for dark backgrounds
  mark: string;
}

const C = { teal: '#0E7C7B', tealD: '#0A5D5C', tealL: '#E3F1EF', saffron: '#F2A541', ink: '#10233A', sand: '#F6EFE3', paper: '#FFFDF9', muted: '#5D6B7A', mist: '#CBD8DC' };
const DISPLAY = "Sora, 'Inter', Arial, sans-serif";
const BODY = "Inter, Arial, sans-serif";

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Greedy word wrap using an average glyph width; long words are cut. */
function wrap(text: string, maxW: number, size: number, maxLines: number, k = 0.6) {
  const max = Math.max(4, Math.floor(maxW / (size * k)));
  const words = text.trim().split(/\s+/).filter(Boolean).flatMap((w) => (w.length > max ? w.match(new RegExp(`.{1,${max}}`, 'g'))! : [w]));
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? line + ' ' + w : w;
    if (next.length > max && line) { lines.push(line); line = w; } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
  }
  return lines;
}
/** Picks the biggest size at which the text fits in maxLines without being cut. */
function fit(text: string, maxW: number, sizes: number[], maxLines: number, k = 0.6) {
  for (const s of sizes) {
    const max = Math.floor(maxW / (s * k));
    const words = text.trim().split(/\s+/);
    if (words.every((w) => w.length <= max)) {
      const l = wrap(text, maxW, s, maxLines + 1, k);
      if (l.length <= maxLines) return { size: s, lines: l };
    }
  }
  const s = sizes[sizes.length - 1];
  return { size: s, lines: wrap(text, maxW, s, maxLines, k) };
}
const tspans = (lines: string[], x: number, lh: number) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');
const text = (x: number, y: number, s: string, size: number, fill: string, o: { w?: number; font?: string; anchor?: string; ls?: number; op?: number } = {}) =>
  `<text x="${x}" y="${y}" font-family="${o.font ?? BODY}" font-size="${size}" font-weight="${o.w ?? 400}" fill="${fill}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}>${esc(s)}</text>`;
const img = (href: string, x: number, y: number, w: number, h: number, extra = '') =>
  href ? `<image href="${esc(href)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"${extra}/>` : '';
const pill = (x: number, y: number, label: string, bg: string, fg: string, size = 24, anchor: 'start' | 'end' = 'start') => {
  const w = Math.round(label.length * size * 0.62 + size * 1.6), h = Math.round(size * 2);
  const x0 = anchor === 'end' ? x - w : x;
  return `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}"/>` + text(x0 + w / 2, y + h / 2 + size * 0.36, label, size, fg, { w: 700, anchor: 'middle', ls: 1 });
};
function qrBlock(link: string, x: number, y: number, size: number, mark: string, pad = 24) {
  if (!link) return '';
  const inner = size - pad * 2, m = Math.round(inner * 0.2);
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${Math.round(size * 0.1)}" fill="${C.paper}"/>` + qrPath(link, x + pad, y + pad, inner, C.ink) +
    `<rect x="${x + size / 2 - m / 2 - 8}" y="${y + size / 2 - m / 2 - 8}" width="${m + 16}" height="${m + 16}" rx="${(m + 16) * 0.25}" fill="${C.paper}"/>` + img(mark, x + size / 2 - m / 2, y + size / 2 - m / 2, m, m);
}
function photoOrInitials(id: string, d: CardData, x: number, y: number, w: number, h: number, r: number, who: string) {
  const clip = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`;
  if (d.photo) {
    return `<defs>${clip}</defs><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.teal}"/><image href="${esc(d.photo)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>` +
      `<rect x="${x}" y="${y + h * 0.55}" width="${w}" height="${h * 0.45}" fill="url(#${id}g)"/></g><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.ink}" stop-opacity="0"/><stop offset="1" stop-color="${C.ink}" stop-opacity=".75"/></linearGradient></defs>`;
  }
  const s = Math.min(w, h);
  return `<defs>${clip}</defs><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.teal}"/><circle cx="${x + w * 0.85}" cy="${y + h * 0.1}" r="${s * 0.45}" fill="${C.tealD}"/>` +
    `<circle cx="${x + w * 0.12}" cy="${y + h * 0.95}" r="${s * 0.3}" fill="${C.saffron}" opacity=".9"/></g>` +
    text(x + w / 2, y + h / 2 + s * 0.13, initials(who), Math.round(s * 0.36), C.paper, { w: 800, font: DISPLAY, anchor: 'middle' });
}

function when(d: CardData, long = false) {
  return [fmtDate(d.date, d.lang, long), fmtTime(d.time, d.lang)].filter(Boolean).join(' · ');
}

function svg(id: TemplateId, body: string) {
  const [w, h] = SIZES[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}

/* ----------------------------------------------------------------------------------------- */

export function renderCard(id: TemplateId, d: CardData, u = 'c'): string {
  const L = DICTS[d.lang].card;
  const cat = DICTS[d.lang].cat[d.category].toUpperCase();
  const title = d.title.trim() || L.blankTitle;
  const place = d.place.trim() || L.blankPlace;
  const name = d.name.trim() || L.blankName;

  switch (id) {
    /* Brandak event poster, with a real QR code to the event */
    case 'poster': {
      const t = fit(title, 820, [92, 80, 70, 60, 52], 3, 0.62);
      return svg(id, `<rect width="1080" height="1350" fill="${C.sand}"/><rect x="40" y="40" width="1000" height="1270" rx="56" fill="${C.ink}"/>
<circle cx="980" cy="150" r="230" fill="${C.teal}" opacity=".35"/>
${img(d.logoOnDark, 100, 100, 230, 73)}${pill(980, 100, cat, C.saffron, C.ink, 28, 'end')}
<text x="100" y="${300 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.paper}">${tspans(t.lines, 100, t.size * 1.08)}</text>
<rect x="100" y="620" width="880" height="380" rx="44" fill="${C.paper}"/>${img(d.art, 300, 640, 480, 340)}
${text(100, 1080, when(d, true), 36, C.paper, { w: 600 })}
${text(100, 1130, place, 32, C.mist)}
${d.by ? text(100, 1176, d.by, 26, C.saffron, { w: 600 }) : ''}
<rect x="100" y="1206" width="560" height="64" rx="32" fill="${C.saffron}"/>${text(380, 1248, L.joinUs, 24, C.ink, { w: 800, anchor: 'middle', ls: 1 })}
${qrBlock(d.link, 790, 1060, 190, d.mark, 18)}`);
    }

    /* Square social post */
    case 'post': {
      const t = fit(title, 520, [76, 66, 58, 50, 44], 4, 0.62);
      return svg(id, `<rect width="1080" height="1080" fill="${C.teal}"/><circle cx="900" cy="560" r="380" fill="${C.tealD}"/>
<circle cx="120" cy="980" r="160" fill="${C.saffron}" opacity=".9"/>
${img(d.logoOnDark, 70, 70, 220, 70)}${pill(1010, 72, cat, C.paper, C.ink, 26, 'end')}
<text x="70" y="${280 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.paper}">${tspans(t.lines, 70, t.size * 1.1)}</text>
<rect x="600" y="300" width="420" height="420" rx="48" fill="${C.paper}"/>${img(d.art, 625, 325, 370, 370)}
<rect x="70" y="800" width="940" height="190" rx="36" fill="${C.ink}"/>
${text(110, 878, when(d, true), 36, C.paper, { w: 700 })}
${text(110, 936, place, 30, C.mist)}
${d.by ? text(970, 936, d.by, 26, C.saffron, { w: 600, anchor: 'end' }) : ''}`);
    }

    /* Full-screen story with QR code */
    case 'story': {
      const t = fit(title, 900, [96, 84, 74, 64, 56], 3, 0.62);
      return svg(id, `<rect width="1080" height="1920" fill="${C.ink}"/><circle cx="1000" cy="260" r="360" fill="${C.teal}" opacity=".45"/><circle cx="40" cy="1500" r="240" fill="${C.teal}" opacity=".25"/>
${img(d.logoOnDark, 90, 120, 260, 82)}${pill(990, 124, cat, C.saffron, C.ink, 30, 'end')}
<rect x="90" y="300" width="900" height="640" rx="60" fill="${C.paper}"/>${img(d.art, 190, 330, 700, 580)}
<text x="90" y="${1060 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.paper}">${tspans(t.lines, 90, t.size * 1.08)}</text>
<rect x="90" y="1360" width="8" height="150" rx="4" fill="${C.saffron}"/>
${text(130, 1410, when(d, true), 40, C.paper, { w: 700 })}${text(130, 1466, place, 34, C.mist)}${d.by ? text(130, 1512, d.by, 28, C.saffron, { w: 600 }) : ''}
${qrBlock(d.link, 90, 1580, 250, d.mark, 22)}
${d.link ? text(380, 1690, L.scan, 34, C.paper, { w: 700 }) + text(380, 1740, L.tagline, 28, C.mist) : text(90, 1700, L.tagline, 34, C.mist)}`);
    }

    /* Repurposed from the Brandak countdown post */
    case 'countdown': {
      const n = daysUntil(d.date);
      const big = isNaN(n) ? '–' : n <= 0 ? '0' : String(n);
      const label = isNaN(n) ? L.daysLeft : n <= 0 ? L.today : n === 1 ? L.dayLeft : L.daysLeft;
      const t = fit(title, 880, [64, 56, 48, 42], 2, 0.6);
      const size = big.length >= 3 ? 380 : 560;
      return svg(id, `<rect width="1080" height="1350" fill="${C.paper}"/><rect x="0" y="0" width="1080" height="14" fill="${C.teal}"/>
${img(d.logo, 90, 90, 220, 70)}
<rect x="${990 - 230}" y="96" width="230" height="58" rx="10" fill="${C.ink}"/>${text(990 - 115, 135, fmtDate(d.date, d.lang) || '—', 24, C.paper, { w: 700, anchor: 'middle' })}
${text(90, 260, d.date ? fmtDate(d.date, d.lang, true) : '', 34, C.ink, { w: 500 })}${d.time ? text(90, 306, fmtTime(d.time, d.lang), 34, C.muted) : ''}
<text x="1000" y="${size === 560 ? 820 : 760}" text-anchor="end" font-family="${DISPLAY}" font-size="${size}" font-weight="800" fill="${C.teal}" letter-spacing="-20">${esc(big)}</text>
${text(90, 960, label, 76, C.ink, { w: 600, font: DISPLAY })}
<rect x="90" y="1010" width="120" height="8" rx="4" fill="${C.saffron}"/>
<text x="90" y="${1090 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="700" fill="${C.ink}">${tspans(t.lines, 90, t.size * 1.12)}</text>
${text(90, 1270, place, 30, C.muted)}${img(d.mark, 930, 1210, 60, 60)}`);
    }

    /* Repurposed from the Brandak "J'y serai" (I'm attending) card */
    case 'ticket': {
      const t = fit(title, 860, [44, 38, 34], 2, 0.6);
      return svg(id, `<rect width="1080" height="1350" fill="${C.ink}"/>
${img(d.logoOnDark, 70, 64, 200, 63)}<circle cx="990" cy="96" r="14" fill="${C.saffron}"/>
${photoOrInitials(u + 'p', d, 70, 170, 940, 700, 28, name)}
<rect x="100" y="200" width="200" height="${d.time ? 110 : 76}" rx="12" fill="${C.ink}"/>${text(124, 248, fmtDate(d.date, d.lang) || '—', 28, C.paper, { w: 700 })}${d.time ? text(124, 288, fmtTime(d.time, d.lang), 24, C.mist) : ''}
<text x="70" y="${930 + t.size * 0.3}" font-family="${BODY}" font-size="${t.size}" font-weight="700" fill="${C.saffron}">${tspans(t.lines, 70, t.size * 1.15)}</text>
<text x="70" y="1180" font-family="${DISPLAY}" font-size="150" font-weight="800" fill="${C.paper}" letter-spacing="-4">${tspans(wrap(L.going, 600, 150, 2, 0.55), 70, 140)}</text>
${text(1010, 1220, name, 34, C.paper, { w: 700, anchor: 'end' })}${text(1010, 1262, place, 26, C.mist, { anchor: 'end' })}`);
    }

    /* Open Graph link preview (same layout as the server-generated one) */
    case 'og': {
      const t = fit(title, 620, [64, 56, 48, 42], 3, 0.6);
      const sub = d.subtitle || [when(d), d.place].filter(Boolean).join(' · ');
      return svg(id, `<rect width="1200" height="630" fill="${C.sand}"/><rect x="0" y="582" width="1200" height="48" fill="${C.teal}"/>
${img(d.logo, 70, 60, 200, 63)}${pill(70, 160, cat, C.ink, C.paper, 20)}
<text x="70" y="${270 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.ink}">${tspans(t.lines, 70, t.size * 1.1)}</text>
${text(70, 540, sub.slice(0, 60), 28, C.muted, { w: 500 })}
<rect x="740" y="70" width="400" height="460" rx="48" fill="#FFFFFF"/>${img(d.art, 760, 120, 360, 360)}`);
    }

    /* Club recruitment poster with QR code */
    case 'invite': {
      const t = fit(title, 880, [96, 84, 72, 62], 2, 0.62);
      const desc = wrap(d.subtitle || '', 880, 34, 3, 0.52);
      return svg(id, `<rect width="1080" height="1350" fill="${C.teal}"/><circle cx="1040" cy="1180" r="420" fill="${C.tealD}"/><circle cx="60" cy="80" r="200" fill="${C.tealD}" opacity=".6"/>
${img(d.logoOnDark, 90, 90, 230, 73)}
${pill(90, 230, L.recruit.toUpperCase(), C.saffron, C.ink, 26)}
<text x="90" y="${400 + t.size * 0.1}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.paper}">${tspans(t.lines, 90, t.size * 1.06)}</text>
<text x="90" y="${400 + t.size * 1.06 * t.lines.length + 30}" font-family="${BODY}" font-size="34" fill="${C.tealL}">${tspans(desc, 90, 46)}</text>
<rect x="90" y="790" width="520" height="460" rx="44" fill="${C.paper}"/>${img(d.art, 120, 815, 460, 410)}
${qrBlock(d.link, 660, 900, 330, d.mark, 28)}
${d.link ? text(825, 1290, L.scan, 24, C.paper, { w: 600, anchor: 'middle' }) : ''}`);
    }

    /* Membership card */
    case 'member': {
      const club = fit(title, 560, [64, 56, 48, 42], 2, 0.62);
      return svg(id, `<rect width="1080" height="1350" fill="${C.ink}"/><circle cx="900" cy="1250" r="380" fill="${C.teal}" opacity=".4"/>
${img(d.logoOnDark, 90, 90, 230, 73)}
${text(90, 290, L.joined, 64, C.saffron, { w: 700, font: DISPLAY })}
<text x="90" y="${380 + club.size * 0.2}" font-family="${DISPLAY}" font-size="${club.size + 16}" font-weight="800" fill="${C.paper}">${tspans(fit(title, 900, [96, 84, 72, 60], 2, 0.62).lines, 90, (club.size + 16) * 1.05)}</text>
<g transform="rotate(-4 540 900)"><rect x="140" y="640" width="800" height="500" rx="40" fill="${C.paper}"/><rect x="140" y="640" width="800" height="120" rx="40" fill="${C.teal}"/><rect x="140" y="720" width="800" height="40" fill="${C.teal}"/>
${img(d.logoOnDark, 180, 668, 200, 63)}${text(900, 712, L.member.toUpperCase(), 28, C.saffron, { w: 800, anchor: 'end', ls: 3 })}
${photoOrInitials(u + 'm', d, 190, 810, 220, 260, 28, name)}
<text x="450" y="${870}" font-family="${DISPLAY}" font-size="${club.size * 0.7}" font-weight="800" fill="${C.ink}">${tspans(wrap(title, 450, club.size * 0.7, 2, 0.62), 450, club.size * 0.78)}</text>
${text(450, 990, name, 34, C.ink, { w: 700 })}${text(450, 1034, d.program || L.student, 26, C.muted)}
${img(d.art, 800, 960, 120, 120)}</g>`);
    }

    /* Repurposed from the Brandak "Programme" design */
    case 'programme': {
      const rows = d.items.slice(0, 7);
      const t = fit(title, 700, [56, 48, 42], 2, 0.6);
      const rowsSvg = rows.map((r, i) => {
        const y = 420 + i * 112, inset = (i % 2) * 40;
        return `<rect x="${90 + inset}" y="${y}" width="${560 - inset}" height="84" fill="${i % 2 ? C.ink : C.teal}"/>` +
          text(120 + inset, y + 52, wrap(r.label, 500 - inset, 30, 1, 0.55)[0] ?? '', 30, C.paper, { w: 600 }) +
          text(990, y + 53, r.when, 28, C.ink, { w: 600, anchor: 'end' });
      }).join('');
      return svg(id, `<rect width="1080" height="1350" fill="#EEF6F5"/>
${img(d.logo, 90, 80, 200, 63)}${pill(990, 84, cat, C.ink, C.paper, 22, 'end')}
${text(90, 270, L.programme, 104, C.ink, { w: 600, font: DISPLAY, ls: -2 })}
<text x="90" y="${340}" font-family="${DISPLAY}" font-size="${t.size * 0.7}" font-weight="700" fill="${C.teal}">${tspans(t.lines.slice(0, 1), 90, 0)}</text>
${rowsSvg || text(90, 480, '—', 40, C.muted)}
${text(90, 1290, place, 26, C.muted)}${img(d.mark, 930, 1240, 60, 60)}`);
    }

    /* Student card: repurposed from the Brandak "J'y serai" card */
    case 'profile': {
      const n = fit(name, 600, [104, 92, 80, 68, 58], 2, 0.6);
      const bio = wrap(d.subtitle || '', 560, 30, 2, 0.52);
      return svg(id, `<rect width="1080" height="1350" fill="${C.ink}"/>
${img(d.logoOnDark, 70, 64, 200, 63)}${text(1010, 104, L.student.toUpperCase(), 22, C.saffron, { w: 700, anchor: 'end', ls: 2 })}
${photoOrInitials(u + 'p', d, 70, 170, 940, 680, 28, name)}
<text x="70" y="${960 + n.size * 0.1}" font-family="${DISPLAY}" font-size="${n.size}" font-weight="800" fill="${C.paper}" letter-spacing="-2">${tspans(n.lines, 70, n.size * 1.02)}</text>
${text(70, 960 + n.size * 1.02 * n.lines.length + 30, d.program || '', 36, C.saffron, { w: 700 })}
<text x="70" y="${960 + n.size * 1.02 * n.lines.length + 90}" font-family="${BODY}" font-size="30" fill="${C.mist}">${tspans(bio, 70, 42)}</text>
${qrBlock(d.link, 790, 1060, 220, d.mark, 20)}`);
    }

    /* Repurposed from the Brandak printable QR card */
    case 'qr': {
      const n = fit(name, 840, [72, 62, 54, 46], 2, 0.6);
      return svg(id, `<rect width="1080" height="1350" fill="${C.sand}"/>
${img(d.logo, 425, 70, 230, 73)}
<rect x="120" y="190" width="840" height="950" rx="56" fill="${C.teal}"/>
${text(540, 300, L.addMe, 40, C.paper, { w: 700, anchor: 'middle' })}
${qrBlock(d.link || 'https://wasla-brandak.vercel.app/', 220, 360, 640, d.mark, 46)}
<text x="540" y="${1180 + n.size * 0.6}" text-anchor="middle" font-family="${DISPLAY}" font-size="${n.size}" font-weight="800" fill="${C.ink}">${tspans(n.lines, 540, n.size * 1.05)}</text>
${text(540, 1180 + n.size * 0.6 + n.size * 1.05 * (n.lines.length - 1) + 58, d.program || L.student, 30, C.muted, { anchor: 'middle' })}
<rect x="0" y="1336" width="1080" height="14" fill="${C.teal}"/>`);
    }
  }
}
