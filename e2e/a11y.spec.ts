import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/habits', '/habits/demo-read', '/habits/demo-meditate', '/calendar', '/insights', '/achievements', '/challenges', '/journal', '/settings', '/design'];

for (const scheme of ['light', 'dark'] as const) {
  test(`no serious axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('./?e2e=1');
    await page.waitForFunction(() => (window as unknown as { __sprig?: { getState: () => { hydrated: boolean } } }).__sprig?.getState().hydrated);
    await page.evaluate(() => {
      const s = (window as unknown as { __sprig: { getState: () => { resetEverything: () => void; completeOnboarding: (o: object) => void } } }).__sprig;
      s.getState().resetEverything();
      s.getState().completeOnboarding({ name: 'Keisha', demo: true });
    });
    const report: string[] = [];
    for (const path of PAGES) {
      await page.goto(`./?e2e=1#${path}`);
      await page.waitForTimeout(1500);
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      for (const v of res.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
        report.push(`${path} ${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
      }
    }
    expect(report, report.join('\n')).toEqual([]);
  });
}
