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

const SIGNS: readonly (readonly [Language, RegExp])[] = [
  ['python', /^\s*(def \w+\(.*\).*:|from [\w.]+ import |import \w+( as \w+)?$|elif .*:|if .*:$|for .* in .*:$|@\w+$|class \w+.*:$)/gm],
  ['rust', /\b(fn \w+|let mut |impl\b|pub (fn|struct|enum|mod)|use [\w:]+(::[\w{*]+)|println!|&self|-> (Self|Result|Option))/g],
  ['go', /^(package \w+|import \(|func [(\w])|:= |\bfmt\.|\bchan\b|if err != nil/gm],
  ['java', /\b(public (static |final )*(class|void|int|String|interface)|System\.out|private (final )?\w+ \w+[;=]|import java)/g],
  ['csharp', /^\s*(using [\w.]+;|namespace )|\b(Console\.|get; (set|init);|public (async |override )*(record|Task)|string\??\s\w+ [{=])/gm],
  ['cpp', /^\s*#(include|define|ifdef|pragma)|\bstd::\w+ ?[<(]|\b(printf|malloc)\(|\bint main\(/gm],
  ['ruby', /^\s*(end$|require ['"]|attr_\w+ |def \w+[?!]?(\(.*\))?$|module [A-Z])|\bdo \|/gm],
  ['tsx', /<\/?[A-Z]\w*[\s/>]|className=|return \(\s*</g],
  ['typescript', /\b(const|let) [\w{[]|=> |\bfunction\b|\bimport .* from ['"]|\bexport (const|default|function|type|interface)|\binterface \w+ \{|===|console\.log|require\(/g],
  ['css', /^\s*([.#@:]?[\w-]+[^;{}\n]*\{$|[\w-]+: [^;{}]+;$)/gm],
  ['sql', /^\s*(select|from|where|join|left join|group by|order by|insert into|create table|update|with \w+ as)\b/gim],
  ['shellscript', /^\s*(#!.*sh\b|sudo |apt |npm |git |cd |echo |export \w+=|fi$|done$|if \[|\$ )/gm],
  ['yaml', /^\s*(- )?[\w.-]+:( [^{;]*)?$/gm],
];
/** A guess for pasted code. The list in the status bar corrects it. */
export function guess(code: string): Language | null {
  const text = code.slice(0, 6000), start = text.trimStart();
  if (/^[[{]/.test(start)) { try { JSON.parse(code); return 'json'; } catch { /* Not JSON. */ } }
  if (start.startsWith('<?php')) return 'php';
  if (/^<(!doctype|[a-z][\w-]*[\s>])/i.test(start)) return 'html';
  let best: Language | null = null, most = 0;
  for (const [language, sign] of SIGNS) { const hits = text.match(sign)?.length ?? 0; if (hits > most) { best = language; most = hits; } }
  return best;
}
