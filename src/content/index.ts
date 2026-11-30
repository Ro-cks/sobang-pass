import adminLaw from './data/admin-law.json';
import emergency from './data/emergency.json';
import english from './data/english.json';
import fireLaw from './data/fire-law.json';
import fireScience from './data/fire-science.json';
import type { Concept, ContentPack, Question, QuestionType, SubjectId } from './types';

export * from './subjects';
export * from './types';

/**
 * 앱에 포함된 문제·개념 데이터.
 * 새 문항은 scripts/import-content.mjs 로 CSV → JSON 변환 후 여기 등록된 파일을 교체하세요.
 * (EAS Update를 쓰면 스토어 심사 없이 문항만 업데이트할 수 있습니다.)
 */
const PACKS = [fireScience, fireLaw, adminLaw, emergency, english] as unknown as ContentPack[];

export const QUESTIONS: Question[] = PACKS.flatMap((pack) =>
  pack.questions.map((q) => ({ ...q, subjectId: pack.subjectId }) as Question),
);

export const CONCEPTS: Concept[] = PACKS.flatMap((pack) =>
  pack.concepts.map((c) => ({ ...c, subjectId: pack.subjectId }) as Concept),
);

const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));

export function getQuestion(id: string): Question | undefined {
  return QUESTION_BY_ID.get(id);
}

export function getConcept(id: string): Concept | undefined {
  return CONCEPT_BY_ID.get(id);
}

export type QuestionFilter = {
  subjectId?: SubjectId;
  type?: QuestionType;
  chapter?: string;
  year?: number;
};

export function getQuestions(filter: QuestionFilter = {}): Question[] {
  return QUESTIONS.filter(
    (q) =>
      (!filter.subjectId || q.subjectId === filter.subjectId) &&
      (!filter.type || q.type === filter.type) &&
      (!filter.chapter || q.chapter === filter.chapter) &&
      (!filter.year || q.year === filter.year),
  );
}

export function getConcepts(subjectId?: SubjectId): Concept[] {
  return subjectId ? CONCEPTS.filter((c) => c.subjectId === subjectId) : CONCEPTS;
}

const CHAPTER_ORDER = new Map(PACKS.map((pack) => [pack.subjectId, pack.chapters ?? []]));

/** 과목의 단원 목록 (데이터에 정한 순서 → 그 외는 문항·개념에 등장하는 순서) */
export function getChapters(subjectId: SubjectId): string[] {
  const seen = new Set<string>();
  for (const item of [...getQuestions({ subjectId }), ...getConcepts(subjectId)]) seen.add(item.chapter);
  const order = CHAPTER_ORDER.get(subjectId) ?? [];
  const rank = (chapter: string) => {
    const i = order.indexOf(chapter);
    return i === -1 ? order.length : i;
  };
  return [...seen].sort((a, b) => rank(a) - rank(b));
}

/** 기출 연도 목록 (최신순) */
export function getYears(subjectId: SubjectId): number[] {
  const years = new Set<number>();
  for (const q of getQuestions({ subjectId, type: 'past' })) if (q.year) years.add(q.year);
  return [...years].sort((a, b) => b - a);
}

export function questionLabel(q: Question): string {
  if (q.type === 'variant') return '변형';
  return [q.year ? `${q.year}` : null, q.exam ?? '기출'].filter(Boolean).join(' ');
}
