import { create } from 'zustand';

import { getQuestions, type Question, type SubjectId } from '@/content';
import { makeId, shuffle } from '@/lib/random';
import { useStudyStore } from '@/stores/study';

/** 실제 시험과 비슷하게: 과목당 최대 문항 수, 문항당 제한 시간(초). 필요하면 조정하세요. */
export const EXAM_RULES = {
  questionOptions: [10, 20, 25],
  secondsPerQuestion: 60,
  /** 과락 기준: 과목 점수 40점 미만 */
  failLine: 40,
  /** 참고용 평균 기준: 60점 이상 */
  passAverage: 60,
};

export interface ExamConfig {
  subjectIds: SubjectId[];
  perSubject: number;
  includeVariants: boolean;
}

interface ExamSessionState {
  active: boolean;
  config: ExamConfig | null;
  questions: Question[];
  answers: (number | null)[];
  startedAt: number;
  limitSec: number;
  start: (config: ExamConfig) => void;
  choose: (index: number, choice: number) => void;
  clear: () => void;
}

/** 진행 중인 모의고사 (메모리에만 보관) */
export const useExamSession = create<ExamSessionState>()((set) => ({
  active: false,
  config: null,
  questions: [],
  answers: [],
  startedAt: 0,
  limitSec: 0,
  start: (config) => {
    const questions = config.subjectIds.flatMap((subjectId) => {
      const pool = getQuestions({ subjectId }).filter((q) => config.includeVariants || q.type === 'past');
      return shuffle(pool).slice(0, config.perSubject);
    });
    set({
      active: true,
      config,
      questions,
      answers: questions.map(() => null),
      startedAt: Date.now(),
      limitSec: questions.length * EXAM_RULES.secondsPerQuestion,
    });
  },
  choose: (index, choice) =>
    set((s) => {
      const answers = [...s.answers];
      answers[index] = choice;
      return { answers };
    }),
  clear: () => set({ active: false, config: null, questions: [], answers: [], startedAt: 0, limitSec: 0 }),
}));

export function countAvailable(subjectId: SubjectId, includeVariants: boolean): number {
  return getQuestions({ subjectId }).filter((q) => includeVariants || q.type === 'past').length;
}

/**
 * 진행 중인 모의고사를 채점·저장하고 세션을 닫습니다.
 * 저장한 기록 id를 돌려주며, 진행 중인 시험이 없으면 null.
 */
export function submitExam(): string | null {
  const session = useExamSession.getState();
  if (!session.active || !session.config) return null;
  const study = useStudyStore.getState();
  const id = makeId();
  const usedSec = Math.min(session.limitSec, Math.floor((Date.now() - session.startedAt) / 1000));
  session.questions.forEach((q, i) => study.recordAnswer(q.id, session.answers[i] === q.answer - 1));
  study.addExam({
    id,
    createdAt: Date.now(),
    subjectIds: session.config.subjectIds,
    limitSec: session.limitSec,
    usedSec,
    items: session.questions.map((q, i) => ({ questionId: q.id, chosen: session.answers[i] })),
  });
  session.clear();
  return id;
}
