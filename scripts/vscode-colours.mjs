import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// VS Code gives some colour keys a fixed default instead of deriving it from the theme, so a
// theme that leaves one unset shows a stock colour there. This lists those keys:
//
//   node scripts/vscode-colours.mjs [tag]            compare a release with the record (default: the latest)
//   node scripts/vscode-colours.mjs [tag] --update   write the record as well
//
// It always exits 0 when it could read the source: a new VS Code release is not a broken build.
const REPOSITORY = 'https://github.com/microsoft/vscode.git';
const RECORD = new URL('../packages/vscode/test/fixed-defaults.json', import.meta.url);
const SCHEMES = ['dark', 'light'];

const isCall = (node, name) => ts.isCallExpression(node)
  && (ts.isIdentifier(node.expression) ? node.expression.text === name
    : ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === name && name !== 'registerColor');

/**
 * The keys whose default is a fixed colour, with that default per scheme, or `null` where the
 * scheme derives it or draws nothing. Deprecated keys are left out: VS Code reads each through the
 * key that replaced it. `skipped` names registrations whose key is not a literal.
 */
export function fixedDefaults(sources) {
  const files = Object.entries(sources).map(([path, text]) =>
    ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true));
  const constants = new Map();
  const visit = (node, action) => { action(node); node.forEachChild((child) => visit(child, action)); };
  for (const file of files) {
    visit(file, (node) => {
      if (!ts.isVariableDeclaration(node) || !ts.isIdentifier(node.name) || !node.initializer) return;
      constants.set(`${file.fileName}:${node.name.text}`, node.initializer);
      // An import is resolved by name alone, so a registered colour wins over a local of that name.
      if (!constants.has(node.name.text) || isCall(node.initializer, 'registerColor')) constants.set(node.name.text, node.initializer);
    });
  }
  const lookup = (file, name) => constants.get(`${file.fileName}:${name}`) ?? constants.get(name);

  // Whether an expression reads another colour key anywhere, which makes it follow the theme.
  const derives = (file, node, seen = new Set()) => {
    if (isCall(node, 'registerColor')) return true;
    // A string beside a transform is a key; a literal colour starts with `#`.
    if (ts.isStringLiteralLike(node)) return !node.text.startsWith('#') && !node.text.startsWith('rgb');
    if (ts.isIdentifier(node)) {
      if (seen.has(node.text)) return false;
      const value = lookup(file, node.text);
      return value !== undefined && derives(value.getSourceFile(), value, new Set([...seen, node.text]));
    }
    if (ts.isNewExpression(node)) return false;
    if (ts.isPropertyAccessExpression(node)) return false;
    if (ts.isCallExpression(node)) {
      const inner = ts.isPropertyAccessExpression(node.expression) ? [node.expression.expression] : [];
      return [...inner, ...node.arguments].some((child) => derives(file, child, seen));
    }
    return node.getChildren().some((child) => derives(file, child, seen));
  };
  const isNothing = (file, node) => {
    if (node.kind === ts.SyntaxKind.NullKeyword || (ts.isIdentifier(node) && node.text === 'undefined')) return true;
    const value = ts.isIdentifier(node) ? lookup(file, node.text) : undefined;
    return value?.kind === ts.SyntaxKind.NullKeyword;
  };
  const colourOf = (file, node) => {
    if (node === undefined || isNothing(file, node) || derives(file, node)) return null;
    const value = ts.isIdentifier(node) ? lookup(file, node.text) ?? node : node;
    const text = value.getText().replace(/\s+/g, ' ').replace(/^(['"])(.*)\1$/, '$2');
    return /^#[0-9a-f]{6}00$|^#[0-9a-f]{3}0$|^Color\.transparent$/i.test(text) ? null : text;
  };
  const perScheme = (file, node) => {
    const value = node && ts.isIdentifier(node) ? lookup(file, node.text) ?? node : node;
    if (value === undefined || !ts.isObjectLiteralExpression(value)) return SCHEMES.map(() => colourOf(file, node));
    return SCHEMES.map((scheme) => {
      const property = value.properties.find((entry) => entry.name?.getText().replace(/['"]/g, '') === scheme);
      return colourOf(value.getSourceFile(), property && ts.isPropertyAssignment(property) ? property.initializer : property?.name);
    });
  };

  const keys = {};
  const skipped = [];
  for (const file of files) {
    visit(file, (node) => {
      if (!isCall(node, 'registerColor')) return;
      const [id, defaults, , , deprecated] = node.arguments;
      if (deprecated !== undefined) return;
      const literal = id && ts.isIdentifier(id) ? lookup(file, id.text) : id;
      if (literal === undefined || !ts.isStringLiteralLike(literal)) {
        skipped.push(`${file.fileName}: ${id?.getText()}`);
        return;
      }
      const values = perScheme(file, defaults);
      if (values.some((value) => value !== null)) keys[literal.text] = Object.fromEntries(SCHEMES.map((scheme, i) => [scheme, values[i]]));
    });
  }
  return { keys: Object.fromEntries(Object.entries(keys).sort(([a], [b]) => (a < b ? -1 : 1))), skipped };
}

const git = (...params) => execFileSync('git', params, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

const latestTag = () => git('ls-remote', '--tags', '--refs', REPOSITORY).split('\n')
  .map((line) => line.split('refs/tags/')[1]).filter((tag) => /^\d+\.\d+\.\d+$/.test(tag))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);

function readRelease(tag) {
  const directory = mkdtempSync(join(tmpdir(), 'aion-vscode-'));
  try {
    git('-c', 'advice.detachedHead=false', 'clone', '--quiet', '--depth', '1', '--branch', tag,
      '--filter=blob:none', '--sparse', REPOSITORY, directory);
    git('-C', directory, 'sparse-checkout', 'set', 'src/vs');
    const root = join(directory, 'src/vs');
    const sources = {};
    for (const path of readdirSync(root, { recursive: true })) {
      if (!path.endsWith('.ts') || /(^|[/\\])test[/\\]/.test(path)) continue;
      const text = readFileSync(join(root, path), 'utf8');
      // A constant can live in a file that registers nothing, so every file that names a colour counts.
      if (/registerColor|Color\b/.test(text)) sources[path] = text;
    }
    return { revision: git('-C', directory, 'rev-parse', 'HEAD'), ...fixedDefaults(sources) };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function main() {
  const args = process.argv.slice(2);
  const tag = args.find((arg) => !arg.startsWith('--')) ?? latestTag();
  const { revision, keys, skipped } = readRelease(tag);
  let record = { keys: [], accepted: {} };
  try { record = JSON.parse(readFileSync(RECORD, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const themes = ['aion', 'aion-light'].map((name) =>
    JSON.parse(readFileSync(new URL(`../packages/vscode/themes/${name}.json`, import.meta.url), 'utf8')).colors);
  const unset = Object.keys(keys).filter((key) => !(key in record.accepted)
    && SCHEMES.some((scheme, i) => keys[key][scheme] !== null && !(key in themes[i])));

  console.log(`VS Code ${tag}: ${Object.keys(keys).length} keys have a fixed default; the record is from ${record.version ?? 'nowhere'}`);
  console.log(`${unset.length} of them are unset in a theme and not accepted${unset.length > 0 ? ':' : ''}`);
  for (const key of unset) console.log(`  ${record.keys.includes(key) ? '   ' : 'new'} ${key}  dark ${keys[key].dark ?? 'derived'}, light ${keys[key].light ?? 'derived'}`);
  const gone = record.keys.filter((key) => !(key in keys));
  if (gone.length > 0) console.log(`no longer registered with a fixed default: ${gone.join(', ')}`);
  if (skipped.length > 0) console.log(`not read, the key is computed: ${skipped.join('; ')}`);

  if (args.includes('--update')) {
    const accepted = Object.fromEntries(Object.entries(record.accepted).filter(([key]) => key in keys));
    writeFileSync(RECORD, `${JSON.stringify({
      source: 'https://github.com/microsoft/vscode/tree/main/src/vs', version: tag, revision,
      read: new Date().toISOString().slice(0, 10), accepted, keys: Object.keys(keys),
    }, null, 1)}\n`);
    console.log(`updated ${fileURLToPath(RECORD)}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
