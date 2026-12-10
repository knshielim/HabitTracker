import { addDays, formatDate, rangeKeys } from '@/lib/date';
import { getCheckIn } from '@/lib/habits/schedule';
import { globalStreak, habitRatio, rangeRatio } from '@/lib/habits/stats';
import { computeStreak } from '@/lib/habits/streaks';
import { generateInsights } from '@/lib/insights/engine';
import type { Insight } from '@/lib/insights/types';
import type { DateKey, ProfileData } from '@/lib/types';

export interface WeeklyReportRow {
  name: string;
  emoji: string;
  color: string;
  done: number;
  due: number;
  rate: number;
  streak: number;
  best: number;
  unit: string;
}

export interface WeeklyReport {
  filename: string;
  html: string;
  from: DateKey;
  to: DateKey;
  rate: number;
  done: number;
  due: number;
  moodAverage: number | null;
  rows: WeeklyReportRow[];
  insights: Insight[];
}

const COLOR_HEX: Record<string, string> = {
  violet: '#7c6cf2', green: '#22c55e', orange: '#f97316', blue: '#3b82f6', pink: '#ec4899',
  teal: '#14b8a6', amber: '#f59e0b', red: '#ef4444', sky: '#0ea5e9', lime: '#84cc16',
};

const MOOD_EMOJI = ['', '😞', '😕', '😐', '🙂', '😄'];

/** Escape text for safe inclusion in HTML. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

/** Average mood across the range: day logs first, falling back to the mean of check-in moods for that day. */
export function averageMood(data: ProfileData, from: DateKey, to: DateKey): number | null {
  const vals: number[] = [];
  for (const d of rangeKeys(from, to)) {
    const logged = data.dayLogs[d]?.mood;
    if (logged) {
      vals.push(logged);
      continue;
    }
    const ms = data.habits.map((h) => getCheckIn(data.checkIns, h.id, d)?.mood).filter((m): m is NonNullable<typeof m> => !!m);
    if (ms.length) vals.push(ms.reduce((a, b) => a + b, 0) / ms.length);
  }
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

function headline(rate: number): string {
  if (rate >= 90) return 'An outstanding week — you were on fire! 🔥';
  if (rate >= 70) return 'A strong, steady week. Keep that rhythm going! 🌿';
  if (rate >= 40) return 'Solid progress — every check-in counts. 🌱';
  if (rate > 0) return 'A quieter week. Small steps still move you forward. 🌤️';
  return 'A fresh week is the perfect place to start. 🌅';
}

/**
 * Build a self-contained HTML weekly report (inline CSS, no external assets) for the
 * 7 days ending on `today`. Pure: no DOM access, deterministic for the given input.
 */
export function buildWeeklyReport(data: ProfileData, today: DateKey, opts: { insights?: Insight[]; generatedAt?: Date } = {}): WeeklyReport {
  const ws = data.profile.settings.weekStart;
  const from = addDays(today, -6);
  const to = today;
  const habits = data.habits.filter((h) => h.status !== 'archived');
  const active = habits.filter((h) => h.status === 'active');
  const overall = rangeRatio(active, data.checkIns, from, to, ws);
  const rows: WeeklyReportRow[] = habits
    .map((h) => {
      const r = habitRatio(h, data.checkIns, from, to, ws);
      const s = computeStreak(h, data.checkIns, today, ws);
      return { name: h.name, emoji: h.emoji, color: COLOR_HEX[h.color] ?? COLOR_HEX.violet, done: r.done, due: r.due, rate: r.rate, streak: s.current, best: s.best, unit: s.unit };
    })
    .sort((a, b) => b.rate - a.rate || b.streak - a.streak);
  const insights = (opts.insights ?? generateInsights({ data, today })).slice(0, 3);
  const mood = averageMood(data, from, to);
  const showUp = globalStreak(data.checkIns, today);
  const range = `${formatDate(from, { month: 'short', day: 'numeric' }, 'en-US')} – ${formatDate(to, { month: 'short', day: 'numeric', year: 'numeric' }, 'en-US')}`;
  const name = data.profile.name?.trim();
  const generated = (opts.generatedAt ?? new Date()).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const rowHtml = rows.length
    ? rows
        .map(
          (r) => `<tr>
  <td><span class="dot" style="background:${r.color}"></span><span class="emoji">${escapeHtml(r.emoji)}</span>${escapeHtml(r.name)}</td>
  <td class="num">${r.done}/${r.due}</td>
  <td><div class="bar" role="img" aria-label="${r.rate}% complete"><span style="width:${r.rate}%;background:${r.color}"></span></div><span class="pct">${r.rate}%</span></td>
  <td class="num">${plural(r.streak, r.unit)}</td>
  <td class="num">${plural(r.best, r.unit)}</td>
</tr>`,
        )
        .join('\n')
    : '<tr><td colspan="5" class="empty">No habits yet — add one to see it here.</td></tr>';

  const insightHtml = insights.length
    ? insights.map((i) => `<li><span class="ie">${escapeHtml(i.emoji)}</span><div><strong>${escapeHtml(i.title)}</strong><p>${escapeHtml(i.message)}</p></div></li>`).join('\n')
    : '<li><span class="ie">🌱</span><div><strong>Keep logging</strong><p>A few more days of check-ins will unlock personalised insights.</p></div></li>';

  const moodText = mood === null ? '—' : `${mood.toFixed(1)} / 5 ${MOOD_EMOJI[Math.round(mood)] ?? ''}`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Sprig weekly report · ${escapeHtml(range)}</title>
<style>
  :root { --bg:#fbf5ea; --surface:#fffcf6; --fg:#2a2118; --muted:#5f5244; --border:#e6d9c3; --primary:#2d7547; --soft:#e6f2e2; --success:#1f6b33; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0f1714; --surface:#16211c; --fg:#eef3e8; --muted:#afc0b3; --border:#2c3d35; --primary:#8fd6a0; --soft:#1f3a2a; --success:#a8e5b6; } }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font:15px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { max-width:760px; margin:0 auto; padding:32px 16px 48px; }
  header { background:linear-gradient(135deg, var(--primary), #a855f7); color:#fff; border-radius:20px; padding:28px; }
  header .eyebrow { text-transform:uppercase; letter-spacing:.08em; font-size:12px; opacity:.85; font-weight:600; }
  header h1 { margin:6px 0 4px; font-size:28px; line-height:1.2; }
  header p { margin:0; opacity:.92; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; margin:16px 0 24px; }
  .kpi { background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:16px; }
  .kpi .label { font-size:12px; color:var(--muted); font-weight:600; text-transform:uppercase; letter-spacing:.04em; }
  .kpi .value { font-size:26px; font-weight:700; margin-top:4px; font-variant-numeric:tabular-nums; }
  section { background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:20px; margin-bottom:16px; }
  h2 { font-size:17px; margin:0 0 12px; }
  table { width:100%; border-collapse:collapse; font-size:14px; }
  th { text-align:left; font-size:12px; color:var(--muted); font-weight:600; padding:0 8px 8px; border-bottom:1px solid var(--border); }
  td { padding:10px 8px; border-bottom:1px solid var(--border); vertical-align:middle; }
  tr:last-child td { border-bottom:0; }
  .num { font-variant-numeric:tabular-nums; white-space:nowrap; }
  .dot { display:inline-block; width:8px; height:8px; border-radius:99px; margin-right:8px; vertical-align:middle; }
  .emoji { margin-right:6px; }
  .bar { display:inline-block; width:90px; height:8px; border-radius:99px; background:var(--soft); overflow:hidden; vertical-align:middle; margin-right:8px; }
  .bar span { display:block; height:100%; border-radius:99px; }
  .pct { font-variant-numeric:tabular-nums; font-weight:600; }
  .empty { color:var(--muted); text-align:center; }
  ul.insights { list-style:none; margin:0; padding:0; display:grid; gap:12px; }
  ul.insights li { display:flex; gap:12px; align-items:flex-start; }
  .ie { flex:none; width:36px; height:36px; display:grid; place-items:center; border-radius:10px; background:var(--soft); font-size:18px; }
  ul.insights p { margin:2px 0 0; color:var(--muted); font-size:14px; }
  footer { text-align:center; color:var(--muted); font-size:12px; margin-top:24px; }
  @media (max-width:560px) { .bar { width:56px; } th:nth-child(5), td:nth-child(5) { display:none; } }
  @media print { body { background:#fff; } header { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
</style>
</head>
<body>
<main>
  <header>
    <div class="eyebrow">Sprig · Weekly report</div>
    <h1>${name ? `${escapeHtml(name)}’s week` : 'Your week'} in habits</h1>
    <p>${escapeHtml(range)} · ${escapeHtml(headline(overall.rate))}</p>
  </header>
  <div class="kpis">
    <div class="kpi"><div class="label">Completion</div><div class="value">${overall.rate}%</div></div>
    <div class="kpi"><div class="label">Check-ins</div><div class="value">${overall.done}<span style="font-size:15px;color:var(--muted)"> / ${overall.due}</span></div></div>
    <div class="kpi"><div class="label">Show-up streak</div><div class="value">${plural(showUp.current, 'day')}</div></div>
    <div class="kpi"><div class="label">Average mood</div><div class="value">${moodText}</div></div>
  </div>
  <section>
    <h2>Habits this week</h2>
    <table>
      <thead><tr><th scope="col">Habit</th><th scope="col">Done / due</th><th scope="col">Rate</th><th scope="col">Streak</th><th scope="col">Best</th></tr></thead>
      <tbody>
${rowHtml}
      </tbody>
    </table>
  </section>
  <section>
    <h2>Top insights</h2>
    <ul class="insights">
${insightHtml}
    </ul>
  </section>
  <footer>Generated by Sprig on ${escapeHtml(generated)} · Your data never left your device.</footer>
</main>
</body>
</html>
`;

  return { filename: `sprig-weekly-report-${today}.html`, html, from, to, rate: overall.rate, done: overall.done, due: overall.due, moodAverage: mood, rows, insights };
}
