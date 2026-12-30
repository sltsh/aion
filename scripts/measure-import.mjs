import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// How long a fresh Node process takes to import a module: node scripts/measure-import.mjs [file] [runs]
const [file = 'packages/tokens/dist/index.js', runs = '20'] = process.argv.slice(2);
const timer = 'const start = performance.now(); await import(process.argv[1]); console.log(performance.now() - start);';
const times = Array.from({ length: Number(runs) }, () => Number(execFileSync(
  process.execPath, ['--input-type=module', '-e', timer, pathToFileURL(resolve(file)).href], { encoding: 'utf8' },
))).sort((a, b) => a - b);
console.log(`${file}: median ${times[Math.floor(times.length / 2)].toFixed(1)} ms, fastest ${times[0].toFixed(1)} ms, ${times.length} runs`);
