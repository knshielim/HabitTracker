// Captures every main page in light + dark at desktop + mobile into docs/screenshots/.
// Usage: npm run build && npm run screenshots
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4179;
const BASE = `http://localhost:${PORT}/HabitTracker/?e2e=1`;
const PAGES = [
  ['overview', '/'],
  ['habits', '/habits'],
  ['habit-detail', '/habits/demo-read'],
  ['calendar', '/calendar'],
  ['insights', '/insights'],
  ['achievements', '/achievements'],
  ['challenges', '/challenges'],
  ['journal', '/journal'],
  ['settings', '/settings'],
  ['design', '/design'],
];
const only = process.argv[2];

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
await mkdir('docs/screenshots', { recursive: true });
const browser = await chromium.launch();
try {
  for (const theme of ['light', 'dark']) {
    for (const [device, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(BASE);
      await page.waitForFunction(() => window.__sprig?.getState().hydrated);
      await page.evaluate(() => {
        const s = window.__sprig.getState();
        s.resetEverything();
        window.__sprig.getState().completeOnboarding({ name: 'Keisha', demo: true });
      });
      for (const [name, path] of PAGES) {
        if (only && name !== only) continue;
        await page.goto(`${BASE}#${path}`);
        await page.waitForTimeout(900);
        await page.screenshot({ path: `docs/screenshots/${name}-${device}-${theme}.png`, fullPage: device === 'desktop' && name === 'overview' });
      }
      if (errors.length) console.log(`[${theme}/${device}] console errors:\n  ` + [...new Set(errors)].join('\n  '));
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
}
console.log('screenshots saved');
