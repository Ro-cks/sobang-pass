import { CONCEPTS, getConcepts, type Concept, type SubjectId } from '@/content';
import { hashString, seededRandom, shuffle } from '@/lib/random';

function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * 날짜별 "오늘의 개념"을 정합니다.
 * 같은 날짜·과목 설정이면 항상 같은 개념이 나오므로 알림 내용과 앱 화면이 일치하고,
 * 한 바퀴를 다 돌기 전까지는 같은 개념이 반복되지 않습니다.
 */
export function pickConceptForDate(day: string, subjectIds: SubjectId[]): Concept {
  const pool = CONCEPTS.filter((c) => subjectIds.includes(c.subjectId));
  const list = pool.length ? pool : CONCEPTS;
  const n = dayNumber(day);
  const cycle = Math.floor(n / list.length);
  const order = shuffle(list, seededRandom(hashString(`cycle-${cycle}-${[...subjectIds].sort().join(',')}`)));
  return order[n % list.length];
}

/** 정답 개념 + 같은 과목의 다른 개념 3개로 보기를 만듭니다. */
export function buildConceptChoices(concept: Concept, seedKey: string) {
  const rand = seededRandom(hashString(seedKey));
  const sameSubject = getConcepts(concept.subjectId).filter((c) => c.id !== concept.id);
  const others = CONCEPTS.filter((c) => c.subjectId !== concept.subjectId);
  const distractors = [...shuffle(sameSubject, rand), ...shuffle(others, rand)].slice(0, 3).map((c) => c.term);
  const choices = shuffle([concept.term, ...distractors], rand);
  return { choices, answerIndex: choices.indexOf(concept.term) };
}
