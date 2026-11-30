#!/usr/bin/env node
// graf-ts.cjs — graf.py uchun TypeScript/JS tahlilchisi (TypeScript kompilyatorining o'z parseri).
// stdin: fayl yo'llari (har qatorda bitta). stdout: JSON { fayl: {defs, imports, reexports, uses} }.
// typescript paketi repodagi node_modules'dan (yoki GRAF_TS / global) olinadi; topilmasa — exit 3.
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function loadTs() {
  const root = process.cwd();
  const tries = [process.env.GRAF_TS, root];
  try {
    for (const d of fs.readdirSync(root, { withFileTypes: true })) {
      if (d.isDirectory() && fs.existsSync(path.join(root, d.name, 'package.json'))) tries.push(path.join(root, d.name));
    }
  } catch {}
  try { tries.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()); } catch {}
  try { for (const d of fs.readdirSync('/opt')) tries.push(path.join('/opt', d, 'node_modules')); } catch {}
  for (const t of tries.filter(Boolean)) {
    try { return require(require.resolve('typescript', { paths: [t] })); } catch {}
    try { return require(t); } catch {}
  }
  return null;
}

const ts = loadTs();
if (!ts) process.exit(3);

const files = fs.readFileSync(0, 'utf8').split('\n').filter(Boolean);
const out = {};

function kindOf(n) {
  if (ts.isFunctionDeclaration(n)) return 'function';
  if (ts.isClassDeclaration(n)) return 'class';
  if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return 'type';
  if (ts.isEnumDeclaration(n)) return 'enum';
  if (ts.isMethodDeclaration(n)) return 'method';
  return 'const';
}

for (const file of files) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
  const kind = /\.tsx$/.test(file) ? ts.ScriptKind.TSX : /\.ts$/.test(file) ? ts.ScriptKind.TS : /\.jsx$/.test(file) ? ts.ScriptKind.JSX : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const r = { defs: [], imports: [], reexports: [], uses: [], default: null };
  const hasExport = (n) => !!(ts.getCombinedModifierFlags(n) & ts.ModifierFlags.Export);
  const declIds = new Set(); // e'lon qilingan nom tugunlari — "uses" ga kirmaydi

  function addDef(nameNode, n, exported, parent) {
    if (!nameNode || !ts.isIdentifier(nameNode)) return;
    declIds.add(nameNode);
    r.defs.push({ name: parent ? `${parent}.${nameNode.text}` : nameNode.text, line: line(nameNode), kind: kindOf(n), exported: !!exported });
  }

  function requireSpec(init) {
    if (init && ts.isCallExpression(init) && ts.isIdentifier(init.expression) && init.expression.text === 'require' &&
        init.arguments.length === 1 && ts.isStringLiteral(init.arguments[0])) return init.arguments[0].text;
    return null;
  }

  function visit(n, depth) {
    // e'lonlar (faqat yuqori daraja + klass metodlari)
    if (depth === 0) {
      if (ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isEnumDeclaration(n)) {
        addDef(n.name, n, hasExport(n));
        if (ts.isClassDeclaration(n) && n.name) {
          for (const m of n.members) if ((ts.isMethodDeclaration(m) || ts.isPropertyDeclaration(m)) && m.name && ts.isIdentifier(m.name)) addDef(m.name, m, false, n.name.text);
        }
        if (ts.getCombinedModifierFlags(n) & ts.ModifierFlags.Default) r.default = n.name ? n.name.text : 'default';
        if (!n.name && (ts.getCombinedModifierFlags(n) & ts.ModifierFlags.Default)) r.defs.push({ name: 'default', line: line(n), kind: 'function', exported: true });
      }
      if (ts.isVariableStatement(n)) {
        for (const d of n.declarationList.declarations) {
          const spec = requireSpec(d.initializer);
          if (spec) {
            if (ts.isIdentifier(d.name)) { declIds.add(d.name); r.imports.push({ spec, ns: d.name.text, line: line(d) }); }
            else if (ts.isObjectBindingPattern(d.name)) {
              for (const el of d.name.elements) if (ts.isIdentifier(el.name)) {
                declIds.add(el.name);
                const imported = el.propertyName && ts.isIdentifier(el.propertyName) ? el.propertyName.text : el.name.text;
                r.imports.push({ spec, name: imported, local: el.name.text, line: line(el) });
              }
            }
          } else addDef(d.name, n, hasExport(n));
        }
      }
      // CommonJS: exports.X = ... / module.exports.X = ... / module.exports = { a, b }
      if (ts.isExpressionStatement(n) && ts.isBinaryExpression(n.expression) && n.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
        const L = n.expression.left;
        if (ts.isPropertyAccessExpression(L)) {
          const obj = L.expression.getText(sf);
          if (obj === 'exports' || obj === 'module.exports') {
            r.defs.push({ name: L.name.text, line: line(L.name), kind: 'const', exported: true });
          } else if (obj === 'module' && L.name.text === 'exports' && ts.isObjectLiteralExpression(n.expression.right)) {
            for (const p of n.expression.right.properties) if (p.name && ts.isIdentifier(p.name)) r.defs.push({ name: p.name.text, line: line(p), kind: 'const', exported: true });
          }
        }
      }
      if (ts.isExportAssignment(n)) {
        if (ts.isIdentifier(n.expression)) r.default = n.expression.text;
        else if (ts.isCallExpression(n.expression) && n.expression.arguments[0] && ts.isIdentifier(n.expression.arguments[0])) r.default = n.expression.arguments[0].text; // memo(X)
        else { r.default = 'default'; r.defs.push({ name: 'default', line: line(n), kind: 'const', exported: true }); }
      }
      // CommonJS: module.exports = X
      if (ts.isExpressionStatement(n) && ts.isBinaryExpression(n.expression) && n.expression.left.getText(sf) === 'module.exports' && ts.isIdentifier(n.expression.right)) r.default = n.expression.right.text;
    }
    // importlar
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
      const spec = n.moduleSpecifier.text, c = n.importClause;
      if (!c) r.imports.push({ spec, line: line(n) });
      else {
        if (c.name) { declIds.add(c.name); r.imports.push({ spec, name: 'default', local: c.name.text, line: line(n) }); }
        const b = c.namedBindings;
        if (b && ts.isNamespaceImport(b)) { declIds.add(b.name); r.imports.push({ spec, ns: b.name.text, line: line(n) }); }
        if (b && ts.isNamedImports(b)) for (const el of b.elements) {
          declIds.add(el.name);
          if (el.propertyName) declIds.add(el.propertyName);
          r.imports.push({ spec, name: (el.propertyName || el.name).text, local: el.name.text, line: line(el) });
        }
      }
    }
    if (ts.isExportDeclaration(n) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
      const spec = n.moduleSpecifier.text;
      if (!n.exportClause) r.reexports.push({ spec, all: true });
      else if (ts.isNamedExports(n.exportClause)) for (const el of n.exportClause.elements) {
        declIds.add(el.name); if (el.propertyName) declIds.add(el.propertyName);
        r.reexports.push({ spec, name: (el.propertyName || el.name).text, as: el.name.text });
      }
    }
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
      r.imports.push({ spec: n.arguments[0].text, line: line(n) });
    }
    // ishlatilishlar (faqat kod — izoh va matnlar AST'da Identifier emas)
    if (ts.isIdentifier(n) && !declIds.has(n)) {
      const p = n.parent;
      if (p && ts.isPropertyAccessExpression(p) && p.name === n) {
        if (ts.isIdentifier(p.expression)) r.uses.push([`${p.expression.text}.${n.text}`, line(n)]);
      } else if (!(p && p.name === n && !ts.isShorthandPropertyAssignment(p))) {
        r.uses.push([n.text, line(n)]);
      }
    }
    ts.forEachChild(n, (ch) => visit(ch, ts.isSourceFile(n) ? 0 : depth + 1));
  }
  ts.forEachChild(sf, (ch) => visit(ch, 0));
  out[file] = r;
}
process.stdout.write(JSON.stringify(out));
