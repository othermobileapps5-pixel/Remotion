#!/usr/bin/env python3
"""graf.py — Graphify'ga o'xshash kichik kod grafi (tekin, paketsiz, limitsiz).

Butun kodni o'qimasdan savolga qisqa javob beradi:
  python3 scripts/graf.py find  NOM        # NOM qayerda e'lon qilingan
  python3 scripts/graf.py callers NOM      # NOM qayerlarda ishlatiladi (fayl:qator)
  python3 scripts/graf.py deps  FAYL       # fayl nimani import qiladi va uni kim import qiladi
  python3 scripts/graf.py impact FAYL|NOM  # o'zgarsa qaysi fayllarga ta'sir qiladi (zanjir bo'ylab)
  python3 scripts/graf.py tests NOM|FAYL   # bog'liq testlar
  python3 scripts/graf.py search SO'Z      # nomlar ichidan qidirish
Faqat Python standart kutubxonasi. Regex asosida — taxminiy, lekin tez.
"""
import json
import os
import re
import subprocess
import sys
from collections import defaultdict

ROOT = os.getcwd()
EXT = ('.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py')
SKIP = ('node_modules', 'dist', 'build', '.expo', 'android', 'ios', 'out', 'vendor', 'ext')
MAX = 25

DEF_JS = re.compile(r'^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?\s+([A-Za-z0-9_$]+)|class\s+([A-Za-z0-9_$]+)|(?:const|let)\s+([A-Za-z0-9_$]+)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\(|function|[A-Za-z0-9_$]+\s*=>|React\.|memo\(|forwardRef\()|(?:type|interface|enum)\s+([A-Za-z0-9_$]+))', re.M)
DEF_CJS = re.compile(r'^\s*(?:module\.)?exports\.([A-Za-z0-9_$]+)\s*=', re.M)
DEF_PY = re.compile(r'^(?:async\s+)?(?:def|class)\s+([A-Za-z0-9_]+)', re.M)
IMP_JS = re.compile(r'''(?:import\s[^'"]*?from\s*|import\s*\(\s*|require\(\s*|export\s[^'"]*?from\s*)['"]([^'"]+)['"]''')
IMP_PY = re.compile(r'^\s*(?:from\s+([.\w]+)\s+import|import\s+([.\w]+))', re.M)
WORD = re.compile(r'[A-Za-z_$][A-Za-z0-9_$]*')


def files():
    try:
        out = subprocess.check_output(['git', 'ls-files'], text=True, cwd=ROOT).splitlines()
    except Exception:
        out = [os.path.relpath(os.path.join(d, f), ROOT) for d, ds, fs in os.walk(ROOT) for f in fs]
    return [p for p in out if p.endswith(EXT) and not any(s in p.split('/') for s in SKIP)]


def alias_roots():
    """tsconfig 'paths' dagi '@/*' kabi taxalluslar."""
    roots = {}
    for p in subprocess.check_output(['git', 'ls-files', '*tsconfig.json'], text=True, cwd=ROOT).splitlines():
        try:
            txt = re.sub(r'//.*', '', open(os.path.join(ROOT, p), encoding='utf-8').read())
            cfg = json.loads(re.sub(r',\s*([}\]])', r'\1', txt))
        except Exception:
            continue
        base = os.path.join(os.path.dirname(p), (cfg.get('compilerOptions') or {}).get('baseUrl', '.'))
        for k, v in ((cfg.get('compilerOptions') or {}).get('paths') or {}).items():
            if k.endswith('/*') and v:
                roots[k[:-1]] = os.path.normpath(os.path.join(base, v[0].rstrip('*')))
    return roots


def resolve(src, spec, known, aliases):
    if spec.startswith('.'):
        base = os.path.normpath(os.path.join(os.path.dirname(src), spec))
    else:
        base = None
        for a, d in aliases.items():
            if spec.startswith(a):
                base = os.path.normpath(os.path.join(d, spec[len(a):]))
        if base is None:
            return None
    for c in (base, *(base + e for e in EXT), *(os.path.join(base, 'index' + e) for e in EXT)):
        if c in known:
            return c
    return None


def build():
    fl = files()
    known = set(fl)
    aliases = alias_roots() if os.path.exists(os.path.join(ROOT, '.git')) else {}
    defs = defaultdict(list)      # nom -> [(fayl, qator)]
    imports = defaultdict(set)    # fayl -> {fayl}
    texts = {}
    for p in fl:
        try:
            t = open(os.path.join(ROOT, p), encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        texts[p] = t
        if p.endswith('.py'):
            for m in DEF_PY.finditer(t):
                defs[m.group(1)].append((p, t.count('\n', 0, m.start(1)) + 1))
            for m in IMP_PY.finditer(t):
                mod = (m.group(1) or m.group(2) or '').replace('.', '/')
                for c in (mod + '.py', os.path.join(os.path.dirname(p), mod.lstrip('/') + '.py')):
                    if c in known:
                        imports[p].add(c)
        else:
            for m in DEF_JS.finditer(t):
                gi = next(i for i, g in enumerate(m.groups(), 1) if g)
                defs[m.group(gi)].append((p, t.count('\n', 0, m.start(gi)) + 1))
            for m in DEF_CJS.finditer(t):
                defs[m.group(1)].append((p, t.count('\n', 0, m.start(1)) + 1))
            for spec in IMP_JS.findall(t):
                r = resolve(p, spec, known, aliases)
                if r:
                    imports[p].add(r)
    importers = defaultdict(set)
    for a, bs in imports.items():
        for b in bs:
            importers[b].add(a)
    return fl, defs, imports, importers, texts


def is_test(p):
    return bool(re.search(r'(^|/)(tests?|__tests__)/|\.(test|spec)\.', p))


def uses(name, texts, defs):
    pat = re.compile(r'(?<![A-Za-z0-9_$.])' + re.escape(name) + r'(?![A-Za-z0-9_$])')
    home = {(f, l) for f, l in defs.get(name, [])}
    hits = []
    for p, t in texts.items():
        if name not in t:
            continue
        for i, line in enumerate(t.splitlines(), 1):
            if pat.search(line) and (p, i) not in home and not line.lstrip().startswith(('import ', '//', '#', '*')):
                hits.append((p, i, line.strip()[:100]))
    return hits


def target_files(arg, fl, defs):
    if arg in fl:
        return [arg]
    m = [p for p in fl if p.endswith('/' + arg) or p.endswith(arg)]
    if m:
        return m[:3]
    return sorted({f for f, _ in defs.get(arg, [])})


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return
    cmd, arg = sys.argv[1], sys.argv[2]
    fl, defs, imports, importers, texts = build()
    if cmd == 'find':
        hits = defs.get(arg, [])
        print('\n'.join(f'{f}:{l}' for f, l in hits) or f"'{arg}' topilmadi (search bilan urinib ko'ring)")
    elif cmd == 'search':
        q = arg.lower()
        res = sorted(n for n in defs if q in n.lower())[:MAX]
        for n in res:
            f, l = defs[n][0]
            print(f'{n}  →  {f}:{l}')
    elif cmd == 'callers':
        hits = uses(arg, texts, defs)
        for p, i, s in hits[:MAX]:
            print(f'{p}:{i}  {s}')
        if len(hits) > MAX:
            print(f'… yana {len(hits) - MAX} ta')
        if not hits:
            print('Ishlatilgan joy topilmadi')
    elif cmd == 'deps':
        for p in target_files(arg, fl, defs):
            print(f'## {p}')
            print('import qiladi:  ' + (', '.join(sorted(imports[p])) or '—'))
            print('uni import qiladi: ' + (', '.join(sorted(importers[p])) or '—'))
    elif cmd == 'impact':
        start = target_files(arg, fl, defs)
        seen, frontier, depth = set(start), list(start), 0
        while frontier and depth < 4:
            depth += 1
            nxt = []
            for f in frontier:
                for g in importers[f]:
                    if g not in seen:
                        seen.add(g)
                        nxt.append(g)
                        print(f'{"  " * (depth - 1)}↳ {g}{"  [test]" if is_test(g) else ""}')
            frontier = nxt
        if len(seen) == len(start):
            print("Boshqa fayllar bunga bog'liq emas")
    elif cmd == 'tests':
        tf = [p for p in fl if is_test(p)]
        files_ = set(target_files(arg, fl, defs))
        res = sorted({t for t in tf if imports[t] & files_ or re.search(r'\b' + re.escape(arg) + r'\b', texts.get(t, ''))})
        print('\n'.join(res) or 'Bog\'liq test topilmadi')
    else:
        print(__doc__)


if __name__ == '__main__':
    main()
