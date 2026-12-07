"""Draw the app icons (gold ERGS shield + snowflake on a night-blue tile) with Pillow."""
import math, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = pathlib.Path(__file__).parent / 'icons'; OUT.mkdir(exist_ok=True)
FONT = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
S = 1024

def background(maskable):
    im = Image.new('RGBA', (S, S))
    px = im.load()
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - S * 0.5, y - S * 0.38) / (S * 0.85)
            t = min(1, d)
            px[x, y] = (int(28 * (1 - t) + 6 * t), int(52 * (1 - t) + 14 * t), int(118 * (1 - t) + 40 * t), 255)
    # a few stars
    dr = ImageDraw.Draw(im)
    import random; r = random.Random(4)
    for _ in range(46):
        x, y, s = r.random() * S, r.random() * S, r.random() * 3 + 1.5
        dr.ellipse([x - s, y - s, x + s, y + s], fill=(255, 255, 255, int(90 + r.random() * 120)))
    if not maskable:
        mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
        im.putalpha(mask)
    return im

def shield(scale):
    cx, top, w, h = S / 2, S * (0.5 - 0.39 * scale), S * 0.62 * scale, S * 0.78 * scale
    pts = [(cx - w / 2, top), (cx + w / 2, top), (cx + w / 2, top + h * 0.5)]
    for i in range(1, 30):
        t = i / 30; pts.append((cx + w / 2 * (1 - t) ** 1.1 * math.cos(t * math.pi / 2) ** 0.2, top + h * 0.5 + h * 0.5 * math.sin(t * math.pi / 2)))
    pts.append((cx, top + h))
    left = [(2 * cx - x, y) for x, y in reversed(pts[3:-1])]
    return pts + left + [(cx - w / 2, top + h * 0.5)], (cx, top, w, h)

def snowflake(dr, cx, cy, R, width, col):
    for k in range(6):
        a = k * math.pi / 3 - math.pi / 2
        ex, ey = cx + math.cos(a) * R, cy + math.sin(a) * R
        dr.line([cx, cy, ex, ey], fill=col, width=width)
        for f, L in ((0.45, 0.32), (0.72, 0.24)):
            bx, by = cx + math.cos(a) * R * f, cy + math.sin(a) * R * f
            for s in (-1, 1):
                b = a + s * math.pi / 4
                dr.line([bx, by, bx + math.cos(b) * R * L, by + math.sin(b) * R * L], fill=col, width=int(width * 0.8))
        dr.ellipse([ex - width * 0.7, ey - width * 0.7, ex + width * 0.7, ey + width * 0.7], fill=col)
    dr.ellipse([cx - width * 1.3, cy - width * 1.3, cx + width * 1.3, cy + width * 1.3], fill=col)

def icon(maskable):
    im = background(maskable)
    scale = 0.72 if maskable else 0.9
    poly, (cx, top, w, h) = shield(scale)
    # glow + shadow
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(glow).polygon(poly, fill=(255, 200, 80, 140)); glow = glow.filter(ImageFilter.GaussianBlur(38 * scale))
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(sh).polygon([(x, y + 22 * scale) for x, y in poly], fill=(0, 0, 0, 150)); sh = sh.filter(ImageFilter.GaussianBlur(18 * scale))
    im = Image.alpha_composite(im, glow); im = Image.alpha_composite(im, sh)
    # gold shield with vertical gradient and a navy inner field
    gold = Image.new('RGBA', (S, S)); gp = ImageDraw.Draw(gold)
    for y in range(S):
        t = (y - top) / h; c = (int(255 - 40 * t), int(226 - 70 * t), int(122 - 90 * max(0, t)), 255); gp.line([0, y, S, y], fill=c)
    m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).polygon(poly, fill=255); im.paste(gold, (0, 0), m)
    inner, _ = shield(scale * 0.86); inner = [(x, y + h * 0.045) for x, y in inner]
    field = Image.new('RGBA', (S, S)); fp = ImageDraw.Draw(field)
    for y in range(S):
        t = max(0, min(1, (y - top) / h)); fp.line([0, y, S, y], fill=(int(22 + 14 * (1 - t)), int(44 + 22 * (1 - t)), int(108 + 40 * (1 - t)), 255))
    m2 = Image.new('L', (S, S), 0); ImageDraw.Draw(m2).polygon(inner, fill=255); im.paste(field, (0, 0), m2)
    dr = ImageDraw.Draw(im)
    snowflake(dr, cx, top + h * 0.43, h * 0.27, int(26 * scale), (255, 255, 255, 255))
    f = ImageFont.truetype(FONT, int(96 * scale)); txt = 'ERGS'; tw = dr.textlength(txt, font=f)
    dr.text((cx - tw / 2, top + h * 0.7), txt, font=f, fill=(245, 197, 66, 255))
    return im

full, mask = icon(False), icon(True)
for size in (512, 192, 180, 32):
    (mask if size == 180 else full).resize((size, size), Image.LANCZOS).save(OUT / f'icon-{size}.png')
mask.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png')
mask.resize((192, 192), Image.LANCZOS).save(OUT / 'icon-maskable-192.png')
print('icons:', sorted(p.name for p in OUT.iterdir()))
