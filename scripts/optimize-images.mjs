// Turns the owner's original images (renders are often 5–30 MB PNGs) into web-ready JPEGs in src/assets/.
// Astro makes the responsive AVIF/WebP sizes from these at build time; this step keeps the repository
// small and gives Astro clean sources: sRGB, no metadata, no transparency, no larger than needed.
//
// Usage: node scripts/optimize-images.mjs [manifest.json]   (default: scripts/image-sources.json)
//
// Manifest: an array of
//   { "from": "<original, relative to the repo>", "to": "src/assets/.../<name>.jpg",
//     "crop": [l, t, w, h],  optional: cut this window (original pixels) first, e.g. to align a series of views
//     "pad": "3:2",          optional: pad (never crop) to this ratio, e.g. for floor plans and drawings
//     "background": "#fff",  optional: fill for transparency and padding (default white)
//     "quality": 82 }        optional: JPEG quality (default 82; drawings look cleaner at 90)
// The originals live in docs/reference/owner-assets/ (gitignored), so this runs on a machine that has them.
import sharp from 'sharp';
import { readFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

/** Long edge in px: the largest width the page templates request (project hero, 2400w). */
const MAX = 2400;

const manifest = process.argv[2] ?? 'scripts/image-sources.json';
const items = JSON.parse(readFileSync(manifest, 'utf8'));
const missing = items.filter((it) => !existsSync(it.from));
if (missing.length) {
  console.error(`optimize-images: ${missing.length} original(s) not found:\n` + missing.map((m) => `  ${m.from}`).join('\n'));
  process.exit(1);
}

const mb = (n) => (n / 1e6).toFixed(1);
let before = 0;
let after = 0;

for (const it of items) {
  const background = it.background ?? '#ffffff';
  const meta = await sharp(it.from).metadata();
  const [w, h] = it.crop ? it.crop.slice(2) : [meta.width, meta.height];
  // Canvas before scaling: the image (or its crop window) itself, or padded out to the requested ratio.
  let [cw, ch] = [w, h];
  if (it.pad) {
    const [a, b] = it.pad.split(':').map(Number);
    [cw, ch] = [Math.max(w, Math.round(h * (a / b))), Math.max(h, Math.round(w * (b / a)))];
  }
  const scale = Math.min(1, MAX / Math.max(cw, ch));
  const src = sharp(it.from).rotate();
  if (it.crop) {
    const [left, top, width, height] = it.crop;
    if (left < 0 || top < 0 || left + width > meta.width || top + height > meta.height) {
      console.error(`optimize-images: crop ${it.crop} is outside ${it.from} (${meta.width}×${meta.height})`);
      process.exit(1);
    }
    src.extract({ left, top, width, height });
  }
  const img = src
    .resize(Math.round(cw * scale), Math.round(ch * scale), { fit: 'contain', background })
    .flatten({ background });

  mkdirSync(dirname(it.to), { recursive: true });
  const quality = it.quality ?? 82;
  const out = await img
    .toColourspace('srgb')
    .jpeg({ quality, mozjpeg: true, chromaSubsampling: quality >= 90 ? '4:4:4' : '4:2:0' })
    .toFile(it.to);

  before += statSync(it.from).size;
  after += out.size;
  console.log(`${it.to.padEnd(58)} ${String(out.width).padStart(4)}×${String(out.height).padEnd(4)} ${mb(statSync(it.from).size).padStart(5)} MB → ${(out.size / 1e3).toFixed(0).padStart(4)} KB`);
}

console.log(`\n${items.length} image(s): ${mb(before)} MB → ${mb(after)} MB`);
