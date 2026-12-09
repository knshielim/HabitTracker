import { expect, test } from '@playwright/test';

const PAGES = ['/', '/habits', '/habits/demo-read', '/calendar', '/insights', '/achievements', '/challenges', '/journal', '/settings', '/design'];

type Sprig = { getState: () => { hydrated: boolean; resetEverything: () => void; completeOnboarding: (o: object) => void } };

// Wide content (heatmaps, tables, tab strips) must scroll inside its own card, never the whole page.
for (const demo of [true, false]) {
  test(`no horizontal page overflow (${demo ? 'demo data' : 'fresh start'})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./?e2e=1');
    await page.waitForFunction(() => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated);
    await page.evaluate((demo) => {
      const s = (window as unknown as { __sprig: Sprig }).__sprig;
      s.getState().resetEverything();
      s.getState().completeOnboarding({ name: 'Keisha', demo });
    }, demo);
    const overflowing: string[] = [];
    for (const path of PAGES) {
      await page.goto(`./?e2e=1#${path}`);
      await page.waitForTimeout(700);
      const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      if (scroll > client + 1) overflowing.push(`${path}: ${scroll}px > ${client}px`);
    }
    expect(overflowing, overflowing.join('\n')).toEqual([]);
  });
}
