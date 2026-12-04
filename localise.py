"""English versions of the pack illustrations that carry French words (#1, #4, #5, #20, #21, #57):
the French labels are redrawn in English, in the same font, size, colour and place.
Run from the repository root: python3 localise.py OUTDIR (writes OUTDIR/<name>-en.png)."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
REPO, OUT = ".", sys.argv[1] if len(sys.argv) > 1 else "/tmp"
FONT = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
# (search box around the French label, French text, English text[, 'center' to keep the label centred])
JOBS = {
  'onb-welcome': [((660, 115, 830, 175), 'Nouveau', 'New post'), ((112, 586, 258, 630), 'Terminé', 'All done')],
  'onb-share': [((450, 105, 590, 160), '+3 amis', '+3 friends')],
  'onb-notify': [((250, 535, 640, 584), 'Rappel : demain, 10 h', 'Reminder: tomorrow, 10 am'),
                 ((250, 590, 500, 624), 'Il y a 2 min', '2 min ago'),
                 ((290, 710, 650, 762), 'Nouveau message', 'New message'),
                 ((290, 764, 500, 798), 'Il y a 5 min', '5 min ago')],
  'help': [((585, 505, 855, 548), 'Réponse en 2 min', 'Reply in 2 min')],
  'tip': [((684, 100, 800, 140), 'Astuce', 'Top tip')],
  'badge': [((290, 580, 615, 655), 'Premier pas', 'First step', 'center')],
}
# widen a chip to the right: (rows y0..y1, first column to move, how far)
STRETCH = {'onb-share': (86, 180, 560, 36)}

def mask_of(a, box):
    x0, y0, x1, y1 = box
    r = a[y0:y1, x0:x1].astype(float)
    bg = np.median(np.concatenate([r[0], r[-1]]), 0)
    d = np.abs(r - bg).sum(2) / 3
    return np.clip(d / 200, 0, 1)

def fit(a, box, text):
    """Find font weight/size/position that reproduce the French label (by overlap with its pixels)."""
    m = mask_of(a, box); h, w = m.shape
    ys, xs = np.where(m > 0.5); bx0, by0 = xs.min(), ys.min()
    best = None
    for wt in ('Medium', 'SemiBold', 'Bold'):
        for s in np.arange(18, 64, 0.5):
            f = ImageFont.truetype(FONT % wt, float(s))
            l, t, r, b = f.getbbox(text)
            if abs((r - l) - (xs.max() - bx0)) > 6: continue
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im)
                    pos = (bx0 - l + dx, by0 - t + dy)
                    dr.text(pos, text, font=f, fill=255)
                    g = np.asarray(im) / 255
                    err = np.abs(g - m).mean()
                    if best is None or err < best[0]: best = (err, wt, float(s), pos)
    return best

def colour(a, box):
    """Colour of the solid core of the letters (dark on light chips, white on the badge ribbon)."""
    x0, y0, x1, y1 = box
    r = a[y0:y1, x0:x1].reshape(-1, 3).astype(int)
    m = mask_of(a, box).reshape(-1)
    return tuple(int(v) for v in np.median(r[m >= np.percentile(m, 99)], 0))

for name, jobs in JOBS.items():
    src = Image.open(f'{REPO}/public/kit/{name}.webp').convert('RGB')
    a = np.asarray(src).copy()
    plans = []
    for box, fr, en, *align in jobs:
        err, wt, s, pos = fit(a, box, fr)
        if align:
            f = ImageFont.truetype(FONT % wt, s)
            pos = (pos[0] + ((f.getbbox(fr)[2] - f.getbbox(fr)[0]) - (f.getbbox(en)[2] - f.getbbox(en)[0])) / 2, pos[1])
        col = colour(a, box)
        m = mask_of(a, box); ys, xs = np.where(m > 0.35)
        tb = (box[0] + xs.min() - 3, box[1] + ys.min() - 3, box[0] + xs.max() + 4, box[1] + ys.max() + 4)
        fill = tuple(int(v) for v in a[(tb[1] + tb[3]) // 2, tb[0] - 2])
        print(name, fr, '->', en, f'fit err {err:.3f}', wt, s, 'colour', col, 'bg', fill, file=sys.stderr)
        plans.append((box, tb, fill, wt, s, pos, col, en))
    for box, tb, fill, *_ in plans:
        a[tb[1]:tb[3], tb[0]:tb[2]] = fill
    if name in STRETCH:
        y0, y1, xs_, d = STRETCH[name]
        band = a[y0:y1].copy()
        a[y0:y1, xs_ + d:] = band[:, xs_:a.shape[1] - d]
        a[y0:y1, xs_:xs_ + d] = band[:, xs_:xs_ + 1]
    im = Image.fromarray(a); dr = ImageDraw.Draw(im)
    for box, tb, fill, wt, s, pos, col, en in plans:
        dr.text((box[0] + pos[0], box[1] + pos[1]), en, font=ImageFont.truetype(FONT % wt, s), fill=col)
    im.save(f'{OUT}/{name}-en.png')
