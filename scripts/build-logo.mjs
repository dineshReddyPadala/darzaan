// Builds the transparent Darzaan logo variants from the supplied artwork.
//
//   cd scripts && npm install && node build-logo.mjs [path-to-original]
//
// The original has a flat cream background. Colour-to-alpha turns that into real
// transparency so the logo sits cleanly on white, ivory or any other surface.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const original = resolve(process.argv[2] ?? join(root, 'design', 'darzaan-logo-original.webp'));
if (!existsSync(original)) throw new Error(`Original logo not found: ${original}`);

const out = join(root, 'design', 'build');
mkdirSync(out, { recursive: true });

const { data, info } = await sharp(original).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;

// Background colour: the most common colour in the image. The backdrop is flat, so this is exact.
const counts = new Map();
for (let p = 0; p < width * height; p += 3) {
  const key = (data[p * 3] << 16) | (data[p * 3 + 1] << 8) | data[p * 3 + 2];
  counts.set(key, (counts.get(key) ?? 0) + 1);
}
const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
const bg = [top >> 16, (top >> 8) & 255, top & 255];
// Colour to alpha: pixel = alpha * fg + (1 - alpha) * bg. Take the largest alpha any channel needs,
// with a small dead zone so JPEG-like noise in the background becomes fully transparent.
const rgba = Buffer.alloc(width * height * 4);
for (let p = 0; p < width * height; p += 1) {
  const i = p * 3;
  let alpha = 0;
  for (let c = 0; c < 3; c += 1) {
    const v = data[i + c];
    const b = bg[c];
    const a = v < b ? (b - v) / b : v > b ? (v - b) / (255 - b || 1) : 0;
    if (a > alpha) alpha = a;
  }
  alpha = alpha < 0.03 ? 0 : Math.min(1, (alpha - 0.03) / 0.97);
  const o = p * 4;
  if (alpha === 0) continue;
  for (let c = 0; c < 3; c += 1) {
    const fg = (data[i + c] - bg[c] * (1 - alpha)) / alpha;
    rgba[o + c] = Math.max(0, Math.min(255, Math.round(fg)));
  }
  rgba[o + 3] = Math.round(alpha * 255);
}

// Row and column occupancy, to find the three bands: mark and needle, wordmark, tagline.
const rowInk = new Array(height).fill(0);
const colInk = new Array(width).fill(0);
for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
  if (rgba[(y * width + x) * 4 + 3] > 24) { rowInk[y] += 1; colInk[x] += 1; }
}
const bands = [];
let start = -1;
for (let y = 0; y <= height; y += 1) {
  const on = y < height && rowInk[y] > 0;
  if (on && start < 0) start = y;
  if (!on && start >= 0) { bands.push([start, y - 1]); start = -1; }
}
console.log('background', bg, 'size', width, height, 'bands', bands);

// The needle tip touches the wordmark, so the artwork has two bands (mark + wordmark) and the tagline.
const tagline = bands[bands.length - 1];
const lockup = [bands[0][0], bands[bands.length - 2][1]];

const full = sharp(rgba, { raw: { width, height, channels: 4 } });
const crop = async (box, name, { pad = 0.04, size } = {}) => {
  const region = await sharp(rgba, { raw: { width, height, channels: 4 } }).extract(box).png().toBuffer();
  const trimmed = await sharp(region).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const px = Math.round(Math.max(trimmed.info.width, trimmed.info.height) * pad);
  let img = sharp(trimmed.data).extend({ top: px, bottom: px, left: px, right: px, background: { r: 0, g: 0, b: 0, alpha: 0 } });
  // 640 px is about 3x the largest place the logo is shown, so it stays sharp on high-density screens.
  img = sharp(await img.png().toBuffer()).resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true });
  if (size) img = img.resize(size.width, size.height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  await img.clone().webp({ quality: 92, alphaQuality: 100 }).toFile(join(out, `${name}.webp`));
  await img.clone().png().toFile(join(out, `${name}.png`));
  console.log(name, (await img.clone().png().toBuffer({ resolveWithObject: true })).info);
};

// Full lockup: mark, wordmark and tagline.
await crop({ left: 0, top: lockup[0], width, height: tagline[1] - lockup[0] + 1 }, 'darzaan-logo');
// Compact: mark and wordmark, without the tagline.
await crop({ left: 0, top: lockup[0], width, height: lockup[1] - lockup[0] + 1 }, 'darzaan-logo-compact');

// Mark only: the needle D. The wordmark is the first band with ink well outside the D's columns.
const markLeft = Math.round(width * 0.35);
const markRight = Math.round(width * 0.65);
let wordTop = lockup[1];
for (let y = lockup[0]; y <= lockup[1]; y += 1) {
  let outside = 0;
  for (let x = 0; x < width; x += 1) {
    if ((x < markLeft || x > markRight) && rgba[(y * width + x) * 4 + 3] > 24) outside += 1;
  }
  if (outside > 0) { wordTop = y; break; }
}
const markBottom = wordTop - 1;
console.log('wordmark starts at row', wordTop);await crop({ left: 0, top: lockup[0], width, height: markBottom - lockup[0] + 1 }, 'darzaan-mark', { pad: 0.08 });

// Square icon for favicon and touch icon, from the mark.
const icon = async (px, name) => {
  await sharp(join(out, 'darzaan-mark.png')).resize(px, px, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(join(out, name));
};
await icon(32, 'favicon-32.png');
await icon(180, 'apple-touch-icon.png');
void full;

const targets = [
  join(root, 'web', 'public'),
  join(root, 'marketing_website', 'public'),
  join(root, 'marketing_website', 'src', 'assets'),
];
for (const dir of targets) {
  mkdirSync(dir, { recursive: true });
  for (const file of ['darzaan-logo.webp', 'darzaan-logo-compact.webp', 'darzaan-mark.webp']) copyFileSync(join(out, file), join(dir, file));
}
for (const dir of [join(root, 'web', 'public'), join(root, 'marketing_website', 'public')]) {
  for (const file of ['favicon-32.png', 'apple-touch-icon.png']) copyFileSync(join(out, file), join(dir, file));
}
console.log('done');
