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
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#2D7547"/>${inner}</svg>`;

await writeFile(out('pwa-192.png'), await png(mark, 192));
await writeFile(out('pwa-512.png'), await png(mark, 512));
await writeFile(out('pwa-maskable-512.png'), await png(maskable, 512));
await writeFile(out('apple-touch-icon.png'), await png(maskable, 180));
await writeFile(out('favicon-32.png'), await png(mark, 32));

const markInline = mark.replace('<svg ', '<svg x="96" y="200" width="150" height="150" ');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="sun" cx="0.8" cy="0" r="0.8"><stop offset="0" stop-color="#FDD6A0"/><stop offset="1" stop-color="#FBF5EA" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#FBF5EA"/>
  <rect width="1200" height="630" fill="url(#sun)"/>
  <circle cx="1010" cy="150" r="70" fill="#F2A541" opacity="0.85"/>
  <path d="M0 540C180 470 360 500 560 520S920 470 1200 500V630H0Z" fill="#E6F2E2"/>
  <path d="M0 585C220 540 420 560 640 575S1000 545 1200 560V630H0Z" fill="#CFE5C8"/>
  ${markInline}
  <text x="276" y="300" font-family="DejaVu Serif, Georgia, serif" font-size="112" font-weight="700" fill="#2A2118" letter-spacing="-3">sprig</text>
  <path d="M282 338c60-14 130 10 200-2s110-8 150 0" fill="none" stroke="#6FB266" stroke-width="8" stroke-linecap="round"/>
  <text x="280" y="390" font-family="DejaVu Sans, sans-serif" font-size="34" fill="#5F5244">Tiny habits. Real growth.</text>
  <text x="96" y="470" font-family="DejaVu Sans, sans-serif" font-size="26" fill="#5F5244">Streaks · Insights · Achievements · Offline-first PWA</text>
  <g transform="translate(860 330)">
    ${[0.62, 0.8, 0.55, 0.9, 1, 0.74, 0.85].map((h, i) => `<rect x="${i * 40}" y="${150 - h * 150}" width="14" height="${h * 150}" rx="7" fill="#2D7547" opacity="${0.55 + h / 2.5}"/><ellipse cx="${i * 40 + 7 + 9}" cy="${150 - h * 150 + 10}" rx="10" ry="5" transform="rotate(-30 ${i * 40 + 16} ${150 - h * 150 + 10})" fill="#6FB266"/>`).join('')}
  </g>
</svg>`;
await writeFile(out('og-image.png'), await sharp(Buffer.from(og)).png().toBuffer());
console.log('icons generated');
