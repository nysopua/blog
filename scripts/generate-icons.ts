// Renders the PNG icons of public/manifest.json and the apple-touch-icon from public/favicon.svg.
// Run with `pnpm icons` after changing the favicon, and commit the PNGs.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const publicDir = resolve(import.meta.dirname, '../public');
const favicon = readFileSync(resolve(publicDir, 'favicon.svg'));
const faviconSide = 32;
// The favicon's tile color, filled edge to edge where the platform crops the icon itself.
const tile = '#0a0a0f';

type Icon = {
  file: string;
  size: number;
  // The share of the side the favicon covers, centered.
  art: number;
  // Fill the whole square with the tile color, for icons whose corners the platform masks.
  fullBleed: boolean;
};

const icons: Icon[] = [
  { file: 'icon-192.png', size: 192, art: 1, fullBleed: false },
  { file: 'icon-512.png', size: 512, art: 1, fullBleed: false },
  // Maskable: the art stays inside the central 80% safe zone whatever shape the launcher cuts.
  { file: 'icon-maskable-512.png', size: 512, art: 0.8, fullBleed: true },
  // iOS rounds the corners itself and turns transparency black.
  { file: 'apple-touch-icon.png', size: 180, art: 1, fullBleed: true },
];

for (const { file, size, art, fullBleed } of icons) {
  const artSide = Math.round(size * art);
  // Rasterize the SVG at the target size instead of scaling up a 32 px bitmap.
  const artPng = await sharp(favicon, { density: (72 * artSide) / faviconSide })
    .resize(artSide, artSide)
    .png()
    .toBuffer();
  const image = fullBleed
    ? sharp({ create: { width: size, height: size, channels: 3, background: tile } }).composite([{ input: artPng }])
    : sharp(artPng);
  const { size: bytes } = await image.png({ palette: true, compressionLevel: 9 }).toFile(resolve(publicDir, file));
  console.log(`${file} ${size}x${size} ${bytes} B`);
}
