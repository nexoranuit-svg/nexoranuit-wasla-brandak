"""Converts the selected Brandak designs (exported for the Wasla brand) into light web images."""
from PIL import Image
import glob, os, sys
P = '/home/user/wasla-pack/'
O = '/home/user/wasla-showcase/public/kit/'
os.makedirs(O, exist_ok=True)
def src(n):
    f = glob.glob(P + '%03d-*.png' % n)
    return f[0] if f else None
pick = {
  'onb-welcome': 1, 'onb-explore': 2, 'onb-share': 4, 'onb-notify': 5,
  'help': 20, 'tip': 21, 'faq': 24,
  'empty-messages': 27, 'empty-search': 28, 'offline': 30, 'err-404': 31, 'sent': 33,
  'app-icon': 36, 'trophy': 40, 'art-places': 45, 'art-planning': 46, 'art-ideas': 47,
  'icon-sheet': 54, 'badge': 57, 'og-home': 59, 'qr-card': 66, 'share-post': 98,
  'attend-frame': 152, 'agenda': 161, 'countdown': 177,
}
missing = []
for name, n in pick.items():
    f = src(n)
    if not f: missing.append(name); continue
    im = Image.open(f).convert('RGBA'); im.thumbnail((900, 900))
    im.save(O + name + '.webp', 'WEBP', quality=84)
f = src(35)
if f:
    im = Image.open(f).convert('RGB'); im.thumbnail((720, 1400)); im.save(O + 'splash.webp', 'WEBP', quality=84)
f = src(59)
if f: Image.open(f).convert('RGB').save(O + 'og-home.png', optimize=True)
f = src(36)
if f:
    ic = Image.open(f).convert('RGBA'); ic.resize((180, 180), Image.LANCZOS).save(O + 'app-icon-180.png', optimize=True)
f = src(37)
if f: Image.open(f).convert('RGBA').resize((64, 64), Image.LANCZOS).save(O + 'favicon.png', optimize=True)
# slice the 4x4 recolourable icon sheet into individual icons
f = src(54)
if f:
    sh = Image.open(f).convert('RGBA'); W, H = sh.size
    # icons occupy the sheet in a 4x4 grid with an outer margin; detect the content box first
    bbox = sh.split()[3].getbbox() if sh.mode == 'RGBA' else None
    gray = sh.convert('L')
    # content box = area that is not near-white
    mask = gray.point(lambda v: 255 if v < 235 else 0)
    bx = mask.getbbox() or (0, 0, W, H)
    x0, y0, x1, y1 = bx
    cw, chh = (x1 - x0) / 4, (y1 - y0) / 4
    k = 1
    for r in range(4):
        for c in range(4):
            tile = sh.crop((int(x0 + c * cw), int(y0 + r * chh), int(x0 + (c + 1) * cw), int(y0 + (r + 1) * chh)))
            tile.thumbnail((128, 128)); tile.save(O + 'ico-%d.webp' % k, 'WEBP', quality=88); k += 1
print('missing', missing)
