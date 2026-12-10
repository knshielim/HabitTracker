import { expect, test } from '@playwright/test';

test('onboarding → demo → every page → habit CRUD → export', async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('./');
  // Onboarding
  await page.getByRole('button', { name: /get started/i }).click();
  await page.getByLabel('Your name', { exact: true }).fill('Keisha');
  await page.getByRole('button', { name: /continue/i }).click();
  await page.getByRole('button', { name: /continue/i }).click();
  await page.getByRole('button', { name: /skip for now|continue/i }).click();
  await page.getByRole('button', { name: /load demo data/i }).click();
  await expect(page.getByRole('heading', { name: /keisha/i })).toBeVisible();

  // Visit every page
  for (const [path, heading] of [
    ['habits', 'Habits'], ['calendar', 'Calendar'], ['insights', 'Insights'], ['achievements', 'Achievements'],
    ['challenges', 'Challenges'], ['journal', 'Journal'], ['settings', 'Make Sprig yours'], ['design', 'Sprig, by design'],
  ] as const) {
    await page.goto(`./#/${path}`);
    await expect(page.getByRole('heading', { level: 1, name: heading }).first()).toBeVisible();
  }

  // Create a habit
  await page.goto('./#/habits');
  await page.getByRole('button', { name: /new habit/i }).first().click();
  await page.getByLabel('Habit name').fill('Stretch daily');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /^next/i }).click();
  await page.getByRole('button', { name: /create habit/i }).click();
  await expect(page.getByRole('link', { name: 'Stretch daily', exact: true })).toBeVisible();

  // Edit it
  await page.getByRole('button', { name: 'Actions for Stretch daily' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Habit name').fill('Stretch every morning');
  await page.getByRole('button', { name: /save now/i }).click();
  await expect(page.getByRole('link', { name: 'Stretch every morning', exact: true })).toBeVisible();

  // Delete it (with undo available)
  await page.getByRole('button', { name: 'Actions for Stretch every morning' }).click();
  await page.getByRole('menuitem', { name: /delete/i }).click();
  await page.getByRole('button', { name: 'Delete habit' }).click();
  await expect(page.getByRole('link', { name: /Stretch every morning/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();

  // Check off a habit on the dashboard
  await page.goto('./#/');
  const box = page.getByRole('checkbox', { name: /check off meditate/i }).first();
  await box.click();
  await expect(page.getByRole('checkbox', { name: /uncheck meditate/i }).first()).toBeChecked();

  // Low-energy day: log the tiny version of Journal from its row menu
  await page.getByRole('button', { name: 'More actions for Journal' }).first().click();
  await page.getByRole('menuitem', { name: /tiny version: write one sentence/i }).click();
  await expect(page.getByRole('checkbox', { name: /uncheck journal/i }).first()).toBeChecked();
  await expect(page.getByText('Tiny version done 🌱').first()).toBeVisible();

  // Export
  await page.goto('./#/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /export json/i }).click();
  expect((await download).suggestedFilename()).toMatch(/sprig-backup-.*\.json/);

  // Persistence across reload
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Make Sprig yours' })).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
  void isMobile;
});
