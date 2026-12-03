# Hebrew Old Testament word-by-word English, transliteration and parsing for
# every word of the app's Hebrew text (rhema-ot-hebrew.js, OSHB/WLC).
#
# Source: the Berean Bible translation tables (bereanbible.com/bsb_tables.xlsx,
# freely usable with attribution) — the same tables the Greek side uses. Each
# Hebrew word there carries the Berean Standard Bible's English for that exact
# spot ("In the beginning", "created", "the heavens"), a transliteration
# (bə·rê·šîṯ) and a parsing ("V-Qal-Perf-3ms").
#
# Both texts are the Westminster Leningrad Codex, so the words are lined up by
# their consonants, book by book, in Hebrew order (difflib alignment; anything
# that doesn't match stays empty rather than guessed).
#
# Output: data/hebrew-interlinear/<BOOK>.json
#   { "<chapter>": { "<verse>": [ [english, translit, parsing] | null, ... ] } }
# one entry per word of rhema-ot-hebrew.js in the same order (MT numbering).
#
#   1. python3 scripts/extract-bsb-tables.py bsb_tables.xlsx hebrew_rows.jsonl
#   2. python3 scripts/build-hebrew-interlinear.py hebrew_rows.jsonl
import json, os, re, subprocess, sys, difflib
from collections import defaultdict

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
rows_path = sys.argv[1]

BOOKS = {
  'Genesis': 'GEN', 'Exodus': 'EXO', 'Leviticus': 'LEV', 'Numbers': 'NUM', 'Deuteronomy': 'DEU', 'Joshua': 'JOS',
  'Judges': 'JDG', 'Ruth': 'RUT', '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Kings': '1KI', '2 Kings': '2KI',
  '1 Chronicles': '1CH', '2 Chronicles': '2CH', 'Ezra': 'EZR', 'Nehemiah': 'NEH', 'Esther': 'EST', 'Job': 'JOB',
  'Psalm': 'PSA', 'Psalms': 'PSA', 'Proverbs': 'PRO', 'Ecclesiastes': 'ECC', 'Song of Solomon': 'SNG', 'Song of Songs': 'SNG',
  'Isaiah': 'ISA', 'Jeremiah': 'JER', 'Lamentations': 'LAM', 'Ezekiel': 'EZK', 'Daniel': 'DAN', 'Hosea': 'HOS',
  'Joel': 'JOL', 'Amos': 'AMO', 'Obadiah': 'OBA', 'Jonah': 'JON', 'Micah': 'MIC', 'Nahum': 'NAM', 'Habakkuk': 'HAB',
  'Zephaniah': 'ZEP', 'Haggai': 'HAG', 'Zechariah': 'ZEC', 'Malachi': 'MAL',
}
def cons(s):
    # consonants only (no vowels, accents, maqaf, sof pasuq), final forms folded
    s = re.sub(r'[^א-ת]', '', s or '')
    return s.translate(str.maketrans('ךםןףץ', 'כמנפצ'))

def clean_eng(e):
    # '-' = no separate English word; '. . .' = rendered with a neighboring
    # word; 'vvv' = a Berean placeholder. All three mean "no English here".
    # A few cells carry the table's own page markup ('<p class=|indent2|>'),
    # and some a stray space before a comma ('1 ,700'); both are dropped.
    e = re.sub(r'<[^>]*>', ' ', e or '')
    e = re.sub(r'\s+', ' ', e).strip()
    e = re.sub(r'(\S)\s+([,;:])', r'\1\2', e)
    return '' if e in ('-', '–', '—', '', '. . .', '...', '…', 'vvv') else e

# 1) Berean rows by book, in Hebrew order
by_book = defaultdict(list)
with open(rows_path, encoding='utf-8') as f:
    for line in f:
        heb_sort, verse, surface, translit, parse_s, parse_l, strongs, eng = json.loads(line)
        m = re.match(r'^(.*) (\d+):(\d+)$', verse or '')
        if not m or m.group(1) not in BOOKS: continue
        by_book[BOOKS[m.group(1)]].append((int(heb_sort or 0), cons(surface), clean_eng(eng), (translit or '').strip(), (parse_s or '').strip()))

# 2) the app's Hebrew text
heb = json.loads(subprocess.check_output(['node', '--max-old-space-size=4000', '-e', '''
const vm=require('vm'),fs=require('fs');const c={window:{}};vm.createContext(c);
vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),c);process.stdout.write(JSON.stringify(c.window.RhemaHebrewOT.text));
''', R + 'rhema-ot-hebrew.js']))

# The Berean's parsing column runs one word behind its own Hebrew in a few
# verses (a two-part name split over two rows took one parsing too many or too
# few). Checked word by word against the OSHB morphology: in each verse the
# words from..to take the parsing of the row before; the words in `blank`
# have none of their own there and fall back to the OSHB parsing.
#   (book, chapter, verse): (from, to, blank)
PARSE_SHIFTS = {
    ('GEN', '31', '47'): (5, 7, [4]),
    ('DEU', '2', '14'): (5, 25, [4]),
    ('DEU', '4', '3'): (8, 13, [7, 14]),
    ('DEU', '5', '29'): (2, 7, [1]),
    ('1CH', '9', '39'): (15, 17, [14]),
    ('JER', '52', '31'): (17, 28, [16]),
}
# Where a ketiv/qere pair spans two words, one Berean row covers both, and
# which word it belongs on can't be read off the letters: the verb, not the
# pronoun (Neh 2:13 hēm pərūṣîm, "had been broken down").
KQ_LAST = {('NEH', '2', '13')}

def flags(w):
    return w[4] if len(w) > 4 and isinstance(w[4], str) else ''

OUT = os.environ.get('RHEMA_OUT_DIR') or (R + 'data/hebrew-interlinear')
os.makedirs(OUT, exist_ok=True)
total = matched = 0
report = []
for book, chapters in heb.items():
    toks = []
    for c in sorted(chapters, key=int):
        for v in sorted(chapters[c], key=int):
            for i, w in enumerate(chapters[c][v]):
                toks.append((c, v, i, cons(w[0]), flags(w)))
    rows = sorted(by_book.get(book, []), key=lambda r: r[0])
    a = [t[3] for t in toks]
    b = [r[1] for r in rows]
    out = {}
    for c in chapters:
        out[c] = {v: [None] * len(chapters[c][v]) for v in chapters[c]}
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    at = {}  # token index -> row index
    m = 0
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal' or (tag == 'replace' and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                at[i1 + k] = j1 + k
                m += 1
    # Ketiv / qere. The text gives the written form unpointed (ketiv, flag k)
    # and right after it the form to read, pointed (qere, flag q); what's read
    # is what the Berean's English, sound and parsing describe, and the reader
    # shows only the qere. The Berean has one row per word of the reading,
    # lined up with whichever letters matched, so its rows for the whole pair
    # (everything between the matched words on either side) go onto the qere
    # words, in order. Ketiv words keep nothing; nor does a ketiv with no qere
    # (flag w, written but not read).
    kq = 0
    t = 0
    while t < len(toks):
        if not ('k' in toks[t][4] or 'w' in toks[t][4]):
            t += 1
            continue
        c, v = toks[t][0], toks[t][1]
        K = []
        while t < len(toks) and toks[t][:2] == (c, v) and ('k' in toks[t][4] or 'w' in toks[t][4]):
            K.append(t); t += 1
        Q = []
        while t < len(toks) and toks[t][:2] == (c, v) and 'q' in toks[t][4]:
            Q.append(t); t += 1
        grp = K + Q
        # rows between the matched words right before and after the pair (both
        # must be matched, so a neighbor's unmatched row can't be pulled in)
        lo = at.get(grp[0] - 1) if grp[0] > 0 else -1
        hi = at.get(grp[-1] + 1) if grp[-1] + 1 < len(toks) else len(rows)
        if lo is not None and hi is not None and hi - lo - 1 <= 4:
            got = list(range(lo + 1, hi))
        else:
            got = sorted(at[x] for x in grp if x in at)
        for x in grp:
            at.pop(x, None)
        if not Q:
            # Jer 51:3 'al yidrōḵ yidrōḵ: the row read with the written-only
            # word belongs to the same word just before it, if that has none.
            p = grp[0] - 1
            if got and p >= 0 and toks[p][:2] == (c, v) and toks[p][3] == toks[grp[0]][3] and not (p in at and rows[at[p]][2]):
                at[p] = got[-1]
                out[c][v][toks[p][2]] = [rows[got[-1]][2], rows[got[-1]][3], rows[got[-1]][4]]
            continue
        rs = [rows[j] for j in got]
        if len(rs) == len(Q):
            vals = [[r[2], r[3], r[4]] for r in rs]
        elif len(rs) > len(Q):
            # more Berean words than qere words: the last qere word takes the rest
            head = [[r[2], r[3], r[4]] for r in rs[:len(Q) - 1]]
            rest = rs[len(Q) - 1:]
            vals = head + [[' '.join(r[2] for r in rest if r[2]), '·'.join(r[3].strip('-') for r in rest if r[3]), '']]
        else:
            # fewer: the English sits on one qere word; its parsing spoke for
            # the pair, so each word falls back to its own OSHB parsing
            vals = [None] * len(Q)
            for k, r in enumerate(rs):
                slot = len(Q) - len(rs) + k if (book, c, v) in KQ_LAST else k
                vals[slot] = [r[2], r[3], '']
        for x, val in zip(Q, vals):
            out[c][v][toks[x][2]] = val
            if val is not None:
                at[x] = -1
        kq += 1
    for x, j in at.items():
        if j >= 0:
            c, v, i = toks[x][:3]
            out[c][v][i] = [rows[j][2], rows[j][3], rows[j][4]]
    for (bk, c, v), (fr, to, blank) in PARSE_SHIFTS.items():
        if bk != book: continue
        ov = out[c][v]
        old = [x[2] if x else '' for x in ov]
        for i in range(fr, to + 1):
            if ov[i]: ov[i][2] = old[i - 1]
        for i in blank:
            if ov[i]: ov[i][2] = ''
    report.append(f'(k/q {kq})')
    total += len(toks); matched += m
    report.append(f'{book} {m}/{len(toks)}')
    with open(os.path.join(OUT, f'{book}.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print(' '.join(report), file=sys.stderr)
print(f'matched {matched}/{total} = {matched / max(total, 1):.4f}', file=sys.stderr)
