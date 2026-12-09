// Generates favicons, PWA icons and the Open Graph image from the SVG logomark.
// Usage: npm run icons   (requires `sharp`; falls back to SVG-only if unavailable)
import { readFile, writeFile } from 'node:fs/promises';

const mark = await readFile(new URL('../src/assets/brand/logomark.svg', import.meta.url), 'utf8');
let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('sharp not available — keeping SVG icons only');
  process.exit(0);
}
const out = (f) => new URL(`../public/${f}`, import.meta.url).pathname;

const png = (svg, size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer();

// Maskable: full-bleed background with the mark inside the 80% safe zone.
const inner = mark.replace('<svg ', '<svg x="64" y="64" width="384" height="384" ');
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#5B4BEA"/>${inner}</svg>`;

await writeFile(out('pwa-192.png'), await png(mark, 192));
await writeFile(out('pwa-512.png'), await png(mark, 512));
await writeFile(out('pwa-maskable-512.png'), await png(maskable, 512));
await writeFile(out('apple-touch-icon.png'), await png(maskable, 180));
await writeFile(out('favicon-32.png'), await png(mark, 32));

const markInline = mark.replace('<svg ', '<svg x="96" y="200" width="150" height="150" ');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F2FF"/><stop offset="1" stop-color="#E7F8EE"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1040" cy="120" r="220" fill="#5B4BEA" opacity="0.08"/>
  <circle cx="1120" cy="560" r="160" fill="#22C55E" opacity="0.10"/>
  ${markInline}
  <text x="276" y="300" font-family="DejaVu Sans, sans-serif" font-size="112" font-weight="700" fill="#161625" letter-spacing="-4">sprig</text>
  <text x="280" y="352" font-family="DejaVu Sans, sans-serif" font-size="34" fill="#5C5C74">Tiny habits. Real growth.</text>
  <text x="96" y="470" font-family="DejaVu Sans, sans-serif" font-size="26" fill="#5C5C74">Streaks · Insights · Achievements · Offline-first PWA</text>
  <g transform="translate(96 510)">
    ${[0.62, 0.8, 0.55, 0.9, 1, 0.74, 0.85].map((h, i) => `<rect x="${i * 46}" y="${60 - h * 60}" width="30" height="${h * 60}" rx="8" fill="#7B6CFF" opacity="${0.5 + h / 2}"/>`).join('')}
  </g>
</svg>`;
await writeFile(out('og-image.png'), await sharp(Buffer.from(og)).png().toBuffer());
console.log('icons generated');
