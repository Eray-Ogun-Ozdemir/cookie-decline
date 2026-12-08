import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../public/popup.css', import.meta.url), 'utf8');

/** The custom properties of the first `:root { … }` block after `from`. */
function palette(from: number): Record<string, string> {
  const start = css.indexOf(':root', from);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,8})\s*;/gi)].map(match => [match[1], match[2]]));
}

const light = palette(0);
const dark = { ...light, ...palette(css.indexOf('prefers-color-scheme: dark')) };

function rgb(hex: string): number[] {
  const digits = hex.slice(1);
  const full = digits.length <= 4 ? [...digits].map(digit => digit + digit).join('') : digits;
  return [0, 2, 4].map(index => parseInt(full.slice(index, index + 2), 16) / 255);
}

/** WCAG 2 relative luminance and contrast ratio. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = rgb(hex).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

// Text needs 4.5:1 (WCAG 1.4.3). Switches, the status dot, and the focus ring
// need 3:1 against what is next to them (WCAG 1.4.11).
const PAIRS: [string, string, number][] = [
  ['text', 'bg', 4.5], ['text', 'card', 4.5],
  ['text-secondary', 'bg', 4.5], ['text-secondary', 'card', 4.5],
  ['text-muted', 'bg', 4.5],
  ['error', 'bg', 4.5],
  ['ok', 'bg', 3],
  ['track-off', 'card', 3], ['track-on', 'card', 3],
  ['knob', 'track-off', 3], ['knob', 'track-on', 3],
  ['dot-off', 'card', 3], ['ok', 'card', 3],
  ['focus', 'card', 3], ['focus', 'bg', 3],
];

for (const [name, colors] of Object.entries({ light, dark })) {
  test(`${name} palette: text and controls are readable`, () => {
    for (const [foreground, background, minimum] of PAIRS) {
      assert.ok(colors[foreground] && colors[background], `${name}: --${foreground} or --${background} is missing`);
      const ratio = contrast(colors[foreground], colors[background]);
      assert.ok(ratio >= minimum, `${name}: --${foreground} on --${background} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`);
    }
  });
}

test('dark palette defines every color of the light palette', () => {
  assert.deepEqual(Object.keys(palette(css.indexOf('prefers-color-scheme: dark'))).sort(), Object.keys(light).sort());
});

test('colors are used only through the palette', () => {
  const rules = css.slice(css.lastIndexOf('}', css.indexOf('* {')) + 1);
  assert.deepEqual(rules.match(/#[0-9a-f]{3,8}\b/gi) ?? [], []);
});
