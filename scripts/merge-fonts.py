"""Merges the Japanese characters this site uses into two small files per weight.

Optional: only for a faster first load. Characters added later still work, from the
original font slices (see fonts.ts). Run again after large text changes:
    python3 -m venv .venv && .venv/bin/pip install fonttools brotli
    .venv/bin/python scripts/merge-fonts.py
"""
import json, os, re, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from fontTools import merge, subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FACES = [('kaisei-tokumin', 700), ('zen-kaku-gothic-new', 400), ('zen-kaku-gothic-new', 500), ('zen-kaku-gothic-new', 700)]
JA = re.compile(r'[\u2e80-\u9fff\uff00-\uffef]')

def sources():
    return {p: p.read_text() for p in (ROOT / 'src').rglob('*') if p.suffix in ('.ts', '.tsx')}

def groups():
    """'pt' holds the ornamental kanji the Portuguese pages show; 'ja' holds everything else."""
    src = sources()
    pt = (ROOT / 'public/db.json').read_text() + src[ROOT / 'src/lib/router.ts'] + src[ROOT / 'src/ui/Passage.tsx']
    for text in src.values():
        for m in re.findall(r'lang="ja"[^>]*>([^<]+)<|\bja="([^"]+)"|stamp: ([^;,]+)|data-kind="([^"]+)"|t\("[^"]*?([\u3400-\u9fff]+)[^"]*", "', text):
            pt += ''.join(m)
    small = set(JA.findall(pt))
    everything = set(c for c in ''.join(src.values()) + (ROOT / 'public/db.ja.json').read_text() + '年月日曜火水木金土元号令和' if ord(c) > 0x7f)
    return {'pt': small, 'ja': everything - small}

def build(job):
    font, weight, group, chars = job
    want, parts = {ord(c) for c in chars}, []
    with tempfile.TemporaryDirectory() as tmp:
        for face in (ROOT / f'node_modules/@fontsource/{font}/{weight}.css').read_text().split('@font-face')[1:]:
            file = re.search(r'files/([^)\'"]+\.woff2)', face)[1]
            if re.search(r'-(latin|latin-ext|cyrillic)-\d', file):
                continue
            t = TTFont(ROOT / f'node_modules/@fontsource/{font}/files/{file}')
            keep = want & set(t.getBestCmap())
            if not keep:
                continue
            want -= keep
            o = subset.Options(layout_features=['*'], hinting=False, notdef_outline=True)
            s = subset.Subsetter(o)
            s.populate(unicodes=keep)
            s.subset(t)
            t.flavor = None
            parts.append(f'{tmp}/{len(parts)}.ttf')
            t.save(parts[-1])
        out = merge.Merger().merge(parts)
        out.flavor = 'woff2'
        name = f'{font}-{weight}-{group}.woff2'
        out.save(ROOT / 'src/fonts' / name)
        return name, ''.join(sorted(map(chr, out.getBestCmap())))

if __name__ == '__main__':
    (ROOT / 'src/fonts').mkdir(exist_ok=True)
    jobs = [(f, w, g, c) for f, w in FACES for g, c in groups().items()]
    with ProcessPoolExecutor(4) as pool:
        done = dict(pool.map(build, jobs))
    (ROOT / 'src/fonts/merged.json').write_text(json.dumps(done, ensure_ascii=False, indent=1))
    for name, chars in done.items():
        print(name, len(chars), 'characters,', (ROOT / 'src/fonts' / name).stat().st_size // 1024, 'KB')
