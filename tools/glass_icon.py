#!/usr/bin/env python3
"""Make the iPhone/iPad home-screen icon in a Liquid Glass style (iOS 26).

Only the apple-touch-icon uses this; Android and browsers keep the flat crest
(icon-192/512 and the maskable icon in site.webmanifest).

    python3 tools/glass_icon.py      # writes public/assets/brand/apple-touch-icon*.png
"""
import pathlib
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRAND = ROOT / 'public' / 'assets' / 'brand'
S = 1024  # work large, scale down at the end


def lin(c):  # hex -> rgb tuple
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


def radial(size, cx, cy, r, color, alpha):
    """A soft round light, for the coloured depth behind the glass."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r
    a = np.clip(1 - d, 0, 1) ** 2 * alpha
    layer = np.zeros((size, size, 4), np.float32)
    layer[..., :3] = color
    layer[..., 3] = a * 255
    return Image.fromarray(layer.astype(np.uint8), 'RGBA')


def background():
    y = np.linspace(0, 1, S, dtype=np.float32)[:, None]
    top, bot = np.array(lin('#2a2b28'), np.float32), np.array(lin('#070707'), np.float32)
    g = top * (1 - y[..., None]) + bot * y[..., None]
    g = np.broadcast_to(g, (S, S, 3)).copy()
    bg = Image.fromarray(g.astype(np.uint8), 'RGB').convert('RGBA')
    # coloured light the glass can bend: champagne bronze above, cool slate below
    bg = Image.alpha_composite(bg, radial(S, S * .36, S * .30, S * .55, lin('#C9A86A'), .85))   # warm bronze light
    bg = Image.alpha_composite(bg, radial(S, S * .66, S * .74, S * .50, lin('#3F7F78'), .80))   # cool teal light
    bg = Image.alpha_composite(bg, radial(S, S * .52, S * .52, S * .22, lin('#E9E4DA'), .12))
    return bg


def shifted(mask, dx, dy):
    return ImageChops.offset(mask, dx, dy)


def crest_layer(bg):
    crest = Image.open(BRAND / 'khumalo-crest.webp').convert('RGBA')
    h = int(S * .76)
    w = round(crest.width * h / crest.height)
    crest = crest.resize((w, h), Image.LANCZOS)
    ox, oy = (S - w) // 2, (S - h) // 2 + int(S * .01)
    full = Image.new('RGBA', (S, S), (0, 0, 0, 0)); full.paste(crest, (ox, oy), crest)
    m = full.split()[3]
    m = m.filter(ImageFilter.GaussianBlur(1.2))

    out = bg.copy()
    # soft shadow under the glass
    sh = shifted(m, 0, int(S * .022)).filter(ImageFilter.GaussianBlur(S * .03))
    out = Image.alpha_composite(out, Image.merge('RGBA', [*(Image.new('L', (S, S), 0),) * 3, sh.point(lambda v: v * .55)]))

    # the glass body: the background seen through it, blurred (frosted) and lifted
    frost = bg.filter(ImageFilter.GaussianBlur(S * .045))
    f = np.asarray(frost, np.float32)
    f[..., :3] = np.clip(f[..., :3] * 1.55 + 26, 0, 255)  # glass gathers light: brighter, same hue
    frost = Image.fromarray(f.astype(np.uint8), 'RGBA')
    # the crest's own colours, tinted lightly into the glass
    tint = full.copy(); tint.putalpha(255)
    body = Image.blend(frost, tint, .30)
    body.putalpha(m.point(lambda v: v * .92))
    out = Image.alpha_composite(out, body)

    # inner shade along the lower-right edge (thickness)
    inner = ImageChops.subtract(m, shifted(m, -int(S * .012), -int(S * .016))).filter(ImageFilter.GaussianBlur(S * .01))
    inner = ImageChops.multiply(inner, m)
    out = Image.alpha_composite(out, Image.merge('RGBA', [*(Image.new('L', (S, S), 10),) * 3, inner.point(lambda v: v * .55)]))

    # specular rim: light from the top left catching the edge
    rim = ImageChops.subtract(m, shifted(m, int(S * .0035), int(S * .0045)))
    rim = ImageChops.multiply(rim.filter(ImageFilter.GaussianBlur(S * .002)), m)
    out = Image.alpha_composite(out, Image.merge('RGBA', [*(Image.new('L', (S, S), 255),) * 3, rim.point(lambda v: min(255, v * 2.2))]))
    # a wider, fainter band of light just inside that edge (refraction)
    band = ImageChops.subtract(m, shifted(m, int(S * .03), int(S * .04))).filter(ImageFilter.GaussianBlur(S * .012))
    band = ImageChops.multiply(band, m.filter(ImageFilter.MinFilter(25)))  # only on the broad shield, not the thin shafts
    band = ImageChops.multiply(band, m).point(lambda v: v * .28)
    out = Image.alpha_composite(out, Image.merge('RGBA', [*(Image.new('L', (S, S), 255),) * 3, band]))
    # light caught by the far (lower-right) edge too, as real glass does
    back = ImageChops.subtract(m, shifted(m, -int(S * .003), -int(S * .004)))
    back = ImageChops.multiply(back.filter(ImageFilter.GaussianBlur(S * .002)), m).point(lambda v: v * .55)
    out = Image.alpha_composite(out, Image.merge('RGBA', [Image.new('L', (S, S), 233), Image.new('L', (S, S), 214), Image.new('L', (S, S), 180), back]))

    # gloss: a soft sheen over the upper part of the glass
    g = Image.new('L', (S, S), 0); d = ImageDraw.Draw(g)
    d.ellipse([S * .18, -S * .30, S * .86, S * .50], fill=255)
    g = g.filter(ImageFilter.GaussianBlur(S * .06))
    g = ImageChops.multiply(g, m).point(lambda v: v * .30)
    out = Image.alpha_composite(out, Image.merge('RGBA', [*(Image.new('L', (S, S), 255),) * 3, g]))
    return out


def tile_rim(img):
    """A soft top-lit sheen across the tile (iOS draws the rounded edge itself)."""
    # overall top-lit sheen across the tile
    y = np.linspace(1, 0, S, dtype=np.float32)[:, None] ** 3
    sheen = Image.fromarray((np.broadcast_to(y, (S, S)) * 255 * .07).astype(np.uint8), 'L')
    return Image.alpha_composite(img, Image.merge('RGBA', [*(Image.new('L', (S, S), 255),) * 3, sheen]))


def main():
    img = tile_rim(crest_layer(background())).convert('RGB')  # iOS needs an opaque square; it rounds the corners itself
    for size, name in [(180, 'apple-touch-icon.png'), (167, 'apple-touch-icon-167.png'), (152, 'apple-touch-icon-152.png'), (1024, '../../../tools/apple-touch-icon-1024.png')]:
        img.resize((size, size), Image.LANCZOS).save(BRAND / name, optimize=True)
        print('wrote', name)


if __name__ == '__main__':
    main()
