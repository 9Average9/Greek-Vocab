"""Reading plan trail: turn the painted pictures into the app's files.

Input: a folder with the nine painted lands (law.png ... summit.png, 942x1672) and
the cut-out pieces (stone, gold, done, flag, clouds, g-crouch, g-jump, g-land,
g-cheer .png, transparent), plus track.json (the road's left and right edge on
each row of each land).
Output: assets/trail/*.webp and js/data/trail-roads.js.

Run: python3 scripts/build-trail-art.py <folder>
"""
import json, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets/trail')
W, H, STEP = 942, 1672, 8
LANDS = ['law', 'history', 'poetry', 'major', 'minor', 'gospels', 'acts', 'revelation', 'summit']
os.makedirs(OUT, exist_ok=True)

for k in LANDS:
    Image.open(f'{SRC}/{k}.png').convert('RGB').save(f'{OUT}/{k}.webp', quality=60, method=6)
for k, w in dict(stone=216, gold=216, done=216, flag=300, clouds=1300).items():
    im = Image.open(f'{SRC}/{k}.png')
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{OUT}/{k}.webp', quality=86, method=6)
for k in ('crouch', 'jump', 'land', 'cheer'):  # one scale, so the guide never changes size
    im = Image.open(f'{SRC}/g-{k}.png')
    im.resize((round(im.width * .6), round(im.height * .6)), Image.LANCZOS).save(f'{OUT}/guide-{k}.webp', quality=88, method=6)

track = json.load(open(f'{SRC}/track.json'))
roads = {}
for k in LANDS:
    t = {int(y): v for y, v in track[k].items()}
    if k == 'summit':  # the last stretch opens onto the flat top
        t = {y: v for y, v in t.items() if y >= 540}
        for y, c in ((524, 520), (505, 496), (488, 478), (470, 470)):
            t[y] = (c - 44, c + 44)
    yy = np.array(sorted(t)); ys = np.arange(H)
    soft = lambda v: np.convolve(np.pad(v, 7, 'edge'), np.ones(15) / 15, 'valid')
    l = np.interp(ys, yy, [t[y][0] for y in yy]); r = np.interp(ys, yy, [t[y][1] for y in yy])
    c, w = soft((l + r) / 2), soft((r - l) / 2)
    spans = ((1250, 1500), (1020, 1240), (800, 1010), (610, 780)) if k == 'summit' else \
            ((1330, 1560), (1090, 1320), (820, 1060), (560, 800), (300, 540), (70, 290))
    bends = []
    for a, b in spans:  # each bend: where the road swings furthest out
        s = c[a:b]; bends.append(a + int(np.argmax(np.abs(s - (s[0] + s[-1]) / 2))))
    roads[k] = dict(c=[round(float(v)) for v in c[::STEP]], w=[round(float(v)) for v in w[::STEP]], b=bends)
with open(os.path.join(ROOT, 'js/data/trail-roads.js'), 'w') as f:
    f.write('// Where the road runs in each painted land of the reading plan trail: its middle\n'
            '// (c) and half its width (w) every 8 rows from the top of the 942x1672 picture,\n'
            '// and the rows of its bends from the bottom up (b). Built by\n'
            '// scripts/build-trail-art.py; don\'t edit.\n'
            'const RPT_ROADS = {\n' + ',\n'.join(f'  {k}: {json.dumps(v, separators=(",", ":"))}' for k, v in roads.items()) + '\n};\n')
for k, v in roads.items(): print(k, v['b'], [v['c'][b // 8] for b in v['b']])
