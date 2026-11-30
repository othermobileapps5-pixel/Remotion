#!/usr/bin/env python3
"""graf.py — Graphify'ga o'xshash kichik kod grafi (tekin, limitsiz).

Butun kodni o'qimasdan savolga qisqa javob beradi:
  python3 scripts/graf.py find    NOM          # NOM qayerda e'lon qilingan
  python3 scripts/graf.py callers NOM [FAYL]   # NOM qayerda chaqiriladi (import zanjiri bo'yicha)
  python3 scripts/graf.py deps    FAYL         # fayl nimani import qiladi va uni kim import qiladi
  python3 scripts/graf.py impact  FAYL|NOM     # o'zgarsa qaysi fayllarga ta'sir qiladi (zanjir bo'ylab)
  python3 scripts/graf.py tests   NOM|FAYL     # bog'liq testlar
  python3 scripts/graf.py search  SO'Z         # nomlar ichidan qidirish

Aniqlik: Python — o'zining `ast` tahlilchisi; TS/JS — TypeScript kompilyatorining parseri
(scripts/graf-ts.cjs, `typescript` paketi node_modules'da bo'lsa). U bo'lmasa — regex (taxminiy).
Izoh va matn ichidagi so'zlar hisobga olinmaydi, import taxalluslari (as), `import * as`,
`require`, barrel (`export * from`) kuzatiladi. Bir xil nomli ikki funksiya — `callers NOM FAYL`.
"""
import ast
import json
import os
import re
import shutil
import signal
import subprocess
import sys
from collections import defaultdict

ROOT = os.getcwd()
HERE = os.path.dirname(os.path.abspath(__file__))
EXT = ('.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py')
SKIP = ('node_modules', 'dist', 'build', '.expo', 'android', 'ios', 'out', 'vendor', 'ext')
MAX = 25
MODE = {'js': 'ast'}

DEF_JS = re.compile(r'^\s*(?:export\s+)?(default\s+)?(?:async\s+)?(?:function\*?\s+([A-Za-z0-9_$]+)|class\s+([A-Za-z0-9_$]+)|(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*(?::[^=]+)?=|(?:type|interface|enum)\s+([A-Za-z0-9_$]+))', re.M)
DEF_CJS = re.compile(r'^\s*(?:module\.)?exports\.([A-Za-z0-9_$]+)\s*=', re.M)
IMP_FROM = re.compile(r'''^\s*(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]''', re.M)
IMP_BARE = re.compile(r'''(?:^\s*import\s*|import\s*\(\s*)['"]([^'"]+)['"]''', re.M)
REQ = re.compile(r'''(?:const|let|var)\s+(\{[^}]*\}|[A-Za-z0-9_$]+)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)''')
REQ_ANY = re.compile(r'''require\(\s*['"]([^'"]+)['"]\s*\)''')
TOKEN = re.compile(r'[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)?')
STRIP = re.compile(r'//[^\n]*|/\*.*?\*/|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'', re.S)


class F:
    """Bitta fayl haqidagi ma'lumot."""
    __slots__ = ('defs', 'specs', 'binds', 'ns', 'reexports', 'uses', 'default')

    def __init__(self):
        self.defs = []        # (nom, qator)
        self.specs = []       # import qilingan yo'llar (xom)
        self.binds = []       # (mahalliy, spec, asl_nom)
        self.ns = []          # (mahalliy, spec)  — import * as X / const X = require()
        self.reexports = []   # (spec, asl_nom | '*', yangi_nom)
        self.uses = []        # (nom yoki 'x.y', qator)
        self.default = None   # default eksportning nomi


# ---------- fayllar va yo'llar ----------

def files():
    try:
        out = subprocess.check_output(['git', 'ls-files'], text=True, cwd=ROOT, stderr=subprocess.DEVNULL).splitlines()
    except Exception:
        out = [os.path.relpath(os.path.join(d, f), ROOT) for d, ds, fs in os.walk(ROOT) for f in fs]
    return [p for p in out if p.endswith(EXT) and not any(s in p.split('/') for s in SKIP)]


def alias_roots(fl_all):
    """tsconfig/jsconfig 'paths' dagi '@/*' kabi taxalluslar."""
    roots = {}
    for p in fl_all:
        if not p.endswith(('tsconfig.json', 'jsconfig.json')) or 'node_modules' in p:
            continue
        try:
            txt = re.sub(r'(?m)^\s*//.*$', '', open(os.path.join(ROOT, p), encoding='utf-8').read())
            cfg = json.loads(re.sub(r',\s*([}\]])', r'\1', txt))
        except Exception:
            continue
        co = cfg.get('compilerOptions') or {}
        base = os.path.join(os.path.dirname(p), co.get('baseUrl', '.'))
        for k, v in (co.get('paths') or {}).items():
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
    stem = re.sub(r'\.(js|jsx|mjs|cjs)$', '', base)  # TS'da './x.js' → x.ts
    for b in (base, stem):
        for c in (b, *(b + e for e in EXT), *(os.path.join(b, 'index' + e) for e in EXT)):
            if c in known:
                return c
    return None


def resolve_py(src, mod, level, known):
    parts = mod.split('.') if mod else []
    if level:
        d = os.path.dirname(src)
        for _ in range(level - 1):
            d = os.path.dirname(d)
        bases = [d]
    else:
        bases, d = [''], os.path.dirname(src)
        while True:  # fayl papkasi va uning ota papkalari (scripts/, backend/...)
            bases.append(d)
            if not d:
                break
            d = os.path.dirname(d)
    for b in bases:
        p = os.path.join(b, *parts) if parts else b
        for c in (p + '.py', os.path.join(p, '__init__.py')):
            c = os.path.normpath(c)
            if c in known:
                return c
    return None


# ---------- tahlil ----------

def parse_py(path, text):
    f = F()
    try:
        tree = ast.parse(text)
    except SyntaxError:
        return None
    for n in tree.body:
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            f.defs.append((n.name, n.lineno))
            if isinstance(n, ast.ClassDef):
                for m in n.body:
                    if isinstance(m, (ast.FunctionDef, ast.AsyncFunctionDef)):
                        f.defs.append((f'{n.name}.{m.name}', m.lineno))
        elif isinstance(n, ast.Assign):
            for t in n.targets:
                if isinstance(t, ast.Name) and t.id.isupper():
                    f.defs.append((t.id, n.lineno))
    for n in ast.walk(tree):
        if isinstance(n, ast.ImportFrom):
            spec = ('.' * n.level, n.module or '', n.level)
            f.specs.append(spec)
            for a in n.names:
                f.binds.append((a.asname or a.name, spec, a.name))
                sub = ('.' * n.level, f'{n.module}.{a.name}' if n.module else a.name, n.level)
                f.ns.append((a.asname or a.name, sub))  # from paket import modul
                f.specs.append(sub)
        elif isinstance(n, ast.Import):
            for a in n.names:
                spec = ('', a.name, 0)
                f.specs.append(spec)
                f.ns.append((a.asname or a.name.split('.')[0], spec))
        elif isinstance(n, ast.Name):
            f.uses.append((n.id, n.lineno))
        elif isinstance(n, ast.Attribute):
            if isinstance(n.value, ast.Name):
                f.uses.append((f'{n.value.id}.{n.attr}', n.lineno))
            else:
                f.uses.append(('.' + n.attr, n.lineno))
    return f


def ts_helper():
    for c in (os.path.join(HERE, 'graf-ts.cjs'), os.path.join(ROOT, 'scripts', 'graf-ts.cjs')):
        if os.path.exists(c):
            return c
    return None


def parse_js_ast(paths):
    helper, node = ts_helper(), shutil.which('node')
    if not (helper and node and paths):
        return None
    try:
        r = subprocess.run([node, helper], input='\n'.join(paths), capture_output=True, text=True, cwd=ROOT, timeout=300)
    except Exception:
        return None
    if r.returncode != 0:
        return None
    out = {}
    for p, d in json.loads(r.stdout).items():
        f = F()
        f.defs = [(x['name'], x['line']) for x in d['defs']]
        for i in d['imports']:
            f.specs.append(i['spec'])
            if 'ns' in i:
                f.ns.append((i['ns'], i['spec']))
            elif 'name' in i:
                f.binds.append((i['local'], i['spec'], i['name']))
        for x in d['reexports']:
            f.specs.append(x['spec'])
            f.reexports.append((x['spec'], '*' if x.get('all') else x['name'], '*' if x.get('all') else x['as']))
        f.uses = [tuple(u) for u in d['uses']]
        f.default = d.get('default')
        out[p] = f
    return out


def parse_js_regex(text):
    f = F()
    for m in DEF_JS.finditer(text):
        gi = next(i for i in range(2, 6) if m.group(i))
        f.defs.append((m.group(gi), text.count('\n', 0, m.start(gi)) + 1))
        if m.group(1):
            f.default = m.group(gi)
    for m in DEF_CJS.finditer(text):
        f.defs.append((m.group(1), text.count('\n', 0, m.start(1)) + 1))
    for m in IMP_FROM.finditer(text):
        kind, clause, spec = m.group(1), m.group(3).strip(), m.group(4)
        f.specs.append(spec)
        if kind == 'export':
            if clause.startswith('*'):
                f.reexports.append((spec, '*', '*'))
            for a in re.findall(r'[A-Za-z0-9_$]+(?:\s+as\s+[A-Za-z0-9_$]+)?', clause.strip('{} ')):
                x = a.split()
                f.reexports.append((spec, x[0], x[-1]))
            continue
        nsm = re.search(r'\*\s*as\s+([A-Za-z0-9_$]+)', clause)
        if nsm:
            f.ns.append((nsm.group(1), spec))
        dm = re.match(r'([A-Za-z0-9_$]+)\s*(,|$)', clause)
        if dm:
            f.binds.append((dm.group(1), spec, 'default'))
        br = re.search(r'\{([^}]*)\}', clause)
        if br:
            for a in br.group(1).split(','):
                x = a.replace('type ', '').split()
                if x:
                    f.binds.append((x[-1], spec, x[0]))
    for m in IMP_BARE.finditer(text):
        f.specs.append(m.group(1))
    for m in REQ.finditer(text):
        lhs, spec = m.group(1), m.group(2)
        if lhs.startswith('{'):
            for a in lhs.strip('{} ').split(','):
                x = [s.strip() for s in a.split(':')]
                if x[0]:
                    f.binds.append((x[-1], spec, x[0]))
        else:
            f.ns.append((lhs, spec))
    f.specs += REQ_ANY.findall(text)
    clean = STRIP.sub(lambda m: re.sub(r'[^\n]', ' ', m.group(0)), text)
    for i, line in enumerate(clean.split('\n'), 1):
        if re.match(r'\s*(import|export\s+\{|export\s+\*)', line):
            continue
        for t in TOKEN.findall(line):
            f.uses.append((t, i))
            if '.' in t:
                f.uses.append((t.split('.')[0], i))
    return f


def build():
    fl = files()
    known = set(fl)
    try:
        everything = subprocess.check_output(['git', 'ls-files'], text=True, cwd=ROOT, stderr=subprocess.DEVNULL).splitlines()
    except Exception:
        everything = fl
    aliases = alias_roots(everything)
    js = [p for p in fl if not p.endswith('.py')]
    info = parse_js_ast(js) or {}
    if js and not info:
        MODE['js'] = 'regex'
    texts = {}
    for p in fl:
        try:
            texts[p] = open(os.path.join(ROOT, p), encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        if p.endswith('.py'):
            r = parse_py(p, texts[p])
            if r:
                info[p] = r
        elif p not in info:
            info[p] = parse_js_regex(texts[p])

    def res(src, spec):
        if isinstance(spec, tuple):
            return resolve_py(src, spec[1], spec[2], known)
        return resolve(src, spec, known, aliases)

    imports = defaultdict(set)
    for p, f in info.items():
        f.binds = [(l, res(p, s), n) for l, s, n in f.binds]
        f.ns = [(l, res(p, s)) for l, s in f.ns]
        f.reexports = [(res(p, s), n, a) for s, n, a in f.reexports]
        for s in f.specs:
            r = res(p, s)
            if r and r != p:
                imports[p].add(r)
    importers = defaultdict(set)
    for a, bs in imports.items():
        for b in bs:
            importers[b].add(a)
    defs = defaultdict(list)
    for p, f in info.items():
        for n, l in f.defs:
            defs[n].append((p, l))
    return fl, info, defs, imports, importers, texts


# ---------- savollar ----------

def origin(info, file, name, depth=0):
    """file'dan 'name' sifatida eksport qilingan narsa aslida qaysi faylda va qanday nomda."""
    f = info.get(file)
    if not f or depth > 6:
        return None
    if name == 'default' and f.default:
        name = f.default
        if any(n == name for n, _ in f.defs):
            return file, name
    if any(n == name for n, _ in f.defs):
        return file, name
    for tgt, n, a in f.reexports:
        if tgt and (a == name or (a == '*' and name != 'default')):
            r = origin(info, tgt, name if n == '*' else n, depth + 1)
            if r:
                return r
    for loc, tgt, n in f.binds:  # import qilib, keyin export { x }
        if loc == name and tgt:
            return origin(info, tgt, n, depth + 1)
    return None


def callers(name, info, defs, only=None):
    short = name.split('.')[-1]
    homes = {(p, l) for p, l in defs.get(name, [])}
    hfiles = {p for p, _ in homes}
    if only:
        hfiles = {p for p in hfiles if p == only or p.endswith(only)}
        homes = {(p, l) for p, l in homes if p in hfiles}
    hits = []
    if '.' in name:  # Klass.metod — obyekt turi noma'lum, nom bo'yicha
        for p, f in info.items():
            for u, l in f.uses:
                if u.endswith('.' + short) and (p, l) not in homes:
                    hits.append((p, l))
        return sorted(set(hits)), 'metod (nom bo\'yicha)'
    if not hfiles:
        for p, f in info.items():
            for u, l in f.uses:
                if u == name or u.endswith('.' + name):
                    hits.append((p, l))
        return sorted(set(hits)), "e'loni repoda yo'q (tashqi/global) — nom bo'yicha"
    for p, f in info.items():
        local = set()
        if p in hfiles:
            local.add(name)
        for loc, tgt, n in f.binds:
            o = tgt and origin(info, tgt, n)
            if o and o[0] in hfiles and o[1] == name:
                local.add(loc)
        nss = set()
        for loc, tgt in f.ns:
            o = tgt and origin(info, tgt, name)
            if o and o[0] in hfiles:
                nss.add(loc)
        if not local and not nss:
            continue
        want = local | {f'{n}.{name}' for n in nss}
        for u, l in f.uses:
            if u in want and (p, l) not in homes:
                hits.append((p, l))
    return sorted(set(hits)), None


def target_files(arg, fl, defs):
    if arg in fl:
        return [arg]
    m = [p for p in fl if p.endswith('/' + arg) or p.endswith(arg)]
    if m:
        return m[:3]
    return sorted({f for f, _ in defs.get(arg, [])})


def is_test(p):
    return bool(re.search(r'(^|/)(tests?|__tests__)/|\.(test|spec)\.|(^|/)test_[^/]+\.py$', p))


def show(p, l, texts):
    try:
        s = texts[p].split('\n')[l - 1].strip()[:100]
    except (KeyError, IndexError):
        s = ''
    return f'{p}:{l}  {s}'


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return
    cmd, arg = sys.argv[1], sys.argv[2]
    extra = sys.argv[3] if len(sys.argv) > 3 else None
    fl, info, defs, imports, importers, texts = build()
    if cmd == 'find':
        hits = defs.get(arg, []) + [h for k, v in defs.items() if k.endswith('.' + arg) for h in v]
        print('\n'.join(show(f, l, texts) for f, l in hits) or f"'{arg}' topilmadi (search bilan urinib ko'ring)")
    elif cmd == 'search':
        q = arg.lower()
        res = sorted(n for n in defs if q in n.lower())
        for n in res[:MAX]:
            f, l = defs[n][0]
            more = f'  (+{len(defs[n]) - 1})' if len(defs[n]) > 1 else ''
            print(f'{n}  →  {f}:{l}{more}')
        if len(res) > MAX:
            print(f'… yana {len(res) - MAX} ta')
    elif cmd == 'callers':
        if not extra and len({p for p, _ in defs.get(arg, [])}) > 1:
            print(f"⚠ '{arg}' {len(defs[arg])} joyda e'lon qilingan — hammasi ko'rsatiladi; bittasi uchun: callers {arg} FAYL")
            for f, l in defs[arg]:
                print(f'   {f}:{l}')
        hits, note = callers(arg, info, defs, extra)
        if note:
            print(f'ⓘ {note}')
        for p, l in hits[:MAX]:
            print(show(p, l, texts))
        if len(hits) > MAX:
            print(f'… yana {len(hits) - MAX} ta ({len({p for p, _ in hits})} faylda)')
        if not hits:
            print('Chaqirilgan joy topilmadi')
    elif cmd == 'deps':
        for p in target_files(arg, fl, defs):
            print(f'## {p}')
            print('import qiladi:  ' + (', '.join(sorted(imports[p])) or '—'))
            print('uni import qiladi: ' + (', '.join(sorted(importers[p])) or '—'))
    elif cmd in ('impact', 'tests'):
        is_file = bool(arg in fl or any(p.endswith(arg) for p in fl)) and ('/' in arg or '.' in arg.split('/')[-1])
        start = target_files(arg, fl, defs) if is_file else sorted({p for p, _ in defs.get(arg, [])})
        first = set()
        if not is_file and start:
            first = {p for p, _ in callers(arg, info, defs)[0]} - set(start)
        seen = set(start) | first
        order = [(g, 1) for g in sorted(first)]
        frontier, depth = list(first) if first else list(start), 1 if first else 0
        while frontier and depth < 4:
            depth += 1
            nxt = []
            for f in frontier:
                for g in sorted(importers[f]):
                    if g not in seen:
                        seen.add(g)
                        nxt.append(g)
                        order.append((g, depth))
            frontier = nxt
        if cmd == 'impact':
            if not start:
                print(f"'{arg}' topilmadi")
            for g, d in order[:MAX * 2]:
                print(f'{"  " * (d - 1)}↳ {g}{"  [test]" if is_test(g) else ""}')
            if len(order) > MAX * 2:
                print(f'… yana {len(order) - MAX * 2} ta')
            if start and not order:
                print("Boshqa fayllar bunga bog'liq emas")
        else:
            res = sorted({g for g, _ in order if is_test(g)} | {p for p in start if is_test(p)})
            print('\n'.join(res) or "Bog'liq test topilmadi")
    else:
        print(__doc__)
    if MODE['js'] == 'regex':
        print("ⓘ TypeScript paketi topilmadi — JS/TS taxminiy (regex). Aniqroq: loyiha papkasida `npm install`.")


if __name__ == '__main__':
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    main()
