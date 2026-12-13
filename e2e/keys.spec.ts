import { expect, test } from '@playwright/test';

type Sprig = {
  getState: () => {
    hydrated: boolean;
    resetEverything: () => void;
    completeOnboarding: (o: object) => void;
  };
};

test('number keys check habits off from the Overview', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Keyboard shortcut; phones have no number row to press');
  await page.goto('./?e2e=1');
  await page.waitForFunction(
    () => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated,
  );
  await page.evaluate(() => {
    const s = (window as unknown as { __sprig: Sprig }).__sprig.getState();
    s.resetEverything();
    s.completeOnboarding({ name: 'Keisha', demo: true });
  });
  await page.goto('./?e2e=1#/');
  const list = page.getByRole('list', { name: 'Habits for the selected day' });
  const first = list.getByRole('listitem').first().getByRole('checkbox');
  const was = await first.isChecked();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('1');
  await expect(first).toBeChecked({ checked: !was });
  await page.keyboard.press('1');
  await expect(first).toBeChecked({ checked: was });

  // Holding Shift shows which key goes with which row, and the digits still work.
  await page.keyboard.down('Shift');
  await expect(list.locator('kbd').first()).toHaveText('1');
  await page.keyboard.press('Digit1');
  await expect(first).toBeChecked({ checked: !was });
  await page.keyboard.up('Shift');
  await expect(list.locator('kbd')).toHaveCount(0);

  // The cheat sheet lists it.
  await page.keyboard.press('?');
  await expect(
    page.getByRole('dialog').getByText('Check off habit 1–9 on the Overview'),
  ).toBeVisible();
});
