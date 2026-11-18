// Checks that every color in the shiki theme meets WCAG AA (4.5:1) against the
// code block background and each line background (highlight, diff add/remove)
// declared as --code-* custom properties in global.css.
import { readFileSync } from 'node:fs';

const AA = 4.5;
const theme = JSON.parse(readFileSync('src/styles/shiki-theme.json', 'utf8')) as {
  colors: Record<string, string>;
  tokenColors: { scope: string | string[]; settings: { foreground?: string } }[];
};
const css = readFileSync('src/styles/global.css', 'utf8');

const backgrounds = Object.fromEntries(
  [...css.matchAll(/(--code-[\w-]+):\s*(#[\da-f]{6});/gi)].map(([, name, value]) => [name, value]),
);

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const foregrounds = new Map<string, string>([[theme.colors['editor.foreground'], 'editor.foreground']]);
for (const { scope, settings } of theme.tokenColors) {
  if (settings.foreground) foregrounds.set(settings.foreground, [scope].flat()[0]);
}

const failures: string[] = [];
if (theme.colors['editor.background'].toLowerCase() !== backgrounds['--code-bg']?.toLowerCase()) {
  failures.push(`editor.background ${theme.colors['editor.background']} differs from --code-bg ${backgrounds['--code-bg']}`);
}
for (const [fg, scope] of foregrounds) {
  if (!/^#[\da-f]{6}$/i.test(fg)) {
    failures.push(`${scope}: ${fg} is not an opaque #rrggbb color`);
    continue;
  }
  const ratios = Object.entries(backgrounds).map(([name, bg]) => [name, contrast(fg, bg)] as const);
  console.log(`${fg} ${scope.padEnd(32)} ${ratios.map(([name, r]) => `${name.slice(7)} ${r.toFixed(2)}`).join('  ')}`);
  for (const [name, r] of ratios) if (r < AA) failures.push(`${scope} ${fg} on ${name}: ${r.toFixed(2)} < ${AA}`);
}

if (Object.keys(backgrounds).length === 0) failures.push('no --code-* backgrounds found in global.css');
if (failures.length > 0) {
  console.error(`\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`\nAll ${foregrounds.size} theme colors meet ${AA}:1 on ${Object.keys(backgrounds).length} backgrounds`);
