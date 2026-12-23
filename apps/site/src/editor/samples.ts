/** The languages the editor offers, and the ending each one's file gets. */
export const LANGUAGES = {
  typescript: { label: 'TypeScript', ext: 'ts' }, tsx: { label: 'JSX and TSX', ext: 'tsx' }, python: { label: 'Python', ext: 'py' }, rust: { label: 'Rust', ext: 'rs' },
  go: { label: 'Go', ext: 'go' }, java: { label: 'Java', ext: 'java' }, csharp: { label: 'C#', ext: 'cs' }, cpp: { label: 'C and C++', ext: 'cpp' }, php: { label: 'PHP', ext: 'php' },
  ruby: { label: 'Ruby', ext: 'rb' }, css: { label: 'CSS', ext: 'css' }, html: { label: 'HTML', ext: 'html' }, sql: { label: 'SQL', ext: 'sql' }, shellscript: { label: 'Shell', ext: 'sh' },
  json: { label: 'JSON', ext: 'json' }, yaml: { label: 'YAML', ext: 'yml' },
} as const;
export type Language = keyof typeof LANGUAGES;

const LIVE = 'This editor is live. Paste your own code over it.';
export const SAMPLES: Readonly<Partial<Record<Language, string>>> = {
  typescript: `// ${LIVE}
import { readings, type Station } from './stations';

const TIDE_HOURS = 12.42;

export async function nextTide(station: Station, now = Date.now()) {
  const last = await readings.latest(station.id);
  if (!last) throw new Error(\`No tide at \${station.name}\`);

  // high water comes round about twice a day
  const hours = (now - last.time) / 3_600_000;
  const wait = TIDE_HOURS - (hours % TIDE_HOURS);

  return {
    place: station.name,
    height: last.height,
    minutes: Math.round(wait * 60),
  };
}`,
  python: `# ${LIVE}
from dataclasses import dataclass
from datetime import datetime, timedelta

TIDE = timedelta(hours=12, minutes=25)


@dataclass
class Station:
    name: str
    last_high: datetime

    def next_high(self, now: datetime) -> datetime:
        """Return the first high water after now."""
        high = self.last_high
        while high <= now:
            high += TIDE
        return high


print("Next high water:", Station("North", datetime.now()))`,
  rust: `// ${LIVE}
use std::time::Duration;

const TIDE: Duration = Duration::from_secs(12 * 3600 + 25 * 60);

#[derive(Debug, Clone)]
pub struct Station {
    name: String,
    last_high: Duration,
}

impl Station {
    /// The first high water after \`now\`.
    pub fn next_high(&self, now: Duration) -> Duration {
        let mut high = self.last_high;
        while high <= now {
            high += TIDE;
        }
        high
    }
}`,
  go: `// ${LIVE}
package tide

import "time"

const Cycle = 12*time.Hour + 25*time.Minute

type Station struct {
	Name     string
	LastHigh time.Time
}

// NextHigh returns the first high water after now.
func (s Station) NextHigh(now time.Time) time.Time {
	high := s.LastHigh
	for !high.After(now) {
		high = high.Add(Cycle)
	}
	return high
}`,
  css: `/* ${LIVE} */
.tide-chart {
  --level: 62%;
  display: grid;
  grid-template-columns: repeat(24, minmax(0, 1fr));
  gap: 4px;
  padding: clamp(16px, 4vw, 48px);
}

.tide-chart > li:nth-child(6n)::after {
  content: attr(data-hour) ':00';
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: no-preference) {
  .tide-chart > li {
    transition: transform 360ms ease-out;
  }
}`,
  sql: `-- ${LIVE}
WITH week AS (
  SELECT station_id, height, taken_at
  FROM reading
  WHERE taken_at >= now() - interval '7 days'
)
SELECT
  station.name,
  max(week.height) AS high_water,
  min(week.height) AS low_water,
  count(*) AS readings
FROM station
JOIN week ON week.station_id = station.id
WHERE station.region = 'north'
GROUP BY station.name
HAVING count(*) > 12
ORDER BY high_water DESC
LIMIT 10;`,
};

/** What CSS never holds, once its strings, attribute selectors and addresses are out of the way. */
const NOT_CSS = /^[ \t]*(export|import|package|public|private|protected|static|final|abstract|async|declare|const|let|var|if|else|for|while|switch|return|try|do|def|func|fn|function|class|interface|type|enum|struct|union|typedef|impl|namespace|unsafe|extern|- [\w.-]+:)\s|[=$]|->|::<|^[ \t]*[\w$.]+\(.*\)(;| ?\{)?$|^[ \t]*#(include|define|if|endif|pragma)/m;
const CSS_VALUES = /"[^"\n]*"|'[^'\n]*'|\[[^\]\n]*\]|url\([^)\n]*\)/g;
/** Per language: what must be there at all, then what counts for it. */
const SIGNS: readonly (readonly [Language, RegExp | null, RegExp])[] = [
  ['python', /^[ \t]*(def|class|for|while|if|with|try|import|from)\b.*(:|import .*|import [\w.]+( as \w+)?)$/m, /^[ \t]*(def \w+\(|from [\w.]+ import |import [\w.]+( as \w+)?$|(if|elif|for|while|with|except|class) .*:$|(else|try|finally):$|@\w+$|return\b)|\bself\./gm],
  ['rust', /\b(fn \w+|let mut |impl\b|pub (fn|struct|enum|mod|const|type|use)|use \w+(::[\w{*]+)+|println!|#!?\[\w+)/, /\b(fn \w+|let (mut )?\w+|impl\b|pub\b|use \w+::|mut \w|unsafe\b|match .* \{|(Some|Ok|Err)\(|[ui](8|16|32|64|size)\b)|\w!\(|#!?\[\w+|&self|&mut|-> |=> |::\w/g],
  ['go', /^(package \w+$|import \($|func [(\w])/m, /^(package \w+|import |func [(\w]|type \w+ (struct|interface))| := |\bfmt\.|\bchan\b|\bnil\b|\b(if|for|switch) .* \{$/gm],
  ['java', /^[ \t]*(import|package) (static )?[\w.*]+;|\b(public|private|protected) (static |final |abstract )*(class|interface|enum|void|int|long|boolean|String|[A-Z]\w*(<.*>)?) \w+|System\.out/m, /^[ \t]*(import|package) [\w.* ]+;|\b(public|private|protected|final|throws|extends|implements|boolean|String)\b|\bnew [A-Z]|System\.out|@[A-Z]\w+/gm],
  ['csharp', /^[ \t]*(using [\w.]+;|namespace [\w.]+)|\bConsole\.|\bget; /m, /^[ \t]*(using [\w.]+;|namespace )|\b(public|private|protected|internal|string|var|async|override|readonly)\b|\bConsole\.|\bget; |\bnew \w/gm],
  ['cpp', /^[ \t]*#(include|define|if|ifdef|ifndef|pragma)\b|\bstd::|\bint main\(|^typedef |^(static |extern |inline |const |unsigned )*(void|int|char|float|double|struct \w+|\w+_t) \*?\w+(\(|\[|;| =)/m, /^[ \t]*(#\w+|typedef\b|(static|extern|inline|const|unsigned|struct|union|void|int|char|long|float|double|bool|auto)\b)|\w->\w|\bstd::|\w_t\b|\b(printf|malloc|sizeof)\(|\bNULL\b/gm],
  ['ruby', null, /^[ \t]*(end$|require ['"]|attr_\w+ |def \w+[?!]?(\(.*\))?$|module [A-Z])|\bdo \|/gm],
  ['typescript', null, /\b(const|let|var) ([\w$]+ ?[=:,;]|[{[])|=> |\bfunction\b|\bimport .* from ['"]|\bimport ['"]|\bexport (const|default|function|type|interface|class|declare|\*|\{)|^[ \t]*(declare |export )*(interface|type|class) \w+.*[{=]$| === | !== |\bconsole\.\w+\(|\brequire\(|\bmodule\.exports\b|\w\??: (string|number|boolean|unknown|any)\b|^[ \t]*(public|private|readonly) \w+[(:]|^[ \t]*return\b/gm],
  ['css', /\{/, /[\w\])*] ?\{|[\w-]+: ?[^;{}\n]+[;}]/g],
  ['sql', /^[ \t]*(select|insert|update|delete|create|alter|drop|with|grant)\s/im, /^[ \t]*(select|from|where|(left |inner )?join|(group|order) by|insert into|(create|alter|drop) \w+|update|delete from|values|set|having|limit|with \w+ as)\b(?!:)/gim],
  ['shellscript', null, /^[ \t]*(#!.*sh\b|sudo |apt |npm |git |cd |echo |local |set -|exit |export \w+=|then$|else$|fi$|done$|esac$|if \[|\$ |\w+="?\$)|; (then|do)$|"\$\{?[\w@]|\$\(|\[\[ /gm],
  ['yaml', null, /^[ \t]*(- )?[\w.-]+:( .*[^;{,])?$|^[ \t]*- [^;{]+$/gm],
];
/** Tags in the middle of code, which plain TypeScript never has. */
const JSX = /(return|=>|[(?:]|&&) *\(?\s*<[A-Za-z>][^]*?(<\/[\w.]*>|\/>)/;
/** A guess for pasted code. The list in the status bar corrects it. */
export function guess(code: string): Language | null {
  const start = code.slice(0, 12_000).trimStart();
  if (/^[[{]/.test(start)) { try { JSON.parse(code); return 'json'; } catch { /* Not JSON. */ } }
  if (start.startsWith('<?php')) return 'php';
  if (/^<(!doctype|[a-z][\w-]*[\s>])/i.test(start)) return 'html';
  // A licence at the top says nothing about the language.
  const text = start.replace(/^[ \t]*(\/\*[^]*?\*\/|\/\/.*$)/gm, '').slice(0, 6000);
  let best: Language | null = null, most = 0;
  for (const [language, needed, sign] of SIGNS) {
    if ((needed && !needed.test(text)) || (language === 'css' && NOT_CSS.test(text.replace(CSS_VALUES, '')))) continue;
    const hits = text.match(sign)?.length ?? 0;
    if (hits > most) { best = language; most = hits; }
  }
  return best === 'typescript' && JSX.test(text) ? 'tsx' : best;
}
