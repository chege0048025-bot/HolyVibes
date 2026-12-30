export interface PrayerChallengeDay {
  day: number;
  title: string;
  focus: string;
  scriptureRef: string;
}

export interface PrayerChallengePlan {
  id: '3-day' | '7-day' | '14-day' | '21-day' | '30-day';
  title: string;
  subtitle: string;
  durationDays: number;
  accentGradient: string;
  days: PrayerChallengeDay[];
}

const ROTATING_PLAN_THEMES = [
  ['Praise & Adoration', 'Name three things about God’s character you admire today.', 'Psalm 145:3'],
  ['Peace Over Pressure', 'Surrender upcoming exams, tasks, or conversations to Jesus.', 'John 14:27'],
  ['Identity in Christ', 'Thank God that you are deeply loved and intentionally created.', 'Psalm 139:14'],
  ['Wisdom & Discernment', 'Ask God for clarity in your words and decisions today.', 'Proverbs 2:6'],
  ['Pray for a Friend', 'Send a short message letting one friend know you prayed for them.', 'James 5:16'],
  ['Strength in Weakness', 'Hand one personal struggle to God and receive His grace.', '2 Corinthians 12:9'],
  ['Gratitude Pause', 'Write down five unexpected blessings from this week.', 'Psalm 118:24'],
];

export const PRAYER_CHALLENGE_PLANS: PrayerChallengePlan[] = [
  {
    id: '3-day',
    title: '3-Day Peace Reset',
    subtitle: 'Quiet your heart and recenter your thoughts on God’s presence.',
    durationDays: 3,
    accentGradient: 'from-[#7515E8] to-[#D62BEA]',
    days: [
      { day: 1, title: 'Release Every Worry', focus: 'Write or speak the top three things weighing on your mind and surrender them.', scriptureRef: '1 Peter 5:7' },
      { day: 2, title: 'Receive God’s Peace', focus: 'Pause for two quiet minutes breathing deeply and thanking Jesus for being near.', scriptureRef: 'Philippians 4:6–7' },
      { day: 3, title: 'Walk in Gratitude', focus: 'Thank God for three moments from this week where He carried you forward.', scriptureRef: 'Psalm 107:1' },
    ],
  },
  {
    id: '7-day',
    title: '7-Day Prayer Journey',
    subtitle: 'Build a steady daily rhythm of honest prayer, Scripture, and listening.',
    durationDays: 7,
    accentGradient: 'from-[#8B20F5] via-[#B51CE9] to-[#FF8A32]',
    days: [
      { day: 1, title: 'Fresh Morning Surrender', focus: 'Dedicate your classes, friendships, and plans to God today.', scriptureRef: 'Proverbs 3:5–6' },
      { day: 2, title: 'Courage & Confidence', focus: 'Ask for bold, humble courage in one situation that feels intimidating.', scriptureRef: 'Joshua 1:9' },
      { day: 3, title: 'Praying for Friends', focus: 'Lift up three classmates or friends by name for peace and joy.', scriptureRef: 'Galatians 6:2' },
      { day: 4, title: 'Wisdom for Choices', focus: 'Seek God’s clarity on a decision you have been putting off.', scriptureRef: 'James 1:5' },
      { day: 5, title: 'Grace & Forgiveness', focus: 'Ask God to soften your heart and release any frustration toward someone.', scriptureRef: 'Ephesians 4:32' },
      { day: 6, title: 'Love for Family', focus: 'Pray blessing, rest, and protection over your household and loved ones.', scriptureRef: 'Numbers 6:24–26' },
      { day: 7, title: 'Joy & Testimony', focus: 'Reflect on how God answered or encouraged you across these seven days.', scriptureRef: 'Nehemiah 8:10' },
    ],
  },
  {
    id: '14-day',
    title: '14-Day Spiritual Discipline',
    subtitle: 'Grow deeper roots in consistency, humility, and purposeful faith.',
    durationDays: 14,
    accentGradient: 'from-[#4B168D] to-[#7515E8]',
    days: [
      { day: 1, title: 'Anchor in Stillness', focus: 'Start with 2 silent minutes before checking any screen.', scriptureRef: 'Psalm 46:10' },
      { day: 2, title: 'Honest Lament', focus: 'Tell God honestly what feels hard without hiding your feelings.', scriptureRef: 'Psalm 34:18' },
      { day: 3, title: 'Mindful Words', focus: 'Pray for words that encourage and build up someone today.', scriptureRef: 'Proverbs 16:24' },
      { day: 4, title: 'Steady Focus', focus: 'Offer your studies and work as an act of worship.', scriptureRef: 'Colossians 3:23' },
      { day: 5, title: 'Compassionate Eyes', focus: 'Ask God to help you notice someone who feels overlooked.', scriptureRef: 'Matthew 25:40' },
      { day: 6, title: 'Guard Your Heart', focus: 'Surrender one distraction that steals your peace or focus.', scriptureRef: 'Proverbs 4:23' },
      { day: 7, title: 'Sabbath Rest', focus: 'Slow down and thank God that your worth is not your productivity.', scriptureRef: 'Matthew 11:28' },
      { day: 8, title: 'Intercede for Campus', focus: 'Pray for teachers, leaders, and students around your school.', scriptureRef: '1 Timothy 2:1–2' },
      { day: 9, title: 'Renewed Strength', focus: 'Bring your fatigue to God and ask for fresh endurance.', scriptureRef: 'Isaiah 40:31' },
      { day: 10, title: 'Generous Spirit', focus: 'Ask how you can share kindness, time, or encouragement freely.', scriptureRef: '2 Corinthians 9:7' },
      { day: 11, title: 'Steadfast Joy', focus: 'Choose praise even in small delays or inconveniences.', scriptureRef: '1 Thessalonians 5:16–18' },
      { day: 12, title: 'Humble Leadership', focus: 'Pray for wisdom to serve others before yourself.', scriptureRef: 'Mark 10:45' },
      { day: 13, title: 'Hope for Tomorrow', focus: 'Release fear about future goals and trust God’s timing.', scriptureRef: 'Jeremiah 29:11' },
      { day: 14, title: 'Celebration of Growth', focus: 'Record one habit from these 14 days you want to keep.', scriptureRef: 'Philippians 1:6' },
    ],
  },
  {
    id: '21-day',
    title: '21-Day Prayer Challenge',
    subtitle: 'Transform prayer into a joyful lifelong habit with daily Scripture focus.',
    durationDays: 21,
    accentGradient: 'from-[#F5BD43] via-[#FF8A32] to-[#D62BEA]',
    days: Array.from({ length: 21 }, (_, idx) => {
      const day = idx + 1;
      const [title, focus, scriptureRef] = ROTATING_PLAN_THEMES[idx % ROTATING_PLAN_THEMES.length];
      return { day, title: `Day ${day}: ${title}`, focus, scriptureRef };
    }),
  },
  {
    id: '30-day',
    title: '30-Day Prayer Journey',
    subtitle: 'A full month of daily prayer themes across praise, mercy, wisdom, and mission.',
    durationDays: 30,
    accentGradient: 'from-[#10B981] via-[#7515E8] to-[#FF8A32]',
    days: Array.from({ length: 30 }, (_, idx) => {
      const day = idx + 1;
      const [title, focus, scriptureRef] = ROTATING_PLAN_THEMES[idx % ROTATING_PLAN_THEMES.length];
      return { day, title: `Day ${day}: ${title}`, focus, scriptureRef };
    }),
  },
];

export type PrayerChallengeProgress = Record<string, number[]>;

export function toggleChallengeDay(
  progress: PrayerChallengeProgress,
  challengeId: string,
  day: number
): PrayerChallengeProgress {
  const current = Array.isArray(progress[challengeId]) ? progress[challengeId] : [];
  const next = current.includes(day)
    ? current.filter((d) => d !== day)
    : [...current, day].sort((a, b) => a - b);
  return { ...progress, [challengeId]: next };
}

export function getChallengeCompletionStats(
  plan: PrayerChallengePlan,
  progress: PrayerChallengeProgress
): { completedDays: number; percent: number; isComplete: boolean; nextDay: number } {
  const done = Array.isArray(progress[plan.id]) ? progress[plan.id] : [];
  const uniqueDone = done.filter((d) => d >= 1 && d <= plan.durationDays);
  const completedDays = uniqueDone.length;
  const percent = Math.round((completedDays / plan.durationDays) * 100);
  const isComplete = completedDays >= plan.durationDays;
  let nextDay = 1;
  for (let d = 1; d <= plan.durationDays; d += 1) {
    if (!uniqueDone.includes(d)) {
      nextDay = d;
      break;
    }
  }
  return { completedDays, percent, isComplete, nextDay };
}

export interface BibleTriviaCategory {
  id: string;
  label: string;
  topicQuery: string;
  description: string;
  tintClass: string;
}

export const BIBLE_TRIVIA_CATEGORIES: BibleTriviaCategory[] = [
  { id: 'bible-master', label: 'Bible Master Challenge', topicQuery: 'Full Bible', description: 'All 50 categories', tintClass: 'bg-[#F3E8FF] dark:bg-[#2F1B4A] text-[#7515E8] dark:text-[#D8B4FE]' },
  { id: 'old-testament-championship', label: 'Old Testament Championship', topicQuery: 'Old Testament', description: 'Genesis to Malachi', tintClass: 'bg-[#EDE9FE] dark:bg-[#2B1D4A] text-[#6D28D9] dark:text-[#C4B5FD]' },
  { id: 'new-testament-championship', label: 'New Testament Championship', topicQuery: 'New Testament', description: 'Gospels to Revelation', tintClass: 'bg-[#FCE7F3] dark:bg-[#3A1B38] text-[#BE185D] dark:text-[#F9A8D4]' },
  { id: 'who-am-i', label: 'Who Am I?', topicQuery: 'Who Am I - Bible Character Clues', description: 'Character clues', tintClass: 'bg-[#E0F2FE] dark:bg-[#172B44] text-[#0369A1] dark:text-[#7DD3FC]' },
  { id: 'who-said-it', label: 'Who Said It?', topicQuery: 'Who Said It - Famous Bible Quotes', description: 'Match the speaker', tintClass: 'bg-[#FFEDD5] dark:bg-[#3B2316] text-[#C2410C] dark:text-[#FDBA74]' },
  { id: 'complete-the-verse', label: 'Complete the Verse', topicQuery: 'Complete the Bible Verse', description: 'Finish Scripture lines', tintClass: 'bg-[#DCFCE7] dark:bg-[#153328] text-[#15803D] dark:text-[#86EFAC]' },
  { id: 'bible-geography', label: 'Bible Geography Challenge', topicQuery: 'Bible Geography & Cities', description: 'Cities, rivers & lands', tintClass: 'bg-[#E0F2FE] dark:bg-[#152D3F] text-[#0E7490] dark:text-[#67E8F9]' },
  { id: 'biblical-timeline', label: 'Biblical Timeline Challenge', topicQuery: 'Bible History & Timeline', description: 'Order key events', tintClass: 'bg-[#FFF1E6] dark:bg-[#3A2218] text-[#EA580C] dark:text-[#FDBA74]' },
  { id: 'identify-the-parable', label: 'Identify the Parable', topicQuery: 'Parables of Jesus', description: 'Stories Jesus told', tintClass: 'bg-[#FEF3C7] dark:bg-[#3B2A14] text-[#B45309] dark:text-[#FCD34D]' },
  { id: 'miracle-challenge', label: 'Miracle Challenge', topicQuery: 'Miracles of Jesus', description: 'Signs & wonders', tintClass: 'bg-[#EDE9FE] dark:bg-[#271C42] text-[#4B168D] dark:text-[#C4B5FD]' },
  { id: 'apostles-challenge', label: 'Apostles Challenge', topicQuery: 'Disciples & Apostles', description: 'Acts & early mission', tintClass: 'bg-[#FDF2F8] dark:bg-[#3A1B32] text-[#A21CAF] dark:text-[#F0ABFC]' },
  { id: 'women-of-the-bible', label: 'Women of the Bible Challenge', topicQuery: 'Women of the Bible', description: 'Courage & legacy', tintClass: 'bg-[#FCE7F3] dark:bg-[#3A1B32] text-[#BE185D] dark:text-[#F9A8D4]' },
  { id: 'kings-and-prophets', label: 'Kings and Prophets Challenge', topicQuery: 'Kings & Prophets', description: 'Thrones & messages', tintClass: 'bg-[#FEF3C7] dark:bg-[#3B2A14] text-[#92400E] dark:text-[#FDE68A]' },
  { id: 'scripture-memory', label: 'Scripture Memory Challenge', topicQuery: 'Scripture Memorisation', description: 'Recall & references', tintClass: 'bg-[#F3E8FF] dark:bg-[#2C1B49] text-[#6D28D9] dark:text-[#D8B4FE]' },
  { id: 'expert-tournament', label: 'Expert Bible Tournament', topicQuery: 'Expert Tournament', description: 'Levels 4–5 mastery', tintClass: 'bg-[#FEE2E2] dark:bg-[#3B191E] text-[#B91C1C] dark:text-[#FCA5A5]' },
];

export function getDailyChallengeInfo(date: Date = new Date()): {
  challengeNumber: number;
  topic: string;
  title: string;
  subtitle: string;
} {
  const start = Date.UTC(2026, 0, 1);
  const current = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dayOffset = Math.max(0, Math.floor((current - start) / 86_400_000));
  const category = BIBLE_TRIVIA_CATEGORIES[dayOffset % BIBLE_TRIVIA_CATEGORIES.length];
  return {
    challengeNumber: dayOffset + 1,
    topic: category.topicQuery,
    title: category.label,
    subtitle: `5 quick questions on ${category.description.toLowerCase()}`,
  };
}
