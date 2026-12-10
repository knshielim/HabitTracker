import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

type Store = {
  hydrated: boolean;
  resetEverything: () => void;
  completeOnboarding: (o: object) => void;
  addHabit: (h: object) => void;
  toggleCheckIn: (habitId: string, date: string) => void;
  activeProfileId: string;
  profiles: Record<string, { habits: { id: string }[] }>;
};
type Sprig = { getState: () => Store };

for (const scheme of ['light', 'dark'] as const) {
  test(`backup nudge appears once real progress piles up (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('./?e2e=1');
    await page.waitForFunction(
      () => (window as unknown as { __sprig?: Sprig }).__sprig?.getState().hydrated,
    );
    await page.evaluate(() => {
      localStorage.removeItem('sprig:last-backup');
      localStorage.removeItem('sprig:backup-snoozed-until');
      const s = (window as unknown as { __sprig: Sprig }).__sprig;
      s.getState().resetEverything();
      s.getState().completeOnboarding({ name: 'Keisha', demo: false });
      const key = (i: number) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      s.getState().addHabit({
        name: 'Read',
        emoji: '📚',
        color: 'violet',
        category: 'learning',
        type: 'boolean',
        schedule: { kind: 'daily' },
        timeOfDay: 'evening',
        reminders: [],
        startDate: key(60),
      });
      const st = s.getState();
      const habit = st.profiles[st.activeProfileId].habits[0];
      for (let i = 35; i >= 1; i--) s.getState().toggleCheckIn(habit.id, key(i));
    });
    await page.goto('./?e2e=1#/');
    const card = page.getByRole('region', { name: /Tuck your garden in safely/ });
    await expect(card).toBeVisible();
    await expect(card).toContainText('35 check-ins');

    const res = await new AxeBuilder({ page })
      .include('section[aria-labelledby="backup-nudge-title"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(
      res.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => v.id),
    ).toEqual([]);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      card.getByRole('button', { name: /Download a backup/ }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.json$/);
    await expect(card).toBeHidden();

    // The backup is remembered: Settings says so, and the nudge stays away after a reload.
    await page.goto('./?e2e=1#/settings#data');
    await expect(page.getByText('Last backup: today.')).toBeVisible();
    await page.goto('./?e2e=1#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: /Tuck your garden in safely/ })).toHaveCount(0);
  });
}
