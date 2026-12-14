import { expect, test } from '@playwright/test';

type Sprig = {
  getState: () => {
    hydrated: boolean;
    resetEverything: () => void;
    completeOnboarding: (o: object) => void;
  };
};

test.beforeEach(async ({ page }) => {
  await page.goto('./?e2e=1');
  await page.waitForFunction(() => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated);
  await page.evaluate(() => {
    const s = (window as unknown as { __sprig: Sprig }).__sprig.getState();
    s.resetEverything();
    s.completeOnboarding({ name: 'Keisha', demo: true });
  });
});

test('the habit page shows when a habit really gets checked off', async ({ page }) => {
  await page.goto('./?e2e=1#/habits/demo-read');
  await expect(page.getByRole('heading', { name: 'When you check it off' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Morning: \d+% \(\d+\), Afternoon: \d+% \(\d+\), Evening: \d+% \(\d+\)$/ })).toBeVisible();
  await expect(page.getByText(/^Mostly in the evening/)).toBeVisible();
});

test('the coach recaps everything and its input stays clear of toasts', async ({ page }) => {
  await page.goto('./?e2e=1#/');
  await page.keyboard.press('c');
  const input = page.getByLabel('Ask your coach a question');
  await input.fill('how am I doing?');
  await input.press('Enter');
  await expect(page.getByText(/Here's your garden at a glance, Keisha/)).toBeVisible();
  await expect(page.getByText('This week:')).toBeVisible();
  // Any toast that shows up must not overlap the message box.
  const box = await input.boundingBox();
  for (const t of await page.locator('[aria-live="polite"] > *').all()) {
    const r = await t.boundingBox();
    if (!r || !box) continue;
    expect(r.y + r.height <= box.y || r.y >= box.y + box.height || r.x + r.width <= box.x || r.x >= box.x + box.width).toBe(true);
  }
});

test('the habit page names the habit it is most often done with', async ({ page }) => {
  await page.goto('./?e2e=1#/habits/demo-meditate');
  await expect(page.getByText('Often done with')).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: /Journal/ }).click();
  await expect(page).toHaveURL(/#\/habits\/demo-journal$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Journal' })).toBeVisible();
});

test('a habit and its usual partner become a routine in one tap, with undo', async ({ page }) => {
  await page.goto('./?e2e=1#/habits/demo-meditate');
  await page.getByRole('button', { name: 'Make it a routine' }).click();
  await expect(page.getByText(/Routine “Meditate.*Journal.*” planted/)).toBeVisible();
  const link = page.getByRole('main').getByRole('link', { name: /^in “/ });
  await expect(link).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Make it a routine' })).toBeVisible();
  await page.getByRole('button', { name: 'Make it a routine' }).click();
  await page.getByRole('main').getByRole('link', { name: /^in “/ }).click();
  await expect(page).toHaveURL(/tab=routines/);
  await expect(page.getByText(/Meditate.*\+.*Journal/).first()).toBeVisible();
});

test('toasts on the calendar day panel stay clear of it, and Undo keeps it open', async ({ page }) => {
  await page.goto('./?e2e=1#/calendar');
  await page.locator('main [aria-current="date"]').first().click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('checkbox').first().click();
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeVisible();
  const note = panel.getByRole('textbox').first();
  const box = await note.boundingBox();
  for (const t of await page.locator('[data-toaster] > *').all()) {
    const r = await t.boundingBox();
    if (!r || !box) continue;
    expect(r.y + r.height <= box.y || r.y >= box.y + box.height || r.x + r.width <= box.x || r.x >= box.x + box.width).toBe(true);
  }
  await undo.click();
  await expect(panel).toBeVisible();
});

test('every opening chip in the coach gets a real answer', async ({ page }) => {
  for (const chip of ["What's my best habit?", 'How did I do last week?', 'When do I usually skip?', 'Any suggestions?']) {
    await page.goto('./?e2e=1#/');
    await page.keyboard.press('c');
    await page.getByRole('button', { name: chip, exact: true }).click();
    await expect(page.getByText(chip, { exact: true }).last()).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.getByText(/I'm not sure about that one/)).toHaveCount(0);
    await page.keyboard.press('Escape');
  }
});
