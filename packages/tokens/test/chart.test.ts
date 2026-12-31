import { test, expect } from 'vitest';
import { CHART_ORDER, NON_TEXT_FLOOR, chart, contrastEmitted, distanceEmitted, hex, hexToOklch, inGamut, lightNeutral, neutral, webDarkSurface, webLightSurface, webPopover } from '../src/index.js';
import type { Oklch } from '../src/index.js';

// Machado, Oliveira and Fernandes (2009), full severity, in linear sRGB.
const MISSING = {
  red: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  green: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
} as const;
const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const encoded = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const seen = (colour: Oklch, missing: keyof typeof MISSING): Oklch => {
  const rgb = [1, 3, 5].map((at) => linear(parseInt(hex(colour).slice(at, at + 2), 16) / 255));
  return hexToOklch(`#${MISSING[missing].map((row) => {
    const value = Math.min(1, Math.max(0, row.reduce((sum, weight, i) => sum + weight * rgb[i]!, 0)));
    return Math.round(encoded(value) * 255).toString(16).padStart(2, '0');
  }).join('')}`);
};
const apart = (a: Oklch, b: Oklch): number =>
  Math.min(...(['red', 'green'] as const).map((missing) => distanceEmitted(seen(a, missing), seen(b, missing))));

const GROUNDS = {
  dark: [neutral.editor, webDarkSurface, neutral.widget, webPopover.dark],
  light: [lightNeutral.page, webLightSurface.surface, webLightSurface.raised, webPopover.light],
};

test.each(['dark', 'light'] as const)('%s chart colours show on every ground a chart sits on', (scheme) => {
  chart[scheme].forEach((colour, i) => {
    expect(inGamut(colour), CHART_ORDER[i]).toBe(true);
    for (const ground of GROUNDS[scheme]) {
      expect(contrastEmitted(colour, ground), `${CHART_ORDER[i]} on ${hex(ground)}`).toBeGreaterThanOrEqual(NON_TEXT_FLOOR);
    }
  });
});

test.each(['dark', 'light'] as const)('%s chart neighbours stay apart, with red-green colour blindness too', (scheme) => {
  const colours = chart[scheme];
  for (let i = 1; i < colours.length; i += 1) {
    const pair = `${CHART_ORDER[i - 1]} beside ${CHART_ORDER[i]}`;
    expect(distanceEmitted(colours[i - 1]!, colours[i]!), pair).toBeGreaterThanOrEqual(0.15);
    expect(apart(colours[i - 1]!, colours[i]!), pair).toBeGreaterThanOrEqual(0.08);
  }
});

// A legend compares every colour with every other, whatever sits side by side in the chart.
test.each(['dark', 'light'] as const)('no two %s chart colours are the same to a red-green colour blind reader', (scheme) => {
  chart[scheme].forEach((a, i) => chart[scheme].slice(0, i).forEach((b, j) => {
    expect(apart(a, b), `${CHART_ORDER[j]} and ${CHART_ORDER[i]}`).toBeGreaterThanOrEqual(0.05);
  }));
});

// Marks in a scatter plot or on a map are not in legend order.
test.each(['dark', 'light'] as const)('the first four %s chart colours stay apart in any order', (scheme) => {
  const four = chart[scheme].slice(0, 4);
  four.forEach((a, i) => four.slice(0, i).forEach((b, j) => {
    expect(apart(a, b), `${CHART_ORDER[j]} and ${CHART_ORDER[i]}`).toBeGreaterThanOrEqual(0.08);
  }));
});

test('no Light chart colour is much darker than the rest', () => {
  const lightness = chart.light.map(([L]) => L);
  expect(Math.max(...lightness) - Math.min(...lightness)).toBeLessThanOrEqual(0.11);
});
