export type JourneyTier = 'explorer' | 'trailblazer' | 'scholar';

export type GuidedPrayerFocusId =
  | 'exam-focus'
  | 'peace-anxiety'
  | 'morning-gratitude'
  | 'morning-prayer'
  | 'evening-prayer'
  | 'repentance'
  | 'friends-family'
  | 'forgiveness'
  | 'protection'
  | 'relationships'
  | 'purpose'
  | 'spiritual-growth';

export interface GuidedPrayerFocus {
  id: GuidedPrayerFocusId;
  label: string;
  subtitle: string;
  scriptureRef: string;
  accent: 'gold' | 'sage' | 'coral' | 'amethyst';
}

export interface GuidedPrayerOutline {
  title: string;
  adoration: string;
  surrender: string;
  thanksgiving: string;
  scriptureRef: string;
}

export interface LeagueDivisionInfo {
  id: 'bronze' | 'silver' | 'gold' | 'emerald' | 'kingdom-crown';
  label: string;
  minWeeklyXp: number;
  nextDivisionXp: number | null;
  colorClass: string;
  badgeBgClass: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: 'flame' | 'book' | 'heart' | 'swords' | 'sparkles' | 'shield' | 'crown' | 'sun';
  accent: 'gold' | 'sage' | 'coral' | 'amethyst';
  target: number;
}

export interface EvaluatedAchievement extends AchievementDefinition {
  current: number;
  progressPct: number;
  unlocked: boolean;
}

export interface FaithImpactMilestone {
  id: string;
  title: string;
  talentsRequired: number;
  description: string;
}

export interface FaithImpactProgress {
  currentTalents: number;
  completedCount: number;
  biblesSponsored: number;
  nextMilestone: FaithImpactMilestone;
  previousThreshold: number;
  progressPct: number;
  talentsToNext: number;
}

export interface SquadMemberStat {
  uid: string;
  displayName: string;
  avatarEmoji: string;
  weeklyXp: number;
  streakCount: number;
}

export interface SquadStats {
  totalWeeklyXp: number;
  averageStreak: number;
  topStreak: number;
  memberCount: number;
}

export const GUIDED_PRAYER_FOCUSES: GuidedPrayerFocus[] = [
  {
    id: 'morning-prayer',
    label: 'Morning Prayer',
    subtitle: 'Greet God first and dedicate the hours ahead',
    scriptureRef: 'Psalm 5:3',
    accent: 'gold',
  },
  {
    id: 'evening-prayer',
    label: 'Evening Prayer',
    subtitle: 'Release today’s weight and rest safely tonight',
    scriptureRef: 'Psalm 4:8',
    accent: 'amethyst',
  },
  {
    id: 'morning-gratitude',
    label: 'Gratitude',
    subtitle: 'Begin anchored in thankfulness and fresh mercies',
    scriptureRef: 'Lamentations 3:22-23',
    accent: 'gold',
  },
  {
    id: 'repentance',
    label: 'Repentance',
    subtitle: 'Return honestly to God and receive fresh renewal',
    scriptureRef: '1 John 1:9',
    accent: 'sage',
  },
  {
    id: 'forgiveness',
    label: 'Forgiveness',
    subtitle: 'Receive mercy and release resentment in grace',
    scriptureRef: 'Ephesians 4:32',
    accent: 'amethyst',
  },
  {
    id: 'exam-focus',
    label: 'Wisdom & Focus',
    subtitle: 'Clarity for exams, decisions, and daily discernment',
    scriptureRef: 'James 1:5',
    accent: 'amethyst',
  },
  {
    id: 'protection',
    label: 'Protection',
    subtitle: 'Rest safely under God’s watch through every step',
    scriptureRef: 'Psalm 91:1-2',
    accent: 'sage',
  },
  {
    id: 'friends-family',
    label: 'Family',
    subtitle: 'Lift up loved ones with peace, healing, and joy',
    scriptureRef: 'Numbers 6:24-26',
    accent: 'coral',
  },
  {
    id: 'relationships',
    label: 'Relationships',
    subtitle: 'Kindness, honesty, and healthy boundaries with others',
    scriptureRef: '1 Corinthians 16:14',
    accent: 'coral',
  },
  {
    id: 'purpose',
    label: 'Purpose & Calling',
    subtitle: 'Walk faithfully in the gifts God placed in you',
    scriptureRef: 'Jeremiah 29:11',
    accent: 'gold',
  },
  {
    id: 'peace-anxiety',
    label: 'Anxiety & Difficult Seasons',
    subtitle: 'Release heavy thoughts and rest in steady peace',
    scriptureRef: 'Philippians 4:6-7',
    accent: 'sage',
  },
  {
    id: 'spiritual-growth',
    label: 'Spiritual Growth',
    subtitle: 'Deepen roots in Scripture, humility, and prayer',
    scriptureRef: 'John 15:5',
    accent: 'amethyst',
  },
];

export const CURATED_GUIDED_OUTLINES: Record<GuidedPrayerFocusId, GuidedPrayerOutline> = {
  'morning-prayer': {
    title: 'Dedicating a Brand New Morning',
    adoration:
      'Lord of the morning, Your light returns reliably and Your love is already awake ahead of me. You are steady, wise, and kind.',
    surrender:
      'I place my calendar, conversations, and unplanned moments into Your hands. Shape my attitude toward patience, focus, and quiet generosity today.',
    thanksgiving:
      'Thank You for sleep, fresh breath, and new mercies waiting in this day. Walk with me in every room I enter.',
    scriptureRef: 'Psalm 5:3',
  },
  'evening-prayer': {
    title: 'Laying Down the Day in Peace',
    adoration:
      'Faithful Shepherd, You neither slumber nor grow tired. Even when my day felt scattered, Your steady care held every hour together.',
    surrender:
      'I release unfinished tasks, awkward conversations, and tomorrow’s unknowns to You. Forgive where I hurried or spoke sharply, and quiet my mind for deep rest.',
    thanksgiving:
      'Thank You for at least one small grace I encountered today. Guard my household and refresh my spirit overnight.',
    scriptureRef: 'Psalm 4:8',
  },
  repentance: {
    title: 'Returning Home to Mercy',
    adoration:
      'Holy and merciful God, You never delight in condemning a contrite heart—You welcome returning sons and daughters with open arms and restoring grace.',
    surrender:
      'I confess honestly the habits, words, and motives that pulled me away from love and truth. Cleanse my heart and renew a steady, willing spirit inside me.',
    thanksgiving:
      'Thank You that through Jesus, forgiveness is real and shame does not have the final word. Lead me forward in humble change.',
    scriptureRef: '1 John 1:9',
  },
  'exam-focus': {
    title: 'Clear Mind & Steady Heart',
    adoration:
      'God of wisdom, thank You that every good insight comes from You. You are calm in the middle of deadlines and faithful when my mind feels full.',
    surrender:
      'I place my studies, choices, and every anxious expectation in Your hands. Grant me clarity to recall what I learned, discernment for what comes next, and calm confidence that my worth rests in You.',
    thanksgiving:
      'Thank You for walking with me into every challenge today. I trust Your peace to guard my thoughts and guide my focus.',
    scriptureRef: 'James 1:5',
  },
  'peace-anxiety': {
    title: 'Quiet Harbor for a Racing Mind',
    adoration:
      'Prince of Peace, You never panic and You never let go. Your voice is steadier than the noise around me and stronger than every worry I carry.',
    surrender:
      'With each slow breath, I hand over the outcomes I cannot control, the difficult season weighing on my chest, and the fears about tomorrow. Fill those spaces with Your steady presence.',
    thanksgiving:
      'Thank You that I do not have to earn Your rest. Even before circumstances change, thank You for holding me close right here.',
    scriptureRef: 'Philippians 4:6-7',
  },
  'morning-gratitude': {
    title: 'Fresh Mercies for a New Day',
    adoration:
      'Faithful Creator, Your kindness wakes up fresh with every sunrise. You are generous, patient, and present in every ordinary moment ahead.',
    surrender:
      'I surrender today’s schedule, energy, and attitude to You. Shape my words so they bring warmth on campus and at home, and keep me alert to anyone who needs encouragement.',
    thanksgiving:
      'Thank You for breath in my lungs, opportunities to grow, and people who care about me. Help me notice three quiet gifts today.',
    scriptureRef: 'Lamentations 3:22-23',
  },
  'friends-family': {
    title: 'Blessing My Family & Home',
    adoration:
      'Loving Shepherd, You care for my family and closest friends even more deeply than I do. You see their hidden battles, late nights, and unspoken hopes.',
    surrender:
      'I lift up the people I love right now—bring comfort where they hurt, reconciliation where there is tension, and courage where they feel weary. Teach me how to show up with patience.',
    thanksgiving:
      'Thank You for placing us in community so no one walks alone. Thank You that Your blessing reaches far beyond where I can physically be.',
    scriptureRef: 'Numbers 6:24-26',
  },
  forgiveness: {
    title: 'Freedom Through Grace',
    adoration:
      'Merciful Father, Your grace is deeper than every mistake I have ever made. In Christ, You offer forgiveness freely and restore broken hearts.',
    surrender:
      'Today I confess the ways I have fallen short, and I choose to release resentment toward those who hurt me. Forgiving others is hard on my own—please soften my heart without excusing what was wrong.',
    thanksgiving:
      'Thank You that I can start fresh right now, unburdened by bitterness and anchored in Your mercy.',
    scriptureRef: 'Ephesians 4:32',
  },
  protection: {
    title: 'Safe Beneath Your Wings',
    adoration:
      'Strong Refuge, nothing escapes Your watch. Day and night, You are attentive, faithful, and able to shield the vulnerable.',
    surrender:
      'I ask for Your protection over my mind, my travels, my home, and the people I love today. Keep us wise, alert, and anchored when temptations or dangers appear.',
    thanksgiving:
      'Thank You for the countless ways You guard and sustain us that we never even notice. I rest securely in Your care.',
    scriptureRef: 'Psalm 91:1-2',
  },
  relationships: {
    title: 'Loving Well & Walking in Truth',
    adoration:
      'God of faithful love, You know how to listen patiently, speak honestly, and show compassion without compromising truth.',
    surrender:
      'Guide my friendships, conversations, and future relationships. Give me wisdom to honor healthy boundaries, humility to apologize quickly, and courage to cheer others on.',
    thanksgiving:
      'Thank You for every trustworthy friend and mentor You have placed in my life. Make me that kind of steady friend to others.',
    scriptureRef: '1 Corinthians 16:14',
  },
  purpose: {
    title: 'Walking in Good Works Ahead',
    adoration:
      'Author of Life, You shaped my story, gifts, and curiosity with intention. Nothing about my life is accidental to You.',
    surrender:
      'Quiet the pressure to figure out my entire future tonight. Show me the faithful next step in front of me, and align my ambitions with loving You and serving people.',
    thanksgiving:
      'Thank You for meaningful opportunities to learn, create, and bless others right where I am planted today.',
    scriptureRef: 'Jeremiah 29:11',
  },
  'spiritual-growth': {
    title: 'Deeper Roots in Your Word',
    adoration:
      'Living Vine, apart from You I can do little, yet abiding in You brings lasting fruit, joy, and steady transformation.',
    surrender:
      'Renew my hunger for Scripture and honest prayer. Replace distraction with stillness, and grow in me patience, kindness, gentleness, and self-control.',
    thanksgiving:
      'Thank You for never giving up on my spiritual growth. Even small faithful steps matter deeply in Your hands.',
    scriptureRef: 'John 15:5',
  },
};

export function getCuratedGuidedOutline(focusId: GuidedPrayerFocusId): GuidedPrayerOutline {
  return CURATED_GUIDED_OUTLINES[focusId] || CURATED_GUIDED_OUTLINES['peace-anxiety'];
}

export const LEAGUE_DIVISIONS: LeagueDivisionInfo[] = [
  {
    id: 'bronze',
    label: 'Bronze',
    minWeeklyXp: 0,
    nextDivisionXp: 200,
    colorClass: 'text-amber-700 dark:text-amber-400',
    badgeBgClass: 'bg-amber-700/15 border-amber-700/30',
  },
  {
    id: 'silver',
    label: 'Silver',
    minWeeklyXp: 200,
    nextDivisionXp: 450,
    colorClass: 'text-slate-600 dark:text-slate-200',
    badgeBgClass: 'bg-slate-400/15 border-slate-400/30',
  },
  {
    id: 'gold',
    label: 'Gold',
    minWeeklyXp: 450,
    nextDivisionXp: 800,
    colorClass: 'text-amber-500',
    badgeBgClass: 'bg-amber-500/15 border-amber-500/35',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    minWeeklyXp: 800,
    nextDivisionXp: 1300,
    colorClass: 'text-emerald-500',
    badgeBgClass: 'bg-emerald-500/15 border-emerald-500/35',
  },
  {
    id: 'kingdom-crown',
    label: 'Kingdom Crown',
    minWeeklyXp: 1300,
    nextDivisionXp: null,
    colorClass: 'text-indigo-500 dark:text-indigo-300',
    badgeBgClass: 'bg-indigo-500/15 border-indigo-400/40',
  },
];

export function getLeagueDivision(weeklyXp: number): LeagueDivisionInfo {
  const safeXp = Math.max(0, Math.floor(weeklyXp));
  let matched = LEAGUE_DIVISIONS[0];
  for (const division of LEAGUE_DIVISIONS) {
    if (safeXp >= division.minWeeklyXp) {
      matched = division;
    }
  }
  return matched;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-steps',
    title: 'First Steps',
    description: 'Begin your HolyVibe journey with your first reading, story, prayer, or quiz.',
    icon: 'sparkles',
    accent: 'gold',
    target: 1,
  },
  {
    id: 'word-seeker',
    title: 'Word Seeker',
    description: 'Read 5 Bible chapters or complete 5 devotionals.',
    icon: 'book',
    accent: 'amethyst',
    target: 5,
  },
  {
    id: 'bible-explorer',
    title: 'Bible Explorer',
    description: 'Explore 5 different books inside the 66-Book Explorer.',
    icon: 'shield',
    accent: 'sage',
    target: 5,
  },
  {
    id: 'prayerful-heart',
    title: 'Prayerful Heart',
    description: 'Offer 5 guided prayers, journal notes, or wall prayers.',
    icon: 'heart',
    accent: 'coral',
    target: 5,
  },
  {
    id: 'scripture-keeper',
    title: 'Scripture Keeper',
    description: 'Memorise 3 verses inside the Scripture Memory Lab.',
    icon: 'sun',
    accent: 'gold',
    target: 3,
  },
  {
    id: 'bible-scholar',
    title: 'Bible Scholar',
    description: 'Answer 20 trivia questions across Solo Quests or live rounds.',
    icon: 'swords',
    accent: 'amethyst',
    target: 20,
  },
  {
    id: 'faithful-seven',
    title: 'Faithful Seven',
    description: 'Keep a steady 7-day daily spiritual rhythm streak.',
    icon: 'flame',
    accent: 'coral',
    target: 7,
  },
  {
    id: 'story-discoverer',
    title: 'Story Discoverer',
    description: 'Complete 5 stories inside the Bible Story Theatre.',
    icon: 'book',
    accent: 'gold',
    target: 5,
  },
  {
    id: 'wisdom-seeker',
    title: 'Wisdom Seeker',
    description: 'Practice 3 real-life actions inside Living the Word.',
    icon: 'crown',
    accent: 'sage',
    target: 3,
  },
];

export interface AchievementStatsInput {
  streakCount: number;
  completedBooks: string[];
  completedQuests: string[];
  completedChapters: string[];
  prayersOffered: number;
  answeredPrayersCount: number;
  wallPrayedCount: number;
  duelWins: number;
  weeklyXp: number;
  completedStoriesCount?: number;
  exploredBooksCount?: number;
  memorizedVersesCount?: number;
  completedDevotionalsCount?: number;
  triviaQuestionsAnswered?: number;
  livingActionsCount?: number;
}

export function evaluateAchievements(stats: AchievementStatsInput): EvaluatedAchievement[] {
  const storyCount = stats.completedStoriesCount ?? 0;
  const exploredCount = stats.exploredBooksCount ?? stats.completedBooks.length;
  const memorizedCount = stats.memorizedVersesCount ?? 0;
  const devotionCount = stats.completedDevotionalsCount ?? 0;
  const triviaQ = stats.triviaQuestionsAnswered ?? stats.duelWins * 5;
  const livingCount = stats.livingActionsCount ?? 0;

  const anyFirstStep =
    stats.completedChapters.length +
    storyCount +
    devotionCount +
    stats.prayersOffered +
    stats.completedQuests.length +
    triviaQ +
    memorizedCount;

  const currentMap: Record<string, number> = {
    'first-steps': anyFirstStep > 0 ? 1 : 0,
    'word-seeker': stats.completedChapters.length + devotionCount,
    'bible-explorer': exploredCount,
    'prayerful-heart': Math.max(0, stats.prayersOffered + stats.wallPrayedCount),
    'scripture-keeper': memorizedCount,
    'bible-scholar': triviaQ,
    'faithful-seven': Math.max(0, stats.streakCount),
    'story-discoverer': storyCount,
    'wisdom-seeker': livingCount,
  };

  return ACHIEVEMENTS.map((def) => {
    const raw = currentMap[def.id] ?? 0;
    const progressPct = Math.min(100, Math.round((raw / def.target) * 100));
    return {
      ...def,
      current: Math.min(raw, def.target),
      progressPct,
      unlocked: raw >= def.target,
    };
  });
}

export const FAITH_IMPACT_MILESTONES: FaithImpactMilestone[] = [
  {
    id: 'devotional-pack',
    title: '1 Campus Devotional Pack',
    talentsRequired: 500,
    description: 'Supports printed reflection guides for new student small groups.',
  },
  {
    id: 'youth-bible',
    title: '1 Youth Bible Sponsored',
    talentsRequired: 1000,
    description: 'Provides a readable study Bible for a student seeking hope.',
  },
  {
    id: 'study-kit',
    title: '1 Small Group Study Kit',
    talentsRequired: 2500,
    description: 'Equips a dorm or youth circle with leader notes and journals.',
  },
  {
    id: 'five-bibles',
    title: '5 Youth Bibles Sponsored',
    talentsRequired: 5000,
    description: 'Supplies an entire campus fellowship table with fresh Bibles.',
  },
];

export function getFaithImpactProgress(talents: number): FaithImpactProgress {
  const safeTalents = Math.max(0, Math.floor(talents));
  const completedCount = FAITH_IMPACT_MILESTONES.filter(
    (m) => safeTalents >= m.talentsRequired,
  ).length;
  const biblesSponsored = Math.floor(safeTalents / 1000);

  let nextMilestone = FAITH_IMPACT_MILESTONES[FAITH_IMPACT_MILESTONES.length - 1];
  let previousThreshold = 0;

  for (let i = 0; i < FAITH_IMPACT_MILESTONES.length; i++) {
    const milestone = FAITH_IMPACT_MILESTONES[i];
    if (safeTalents < milestone.talentsRequired) {
      nextMilestone = milestone;
      previousThreshold = i === 0 ? 0 : FAITH_IMPACT_MILESTONES[i - 1].talentsRequired;
      break;
    }
    if (i === FAITH_IMPACT_MILESTONES.length - 1) {
      nextMilestone = milestone;
      previousThreshold = FAITH_IMPACT_MILESTONES[i - 1].talentsRequired;
    }
  }

  const span = Math.max(1, nextMilestone.talentsRequired - previousThreshold);
  const progressPct =
    safeTalents >= nextMilestone.talentsRequired
      ? 100
      : Math.min(100, Math.max(0, Math.round(((safeTalents - previousThreshold) / span) * 100)));

  return {
    currentTalents: safeTalents,
    completedCount,
    biblesSponsored,
    nextMilestone,
    previousThreshold,
    progressPct,
    talentsToNext: Math.max(0, nextMilestone.talentsRequired - safeTalents),
  };
}

const SQUAD_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSquadCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * SQUAD_CODE_CHARS.length);
    code += SQUAD_CODE_CHARS[idx];
  }
  return code;
}

export function normalizeSquadCode(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function computeSquadStats(members: SquadMemberStat[]): SquadStats {
  if (members.length === 0) {
    return { totalWeeklyXp: 0, averageStreak: 0, topStreak: 0, memberCount: 0 };
  }
  const totalWeeklyXp = members.reduce((sum, m) => sum + Math.max(0, m.weeklyXp), 0);
  const streakSum = members.reduce((sum, m) => sum + Math.max(0, m.streakCount), 0);
  const topStreak = members.reduce((max, m) => Math.max(max, m.streakCount), 0);
  return {
    totalWeeklyXp,
    averageStreak: Math.round((streakSum / members.length) * 10) / 10,
    topStreak,
    memberCount: members.length,
  };
}

export function formatShortPrayerDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Today';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
