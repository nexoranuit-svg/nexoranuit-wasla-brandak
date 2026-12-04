import { DICTS, type Lang } from '../lib/i18n';
import type { Category } from '../lib/assets';
import { daysUntil, fmtDate, fmtTime, initials } from '../lib/format';
import { qrPath } from './qr';

export type TemplateId = 'poster' | 'post' | 'story' | 'countdown' | 'spots' | 'going' | 'ticket' | 'certificate' | 'og' | 'invite' | 'member' | 'programme' | 'profile' | 'qr';

export const SIZES: Record<TemplateId, [number, number]> = {
  poster: [1080, 1350], post: [1080, 1080], story: [1080, 1920], countdown: [1080, 1350], spots: [1080, 1350], going: [1080, 1350], ticket: [1080, 1350],
  certificate: [1600, 1131], og: [1200, 630],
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
  /** A real registration: unique code, verification link and check-in state. */
  ticket?: { code: string; url: string; checkedInAt?: string };
  /** Places left for an event with a capacity. */
  spots?: { left: number; capacity: number };
  /** Live figures shown on the student card. */
  stats?: { events: number; clubs: number; classmates: number };
  /** Sample content from the guided tour: every card says so. */
  demo?: boolean;
}

/** 16 hex characters shown as 4 groups: 3F9A-0C21-77BE-41D2. */
export const fmtCode = (c: string) => (c.match(/.{1,4}/g) ?? []).join('-');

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
/** One line that fits maxW, with an ellipsis when cut. */
const one = (s: string, maxW: number, size: number, k = 0.55) => wrap(s, maxW, size, 1, k)[0] ?? '';
const tspans = (lines: string[], x: number, lh: number) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');
const text = (x: number, y: number, s: string, size: number, fill: string, o: { w?: number; font?: string; anchor?: string; ls?: number; op?: number } = {}) =>
  `<text x="${x}" y="${y}" font-family="${o.font ?? BODY}" font-size="${size}" font-weight="${o.w ?? 400}" fill="${fill}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}>${esc(s)}</text>`;
const img = (href: string, x: number, y: number, w: number, h: number, extra = '') =>
  href ? `<image href="${esc(href)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"${extra}/>` : '';
const pill = (x: number, y: number, label: string, bg: string, fg: string, size = 24, anchor: 'start' | 'end' = 'start') => {
  // bold capitals with letter-spacing run wider than body text: measure generously so the label never touches the edge
  const w = Math.round(label.length * (size * 0.7 + 1) + size * 1.6), h = Math.round(size * 2);
  const x0 = anchor === 'end' ? x - w : x;
  return `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}"/>` + text(x0 + w / 2, y + h / 2 + size * 0.36, label, size, fg, { w: 700, anchor: 'middle', ls: 1 });
};
function qrBlock(link: string, x: number, y: number, size: number, mark: string, pad = 24) {
  if (!link) return '';
  const inner = size - pad * 2, m = Math.round(inner * 0.18);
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
  const out = draw(id, d, u);
  if (!d.demo) return out;
  // sample content is labelled on the card itself, so a downloaded image can't pass for a real one
  const [w, h] = SIZES[id], L = DICTS[d.lang].card, bh = Math.round(h * 0.034);
  return out.replace(/<\/svg>$/, `<rect x="0" y="${h - bh}" width="${w}" height="${bh}" fill="${C.ink}" opacity=".92"/>` +
    text(w / 2, h - bh / 2 + bh * 0.17, L.demo, Math.round(bh * 0.46), C.saffron, { w: 800, anchor: 'middle', ls: 4 }) + '</svg>');
}

function draw(id: TemplateId, d: CardData, u: string): string {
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
${text(100, 1080, one(when(d, true), 660, 36), 36, C.paper, { w: 600 })}
${text(100, 1130, one(place, 660, 32), 32, C.mist)}
${d.by ? text(100, 1176, one(d.by, 660, 26), 26, C.saffron, { w: 600 }) : ''}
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
${text(110, d.by ? 862 : 878, one(when(d, true), 860, 36, 0.57), 36, C.paper, { w: 700 })}
${text(110, d.by ? 914 : 936, one(place, 860, 30), 30, C.mist)}
${d.by ? text(110, 958, one(d.by, 860, 26), 26, C.saffron, { w: 600 }) : ''}`);
    }

    /* Full-screen story with QR code */
    case 'story': {
      const t = fit(title, 900, [96, 84, 74, 64, 56], 3, 0.62);
      return svg(id, `<rect width="1080" height="1920" fill="${C.ink}"/><circle cx="1000" cy="260" r="360" fill="${C.teal}" opacity=".45"/><circle cx="40" cy="1500" r="240" fill="${C.teal}" opacity=".25"/>
${img(d.logoOnDark, 90, 120, 260, 82)}${pill(990, 124, cat, C.saffron, C.ink, 30, 'end')}
<rect x="90" y="300" width="900" height="640" rx="60" fill="${C.paper}"/>${img(d.art, 190, 330, 700, 580)}
<text x="90" y="${1060 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.paper}">${tspans(t.lines, 90, t.size * 1.08)}</text>
<rect x="90" y="1360" width="8" height="150" rx="4" fill="${C.saffron}"/>
${text(130, 1410, when(d, true), 40, C.paper, { w: 700 })}${text(130, 1466, one(place, 860, 34), 34, C.mist)}${d.by ? text(130, 1512, one(d.by, 860, 28), 28, C.saffron, { w: 600 }) : ''}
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
${text(90, 1270, one(place, 800, 30), 30, C.muted)}${img(d.mark, 930, 1210, 60, 60)}`);
    }

    /* Repurposed from the Brandak "J'y serai" (I'm attending) card */
    case 'going': {
      const t = fit(title, 860, [44, 38, 34], 2, 0.6);
      return svg(id, `<rect width="1080" height="1350" fill="${C.ink}"/>
${img(d.logoOnDark, 70, 64, 200, 63)}<circle cx="990" cy="96" r="14" fill="${C.saffron}"/>
${photoOrInitials(u + 'p', d, 70, 170, 940, 700, 28, name)}
<rect x="100" y="200" width="200" height="${d.time ? 110 : 76}" rx="12" fill="${C.ink}"/>${text(124, 248, fmtDate(d.date, d.lang) || '—', 28, C.paper, { w: 700 })}${d.time ? text(124, 288, fmtTime(d.time, d.lang), 24, C.mist) : ''}
<text x="70" y="${930 + t.size * 0.3}" font-family="${BODY}" font-size="${t.size}" font-weight="700" fill="${C.saffron}">${tspans(t.lines, 70, t.size * 1.15)}</text>
<text x="70" y="1180" font-family="${DISPLAY}" font-size="150" font-weight="800" fill="${C.paper}" letter-spacing="-4">${tspans(wrap(L.going, 600, 150, 2, 0.55), 70, 140)}</text>
${text(1010, 1220, one(name, 400, 34, 0.58), 34, C.paper, { w: 700, anchor: 'end' })}${text(1010, 1262, one(place, 400, 26), 26, C.mist, { anchor: 'end' })}`);
    }

    /* Registration ticket: the Brandak "Place prise. Par moi." ticket (#148), with the QR stub of the boarding-pass design (#90).
       Every value is the student's real registration; the QR opens the verification page for this ticket. */
    case 'ticket': {
      const tk = d.ticket;
      const t = fit(title, 860, [60, 52, 46, 40, 36], 2, 0.6);
      const head = L.ticketHead.split('\n');
      const who = wrap(name, 520, 40, 1, 0.6)[0] ?? '';
      // "checked in" stamp, top-right of the ticket, clear of the title
      const stamp = tk?.checkedInAt ? `<g transform="rotate(-10 850 448)"><rect x="690" y="404" width="320" height="88" rx="14" fill="${C.ink}" stroke="${C.saffron}" stroke-width="7"/>` +
        text(850, 446, L.checkedIn.toUpperCase(), 30, C.saffron, { w: 800, anchor: 'middle', ls: 3 }) + text(850, 478, fmtDate(tk.checkedInAt.slice(0, 10), d.lang), 20, C.saffron, { w: 600, anchor: 'middle' }) + `</g>` : '';
      return svg(id, `<rect width="1080" height="1350" fill="${C.sand}"/>
${img(d.logo, 70, 64, 200, 63)}${pill(1010, 66, L.ticket.toUpperCase(), C.ink, C.paper, 22, 'end')}
${text(70, 238, head[0] ?? '', 88, C.ink, { w: 800, font: DISPLAY, ls: -2 })}${text(70, 330, head[1] ?? '', 88, C.teal, { w: 800, font: DISPLAY, ls: -2 })}
<defs><clipPath id="${u}tb"><rect x="40" y="380" width="1000" height="920" rx="44"/></clipPath></defs>
<rect x="40" y="380" width="1000" height="920" rx="44" fill="${C.ink}"/>
<circle cx="980" cy="440" r="150" fill="${C.teal}" opacity=".35" clip-path="url(#${u}tb)"/>
${pill(90, 424, cat, C.saffron, C.ink, 22)}
<text x="90" y="${560 + t.size * 0.1}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.paper}">${tspans(t.lines, 90, t.size * 1.1)}</text>
${text(90, 740, L.when.toUpperCase(), 20, C.mist, { w: 700, ls: 2 })}${text(90, 782, when(d, true) || '—', 32, C.paper, { w: 700 })}
${text(90, 840, L.where.toUpperCase(), 20, C.mist, { w: 700, ls: 2 })}${text(90, 882, one(place, d.by ? 540 : 880, 32, 0.56), 32, C.paper, { w: 600 })}
${d.by ? text(990, 882, one(d.by, 300, 26, 0.57), 26, C.saffron, { w: 600, anchor: 'end' }) : ''}
${stamp}
<line x1="90" y1="940" x2="990" y2="940" stroke="${C.mist}" stroke-width="4" stroke-dasharray="14 12" opacity=".5"/>
<circle cx="40" cy="940" r="34" fill="${C.sand}"/><circle cx="1040" cy="940" r="34" fill="${C.sand}"/>
${tk ? qrBlock(tk.url, 90, 990, 270, d.mark, 22) : `<rect x="90" y="990" width="270" height="270" rx="27" fill="${C.paper}" opacity=".12"/>`}
${photoOrInitials(u + 't', { ...d, photo: d.photo }, 400, 990, 110, 110, 55, name)}
${text(540, 1036, L.attendee.toUpperCase(), 20, C.mist, { w: 700, ls: 2 })}${text(540, 1080, who, 40, C.paper, { w: 800, font: DISPLAY })}
${text(400, 1150, one(d.program || L.student, 590, 26), 26, C.mist)}
${text(400, 1206, L.ticketNo.toUpperCase(), 20, C.mist, { w: 700, ls: 2 })}${text(990, 1206, L.admit.toUpperCase(), 20, C.paper, { w: 800, anchor: 'end', ls: 2, op: 0.7 })}
${text(400, 1250, tk ? fmtCode(tk.code) : '—', 34, C.saffron, { w: 800, font: "'Courier New', monospace", ls: 2 })}`);
    }

    /* "Places restantes" counter from the Brandak pack (#121), fed by the event's real capacity */
    case 'spots': {
      const left = d.spots ? Math.max(0, d.spots.left) : NaN;
      const big = isNaN(left) ? '–' : String(left);
      const t = fit(title, 900, [60, 52, 46, 40], 2, 0.6);
      const side = (v: number) => (isNaN(left) || left === 0 || v < 0 ? '' : String(v));
      const tile = big.length >= 3 ? 150 : 230;
      return svg(id, `<rect width="1080" height="1350" fill="${C.paper}"/><rect x="0" y="0" width="1080" height="14" fill="${C.teal}"/>
${img(d.logo, 90, 90, 220, 70)}${pill(990, 94, cat, C.ink, C.paper, 22, 'end')}
${text(250, 560, side(left + 1), tile, C.mist, { w: 800, font: DISPLAY, anchor: 'middle' })}${text(830, 560, side(left - 1), tile, C.mist, { w: 800, font: DISPLAY, anchor: 'middle' })}
<rect x="370" y="250" width="340" height="400" rx="36" fill="${left === 0 ? C.saffron : C.ink}"/><rect x="370" y="446" width="340" height="6" fill="${C.paper}" opacity=".18"/>
${text(540, 450 + tile * 0.36, big, tile, left === 0 ? C.ink : C.paper, { w: 800, font: DISPLAY, anchor: 'middle' })}
${text(540, 760, left === 0 ? L.full : left === 1 ? L.spotLeft : L.spotsLeft, 72, C.ink, { w: 700, font: DISPLAY, anchor: 'middle' })}
${d.spots ? text(540, 816, `${d.spots.capacity - (isNaN(left) ? 0 : left)} / ${d.spots.capacity} ${L.taken}`, 30, C.muted, { anchor: 'middle' }) : ''}
<rect x="90" y="880" width="900" height="6" rx="3" fill="${C.tealL}"/>
<text x="90" y="${980 + t.size * 0.1}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.ink}">${tspans(t.lines, 90, t.size * 1.1)}</text>
${text(90, 1170, one(when(d, true), 660, 32), 32, C.ink, { w: 600 })}${text(90, 1216, one(place, 660, 28), 28, C.muted)}
${left === 0 ? '' : `<rect x="90" y="1246" width="${Math.round(L.register.length * 15 + 60)}" height="58" rx="29" fill="${C.teal}"/>` + text(120, 1284, L.register, 24, C.paper, { w: 800, ls: 1 })}
${qrBlock(d.link, 790, 1100, 200, d.mark, 16)}`);
    }

    /* Certificate of attendance: the Brandak "Certificat de réussite" (#92), unlocked once the organiser checks the ticket in */
    case 'certificate': {
      const tk = d.ticket;
      const n = fit(name, 1100, [96, 84, 72, 60, 52, 46], 1, 0.6);
      const ev = fit(title, 1100, [44, 40, 36, 32], 2, 0.58);
      // the event's own date; the check-in day only when the event has none
      const on = d.date ? fmtDate(d.date, d.lang, true) : tk?.checkedInAt ? fmtDate(tk.checkedInAt.slice(0, 10), d.lang, true) : '';
      return svg(id, `<rect width="1600" height="1131" fill="${C.paper}"/>
<rect x="40" y="40" width="1520" height="1051" rx="28" fill="none" stroke="${C.teal}" stroke-width="6"/><rect x="62" y="62" width="1476" height="1007" rx="18" fill="none" stroke="${C.mist}" stroke-width="2"/>
<path d="M62 300 L62 80 Q62 62 80 62 L300 62" fill="none" stroke="${C.saffron}" stroke-width="10"/><path d="M1538 831 L1538 1051 Q1538 1069 1520 1069 L1300 1069" fill="none" stroke="${C.saffron}" stroke-width="10"/>
${img(d.logo, 690, 110, 220, 70)}
${text(800, 268, L.certificate.toUpperCase(), 34, C.teal, { w: 800, anchor: 'middle', ls: 8 })}
${text(800, 350, L.awardedTo, 32, C.muted, { anchor: 'middle' })}
<text x="800" y="${470}" text-anchor="middle" font-family="${DISPLAY}" font-size="${n.size}" font-weight="800" fill="${C.ink}">${esc(n.lines[0] ?? name)}</text>
<rect x="650" y="510" width="300" height="6" rx="3" fill="${C.saffron}"/>
${text(800, 580, d.program || L.student, 30, C.muted, { anchor: 'middle' })}
${text(800, 660, L.forAttending, 32, C.ink, { anchor: 'middle' })}
<text x="800" y="${730}" text-anchor="middle" font-family="${DISPLAY}" font-size="${ev.size}" font-weight="800" fill="${C.teal}">${tspans(ev.lines, 800, ev.size * 1.15)}</text>
${text(800, 730 + ev.size * 1.15 * (ev.lines.length - 1) + 60, one([on, place].filter(Boolean).join(' · '), 1300, 28), 28, C.ink, { w: 600, anchor: 'middle' })}
<line x1="140" y1="960" x2="520" y2="960" stroke="${C.ink}" stroke-width="2"/>
${text(140, 1000, one(d.by || 'FST Nouakchott', 540, 28, 0.57), 28, C.ink, { w: 700 })}${text(140, 1036, L.organiser, 22, C.muted)}
<circle cx="800" cy="955" r="86" fill="${C.teal}"/><circle cx="800" cy="955" r="72" fill="none" stroke="${C.paper}" stroke-width="3" stroke-dasharray="6 6"/>${img(d.mark, 760, 915, 80, 80)}
${tk ? qrBlock(tk.url, 1320, 868, 172, d.mark, 12) + text(1296, 965, L.verify, 22, C.muted, { anchor: 'end' }) + text(1296, 1000, fmtCode(tk.code), 24, C.ink, { w: 700, anchor: 'end', font: "'Courier New', monospace" }) : ''}`);
    }

    /* Open Graph link preview (same layout as the server-generated one) */
    case 'og': {
      const t = fit(title, 620, [64, 56, 48, 42], 3, 0.6);
      const sub = d.subtitle || [when(d), d.place].filter(Boolean).join(' · ');
      return svg(id, `<rect width="1200" height="630" fill="${C.sand}"/><rect x="0" y="582" width="1200" height="48" fill="${C.teal}"/>
${img(d.logo, 70, 60, 200, 63)}${pill(70, 160, cat, C.ink, C.paper, 20)}
<text x="70" y="${270 + t.size * 0.2}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="800" fill="${C.ink}">${tspans(t.lines, 70, t.size * 1.1)}</text>
${text(70, 540, one(sub, 640, 28), 28, C.muted, { w: 500 })}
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
${text(450, 990, one(name, 330, 34, 0.58), 34, C.ink, { w: 700 })}${text(450, 1034, one(d.program || L.student, 330, 26), 26, C.muted)}
${img(d.art, 800, 960, 120, 120)}</g>`);
    }

    /* Repurposed from the Brandak "Programme" design */
    case 'programme': {
      const rows = d.items.slice(0, 7);
      const t = fit(title, 900, [42, 38, 34, 30], 1, 0.6);
      const rowsSvg = rows.map((r, i) => {
        const y = 420 + i * 112, inset = (i % 2) * 40;
        return `<rect x="${90 + inset}" y="${y}" width="${560 - inset}" height="84" fill="${i % 2 ? C.ink : C.teal}"/>` +
          text(120 + inset, y + 52, wrap(r.label, 500 - inset, 30, 1, 0.55)[0] ?? '', 30, C.paper, { w: 600 }) +
          text(990, y + 53, r.when, 28, C.ink, { w: 600, anchor: 'end' });
      }).join('');
      return svg(id, `<rect width="1080" height="1350" fill="#EEF6F5"/>
${img(d.logo, 90, 80, 200, 63)}${pill(990, 84, cat, C.ink, C.paper, 22, 'end')}
${text(90, 270, L.programme, 104, C.ink, { w: 600, font: DISPLAY, ls: -2 })}
<text x="90" y="${340}" font-family="${DISPLAY}" font-size="${t.size}" font-weight="700" fill="${C.teal}">${tspans(t.lines, 90, 0)}</text>
${rowsSvg || text(90, 480, '—', 40, C.muted)}
${text(90, 1290, one(place, 800, 26), 26, C.muted)}${img(d.mark, 930, 1240, 60, 60)}`);
    }

    /* Student card: repurposed from the Brandak "J'y serai" card */
    case 'profile': {
      const n = fit(name, 600, [104, 92, 80, 68, 58], 2, 0.6);
      const bio = wrap(d.subtitle || '', 560, 30, 2, 0.52);
      return svg(id, `<rect width="1080" height="1350" fill="${C.ink}"/>
${img(d.logoOnDark, 70, 64, 200, 63)}${text(1010, 104, L.student.toUpperCase(), 22, C.saffron, { w: 700, anchor: 'end', ls: 2 })}
${photoOrInitials(u + 'p', d, 70, 170, 940, 680, 28, name)}
${d.stats ? `<rect x="70" y="740" width="940" height="110" fill="${C.ink}" opacity=".55"/>` + ([[d.stats.events, L.statEvents], [d.stats.clubs, L.statClubs], [d.stats.classmates, L.statClassmates]] as [number, string][])
        .map(([v, l], i) => text(110 + i * 230, 800, String(v), 52, C.paper, { w: 800, font: DISPLAY }) + text(110 + i * 230, 834, l, 22, C.mist, { w: 600 })).join('') : ''}
<text x="70" y="${960 + n.size * 0.1}" font-family="${DISPLAY}" font-size="${n.size}" font-weight="800" fill="${C.paper}" letter-spacing="-2">${tspans(n.lines, 70, n.size * 1.02)}</text>
${text(70, 960 + n.size * 1.02 * n.lines.length + 30, one(d.program || '', 690, 36, 0.57), 36, C.saffron, { w: 700 })}
<text x="70" y="${960 + n.size * 1.02 * n.lines.length + 90}" font-family="${BODY}" font-size="30" fill="${C.mist}">${tspans(bio, 70, 42)}</text>
${qrBlock(d.link, 790, 1060, 220, d.mark, 20)}`);
    }

    /* Repurposed from the Brandak printable QR card */
    case 'qr': {
      // one big line when the name fits, otherwise two smaller ones, so the programme stays on the card
      let n = fit(name, 840, [72, 62, 54], 1, 0.6);
      if (n.lines[0]?.endsWith('…')) n = fit(name, 840, [46, 40], 2, 0.6);
      return svg(id, `<rect width="1080" height="1350" fill="${C.sand}"/>
${img(d.logo, 425, 70, 230, 73)}
<rect x="120" y="190" width="840" height="950" rx="56" fill="${C.teal}"/>
${text(540, 300, L.addMe, 40, C.paper, { w: 700, anchor: 'middle' })}
${qrBlock(d.link || 'https://wasla-brandak.vercel.app/', 220, 360, 640, d.mark, 46)}
<text x="540" y="${1180 + n.size * 0.6}" text-anchor="middle" font-family="${DISPLAY}" font-size="${n.size}" font-weight="800" fill="${C.ink}">${tspans(n.lines, 540, n.size * 1.05)}</text>
${text(540, 1180 + n.size * 0.6 + n.size * 1.05 * (n.lines.length - 1) + 58, one(d.program || L.student, 840, 30), 30, C.muted, { anchor: 'middle' })}
<rect x="0" y="1336" width="1080" height="14" fill="${C.teal}"/>`);
    }
  }
}
