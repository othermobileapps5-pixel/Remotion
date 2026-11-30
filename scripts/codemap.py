#!/usr/bin/env python3
"""CODEMAP.md yasovchi: repo xaritasi (papkalar, fayllar, eksportlar, ekranlar, workflow'lar).

Maqsad: Claude sessiya boshida butun kodni o'qimasdan, shu bitta fayldan
qayerda nima borligini bilib olsin (token tejash).
Ishlatish: python3 scripts/codemap.py [repo_papkasi]   -> CODEMAP.md yoziladi
Faqat Python standart kutubxonasi.
"""
import os
import re
import subprocess
import sys
from collections import defaultdict

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
CODE = ('.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.sql', '.sh')
SKIP_DIRS = ('node_modules', 'dist', 'build', '.expo', 'android', 'ios', 'out', '.git', 'vendor', 'ext')
MAX_EXPORTS = 12

EXPORT_RE = re.compile(
    r'^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class|type|interface|enum)\s+([A-Za-z0-9_$]+)', re.M)
DEFAULT_RE = re.compile(r'^export\s+default\s+(?:function\s+)?([A-Za-z0-9_$]+)?', re.M)
PY_RE = re.compile(r'^(?:async\s+)?(?:def|class)\s+([A-Za-z0-9_]+)', re.M)
SQL_RE = re.compile(r'create\s+(?:or\s+replace\s+)?(table|function|policy|view|trigger)\s+(?:if\s+not\s+exists\s+)?(?:"?[a-z_]+"?\.)?"?([a-zA-Z0-9_]+)', re.I)
SH_RE = re.compile(r'^([A-Za-z0-9_]+)\s*\(\)\s*\{', re.M)
LOCAL_IMPORT_RE = re.compile(r'''(?:from|require\()\s*['"]((?:\.{1,2}/|@/)[^'"]+)['"]''')


def files():
    try:
        out = subprocess.check_output(['git', '-C', ROOT, 'ls-files'], text=True)
        paths = out.splitlines()
    except Exception:
        paths = []
        for d, dirs, fs in os.walk(ROOT):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            paths += [os.path.relpath(os.path.join(d, f), ROOT) for f in fs]
    return sorted(p for p in paths if not any(part in SKIP_DIRS for part in p.split('/')))


def read(p):
    try:
        with open(os.path.join(ROOT, p), encoding='utf-8', errors='ignore') as f:
            return f.read()
    except OSError:
        return ''


def first_comment(txt):
    """Faylning boshidagi izoh (/** ... */, // yoki \"\"\"docstring\"\"\") — 1 qator."""
    txt = txt[:1500]
    m = re.match(r'\s*(?:/\*\*?(.*?)\*/|((?://[^\n]*\n)+)|"""(.*?)"""|((?:#[^\n]*\n)+))', txt, re.S)
    if not m:
        return ''
    s = next(g for g in m.groups() if g)
    s = re.sub(r'^\s*(?:\*|//|#!?)\s?', '', s, flags=re.M)
    s = ' '.join(l.strip() for l in s.splitlines() if l.strip() and not l.startswith('/usr/bin'))
    return (s[:140] + '…') if len(s) > 140 else s


def symbols(p, txt):
    if p.endswith('.py'):
        names = [n for n in PY_RE.findall(txt) if not n.startswith('_')]
    elif p.endswith('.sql'):
        names = [f'{k.lower()}:{n}' for k, n in SQL_RE.findall(txt)]
    elif p.endswith('.sh'):
        names = SH_RE.findall(txt)
    else:
        names = EXPORT_RE.findall(txt)
        d = DEFAULT_RE.search(txt)
        if d and d.group(1) and d.group(1) not in names:
            names.append(d.group(1))
        elif d and not d.group(1):
            names.append('default')
    seen, out = set(), []
    for n in names:
        if n not in seen:
            seen.add(n)
            out.append(n)
    more = len(out) - MAX_EXPORTS
    return out[:MAX_EXPORTS] + ([f'+{more}'] if more > 0 else [])


def route_of(p):
    """expo-router: app/(tabs)/index.tsx -> /  ;  app/category/[id].tsx -> /category/[id]"""
    m = re.search(r'(?:^|/)app/(.+)\.(?:tsx|ts|jsx|js)$', p)
    if not m or '/components/' in p:
        return None
    r = re.sub(r'\([^)]*\)/?', '', m.group(1))
    r = re.sub(r'(?:^|/)index$', '', r)
    if r.endswith('_layout'):
        return None
    return '/' + r


def workflow_info(txt):
    name = re.search(r'^name:\s*(.+)$', txt, re.M)
    triggers, inside = [], False
    for line in txt.splitlines():
        if re.match(r'^(on|"on"|\'on\'):', line):
            rest = line.split(':', 1)[1].strip()
            if rest:
                triggers.append(rest)
                break
            inside = True
            continue
        if inside:
            if line and not line[0].isspace():
                break
            m = re.match(r'^  ([a-z_]+):', line)
            if m:
                triggers.append(m.group(1))
    return (name.group(1).strip().strip('"\'') if name else '?'), ', '.join(triggers)


def main():
    all_files = files()
    by_dir = defaultdict(list)
    code_files, routes, workflows, imports = [], [], [], defaultdict(int)
    for p in all_files:
        by_dir[os.path.dirname(p) or '.'].append(p)
        txt = read(p) if p.endswith(CODE) or p.startswith('.github/workflows/') else ''
        if p.startswith('.github/workflows/') and p.endswith(('.yml', '.yaml')):
            workflows.append((p, *workflow_info(txt)))
            continue
        if not p.endswith(CODE):
            continue
        lines = txt.count('\n') + 1
        code_files.append((p, lines, symbols(p, txt), first_comment(txt)))
        r = route_of(p)
        if r is not None:
            routes.append((r, p))
        for imp in LOCAL_IMPORT_RE.findall(txt):
            imports[os.path.basename(imp)] += 1

    name = os.path.basename(ROOT.rstrip('/'))
    out = [f'# CODEMAP — {name}', '',
           '> Avtomatik yasaladi (`scripts/codemap.py`). Qo\'lda tahrirlamang.',
           '> Claude: kodni o\'qishdan oldin shu faylga qarang — kerakli faylni toping, keyin faqat o\'shani o\'qing.', '']

    # papkalar
    out += ['## Papkalar', '', '| Papka | Fayllar | Kod qatorlari |', '|---|---|---|']
    loc = defaultdict(int)
    for p, n, _, _ in code_files:
        loc[os.path.dirname(p) or '.'] += n
    other = 0
    for d in sorted(by_dir):
        if loc[d]:
            out.append(f'| `{d}` | {len(by_dir[d])} | {loc[d]} |')
        elif not d.startswith('.github'):
            other += len(by_dir[d])
    out.append('')
    if other:
        out += [f'Kodsiz fayllar (rasm, ovoz, JSON, hujjat): {other} ta — xaritada ko\'rsatilmagan.', '']

    if routes:
        out += ['## Ekranlar (expo-router)', '']
        for r, p in sorted(routes):
            out.append(f'- `{r}` → `{p}`')
        out.append('')

    if workflows:
        out += ['## GitHub workflow\'lar', '', '| Fayl | Nomi | Ishga tushadi |', '|---|---|---|']
        for p, n, t in workflows:
            out.append(f'| `{os.path.basename(p)}` | {n} | {t} |')
        out.append('')

    out += ['## Kod fayllari', '', '`fayl` (qatorlar) — izoh · eksportlar', '']
    cur = None
    for p, n, syms, doc in code_files:
        d = os.path.dirname(p) or '.'
        if d != cur:
            out += ['', f'### {d}/']
            cur = d
        parts = [f'- `{os.path.basename(p)}` ({n})']
        if doc:
            parts.append(f'— {doc}')
        if syms:
            parts.append('· ' + ', '.join(syms))
        out.append(' '.join(parts))
    out.append('')

    hot = sorted(imports.items(), key=lambda x: -x[1])[:15]
    if hot:
        out += ['## Eng ko\'p import qilinadigan modullar', '']
        out.append(', '.join(f'`{k}` ×{v}' for k, v in hot))
        out.append('')

    with open(os.path.join(ROOT, 'CODEMAP.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(out))
    print(f'CODEMAP.md: {len(code_files)} kod fayli, {len(routes)} ekran, {len(workflows)} workflow')


if __name__ == '__main__':
    main()
