"""App icons: the black KHUMALO wordmark on plain white.
    python3 tools/make_icons.py
Phones cache home-screen icons by file name, so a new design gets new file names."""
import pathlib, base64, io
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent; B = root / 'public/assets/brand'
alpha = Image.open(B / 'khumalo-wordmark.png').convert('RGBA').split()[3]
BG = (255, 255, 255, 255); FG = (0, 0, 0, 255)
def mark(width, fg=FG):
    h = round(alpha.height * width / alpha.width)
    m = Image.new('RGBA', (width, h), fg); m.putalpha(alpha.resize((width, h), Image.LANCZOS)); return m
def icon(size, frac):
    im = Image.new('RGBA', (size, size), BG); m = mark(round(size * frac))
    im.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2)); return im.convert('RGB')
icon(192, .78).save(B / 'icon-w-192.png', optimize=True)
icon(512, .78).save(B / 'icon-w-512.png', optimize=True)
icon(512, .60).save(B / 'icon-w-maskable-512.png', optimize=True)   # inside the maskable safe zone
icon(180, .78).save(B / 'icon-wordmark-white-180.png', optimize=True)  # iPhone home screen
fav = [icon(s, .90) for s in (16, 32, 48)]
fav[2].save(root / 'public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
b = io.BytesIO(); icon(64, .90).save(b, 'PNG')
(B / 'icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,' + base64.b64encode(b.getvalue()).decode() + '"/></svg>')
print('icons written')
