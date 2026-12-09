export type InsightSeverity = 'positive' | 'info' | 'warning' | 'tip';

export interface InsightAction {
  label: string;
  /** Route to navigate to (hash path). */
  to?: string;
  /** Named command handled by the UI (e.g. 'add-template', 'apply-tuning'). */
  command?: string;
  payload?: Record<string, string | number>;
}

export interface Insight {
  id: string;
  rule: string;
  severity: InsightSeverity;
  title: string;
  message: string;
  emoji: string;
  metric?: { label: string; value: string };
  /** Higher ranks first (0–100). */
  score: number;
  habitId?: string;
  action?: InsightAction;
}
