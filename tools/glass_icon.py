#!/usr/bin/env python3
"""Make the iPhone/iPad home-screen icon: a glowing white crest on a dark frosted-glass tile
(iOS 26 Liquid Glass style).

Only the apple-touch-icon uses this; Android and browsers keep the flat crest
(icon-192/512 and the maskable icon in site.webmanifest).

    python3 tools/glass_icon.py      # writes public/assets/brand/apple-touch-icon*.png
"""
import pathlib
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRAND = ROOT / 'public' / 'assets' / 'brand'
S = 1024                      # work large, scale down at the end
R = int(S * .2237)            # iOS icon corner radius
TOP, BOTTOM = (34, 31, 70), (10, 9, 28)      # deep indigo glass
GLOW = (214, 208, 255)                        # cool white-violet light


def rgba(color, alpha_img):
    return Image.merge('RGBA', [Image.new('L', (S, S), c) for c in color] + [alpha_img])


def tile():
    y = np.linspace(0, 1, S, dtype=np.float32)[:, None, None]
    g = np.array(TOP, np.float32) * (1 - y) + np.array(BOTTOM, np.float32) * y
    img = Image.fromarray(np.broadcast_to(g, (S, S, 3)).astype(np.uint8), 'RGB').convert('RGBA')
    # soft light pooled behind the crest
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    d = np.sqrt((xx - S * .5) ** 2 + ((yy - S * .48) * .85) ** 2) / (S * .46)
    img = Image.alpha_composite(img, rgba((72, 64, 150), Image.fromarray((np.clip(1 - d, 0, 1) ** 2 * 150).astype(np.uint8), 'L')))
    return img


def edge_light(img):
    """The glowing inner edge of the glass, brightest at the top, like light caught in the bezel."""
    m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], R, fill=255)
    for inset, blur, strength in [(10, 3, 1.0), (10, 26, .55)]:
        inner = Image.new('L', (S, S), 0)
        ImageDraw.Draw(inner).rounded_rectangle([inset, inset, S - 1 - inset, S - 1 - inset], R - inset, fill=255)
        ring = ImageChops.subtract(m, inner).filter(ImageFilter.GaussianBlur(blur))
        ring = ImageChops.multiply(ring, inner.filter(ImageFilter.GaussianBlur(1)) if blur > 10 else m)
        fade = (np.linspace(1, .35, S, dtype=np.float32)[:, None] * np.ones((1, S), np.float32))
        a = np.asarray(ring, np.float32) * fade * strength
        img = Image.alpha_composite(img, rgba(GLOW, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'L')))
    # frosted sheen over the upper half of the glass
    sheen = (np.linspace(1, 0, S, dtype=np.float32)[:, None] ** 2.2 * np.ones((1, S), np.float32)) * 255 * .07
    return Image.alpha_composite(img, rgba((255, 255, 255), Image.fromarray(sheen.astype(np.uint8), 'L')))


def crest_mask():
    """The crest as one white shape, with the shield's dark markings cut out (like the bite in an apple)."""
    c = Image.open(BRAND / 'khumalo-crest.webp').convert('RGBA')
    h = int(S * .64); w = round(c.width * h / c.height)
    c = c.resize((w, h), Image.LANCZOS)
    a = np.asarray(c, np.float32)
    lum = a[..., :3] @ np.array([.299, .587, .114], np.float32)
    keep = np.clip((lum - 45) / 30, 0, 1)          # dark markings become holes
    alpha = a[..., 3] * keep
    m = Image.new('L', (S, S), 0)
    m.paste(Image.fromarray(alpha.astype(np.uint8), 'L'), ((S - w) // 2, (S - h) // 2))
    return m


def crest(img):
    m = crest_mask()
    # layered glow, wide to tight
    for blur, strength in [(80, .5), (30, .6), (8, .45)]:
        img = Image.alpha_composite(img, rgba(GLOW, m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v, s=strength: v * s)))
    # the crest itself: white, cooling slightly towards the bottom
    y = np.linspace(0, 1, S, dtype=np.float32)[:, None, None]
    col = np.array((255, 255, 255), np.float32) * (1 - y) + np.array((232, 228, 255), np.float32) * y
    body = Image.fromarray(np.broadcast_to(col, (S, S, 3)).astype(np.uint8), 'RGB').convert('RGBA')
    body.putalpha(m)
    return Image.alpha_composite(img, body)


def main():
    img = crest(edge_light(tile())).convert('RGB')  # opaque square: iOS rounds the corners itself
    for size, path in [(180, BRAND / 'apple-touch-icon.png'), (167, BRAND / 'apple-touch-icon-167.png'),
                       (152, BRAND / 'apple-touch-icon-152.png'), (1024, ROOT / 'tools' / 'apple-touch-icon-1024.png')]:
        img.resize((size, size), Image.LANCZOS).save(path, optimize=True)
        print('wrote', path.relative_to(ROOT))


if __name__ == '__main__':
    main()
