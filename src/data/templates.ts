import type { Category, HabitColor, HabitType, Schedule, TimeOfDay } from '@/lib/types';

export interface HabitTemplate {
  id: string;
  name: string;
  emoji: string;
  color: HabitColor;
  category: Category;
  type: HabitType;
  target?: number;
  unit?: string;
  step?: number;
  schedule: Schedule;
  timeOfDay: TimeOfDay;
  why: string;
  /** The two-minute version for low-energy days (not for quit habits). */
  tinyVersion?: string;
  popular?: boolean;
}

const daily: Schedule = { kind: 'daily' };
const t = (x: HabitTemplate) => x;

/** 48 curated habit templates, one click to add. */
const BASE_TEMPLATES: HabitTemplate[] = [
  // Health
  t({ id: 'water', name: 'Drink water', emoji: '💧', color: 'sky', category: 'health', type: 'count', target: 8, unit: 'glasses', step: 1, schedule: daily, timeOfDay: 'anytime', why: 'Hydration keeps my energy and focus up.', popular: true }),
  t({ id: 'sleep', name: 'In bed by 11pm', emoji: '🛌', color: 'violet', category: 'health', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Good sleep makes every other habit easier.', popular: true }),
  t({ id: 'vitamins', name: 'Take vitamins', emoji: '💊', color: 'amber', category: 'health', type: 'boolean', schedule: daily, timeOfDay: 'morning', why: 'A tiny daily investment in future me.' }),
  t({ id: 'fruit', name: 'Eat fruit & veg', emoji: '🥦', color: 'lime', category: 'health', type: 'count', target: 5, unit: 'portions', step: 1, schedule: daily, timeOfDay: 'anytime', why: 'Fuel that makes me feel good.' }),
  t({ id: 'nosugar', name: 'No added sugar', emoji: '🍬', color: 'pink', category: 'health', type: 'quit', schedule: daily, timeOfDay: 'anytime', why: 'Fewer crashes, steadier energy.' }),
  t({ id: 'floss', name: 'Floss', emoji: '🦷', color: 'teal', category: 'health', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'My dentist will be proud.' }),
  t({ id: 'skincare', name: 'Skincare routine', emoji: '🧴', color: 'pink', category: 'health', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Five minutes of looking after myself.' }),
  t({ id: 'nocaffeine', name: 'No caffeine after 2pm', emoji: '☕', color: 'amber', category: 'health', type: 'quit', schedule: daily, timeOfDay: 'afternoon', why: 'Protect my sleep.' }),
  // Fitness
  t({ id: 'workout', name: 'Workout', emoji: '🏋️', color: 'orange', category: 'fitness', type: 'duration', target: 30, unit: 'min', step: 5, schedule: { kind: 'timesPerWeek', n: 3 }, timeOfDay: 'morning', why: 'Strong body, clear mind.', popular: true }),
  t({ id: 'walk', name: 'Walk 8k steps', emoji: '🚶', color: 'green', category: 'fitness', type: 'count', target: 8000, unit: 'steps', step: 1000, schedule: daily, timeOfDay: 'anytime', why: 'Movement is medicine.' }),
  t({ id: 'stretch', name: 'Stretch', emoji: '🤸', color: 'teal', category: 'fitness', type: 'duration', target: 10, unit: 'min', step: 5, schedule: daily, timeOfDay: 'morning', why: 'Less stiffness after long study sessions.' }),
  t({ id: 'run', name: 'Go for a run', emoji: '🏃', color: 'red', category: 'fitness', type: 'boolean', schedule: { kind: 'weekdays', days: [1, 3, 5] }, timeOfDay: 'morning', why: 'Training for my first 10k.' }),
  t({ id: 'yoga', name: 'Yoga', emoji: '🧘‍♀️', color: 'violet', category: 'fitness', type: 'duration', target: 20, unit: 'min', step: 5, schedule: { kind: 'timesPerWeek', n: 2 }, timeOfDay: 'evening', why: 'Flexibility and calm.' }),
  t({ id: 'pushups', name: 'Push-ups', emoji: '💪', color: 'orange', category: 'fitness', type: 'count', target: 20, unit: 'reps', step: 5, schedule: daily, timeOfDay: 'morning', why: 'Building strength one rep at a time.' }),
  t({ id: 'stairs', name: 'Take the stairs', emoji: '🪜', color: 'lime', category: 'fitness', type: 'boolean', schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, timeOfDay: 'anytime', why: 'Sneaky cardio.' }),
  t({ id: 'cycle', name: 'Cycle', emoji: '🚴', color: 'sky', category: 'fitness', type: 'duration', target: 30, unit: 'min', step: 5, schedule: { kind: 'timesPerWeek', n: 2 }, timeOfDay: 'afternoon', why: 'Fresh air and endorphins.' }),
  // Learning
  t({ id: 'read', name: 'Read', emoji: '📚', color: 'violet', category: 'learning', type: 'duration', target: 20, unit: 'min', step: 5, schedule: daily, timeOfDay: 'evening', why: 'Books make me a better thinker.', popular: true }),
  t({ id: 'language', name: 'Practise a language', emoji: '🗣️', color: 'blue', category: 'learning', type: 'duration', target: 15, unit: 'min', step: 5, schedule: daily, timeOfDay: 'anytime', why: 'Conversations in another language one day.', popular: true }),
  t({ id: 'leetcode', name: 'Solve a coding problem', emoji: '💻', color: 'teal', category: 'learning', type: 'boolean', schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, timeOfDay: 'afternoon', why: 'Sharp skills for interviews.' }),
  t({ id: 'podcast', name: 'Listen to a podcast', emoji: '🎧', color: 'pink', category: 'learning', type: 'boolean', schedule: { kind: 'timesPerWeek', n: 3 }, timeOfDay: 'anytime', why: 'Learn while I commute.' }),
  t({ id: 'flashcards', name: 'Review flashcards', emoji: '🗂️', color: 'amber', category: 'learning', type: 'count', target: 30, unit: 'cards', step: 10, schedule: daily, timeOfDay: 'morning', why: 'Spaced repetition beats cramming.' }),
  t({ id: 'study', name: 'Deep study block', emoji: '🎓', color: 'blue', category: 'learning', type: 'duration', target: 50, unit: 'min', step: 10, schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, timeOfDay: 'morning', why: 'Finish my degree strong.' }),
  t({ id: 'instrument', name: 'Practise an instrument', emoji: '🎸', color: 'orange', category: 'learning', type: 'duration', target: 20, unit: 'min', step: 5, schedule: daily, timeOfDay: 'evening', why: 'Play my favourite song start to finish.' }),
  t({ id: 'write', name: 'Write 300 words', emoji: '✍️', color: 'violet', category: 'learning', type: 'count', target: 300, unit: 'words', step: 50, schedule: daily, timeOfDay: 'morning', why: 'Writing is thinking.' }),
  // Mindfulness
  t({ id: 'meditate', name: 'Meditate', emoji: '🧘', color: 'teal', category: 'mindfulness', type: 'duration', target: 10, unit: 'min', step: 5, schedule: daily, timeOfDay: 'morning', why: 'A calmer, kinder mind.', popular: true }),
  t({ id: 'gratitude', name: 'Gratitude journal', emoji: '🙏', color: 'amber', category: 'mindfulness', type: 'count', target: 3, unit: 'things', step: 1, schedule: daily, timeOfDay: 'evening', why: 'Notice the good stuff.' }),
  t({ id: 'nophone', name: 'No phone in bed', emoji: '📵', color: 'red', category: 'mindfulness', type: 'quit', schedule: daily, timeOfDay: 'evening', why: 'Better sleep, less doomscrolling.', popular: true }),
  t({ id: 'breathe', name: 'Breathing exercise', emoji: '🌬️', color: 'sky', category: 'mindfulness', type: 'duration', target: 5, unit: 'min', step: 1, schedule: daily, timeOfDay: 'afternoon', why: 'Reset in the middle of the day.' }),
  t({ id: 'outside', name: 'Time outside', emoji: '🌳', color: 'green', category: 'mindfulness', type: 'duration', target: 20, unit: 'min', step: 5, schedule: daily, timeOfDay: 'anytime', why: 'Sunlight and perspective.' }),
  t({ id: 'screens', name: 'Screen-free hour', emoji: '🌙', color: 'violet', category: 'mindfulness', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Wind down properly.' }),
  t({ id: 'journal', name: 'Journal', emoji: '📓', color: 'pink', category: 'mindfulness', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Untangle my thoughts.' }),
  t({ id: 'nosocial', name: 'No social media before noon', emoji: '🚫', color: 'red', category: 'mindfulness', type: 'quit', schedule: daily, timeOfDay: 'morning', why: 'Mornings belong to me.' }),
  // Productivity
  t({ id: 'plan', name: 'Plan tomorrow', emoji: '🗓️', color: 'blue', category: 'productivity', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Wake up knowing what matters.', popular: true }),
  t({ id: 'inbox', name: 'Inbox zero', emoji: '📥', color: 'sky', category: 'productivity', type: 'boolean', schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, timeOfDay: 'afternoon', why: 'A clear inbox is a clear head.' }),
  t({ id: 'deepwork', name: 'Deep work', emoji: '🎯', color: 'violet', category: 'productivity', type: 'duration', target: 90, unit: 'min', step: 15, schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, timeOfDay: 'morning', why: 'Do the work that matters.' }),
  t({ id: 'tidy', name: 'Tidy for 10 minutes', emoji: '🧹', color: 'teal', category: 'productivity', type: 'duration', target: 10, unit: 'min', step: 5, schedule: daily, timeOfDay: 'evening', why: 'Calm space, calm mind.' }),
  t({ id: 'bed', name: 'Make the bed', emoji: '🛏️', color: 'amber', category: 'productivity', type: 'boolean', schedule: daily, timeOfDay: 'morning', why: 'An easy first win.' }),
  t({ id: 'weekly', name: 'Weekly review', emoji: '🔁', color: 'green', category: 'productivity', type: 'boolean', schedule: { kind: 'weekdays', days: [0] }, timeOfDay: 'evening', why: 'Steer the week instead of drifting.' }),
  t({ id: 'project', name: 'Side project', emoji: '🚀', color: 'orange', category: 'productivity', type: 'duration', target: 30, unit: 'min', step: 10, schedule: { kind: 'timesPerWeek', n: 4 }, timeOfDay: 'evening', why: 'Ship something I am proud of.' }),
  // Social
  t({ id: 'call', name: 'Call family', emoji: '📞', color: 'pink', category: 'social', type: 'boolean', schedule: { kind: 'timesPerWeek', n: 2 }, timeOfDay: 'evening', why: 'Stay close to the people who matter.', popular: true }),
  t({ id: 'kind', name: 'One act of kindness', emoji: '💝', color: 'red', category: 'social', type: 'boolean', schedule: daily, timeOfDay: 'anytime', why: 'Small kindness compounds.' }),
  t({ id: 'friend', name: 'Message a friend', emoji: '💬', color: 'blue', category: 'social', type: 'boolean', schedule: { kind: 'timesPerWeek', n: 3 }, timeOfDay: 'anytime', why: 'Friendships need watering too.' }),
  t({ id: 'network', name: 'Reach out professionally', emoji: '🤝', color: 'teal', category: 'social', type: 'boolean', schedule: { kind: 'timesPerWeek', n: 1 }, timeOfDay: 'afternoon', why: 'Grow my network before I need it.' }),
  t({ id: 'familydinner', name: 'Phone-free dinner', emoji: '🍽️', color: 'amber', category: 'social', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Be present with people.' }),
  // Finance
  t({ id: 'spend', name: 'Track spending', emoji: '🧾', color: 'green', category: 'finance', type: 'boolean', schedule: daily, timeOfDay: 'evening', why: 'Know where my money goes.', popular: true }),
  t({ id: 'nospend', name: 'No-spend day', emoji: '🪙', color: 'amber', category: 'finance', type: 'quit', schedule: { kind: 'timesPerWeek', n: 2 }, timeOfDay: 'anytime', why: 'Saving for something that matters.' }),
  t({ id: 'save', name: 'Move money to savings', emoji: '🐷', color: 'pink', category: 'finance', type: 'boolean', schedule: { kind: 'timesPerMonth', n: 2 }, timeOfDay: 'anytime', why: 'Pay future me first.' }),
  t({ id: 'invest', name: 'Learn about investing', emoji: '📈', color: 'lime', category: 'finance', type: 'duration', target: 15, unit: 'min', step: 5, schedule: { kind: 'timesPerWeek', n: 2 }, timeOfDay: 'anytime', why: 'Make my money work for me.' }),
  t({ id: 'cook', name: 'Cook at home', emoji: '🍳', color: 'orange', category: 'finance', type: 'boolean', schedule: { kind: 'timesPerWeek', n: 4 }, timeOfDay: 'evening', why: 'Healthier and cheaper.' }),
];

/** Suggested tiny versions, keyed by template id. */
const TINY: Record<string, string> = {
  water: 'One glass, right now',
  sleep: 'Screens off by 11:30',
  vitamins: 'Put them next to the kettle',
  fruit: 'One piece of fruit',
  floss: 'Floss one tooth',
  skincare: 'Just cleanser',
  workout: 'One set of anything',
  walk: 'Walk to the end of the street',
  stretch: 'One long stretch',
  run: 'Put on your running shoes and jog 5 minutes',
  yoga: 'One sun salutation',
  pushups: 'Five push-ups',
  stairs: 'One flight',
  cycle: 'A loop around the block',
  read: 'Read one page',
  language: 'Five flashcards',
  leetcode: 'Read one problem',
  podcast: 'Five minutes of an episode',
  flashcards: 'Five cards',
  study: 'Open the notes for 5 minutes',
  instrument: 'Play one scale',
  write: 'Write one sentence',
  meditate: 'Three slow breaths',
  gratitude: 'Name one good thing',
  breathe: 'One round of box breathing',
  outside: 'Step outside for a minute',
  screens: 'Phone in another room for 15 minutes',
  journal: 'Write one line',
  plan: 'Pick tomorrow’s top task',
  inbox: 'Clear five emails',
  deepwork: '10 focused minutes',
  tidy: 'Put away five things',
  bed: 'Pull up the covers',
  weekly: 'Glance at next week’s calendar',
  project: 'Open the project file',
  call: 'Send a voice note',
  kind: 'One kind message',
  friend: 'Send a “thinking of you” text',
  network: 'Like and comment on one post',
  familydinner: 'Sit together for dessert',
  spend: 'Log just today’s biggest purchase',
  save: 'Move a small amount',
  invest: 'Read one article',
  cook: 'Make a simple sandwich at home',
};

export const TEMPLATES: HabitTemplate[] = BASE_TEMPLATES.map((tp) => (tp.type !== 'quit' && TINY[tp.id] ? { ...tp, tinyVersion: TINY[tp.id] } : tp));
