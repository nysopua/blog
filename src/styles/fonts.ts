import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import jetbrainsMono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url';
import orbitron700 from '@fontsource/orbitron/files/orbitron-latin-700-normal.woff2?url';
import orbitron900 from '@fontsource/orbitron/files/orbitron-latin-900-normal.woff2?url';

// Fontsource's `latin` subset. Japanese text falls through to system fonts.
const latin =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

const faces = [
  { family: 'Inter Variable', weight: '100 900', url: inter },
  { family: 'JetBrains Mono Variable', weight: '100 800', url: jetbrainsMono },
  { family: 'Orbitron', weight: '700', url: orbitron700 },
  { family: 'Orbitron', weight: '900', url: orbitron900 },
];

export const fontFaceCss = faces
  .map(
    ({ family, weight, url }) =>
      `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url(${url}) format('woff2');unicode-range:${latin}}`,
  )
  .join('');

// Lighthouse names Orbitron 700 text as the LCP element on /blog/ (the h1) and
// on articles (the header logo), so it is the one font worth preloading.
export const lcpFontUrl = orbitron700;
