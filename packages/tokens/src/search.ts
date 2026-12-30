import type { Oklch } from './oklch.js';
import { contrastEmitted, inGamut, solveLightness } from './oklch.js';
import type { AccentName, AnsiChromaticSlot } from './palette.js';
import {
  ACCENTS, ANSI_HUE, BASE_CHROMA, BASE_HUE, BRIGHT_TO_NORMAL, CHROMA_CEILING, CHROMA_DEFAULT,
  CONTRAST_FLOOR, NON_TEXT_FLOOR, SYNTAX, neutral,
} from './palette.js';
import {
  LIGHT_ACCENT_DEPTH, LIGHT_ACCENT_MARGIN, LIGHT_CHROMA_CEILING, LIGHT_CHROMA_FLOOR_EXCEPTION,
  LIGHT_HUE_DRIFT, LIGHT_SPLIT, LIGHT_SYNTAX_FLOOR, lightComment, lightEditorNeutral, lightNeutral,
} from './light.js';
import type { Marker } from './solve.js';
import { solveMarker } from './solve.js';
import { mapValues } from './util.js';

// Every colour the palette searches for instead of authoring. `finish.ts` runs this at build
// time and stores the result in `finished.ts`, which is what the published package loads.
// Read only authored values here, never one that comes from `finished.ts`, such as
// `lightAccents` or `fgLight.link`: a search on a stored value would settle a build late.

const CHROMA_BOOST = 1.35;
// The first lab pass asked for 1.10x accent chroma. Feed that preference into the
// solver rather than multiplying its result: several hues sit on the sRGB boundary,
// and the emitted colour must still clear the darker light-theme input surface.
const LIGHT_ACCENT_CHROMA_SCALE = 1.10;
const CHROMA_STEP = 0.98;
const LIGHTNESS_STEP = 0.001;
const LIGHTNESS_SEARCH_STEPS = 50;
const floorTo = (value: number, places: number): number =>
  Math.floor(value * 10 ** places) / 10 ** places;

const gamutSafe = (lightness: number, chroma: number, hue: number, label: string): Oklch => {
  let candidateChroma = chroma;
  for (let i = 0; i < 240; i += 1) {
    const candidate: Oklch = [lightness, Math.round(candidateChroma * 10000) / 10000, hue];
    if (inGamut(candidate)) return candidate;
    candidateChroma *= CHROMA_STEP;
  }
  throw new Error(`no in-gamut light colour for ${label}`);
};

// Dark accents lose contrast on a light page, so lightness drops and chroma rises.
// The two constraints fight: more chroma leaves the sRGB gamut at the lightness the
// floor demands. Walk chroma down until a colour satisfies both, then verify against
// the emitted hex; roundingShift measures the gap near the floor on its grid.
//
// The reference surface is `input`, not `page`: an accent that only clears the floor on
// a light surface fails the moment it lands on a native control. `hover` is darker, but
// hover rows use neutral text; `input` is the darkest surface where accent text lands.
const solveOnLightSurface = (
  name: AccentName, hue: number, startChroma: number, floor: number, minimumChroma = 0,
  editorFloor = 0,
): Oklch => {
  let chroma = startChroma;
  for (let i = 0; i < 60; i += 1) {
    const rounded = Math.round(chroma * 10000) / 10000;
    // Lower lightness means more contrast here, so rounding down never breaks the floor.
    let L = floorTo(solveLightness(rounded, hue, lightNeutral.input, floor, 'down'), 3);
    if (editorFloor > 0) {
      L = Math.min(L, floorTo(solveLightness(rounded, hue, lightNeutral.page, editorFloor, 'down'), 3));
    }
    for (let step = 0; step <= LIGHTNESS_SEARCH_STEPS; step += 1) {
      const colour: Oklch = [L, rounded, hue];
      if (inGamut(colour) && contrastEmitted(colour, lightNeutral.input) >= floor
        && (editorFloor === 0 || contrastEmitted(colour, lightNeutral.page) >= editorFloor)) return colour;
      L -= LIGHTNESS_STEP;
    }
    // An in-gamut branch can occur below the continuous contrast boundary. The modest
    // lower-lightness window above is intentional: it retains more of the authored band
    // for copper and green without selecting their near-black branch.
    if (rounded <= minimumChroma) break;
    chroma *= CHROMA_STEP;
  }
  throw new Error(`no in-gamut light colour for ${name} at ${floor}:1`);
};

const lightHue = (name: AccentName): number => ACCENTS[name][2] + (LIGHT_HUE_DRIFT[name] ?? 0);

const lightAccent = (name: AccentName): Oklch => {
  const chroma = ACCENTS[name][1];
  const hue = lightHue(name);
  const ceiling = LIGHT_CHROMA_CEILING[name] ?? CHROMA_CEILING[name] ?? CHROMA_DEFAULT[1];
  const minimum = LIGHT_CHROMA_FLOOR_EXCEPTION[name] ?? CHROMA_DEFAULT[0];
  return solveOnLightSurface(
    name,
    hue,
    Math.min(chroma * CHROMA_BOOST * LIGHT_ACCENT_CHROMA_SCALE, ceiling),
    LIGHT_SYNTAX_FLOOR,
    minimum,
    contrastEmitted(lightComment, lightNeutral.page) * (LIGHT_ACCENT_DEPTH[name] ?? LIGHT_ACCENT_MARGIN),
  );
};

const LIGHT_SUBTLE_LIGHTNESS = 0.9265;

// A subtle fill carries no text of its own, so only the gamut constrains it.
const lightSubtle = (name: AccentName): Oklch => {
  const [, chroma, hue] = ACCENTS[name];
  let candidate = Math.min(
    chroma * 0.35 * LIGHT_ACCENT_CHROMA_SCALE,
    (1 - LIGHT_SUBTLE_LIGHTNESS) * 0.6 * LIGHT_ACCENT_CHROMA_SCALE,
  );
  for (let i = 0; i < 60; i += 1) {
    const colour: Oklch = [LIGHT_SUBTLE_LIGHTNESS, Math.round(candidate * 10000) / 10000, hue];
    if (inGamut(colour)) return colour;
    candidate *= CHROMA_STEP;
  }
  throw new Error(`no in-gamut light subtle fill for ${name}`);
};

const LIGHT_LINE_CHROMA = 0.17;

// The lightest in-gamut colour that clears the non-text floor on `input`.
const lightLine = (name: AccentName, hue: number): Oklch => {
  for (let step = 900; step > 300; step -= 1) {
    const colour = gamutSafe(step / 1000, LIGHT_LINE_CHROMA, hue, `${name} line`);
    if (contrastEmitted(colour, lightNeutral.input) >= NON_TEXT_FLOOR) return colour;
  }
  throw new Error(`no light line colour for ${name}`);
};

const strongest = (name: string, marker: Marker): Oklch => {
  const best = solveMarker(marker);
  if (best === null) throw new Error(`no readable ${name}`);
  return best.colour;
};

// The strips carry the line number, the current line's included, so both answer to 3:1.
// Green starts 0.06 above the coral for colour vision, and its chroma cap keeps the pair
// equally loud.
const lightStrip = (name: string, hue: number, lightness: [number, number], maxChroma: number): Oklch =>
  strongest(`light ${name} strip`, {
    hues: [hue], against: lightNeutral.page,
    foregrounds: { lineNumber: lightEditorNeutral.muted, activeLineNumber: lightEditorNeutral.textPrimary },
    stacks: [[]], floor: NON_TEXT_FLOOR, minChroma: 0.04, lightness, chroma: [0.04, maxChroma],
  });

// The coverage gutter fills the line-number cell, so it answers to 3:1 against the number
// alone. VS Code derives it from the diff keys unless it is set, which would put the diff's
// pale wash under a number it cannot carry.
const lightGutter = (name: string, hue: number): Oklch =>
  strongest(`light coverage gutter for ${name}`, {
    hues: [hue], against: lightNeutral.page, foregrounds: { lineNumber: lightEditorNeutral.muted },
    stacks: [[]], floor: NON_TEXT_FLOOR, minChroma: 0.04, lightness: [0.6, 0.98], chroma: [0.04, 0.18],
  });

export const search = () => {
  const accents = mapValues(ACCENTS, (value, name) => {
    const hue = lightHue(name);
    const split = LIGHT_SPLIT[name];
    const solid = lightAccent(name);
    return {
      subtle: lightSubtle(name),
      border: solveOnLightSurface(
        name,
        hue,
        Math.min(value[1] * 0.5 * LIGHT_ACCENT_CHROMA_SCALE, 0.09),
        NON_TEXT_FLOOR,
      ),
      solid,
      line: split ? lightLine(name, split.lineHue) : solid,
    };
  });
  const removed = lightStrip('removed', ACCENTS.coral[2], [0.6, 0.98], 0.18);
  const readable = {
    normal: lightNeutral.textPrimary,
    comment: lightComment,
    ...mapValues(SYNTAX, (accent): Oklch => accents[accent].solid),
  };
  const hoverEdge = (background: Oklch, direction: 'up' | 'down'): number =>
    solveLightness(BASE_CHROMA, BASE_HUE, background, NON_TEXT_FLOOR + 0.1, direction);

  return {
    accents,
    ansi: mapValues(ANSI_HUE as Record<AnsiChromaticSlot, AccentName>, (accent, slot): Oklch => {
      const [L, C, H] = accents[accent].solid;
      return gamutSafe(L - BRIGHT_TO_NORMAL, C, H, `ansi ${slot}`);
    }),
    strip: {
      added: lightStrip('added', ACCENTS.green[2], [removed[0] + 0.061, 0.98], 0.10),
      removed,
    },
    coverage: {
      covered: lightGutter('covered', ACCENTS.green[2]),
      uncovered: lightGutter('uncovered', ACCENTS.coral[2]),
    },
    obsidian: {
      // Obsidian's page and code selection must remain visible while its comment text stays readable.
      selection: strongest('Obsidian light selection', {
        hues: [210], against: lightNeutral.raised, foregrounds: readable,
        stacks: [[]], floor: CONTRAST_FLOOR, lightness: [0.900, 0.920], chroma: [0.040, 0.060],
      }),
      highlight: strongest('Obsidian light highlight', {
        hues: [90], against: lightNeutral.page, foregrounds: { ...readable, link: accents.blue.solid },
        stacks: [[]], floor: CONTRAST_FLOOR, lightness: [0.900, 0.920], chroma: [0.060, 0.080],
      }),
      activeRow: strongest('Obsidian light active row', {
        hues: [90], against: lightNeutral.surface, foregrounds: { active: accents.gold.solid },
        stacks: [[]], floor: CONTRAST_FLOOR, lightness: [0.870, 0.920], chroma: [0.030, 0.080],
      }),
      hoverEdgeLightness: { dark: hoverEdge(neutral.hover, 'up'), light: hoverEdge(lightNeutral.hover, 'down') },
    },
  };
};

export type Finished = ReturnType<typeof search>;
