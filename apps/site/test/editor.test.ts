import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildPalette } from '@sltsh/aion-tokens';
import { variables } from '@sltsh/aion-lab/variables';
import { COLOURED_LIMIT, createHighlighter } from '../src/editor/highlight.js';
import { changedLines, lineMarkup, roleShares } from '../src/editor/lines.js';
import { LANGUAGES, SAMPLES, guess } from '../src/editor/samples.js';
import type { Language } from '../src/editor/samples.js';
import { OPENING, RULES, renderEditor, rulesIsland } from '../src/render/editor.js';
import { SHOWN_ROLES } from '../src/roles.js';

const highlighter = await createHighlighter(RULES);
await Promise.all((Object.keys(LANGUAGES) as Language[]).map((language) => highlighter.load(language)));
const text = (lines: readonly string[]): string => lines.map((line) => line.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')).join('\n');

describe('colouring code by the published theme', () => {
  it('finds all eight roles in the theme file VS Code uses', () => {
    const dark = variables(buildPalette()), shipped = new Set(RULES.tokenColors.map((rule) => rule.settings.foreground?.toLowerCase()));
    expect(Object.values(RULES.roles).sort()).toEqual([...SHOWN_ROLES].sort());
    for (const role of SHOWN_ROLES) { expect(RULES.roles[dark[`--s-${role}`]!.toLowerCase()]).toBe(role); expect(shipped.has(dark[`--s-${role}`]!.toLowerCase()), role).toBe(true); }
  });
  it.each(Object.entries(SAMPLES))('colours the %s sample without changing a character', (language, sample) => {
    const { lines, counts } = highlighter.colour(sample, language as Language);
    expect(text(lines)).toBe(sample); expect(Object.keys(counts).length).toBeGreaterThanOrEqual(4); expect(counts.comment).toBeGreaterThan(20);
  });
  it('gives the roles people know', () => {
    const { lines } = highlighter.colour('const total = add(1, "two"); // sum', 'typescript');
    for (const [role, part] of [['keyword', 'const'], ['function', 'add'], ['number', '1'], ['string', '"two"'], ['operator', '='], ['comment', '// sum']]) expect(lines[0]).toContain(`<span class="t-${role}">${part}</span>`);
  });
  it('never lets pasted markup through', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      const { lines } = highlighter.colour('<img src=x onerror=alert(1)> & </span><script>', language);
      expect(lines.join('').replace(/<span class="t-[a-z]+">|<\/span>/g, ''), language).not.toMatch(/[<>]/);
    }
    expect(rulesIsland().slice('<script type="application/json" id="aion-rules">'.length, -'</script>'.length)).not.toContain('<');
  });
  it('keeps all of a long file and stops colouring at a line break', () => {
    const line = 'const value = 1; // note', code = Array.from({ length: 2000 }, () => line).join('\n');
    const { lines } = highlighter.colour(code, 'typescript'); expect(lines).toHaveLength(2000); expect(text(lines)).toBe(code);
    const coloured = lines.filter((row) => row.includes('<span')).length; expect(coloured).toBe(Math.floor(COLOURED_LIMIT / (line.length + 1)));
    const single = `x${'y'.repeat(COLOURED_LIMIT * 2)}`; expect(text(highlighter.colour(single, 'typescript').lines)).toBe(single);
  });
});

describe('drawing the lines', () => {
  const apply = (previous: readonly string[], next: readonly string[]): string[] => { const { start, removed, added } = changedLines(previous, next), rows = [...previous]; rows.splice(start, removed, ...added); return rows; };
  it('redraws only the lines that changed', () => {
    const file = Array.from({ length: 3000 }, (_, index) => `line ${index}`), edited = file.map((line, index) => index === 1500 ? 'edited' : line);
    expect(changedLines(file, edited)).toEqual({ start: 1500, removed: 1, added: ['edited'] });
    expect(changedLines(file, file)).toEqual({ start: 3000, removed: 0, added: [] });
  });
  it.each([[['a', 'b'], ['a', 'x', 'b']], [['a', 'a', 'a'], ['a', 'a']], [['a'], ['a', 'a', 'a']], [['a', 'b', 'c'], ['']], [[''], ['a', 'b']], [['a', 'b', 'a', 'b'], ['a', 'b']]])('turns %j into %j', (previous, next) => {
    expect(apply(previous, next)).toEqual(next);
  });
  it('keeps the height of an empty line', () => { expect(lineMarkup('')).toBe('<div class="code-line"><span> </span></div>'); });
  it('shares the strip by coloured characters, and evenly when there are none', () => {
    const shares = roleShares({ keyword: 3, string: 1 }, SHOWN_ROLES);
    expect(shares.keyword).toEqual({ width: .75, bar: 1, percent: 75 }); expect(shares.string).toEqual({ width: .25, bar: .3333, percent: 25 }); expect(shares.type).toEqual({ width: 0, bar: 0, percent: 0 });
    for (const role of SHOWN_ROLES) expect(roleShares({}, SHOWN_ROLES)[role]).toEqual({ width: .125, bar: 0, percent: 0 });
  });
});

describe('guessing the language of pasted code', () => {
  it.each(Object.entries(SAMPLES))('knows its own %s sample', (language, sample) => { expect(guess(sample)).toBe(language); });
  it.each<[Language, string]>([
    ['python', 'import os\nfrom pathlib import Path\n\ndef size(path: Path) -> int:\n    total = 0\n    for f in path.rglob("*"):\n        total += f.stat().st_size\n    return total\n'],
    ['typescript', "import express from 'express';\nconst app = express();\napp.get('/', (req, res) => res.send('hi'));\nmodule.exports = app;\n"],
    ['tsx', 'export function Card({ title }: Props) {\n  const [open, setOpen] = useState(false);\n  return (\n    <Panel className="card" onClick={() => setOpen(!open)}>\n      <h2>{title}</h2>\n    </Panel>\n  );\n}\n'],
    ['rust', 'fn main() {\n    let mut v: Vec<i32> = vec![1, 2, 3];\n    v.push(4);\n    println!("{:?}", v);\n}\n'],
    ['go', 'package main\n\nimport "fmt"\n\nfunc main() {\n\tx := 3\n\tfmt.Println(x)\n}\n'],
    ['java', 'public class Main {\n  private final int count;\n  public static void main(String[] args) {\n    System.out.println("hi");\n  }\n}\n'],
    ['csharp', 'using System;\nnamespace App;\npublic record Person(string Name) { public int Age { get; set; } }\nConsole.WriteLine("hi");\n'],
    ['cpp', '#include <iostream>\nint main() {\n  std::cout << "hi" << std::endl;\n  return 0;\n}\n'],
    ['php', '<?php\nfunction add(int $a, int $b): int { return $a + $b; }\necho add(1, 2);\n'],
    ['ruby', "require 'json'\nclass Dog\n  attr_reader :name\n  def initialize(name)\n    @name = name\n  end\nend\n[1, 2].each do |x|\n  puts x\nend\n"],
    ['css', '.a {\n  color: red;\n  padding: 4px;\n}\n'], ['html', '<!doctype html>\n<html><body><p class="x">Hi</p></body></html>\n'],
    ['sql', "SELECT id, name\nFROM users\nWHERE name = 'x'\nORDER BY id;\n"], ['shellscript', '#!/usr/bin/env bash\nset -e\nif [ -f x ]; then\n  echo "yes"\nfi\n'],
    ['json', '{ "name": "x", "version": 1, "ok": true }'], ['yaml', 'name: build\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n'],
  ])('recognises %s', (language, code) => { expect(guess(code)).toBe(language); });
  it.each<[string, Language | null, string]>([
    ['an interface and a function', 'typescript', 'interface Tide {\n  height: number;\n  at: Date;\n}\n\nfunction high(tides: Tide[]) {\n  return tides.filter((tide) => tide.height > 3);\n}\n'],
    ['a class', 'typescript', 'export class Station {\n  name: string;\n  tides: Tide[] = [];\n  constructor(name: string) {\n    this.name = name;\n  }\n}\n'],
    ['a module from before classes', 'typescript', '/* Copyright. Do this: keep it. */\nfunction Tide(station) {\n  this.station = station;\n}\n\nTide.prototype.rise = function (by) {\n  this.level += by;\n};\n'],
    ['a generic call', 'typescript', 'const first = <T,>(items: T[]): T | undefined => items[0];\nconst map = new Map<string, number>();\n'],
    ['a component of plain tags', 'tsx', 'function List({ items }) {\n  return (\n    <ul>\n      {items.map((item) => <li key={item.id}>{item.name}</li>)}\n    </ul>\n  );\n}\n'],
    ['a class with a generic field', 'java', 'class Station {\n  private Map<String, Integer> tides = new HashMap<>();\n\n  int high(String day) {\n    return tides.get(day);\n  }\n}\n'],
    ['a C function', 'cpp', 'static int high(const int *levels, size_t count)\n{\n\tint best = 0;\n\n\tfor (size_t i = 0; i < count; i++)\n\t\tif (levels[i] > best)\n\t\t\tbest = levels[i];\n\treturn best;\n}\n'],
    ['a small Rust file', 'rust', 'pub struct Tide {\n    pub height: f32,\n}\n\nimpl Tide {\n    pub fn high(&self) -> bool {\n        let limit = 3.0;\n        self.height > limit\n    }\n}\n'],
    ['minified styles', 'css', ':root{--a:#fff;color:var(--a)}a:hover,button[type="submit"]{color:red}@media (min-width:40em){.b:not(.c){padding:0 4px}}'],
    ['a Dockerfile', null, 'FROM node:24\nWORKDIR /app\nCOPY . .\nRUN npm ci\nCMD ["node", "server.js"]\n'],
    ['a letter', null, 'Dear all,\nthe meeting is at noon: please come.\nThanks'],
  ])('is not misled by %s', (_name, language, code) => { expect(guess(code)).toBe(language); });
  it('answers at once, whatever is pasted', () => {
    const start = performance.now();
    for (const part of ['\n', ' ', '/*\n', 'return <a ', 'url(', '<', '(', '[', 'public A<', '{(a ', 'a.']) guess(part.repeat(100_000));
    expect(performance.now() - start).toBeLessThan(1000);
  });
  it('admits it does not know plain words', () => { expect(guess('hello there')).toBeNull(); expect(guess('')).toBeNull(); });
});

describe('the editor before the client runs', () => {
  it('shows coloured code and promises nothing it cannot do', () => {
    const html = renderEditor('live');
    expect(html).toContain(OPENING.lines.map(lineMarkup).join(''));
    for (const [control] of html.matchAll(/<(?:button|select)\b[^>]*>/g)) expect(control).toMatch(/ (?:disabled|hidden)>$/);
    expect([...html.matchAll(/<option value="([^"]+)"/g)].map((match) => match[1])).toEqual(Object.keys(LANGUAGES));
  });
  it('measures the text field and the drawn code by the same numbers', () => {
    const css = readFileSync(new URL('../src/styles/editor.css', import.meta.url), 'utf8');
    const rule = (selector: string) => new RegExp(`^${selector.replace('.', '\\.')} \\{([^}]*)\\}`, 'm').exec(css)![1]!;
    for (const property of ['font', 'tab-size']) { const value = new RegExp(`(?:^|[ ;])${property}: ([^;]+);`); expect(value.exec(rule('.code-input'))![1]).toBe(value.exec(rule('.code-view'))![1]); }
    expect(css).toMatch(/\.code-view, \.code-input \{ font-size: 16px; \}/);
  });
});
