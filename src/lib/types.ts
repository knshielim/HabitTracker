/** Core domain types for Sprig. See docs/ARCHITECTURE.md for the full data model. */

export type HabitType = 'boolean' | 'count' | 'duration' | 'quit';
export type Category =
  | 'health'
  | 'fitness'
  | 'learning'
  | 'mindfulness'
  | 'productivity'
  | 'social'
  | 'finance'
  | 'custom';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';
export type HabitStatus = 'active' | 'paused' | 'archived';
export type ScheduleKind = 'daily' | 'weekdays' | 'timesPerWeek' | 'everyNDays' | 'timesPerMonth';

/** A date in local time, formatted YYYY-MM-DD. */
export type DateKey = string;

export interface Schedule {
  kind: ScheduleKind;
  /** Weekdays for kind 'weekdays' (0 = Sunday … 6 = Saturday). */
  days?: number[];
  /** N for timesPerWeek / everyNDays / timesPerMonth. */
  n?: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: HabitColor;
  category: Category;
  type: HabitType;
  /** Target per day for count/duration habits (duration in minutes). */
  target?: number;
  unit?: string;
  step?: number;
  schedule: Schedule;
  timeOfDay: TimeOfDay;
  reminders: string[];
  why?: string;
  /** Implementation intention — the cue that triggers the habit, e.g. "After I pour my morning coffee". */
  cue?: string;
  /** The two-minute version for low-energy days, e.g. "Read one page". Logging it still counts. */
  tinyVersion?: string;
  startDate: DateKey;
  endDate?: DateKey;
  order: number;
  status: HabitStatus;
  createdAt: number;
  updatedAt: number;
}

export interface CheckIn {
  id: string;
  habitId: string;
  date: DateKey;
  value: number;
  completed: boolean;
  /** Intentional rest day — never breaks a streak. */
  skipped?: boolean;
  /** Protected by a streak freeze token. */
  frozen?: boolean;
  /** Done as the habit's tiny version: counts as completed, shown with a seedling. */
  tiny?: boolean;
  note?: string;
  mood?: Mood;
  createdAt: number;
  updatedAt?: number;
}

export type Mood = 1 | 2 | 3 | 4 | 5;

export type HabitColor =
  | 'violet'
  | 'green'
  | 'orange'
  | 'blue'
  | 'pink'
  | 'teal'
  | 'amber'
  | 'red'
  | 'sky'
  | 'lime';

export type ThemePref = 'light' | 'dark' | 'system';
export type Accent = 'fern' | 'iris' | 'leaf' | 'ocean' | 'sunset' | 'rose' | 'teal';

export interface AiSettings {
  enabled: boolean;
  provider: 'gemini';
  apiKey: string;
  model: string;
  shareNotes: boolean;
}

export interface Settings {
  theme: ThemePref;
  accent: Accent;
  /** 0 = Sunday, 1 = Monday */
  weekStart: 0 | 1;
  /** The day rolls over at this hour (0–6). Night owls can set 3 → the day ends at 3 AM. */
  dayRolloverHour: number;
  backfillDays: number;
  sounds: boolean;
  reminders: boolean;
  reviewDay: number;
  soundscape: 'off' | 'brown' | 'pink' | 'white';
  /** Show today's habits-left count on the installed app's icon. Missing means on. */
  appBadge?: boolean;
  ai: AiSettings;
}

export interface Profile {
  id: string;
  name: string;
  email?: string;
  avatar: string;
  createdAt: number;
  freezeTokens: number;
  /** Keys of streak milestones that already awarded a freeze token. */
  freezeAwards: string[];
  /** Last date the freeze auto-apply pass ran. */
  lastFreezeCheck?: DateKey;
  companionName: string;
  onboarded: boolean;
  settings: Settings;
}

export interface DayLog {
  date: DateKey;
  mood?: Mood;
  note?: string;
}

export interface JournalEntry {
  id: string;
  date: DateKey;
  type: 'daily' | 'weekly-review';
  content: string;
  wins?: string;
  obstacles?: string;
  plan?: string;
  mood?: Mood;
  createdAt: number;
}

export interface Routine {
  id: string;
  name: string;
  emoji: string;
  habitIds: string[];
  timeOfDay: TimeOfDay;
}

export interface Challenge {
  id: string;
  habitId: string;
  length: 7 | 21 | 30 | 66;
  startDate: DateKey;
  status: 'active' | 'completed' | 'abandoned';
  completedAt?: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}

export interface FocusSession {
  id: string;
  habitId: string;
  date: DateKey;
  minutes: number;
  endedAt: number;
}

export interface ProfileData {
  profile: Profile;
  habits: Habit[];
  /** Keyed by `${habitId}|${date}` */
  checkIns: Record<string, CheckIn>;
  dayLogs: Record<DateKey, DayLog>;
  journal: JournalEntry[];
  routines: Routine[];
  challenges: Challenge[];
  achievements: Record<string, UnlockedAchievement>;
  focusSessions: FocusSession[];
}

export type CheckInMap = Record<string, CheckIn>;
