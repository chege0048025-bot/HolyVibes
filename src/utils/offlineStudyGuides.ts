import type { StudentTier } from '../types/holyVibe';

export interface OfflineVerseStudyNote {
  meaning: string;
  context: string;
  reflectionQuestion: string;
  answer?: string;
}

export interface OfflineStudyGuideReply {
  answer: string;
  references: string[];
  topicLabel: string;
}

interface TopicGuide {
  id: string;
  label: string;
  keywords: string[];
  references: string[];
  answer: Record<StudentTier, string>;
}

const BOOK_CONTEXT_MAP: Record<string, { theme: string; era: string; tip: string }> = {
  genesis: {
    theme: 'Beginnings, God’s faithful creation, and covenant promise to Abraham’s family.',
    era: 'Early patriarchal era and creation prologue',
    tip: 'Notice how God repeatedly brings light, order, and grace out of human mess.',
  },
  exodus: {
    theme: 'God rescuing His people from slavery and teaching them to worship freely.',
    era: 'Israel’s liberation from Egypt and Sinai covenant',
    tip: 'Look for how redemption always comes before God gives commands.',
  },
  psalms: {
    theme: 'Honest prayers, songs of praise, lament, and steady trust through every emotion.',
    era: 'Israel’s worship songbook spanning centuries',
    tip: 'Read Psalms aloud slowly—notice how honest feelings lead toward deeper trust.',
  },
  proverbs: {
    theme: 'Practical everyday wisdom for friendships, words, study, money, and integrity.',
    era: 'Hebrew wisdom literature centered on revering the Lord',
    tip: 'Proverbs are wise general principles rather than mechanical guarantees.',
  },
  isaiah: {
    theme: 'Comfort for weary people, justice, holiness, and hope for the coming Messiah.',
    era: '8th-century BC prophet speaking to Judah',
    tip: 'Pay attention to images of light, wings, healing, and renewal.',
  },
  matthew: {
    theme: 'Jesus as the promised King teaching the values of the Kingdom of Heaven.',
    era: 'First-century Gospel written especially for Jewish readers',
    tip: 'Watch how Jesus fulfills Old Testament hopes in unexpected, humble ways.',
  },
  mark: {
    theme: 'A fast-moving portrait of Jesus as active Servant who heals, teaches, and gives His life.',
    era: 'Earliest Gospel account closely tied to Peter’s eyewitness memories',
    tip: 'Notice how often Mark uses the word “immediately.”',
  },
  luke: {
    theme: 'Jesus’ compassion for outsiders, joy, prayer, and the work of the Holy Spirit.',
    era: 'Carefully researched historical account by Luke the physician',
    tip: 'Watch who Jesus invites to His table—grace reaches everyone.',
  },
  john: {
    theme: 'Signs pointing to Jesus as God’s eternal Word offering abundant, eternal life.',
    era: 'Reflective late first-century eyewitness Gospel',
    tip: 'Look for John’s “I AM” statements revealing Jesus’ heart and identity.',
  },
  acts: {
    theme: 'The Holy Spirit empowering ordinary believers to share the good news across nations.',
    era: 'First decades of the early church',
    tip: 'Notice the rhythm of Scripture, prayer, generosity, and courage.',
  },
  romans: {
    theme: 'How God’s grace rescues humanity through faith in Jesus and renews daily living.',
    era: 'Paul’s letter to diverse house churches in Rome',
    tip: 'Chapters 1–11 celebrate what God has done; 12–16 show how we live in response.',
  },
  philippians: {
    theme: 'Deep joy, humble unity, and resilient peace even during hard seasons.',
    era: 'Written by Paul while under Roman house arrest',
    tip: 'Count how many times Paul mentions joy and rejoicing.',
  },
  james: {
    theme: 'Authentic faith expressed in quick listening, wise words, and caring for others.',
    era: 'Early practical letter to scattered Christian communities',
    tip: 'Ask: how does my daily behavior match what I say I believe?',
  },
  ruth: {
    theme: 'Quiet loyalty, unexpected kindness, and God weaving outsider stories into redemption.',
    era: 'Period of the Judges',
    tip: 'Watch how small faithful choices ripple across generations.',
  },
};

const TOPIC_GUIDES: TopicGuide[] = [
  {
    id: 'psalm-23-stress',
    label: 'Peace & Stress',
    keywords: ['psalm 23', 'stress', 'anxious', 'anxiety', 'worry', 'panic', 'overwhelmed', 'peace'],
    references: ['Psalms 23:1-4', 'Philippians 4:6-7', 'Matthew 6:26'],
    answer: {
      explorer:
        'Psalm 23 shows Jesus as a kind Shepherd who takes care of His sheep. When school or friends feel stressful, God walks right beside you so you never have to be afraid.\n\nTry taking three slow breaths and saying, “God, please help me feel Your calm today.”\n\nNext passage to read: Psalm 23.',
      trailblazer:
        'Psalm 23 shifts stress off your shoulders by reframing who is in charge: the Lord is your Shepherd, so you are guided, rested, and never abandoned in tough valleys. Philippians 4:6-7 pairs that with action—handing specific worries to God in honest prayer brings a peace that guards your mind.\n\nReflection: What single worry can you write down and give back to God before tonight?\n\nNext passage: Philippians 4:6-7.',
      scholar:
        'Psalm 23 employs rich Near Eastern shepherd imagery—not naive optimism, but covenant presence inside “the valley of deep shadow” (tsalmawet). Paul echoes this inner security in Philippians 4:7 with phroureō (“to stand guard”), contrasting anxious striving with garrisoned peace.\n\nReflection: How does shifting from self-sufficiency to trusting God’s guidance reshape your study week?\n\nNext passage: Psalm 46.',
    },
  },
  {
    id: 'ruth-lineage',
    label: 'Ruth & Redemption',
    keywords: ['ruth', 'naomi', 'boaz', 'family tree', 'genealogy'],
    references: ['Ruth 1:16-17', 'Ruth 2:12', 'Matthew 1:5'],
    answer: {
      explorer:
        'Ruth was a kind, brave woman from Moab who stayed with her mother-in-law Naomi when life got hard. God honored her faithfulness by welcoming her into King David’s family—and later Jesus’ family tree!\n\nReflection: How can you show loyal kindness to someone in your family or class this week?',
      trailblazer:
        'Ruth chose loyal love over comfort when she moved to Bethlehem with Naomi. Placing a Moabite outsider right inside Jesus’ genealogy in Matthew 1:5 proves God’s grace has always reached far beyond one group or background.\n\nReflection: Who around you might need someone to stand by them faithfully this week?',
      scholar:
        'The Book of Ruth spotlights hesed (steadfast covenant kindness) exercised during the chaotic era of the Judges. Matthew’s deliberate inclusion of Ruth alongside Tamar, Rahab, and Bathsheba underscores the universal scope of God’s redemptive plan before Israel even reached monarchy.\n\nReflection: Where do you see quiet daily faithfulness opening doors for larger redemption?',
    },
  },
  {
    id: 'james-message',
    label: 'Living Faith (James)',
    keywords: ['james', 'works', 'faith without works', 'quick to listen'],
    references: ['James 1:5', 'James 1:19', 'James 2:17'],
    answer: {
      explorer:
        'The Book of James teaches that loving Jesus shows up in what we say and do—like listening well, sharing, and being kind when it’s hard!\n\nReflection: What is one kind action you can practice today?',
      trailblazer:
        'James writes like a straight-talking coach: real faith doesn’t stop at good opinions, it reshapes how you speak (James 1:19), handle pressure, and treat people left out. Faith and actions work together like roots and fruit.\n\nReflection: Where can your actions line up more closely with your beliefs this week?',
      scholar:
        'Rather than contradicting Paul on justification by grace, James addresses dead verbal assent (pistis devoid of obedience). Drawing on Jesus’ Sermon on the Mount and Hebrew wisdom literature, James insists saving faith naturally bears ethical fruit.\n\nReflection: Which habit from James 1—asking for wisdom, quick listening, or practical mercy—needs your attention now?',
    },
  },
  {
    id: 'prodigal-son',
    label: 'Grace & Forgiveness',
    keywords: ['prodigal', 'forgive', 'forgiveness', 'grace', 'mistake', 'guilt', 'mercy'],
    references: ['Luke 15:11-24', 'Ephesians 4:32', '1 John 1:9'],
    answer: {
      explorer:
        'In the story of the Prodigal Son, the dad didn’t slam the door—he ran to hug his son and threw a welcome party! Jesus tells us God loves forgiving us when we come back to Him.\n\nReflection: Who can you encourage or forgive today?',
      trailblazer:
        'In first-century culture, an honored father never ran down the street—yet Jesus pictures God doing exactly that to welcome a repentant child home. Real forgiveness resets your heart without excusing harm.\n\nReflection: How does knowing God welcomes you back honestly make it easier to own mistakes and forgive others?',
      scholar:
        'Jesus crafts Luke 15:11-32 as a twin mirror correcting both rebellion (the younger son) and smug moralism (the elder brother). The father’s costly welcome anticipates the cross, displaying restorative grace grounded in unearned compassion.\n\nReflection: Do you tend to relate more to the younger son or the elder brother today?',
    },
  },
  {
    id: 'romans-8-28',
    label: 'Hope in Hard Times',
    keywords: ['romans 8:28', 'romans 8', 'suffering', 'hard time', 'pain', 'bad things', 'why'],
    references: ['Romans 8:28', 'Genesis 50:20', 'Romans 8:38-39'],
    answer: {
      explorer:
        'Romans 8:28 does NOT mean bad things are fun. It means God is so strong and loving that He can still bring something good out of hard days for people who love Him.\n\nReflection: Thank God for one person who comforts you on tough days.',
      trailblazer:
        'Romans 8:28 doesn’t say every event is good—it says God works THROUGH all things, even painful setbacks, to shape us to look more like Jesus (v.29). It’s a promise of God’s redemptive power, not fake positivity.\n\nReflection: When have you looked back and seen God build strength through something difficult?',
      scholar:
        'Paul never minimizes suffering in Romans 8—just verses earlier he writes of creation groaning. Romans 8:28–29 anchors teleological hope: God actively weaves even adversity toward ultimate conformity to the image of Christ and unbreakable communion (vv. 38–39).\n\nReflection: How does distinguishing “all things are good” from “God works for good in all things” bring honest comfort?',
    },
  },
  {
    id: 'prayer-habit',
    label: 'Daily Prayer Habit',
    keywords: ['prayer habit', 'how to pray', 'pray', 'daily', 'consistent', 'busy student'],
    references: ['Matthew 6:6-13', '1 Thessalonians 5:16-18', 'Mark 1:35'],
    answer: {
      explorer:
        'Start small! Talk to God like a friend for 3 minutes: say thank you, ask for help for your day, and pray for one friend.\n\nReflection: When is the easiest time today to pause and pray—morning or bedtime?',
      trailblazer:
        'Consistency beats length. Anchor a 3-to-5 minute prayer pause to a habit you already do (right after waking up or before opening study apps). Use HolyVibe’s Guided Prayer Room when words feel blank.\n\nReflection: What one daily cue can remind you to pause and pray tomorrow?',
      scholar:
        'Historic Christian practice pairs brief fixed-hour prayers (see Daniel 6:10, Psalm 119:164) with spontaneous honesty. Start with a realistic rhythm—Gratitude, Honest Petition, Scripture Meditation—so prayer matures from obligation into communion.\n\nReflection: What quiet distraction could you swap for 5 minutes of stillness this week?',
    },
  },
  {
    id: 'ot-nt-connection',
    label: 'How the Bible Fits Together',
    keywords: ['old testament', 'new testament', 'connected', 'whole bible', 'gospel'],
    references: ['Luke 24:27', 'Isaiah 53:5', 'John 1:14'],
    answer: {
      explorer:
        'The Old Testament gets the world ready for Jesus with promises and stories—and the New Testament celebrates Jesus arriving to save and love us!\n\nReflection: Which Old Testament story reminds you of God keeping His promise?',
      trailblazer:
        'Think of the Bible as one unified love-and-rescue story. The Old Testament lays the groundwork (creation, covenant, prophets pointing forward), and the New Testament brings every promise into focus in Jesus—plus shows how His church lives it out.\n\nReflection: Have you noticed an Old Testament echo inside a Gospel story you read recently?',
      scholar:
        'Classic Christian theology describes the relationship as promise and fulfillment (cf. Luke 24:27). Covenant, temple, sacrifice, exile, and wisdom motifs in the Tanakh find their christological climax and transformation in the New Testament canon.\n\nReflection: Which recurring biblical motif—shepherd, temple, light, or covenant—helps you see Scripture’s unity most clearly?',
    },
  },
  {
    id: 'sabbath-rest',
    label: 'Sabbath & Rest',
    keywords: ['sabbath', 'rest', 'burnout', 'tired', 'sleep', 'sunday'],
    references: ['Exodus 20:8-11', 'Mark 2:27', 'Hebrews 4:9-10'],
    answer: {
      explorer:
        'God rested on the seventh day not because He was tired, but to show us it is good to stop working, enjoy family, and thank Him!\n\nReflection: What joyful, screen-free activity helps you truly rest?',
      trailblazer:
        'Christians hold a few thoughtful views on Sabbath: some observe a strict Saturday or Sunday rest from all work, while others emphasize the weekly rhythm of worship, joy, and trusting God enough to stop striving (Mark 2:27). All agree God created rest as a gift, not a burden.\n\nReflection: What small boundary can give your mind a genuine rest day each week?',
      scholar:
        'Across church history, Sabbatarian traditions (emphasizing the fourth commandment’s enduring moral rhythm) and New Covenant perspectives (viewing Christ as our ultimate Sabbath rest per Colossians 2:16–17 and Hebrews 4) agree that weekly worship and delight in creation protect human flourishing against relentless productivity culture.\n\nReflection: Which practice best anchors your soul in grace instead of guilt each week?',
    },
  },
];

const DEFAULT_FALLBACK_GUIDE = (question: string, tier: StudentTier): OfflineStudyGuideReply => {
  const toneIntro =
    tier === 'explorer'
      ? 'Great question! Even while we are studying offline, Scripture gives us wonderful clues to explore.'
      : tier === 'scholar'
      ? 'Thoughtful question. While live AI search is offline right now, here is a grounded Scripture study framework to guide your reflection.'
      : 'Good question! While online AI isn’t connected right now, here’s a clear Scripture-rooted way to explore this offline.';

  return {
    topicLabel: 'Scripture Study Framework',
    references: ['Psalms 119:105', 'Proverbs 3:5-6', 'James 1:5'],
    answer: `${toneIntro}\n\n1. Start with the passage context: read the verses right before and after your topic (“${question.slice(0, 90)}”).\n2. Compare with a clear anchor passage such as Psalm 119:105 (God’s Word as light), Proverbs 3:5-6 (trusting God’s wisdom), or James 1:5 (asking freely for insight).\n3. Ask a trusted pastor, youth mentor, or study group friend to wrestle through deeper personal questions together.\n\nReflection: What single verse feels most helpful to bring into prayer right now?`,
  };
};

export function getOfflineStudyGuideReply(
  question: string,
  tier: StudentTier = 'trailblazer'
): OfflineStudyGuideReply {
  const lower = question.toLowerCase();
  for (const guide of TOPIC_GUIDES) {
    if (guide.keywords.some((kw) => lower.includes(kw))) {
      return {
        topicLabel: guide.label,
        references: guide.references,
        answer: guide.answer[tier] ?? guide.answer.trailblazer,
      };
    }
  }
  return DEFAULT_FALLBACK_GUIDE(question, tier);
}

export function getOfflineVerseStudyNotes(
  book: string,
  chapter: number,
  verseNumber: number,
  verseText: string,
  tier: StudentTier = 'trailblazer',
  followUpQuestion?: string
): OfflineVerseStudyNote {
  const bookKey = book.toLowerCase().trim();
  const meta = BOOK_CONTEXT_MAP[bookKey] ?? {
    theme: `${book} points readers toward God’s faithfulness, wisdom, and redemptive purpose in Christ.`,
    era: 'Historic Christian Scripture',
    tip: 'Read the surrounding paragraph to hear how this verse fits the author’s main point.',
  };

  if (followUpQuestion && followUpQuestion.trim()) {
    const guide = getOfflineStudyGuideReply(`${book} ${chapter}:${verseNumber} ${followUpQuestion}`, tier);
    return {
      meaning: meta.theme,
      context: meta.era,
      reflectionQuestion: meta.tip,
      answer: guide.answer,
    };
  }

  const trimmedVerse = verseText.trim().slice(0, 140);
  const meaningByTier: Record<StudentTier, string> = {
    explorer: `${book} ${chapter}:${verseNumber} reminds us of a big truth about God: "${trimmedVerse}${verseText.length > 140 ? '…' : ''}". ${meta.theme}`,
    trailblazer: `In ${book} ${chapter}:${verseNumber}, the author highlights: ${meta.theme} Read this verse slowly and notice the specific action, promise, or character trait of God it spotlights.`,
    scholar: `${book} ${chapter}:${verseNumber} sits within a book focused on: ${meta.theme} Reading carefully across the chapter reveals how this line supports the broader theological arc.`,
  };

  return {
    meaning: meaningByTier[tier] ?? meaningByTier.trailblazer,
    context: `${meta.era}. Study tip: ${meta.tip}`,
    reflectionQuestion: `How does ${book} ${chapter}:${verseNumber} invite you to think, speak, or pray differently today?`,
  };
}
