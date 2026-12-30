import { BIBLICAL_LOCATIONS } from '../data/bibleGeography.ts';
import { BIBLE_PEOPLE } from '../data/biblePeople.ts';
import { BIBLE_TIMELINE_EVENTS } from '../data/bibleTimeline.ts';

export type DiscoveryQuizKind = 'people' | 'geography' | 'timeline';

export interface DiscoveryQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  reference: string;
}

function deterministicPick<T>(items: T[], count: number, rng: () => number): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function buildOptions(
  correct: string,
  allCandidates: string[],
  rng: () => number,
  maxOptions = 4
): { options: string[]; correctIndex: number } {
  const distractors = Array.from(new Set(allCandidates.filter((c) => c !== correct)));
  const pickedDistractors = deterministicPick(distractors, maxOptions - 1, rng);
  const combined = deterministicPick([correct, ...pickedDistractors], maxOptions, rng);
  return {
    options: combined,
    correctIndex: combined.indexOf(correct),
  };
}

/**
 * Generates a fresh 5-question interactive mini-quiz directly from HolyVibe's
 * curated People, Geography, or Timeline reference datasets.
 */
export function buildDiscoveryMiniQuiz(
  kind: DiscoveryQuizKind,
  questionCount = 5,
  rng: () => number = Math.random
): DiscoveryQuizQuestion[] {
  if (kind === 'people') {
    const allNames = BIBLE_PEOPLE.map((p) => p.name);
    const chosen = deterministicPick(BIBLE_PEOPLE, questionCount, rng);
    return chosen.map((person, idx) => {
      const mode = idx % 2;
      const clue =
        mode === 0
          ? `Who is remembered as "${person.role}" and known for "${person.keyTrait}"?`
          : `Which Bible figure fits this summary: ${person.background.replace(person.name, 'this person')}`;
      const { options, correctIndex } = buildOptions(person.name, allNames, rng);
      return {
        id: `dq-people-${person.id}`,
        prompt: clue,
        options,
        correctIndex,
        explanation: `${person.name} (${person.category}) — ${person.contributions}`,
        reference: person.references[0] ?? 'Scripture',
      };
    });
  }

  if (kind === 'geography') {
    const allNames = BIBLICAL_LOCATIONS.map((l) => l.name);
    const allRegions = Array.from(new Set(BIBLICAL_LOCATIONS.map((l) => l.region)));
    const chosen = deterministicPick(BIBLICAL_LOCATIONS, questionCount, rng);
    return chosen.map((loc, idx) => {
      if (idx % 3 === 1 && allRegions.length >= 4) {
        const { options, correctIndex } = buildOptions(loc.region, allRegions, rng);
        return {
          id: `dq-geo-reg-${loc.id}`,
          prompt: `Which biblical region contains ${loc.name} (${loc.ancientTitle})?`,
          options,
          correctIndex,
          explanation: `${loc.name} lies in ${loc.region}. ${loc.biblicalSignificance}`,
          reference: loc.scriptureRefs[0] ?? 'Bible Atlas',
        };
      }
      const { options, correctIndex } = buildOptions(loc.name, allNames, rng);
      const clue = loc.description.replaceAll(loc.name, 'this location');
      return {
        id: `dq-geo-${loc.id}`,
        prompt: `Which biblical place matches this clue: ${clue}`,
        options,
        correctIndex,
        explanation: `${loc.name} (${loc.region}) — ${loc.biblicalSignificance}`,
        reference: loc.scriptureRefs[0] ?? 'Bible Atlas',
      };
    });
  }

  // Timeline: era identification & "Which event came FIRST?" chronological rounds
  const allEras = Array.from(new Set(BIBLE_TIMELINE_EVENTS.map((e) => e.eraLabel)));
  const indexed = BIBLE_TIMELINE_EVENTS.map((ev, order) => ({ ...ev, order }));
  const questions: DiscoveryQuizQuestion[] = [];
  const chosen = deterministicPick(indexed, questionCount, rng);

  chosen.forEach((ev, idx) => {
    if (idx % 2 === 1 && indexed.length >= 4) {
      const others = deterministicPick(
        indexed.filter((o) => Math.abs(o.order - ev.order) >= 2),
        3,
        rng
      );
      if (others.length === 3) {
        const group = [ev, ...others].sort((a, b) => a.order - b.order);
        const earliest = group[0];
        const { options, correctIndex } = buildOptions(
          earliest.title,
          group.map((g) => g.title),
          rng
        );
        questions.push({
          id: `dq-time-order-${ev.id}`,
          prompt: 'Which of these Bible timeline events happened FIRST chronologically?',
          options,
          correctIndex,
          explanation: `${earliest.title} occurred in the ${earliest.eraLabel} era (${earliest.approxPeriod}).`,
          reference: earliest.reference,
        });
        return;
      }
    }

    const { options, correctIndex } = buildOptions(ev.eraLabel, allEras, rng);
    questions.push({
      id: `dq-time-era-${ev.id}`,
      prompt: `Which biblical era does "${ev.title}" belong to?`,
      options,
      correctIndex,
      explanation: `${ev.title} (${ev.approxPeriod}) — ${ev.summary}`,
      reference: ev.reference,
    });
  });

  return questions;
}
