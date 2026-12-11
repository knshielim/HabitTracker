import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

type Sprig = {
  getState: () => {
    hydrated: boolean;
    resetEverything: () => void;
    completeOnboarding: (o: object) => void;
  };
};

test('rest one habit for a week, see it resting, then bring it back early', async ({ page }) => {
  await page.goto('./?e2e=1');
  await page.waitForFunction(
    () => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated,
  );
  await page.evaluate(() => {
    const s = (window as unknown as { __sprig: Sprig }).__sprig.getState();
    s.resetEverything();
    s.completeOnboarding({ name: 'Keisha', demo: true });
  });

  await page.goto('./?e2e=1#/habits/demo-read');
  await page.getByRole('button', { name: 'Actions for Read' }).first().click();
  await page.getByRole('menuitem', { name: 'Rest for a while…' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: /Give Read a rest/ })).toBeVisible();
  await dialog.getByRole('button', { name: 'A week' }).click();
  await expect(dialog).toContainText('7 rest days for Read');
  const axe = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
    [],
  );
  await dialog.getByRole('button', { name: 'Rest habit' }).click();

  const note = page.getByRole('status').filter({ hasText: 'Resting from' });
  await expect(note).toBeVisible();

  await page.goto('./?e2e=1#/habits');
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Read' }).getByText('resting'),
  ).toBeVisible();

  await page.goto('./?e2e=1#/habits/demo-read');
  await note.getByRole('button', { name: 'Cancel rest' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Resting from' })).toHaveCount(0);
});
