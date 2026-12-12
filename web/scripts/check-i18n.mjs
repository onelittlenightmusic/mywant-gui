#!/usr/bin/env node
/**
 * The interface's own words are written in `*.i18n.ts(x)` files (src/lib/i18n.ts),
 * so they can be read in the language the person reads the board in.
 *
 * This fails the build on Japanese written anywhere else — in a string, a
 * template, JSX text. Comments are free. A line that holds Japanese for
 * another reason than showing it (a word matched against what a page or a
 * person said, say; a language named in itself) carries a comment
 * `i18n-ok: <why>` — a line comment, or a JSX comment.
 *
 * The words written before this existed are counted, file by file, in a
 * baseline: a file may hold no more than it did, and fewer is the point. When
 * a file has been moved over, rewrite the baseline with --update so it cannot
 * grow back.
 *
 * Usage: node scripts/check-i18n.mjs [--baseline file] [--update] [srcDir ...]
 *        (defaults: i18n-baseline.json, src)
 * mywant-guiex runs it over its own src and webext from the submodule.
 */
import fs from 'node:fs';
import path from 'node:path';

const JP = /[぀-ヿ㐀-䶿一-鿿ｦ-ﾟ]/;

const args = process.argv.slice(2);
let baselineFile = 'i18n-baseline.json';
let update = false;
const roots = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--baseline') baselineFile = args[++i];
  else if (args[i] === '--update') update = true;
  else roots.push(args[i]);
}
if (roots.length === 0) roots.push('src');

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(tsx?|jsx?|mjs)$/.test(entry.name) && !/\.i18n\.(tsx?|js)$/.test(entry.name)) yield full;
  }
}

/**
 * The source with its comments blanked out, line for line. Strings and
 * templates are followed only far enough to know a `//` inside one is not a
 * comment; a quote that is JSX text (Don't) ends at the line's end.
 */
function stripComments(src) {
  const out = [];
  let i = 0;
  const n = src.length;
  const stack = [];          // open template literals, by their ${ depth
  let state = 'code';        // code | line | block | ' | " | `
  let lastCode = '';         // last non-space code char, to tell a regex from a division
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (state === 'line') {
      if (c === '\n') { state = 'code'; out.push(c); } else out.push(' ');
      i++; continue;
    }
    if (state === 'block') {
      if (c === '*' && d === '/') { state = 'code'; out.push('  '); i += 2; continue; }
      out.push(c === '\n' ? c : ' '); i++; continue;
    }
    if (state === "'" || state === '"') {
      out.push(c);
      if (c === '\\') { out.push(d ?? ''); i += 2; continue; }
      if (c === state || c === '\n') state = 'code';
      i++; continue;
    }
    if (state === '`') {
      out.push(c);
      if (c === '\\') { out.push(d ?? ''); i += 2; continue; }
      if (c === '`') { state = 'code'; i++; continue; }
      if (c === '$' && d === '{') { out.push(d); stack.push(0); state = 'code'; i += 2; continue; }
      i++; continue;
    }
    // code
    // `://` is a URL in JSX text (chrome://extensions), not a comment.
    if (c === '/' && d === '/' && src[i - 1] !== ':') { state = 'line'; out.push('  '); i += 2; continue; }
    if (c === '/' && d === '*') { state = 'block'; out.push('  '); i += 2; continue; }
    if (c === '/' && (lastCode === '' || '(,=:[!&|?{};'.includes(lastCode))) {
      // a regex literal: copy it through to its closing slash
      out.push(c); i++;
      let cls = false;
      while (i < n && src[i] !== '\n') {
        const r = src[i];
        out.push(r);
        if (r === '\\') { out.push(src[i + 1] ?? ''); i += 2; continue; }
        if (r === '[') cls = true; else if (r === ']') cls = false;
        else if (r === '/' && !cls) { i++; break; }
        i++;
      }
      lastCode = '/';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') state = c;
    else if (stack.length > 0 && c === '{') stack[stack.length - 1]++;
    else if (stack.length > 0 && c === '}') {
      if (stack[stack.length - 1] === 0) { stack.pop(); state = '`'; }
      else stack[stack.length - 1]--;
    }
    if (!/\s/.test(c)) lastCode = c;
    out.push(c); i++;
  }
  return out.join('');
}

const found = {};       // file → [{ line, text }]
for (const root of roots) {
  if (!fs.existsSync(root)) continue;
  const files = fs.statSync(root).isDirectory() ? walk(root) : /\.i18n\.(tsx?|js)$/.test(root) ? [] : [root];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    if (!JP.test(src)) continue;
    // A whole file of data, not words shown (a lab's fixtures): said so at its top.
    if (/i18n-ok-file:/.test(src.slice(0, 2000))) continue;
    const raw = src.split('\n');
    stripComments(src).split('\n').forEach((line, i) => {
      if (!JP.test(line)) return;
      if (/\bi18n-ok:/.test(raw[i])) return;
      (found[file.split(path.sep).join('/')] ??= []).push({ line: i + 1, text: raw[i].trim() });
    });
  }
}

const counts = Object.fromEntries(Object.entries(found).map(([f, l]) => [f, l.length]).sort());
const total = Object.values(counts).reduce((a, b) => a + b, 0);

if (update) {
  fs.writeFileSync(baselineFile, JSON.stringify(counts, null, 2) + '\n');
  console.log(`i18n: baseline written (${total} lines in ${Object.keys(counts).length} files)`);
  process.exit(0);
}

const baseline = fs.existsSync(baselineFile) ? JSON.parse(fs.readFileSync(baselineFile, 'utf8')) : {};
const problems = [];
for (const [file, lines] of Object.entries(found)) {
  const allowed = baseline[file] ?? 0;
  if (lines.length > allowed) {
    problems.push(`${file}: ${lines.length} lines of Japanese, ${allowed} allowed\n` +
      lines.map(l => `    ${l.line}: ${l.text}`).join('\n'));
  }
}

if (problems.length > 0) {
  console.error('Japanese outside a *.i18n.ts(x) file (src/lib/i18n.ts: defineWords / useWords).');
  console.error('Move the words into a table, or mark a line that matches words rather than shows them with a comment i18n-ok: <why>.\n');
  console.error(problems.join('\n'));
  process.exit(1);
}
const shrunk = Object.keys(baseline).filter(f => (counts[f] ?? 0) < baseline[f]);
console.log(`i18n: ok (${total} lines left to move)` +
  (shrunk.length ? ` — ${shrunk.length} files hold fewer than the baseline: run with --update` : ''));
