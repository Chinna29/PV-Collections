"""Makes item/<id>.html and item/<id>.jpg for every item in data/collection.json.

WhatsApp, Facebook and others read the page behind a link to draw its preview, and
they do not run JavaScript. Each small page gives them the item's title and photo,
then sends people on to the item in the gallery.

GitHub runs this on every push (see .github/workflows/static.yml), so new items are
covered without doing anything. The pages are published, not saved in the repo.

Usage: python tools/make_item_pages.py [site address] [output folder]
"""
import json, os, re, shutil, sys
from concurrent.futures import ThreadPoolExecutor
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SITE = ((sys.argv[1] if len(sys.argv) > 1 else '') or 'https://creatorsputy.art').rstrip('/').replace('http://', 'https://')
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'item'
WIDTH, HEIGHT, EDGE, GAP = 1200, 630, 36, 24
TYPES = {'coin': 'Coin', 'bimetal': 'Bimetal coin', 'paper': 'Paper note', 'polymer': 'Polymer note', 'hybrid': 'Hybrid note'}

try:
    from PIL import Image, ImageOps
except ImportError:
    Image = None
    print('::warning::Pillow is not installed, so previews use the small photos as they are.')


def type_of(item):
    """The same rule as typeOf in assets/js/data.js."""
    words = ' '.join(str(x) for x in (item.get('title'), item.get('material'), *(item.get('tags') or [])))
    sub = item.get('subtype')
    if item.get('type') == 'coin':
        return 'bimetal' if sub == 'bimetal' or re.search(r'\bbi-?metal', words, re.I) else 'coin'
    return 'hybrid' if sub == 'hybrid' or re.search(r'\bhybrid', words, re.I) else 'polymer' if sub == 'polymer' else 'paper'


def photos(item):
    """Front and back, as files that exist. Falls back to the small photo."""
    listed = item.get('images') or item.get('image') or []
    listed = listed if isinstance(listed, list) else [listed]
    paths = [p.get('url') if isinstance(p, dict) else p for p in listed][:2]
    found = [ROOT / p for p in paths if p and (ROOT / p).is_file()]
    small = item.get('thumbnail')
    return found or ([ROOT / small] if small and (ROOT / small).is_file() else [])


def picture(item, tone, target):
    """One 1200 x 630 JPEG with both sides. Returns its size, or None if there is no photo."""
    if Image is None:
        small = item.get('thumbnail')
        if not small or not (ROOT / small).is_file():
            return None
        shutil.copyfile(ROOT / small, target)
        return ()
    shots = []
    for path in photos(item):
        try:
            with Image.open(path) as im:
                im.draft('RGB', (WIDTH, WIDTH))   # reads big photos at a smaller size, much faster
                im = ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((WIDTH, WIDTH))
                shots.append(im)
        except OSError as e:
            print(f'::warning::Could not read {path.name}: {e}')
    if not shots:
        return None
    n, w, h = len(shots), WIDTH - EDGE * 2, HEIGHT - EDGE * 2
    fit = lambda bw, bh: [min(bw / s.width, bh / s.height) for s in shots]
    area = lambda ks: sum(k * k * s.width * s.height for k, s in zip(ks, shots))
    down, across = fit(w, (h - GAP * (n - 1)) / n), fit((w - GAP * (n - 1)) / n, h)
    # One above the other stays whole when an app crops the preview to a square.
    stacked = area(across) < 1.4 * area(down)
    sizes = [(round(s.width * k), round(s.height * k)) for s, k in zip(shots, down if stacked else across)]
    base = [int(tone[i:i + 2], 16) for i in (1, 3, 5)] if tone else [187] * 3
    page = Image.new('RGB', (WIDTH, HEIGHT), tuple(round(255 * .66 + c * .34) for c in base))
    at = ((HEIGHT if stacked else WIDTH) - sum(s[stacked] for s in sizes) - GAP * (n - 1)) // 2
    for shot, (sw, sh) in zip(shots, sizes):
        page.paste(shot.resize((sw, sh), Image.LANCZOS), ((WIDTH - sw) // 2, at) if stacked else (at, (HEIGHT - sh) // 2))
        at += (sh if stacked else sw) + GAP
    page.save(target, 'JPEG', quality=82, optimize=True)
    return WIDTH, HEIGHT


def page(item, countries, size):
    ident = quote(item['id'], safe='')
    title, country = item.get('title') or item['id'], item.get('country') or ''
    kind = TYPES[type_of(item)]
    about = ', '.join(str(x) for x in (kind, '' if country.lower() in title.lower() else country, item.get('year')) if x)
    about += f'. From PV Collection: coins and banknotes from {countries} countries.'
    t, d, url = escape(title), escape(about), f'{SITE}/item/{ident}.html'
    image = ''
    if size is not None:
        src = f'{SITE}/item/{ident}.jpg'
        image = f'\n<meta property="og:image" content="{src}">\n<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:alt" content="{t}">\n<meta name="twitter:card" content="summary_large_image">'
        if size:
            image += f'\n<meta property="og:image:width" content="{size[0]}">\n<meta property="og:image:height" content="{size[1]}">'
    go = f'../#item={ident}'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t} | PV Collection</title>
<meta name="description" content="{d}">
<meta property="og:site_name" content="PV Collection">
<meta property="og:type" content="website">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">{image}
<script>location.replace('{go}');</script>
</head>
<body><p><a href="{go}">See {t} in PV Collection</a></p></body>
</html>
'''


def main():
    items = json.loads((ROOT / 'data/collection.json').read_text(encoding='utf-8'))['items']
    try:
        tones = json.loads((ROOT / 'data/tones.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        tones = {}
    countries = len({i.get('country') for i in items if i.get('country')})
    OUT.mkdir(parents=True, exist_ok=True)

    def make(item):
        name = item.get('id') or ''
        if not name or '/' in name or '\\' in name or name.startswith('.'):
            print(f'::warning::Skipped an item with an unusable id: {name!r}')
            return None
        try:
            tone = item.get('tone') or tones.get(item.get('thumbnail')) or []
            size = picture(item, tone[2] if len(tone) > 2 else '', OUT / f'{name}.jpg')
        except Exception as e:   # one bad photo must not stop the others
            print(f'::warning::No preview picture for {name}: {e}')
            size = None
        (OUT / f'{name}.html').write_text(page(item, countries, size), encoding='utf-8')
        return size is not None

    with ThreadPoolExecutor(os.cpu_count()) as pool:
        done = list(pool.map(make, items))
    print(f'Made {sum(d is not None for d in done)} item pages, {done.count(True)} with a picture.')


if __name__ == '__main__':
    main()
