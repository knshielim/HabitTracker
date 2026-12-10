import { expect, test } from '@playwright/test';

type Sprig = {
  getState: () => {
    hydrated: boolean;
    resetEverything: () => void;
    completeOnboarding: (o: object) => void;
    updateSettings: (p: object) => void;
  };
};
type BadgeLog = { __badge: (number | 'clear')[] };

test('the installed app icon counts habits left today', async ({ page }) => {
  // Stand in for the Badging API, which headless Chromium doesn't expose outside an installed app.
  await page.addInitScript(() => {
    const w = window as unknown as BadgeLog;
    w.__badge = [];
    Object.assign(navigator, {
      setAppBadge: async (n?: number) => void w.__badge.push(n ?? 0),
      clearAppBadge: async () => void w.__badge.push('clear'),
    });
  });
  await page.goto('./?e2e=1');
  await page.waitForFunction(
    () => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated,
  );
  await page.evaluate(() => {
    const s = (window as unknown as { __sprig: Sprig }).__sprig.getState();
    s.resetEverything();
    s.completeOnboarding({ name: 'Keisha', demo: true });
  });
  const last = () => page.evaluate(() => (window as unknown as BadgeLog).__badge.at(-1));
  await expect.poll(last).toEqual(expect.any(Number));
  const before = (await last()) as number;
  expect(before).toBeGreaterThan(0);

  // Ticking one habit off lowers the count straight away.
  await page.goto('./?e2e=1#/');
  const row = page.getByRole('checkbox', { checked: false }).first();
  await row.click();
  await expect.poll(last).toBe(before - 1 || 'clear');

  // Turning the setting off clears the icon.
  await page.evaluate(() =>
    (window as unknown as { __sprig: Sprig }).__sprig
      .getState()
      .updateSettings({ appBadge: false }),
  );
  await expect.poll(last).toBe('clear');
});
