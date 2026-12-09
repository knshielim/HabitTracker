/** Curated, original-paraphrase tips and well-known public-domain style sayings. */
export interface Tip {
  text: string;
  author?: string;
  kind: 'quote' | 'tip';
}

export const TIPS: Tip[] = [
  { kind: 'quote', text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', author: 'Will Durant' },
  { kind: 'quote', text: 'The secret of getting ahead is getting started.', author: 'Mark Twain (attrib.)' },
  { kind: 'quote', text: 'A journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
  { kind: 'quote', text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius (attrib.)' },
  { kind: 'quote', text: 'Well begun is half done.', author: 'Aristotle' },
  { kind: 'quote', text: 'Little by little, one travels far.', author: 'J.R.R. Tolkien' },
  { kind: 'quote', text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun' },
  { kind: 'quote', text: 'Small deeds done are better than great deeds planned.', author: 'Peter Marshall' },
  { kind: 'quote', text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Proverb' },
  { kind: 'quote', text: 'Fall seven times, stand up eight.', author: 'Japanese proverb' },
  { kind: 'tip', text: 'Make it tiny. Two minutes of a habit beats zero minutes of a perfect plan.' },
  { kind: 'tip', text: 'Stack it: attach a new habit to something you already do, like “after I brush my teeth, I floss.”' },
  { kind: 'tip', text: 'Missed a day? Never miss twice. Tomorrow is a fresh start.' },
  { kind: 'tip', text: 'Put your running shoes by the door tonight. Environment beats willpower.' },
  { kind: 'tip', text: 'Celebrate right after you check something off. Your brain remembers the good feeling.' },
  { kind: 'tip', text: 'Rest days are part of the plan. Mark them as rest so your streak stays intact.' },
  { kind: 'tip', text: 'Struggling with a habit? Lower the target for a week, then build back up.' },
  { kind: 'tip', text: 'Do your hardest habit when your energy is highest — for most people, that’s the morning.' },
  { kind: 'tip', text: 'Review your week every Sunday. Five minutes of reflection saves hours of drifting.' },
  { kind: 'tip', text: 'Track the habit, not the outcome. Showing up is the win.' },
  { kind: 'tip', text: 'Too many habits at once? Pause one. Focus is a feature.' },
  { kind: 'tip', text: 'Write down why a habit matters. You’ll need it on the hard days.' },
  { kind: 'tip', text: 'Use the focus timer for duration habits — it logs minutes for you.' },
  { kind: 'tip', text: 'Pair something you need to do with something you enjoy, like a podcast during a walk.' },
];

/** The tip of the day is stable for a given date. */
export function tipForDate(dateKey: string): Tip {
  let hash = 0;
  for (const ch of dateKey) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TIPS[hash % TIPS.length];
}
