import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

type Sprig = {
  getState: () => { hydrated: boolean; resetEverything: () => void; completeOnboarding: (o: object) => void };
  setState: (fn: (s: { activeProfileId: string; profiles: Record<string, { checkIns: Record<string, { date: string }> }> }) => void) => void;
};

for (const scheme of ['light', 'dark'] as const) {
  test(`welcome back after a quiet stretch (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('./?e2e=1');
    await page.waitForFunction(() => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated);
    await page.evaluate(() => {
      const s = (window as unknown as { __sprig: Sprig }).__sprig;
      s.getState().resetEverything();
      s.getState().completeOnboarding({ name: 'Keisha', demo: true });
      // Wipe today and the four days before it, as if the app hadn't been opened.
      const key = (i: number) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const quiet = [0, 1, 2, 3, 4].map(key);
      s.setState((st) => {
        const p = st.profiles[st.activeProfileId];
        for (const k of Object.keys(p.checkIns)) if (quiet.includes(p.checkIns[k].date)) delete p.checkIns[k];
      });
    });
    await page.goto('./?e2e=1#/');
    const card = page.getByRole('region', { name: /Welcome back, Keisha/ });
    await expect(card).toBeVisible();
    await expect(card).toContainText('away 4 days');

    const res = await new AxeBuilder({ page }).include('section[aria-labelledby="welcome-back-title"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

    await card.getByRole('button', { name: 'Count them as rest' }).click();
    await expect(page.getByText(/4 days marked as rest/)).toBeVisible();
    // The quiet days are rest days now: the card confirms and keeps the restart tip until closed.
    const saved = page.getByRole('region', { name: /Streaks saved/ });
    await expect(saved).toBeVisible();
    await saved.getByRole('button', { name: 'Close the welcome back note' }).click();
    await expect(saved).toBeHidden();
    await expect(page.getByRole('region', { name: 'Break in progress' })).toHaveCount(0);
  });
}
