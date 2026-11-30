import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { getQuestion, type SubjectId } from '@/content';
import { addDays, dateKey } from '@/lib/date';

export interface AttemptStat {
  correct: number;
  wrong: number;
  /** 마지막 풀이 정답 여부 */
  last: boolean;
  at: number;
}

export interface ExamRecord {
  id: string;
  createdAt: number;
  subjectIds: SubjectId[];
  limitSec: number;
  usedSec: number;
  items: { questionId: string; chosen: number | null }[];
}

export interface DailyQuizLog {
  conceptId: string;
  correct: boolean;
}

interface StudyState {
  attempts: Record<string, AttemptStat>;
  /** 오답노트 (최근 틀린 문제가 앞) */
  wrongIds: string[];
  bookmarkIds: string[];
  memorizedConceptIds: string[];
  exams: ExamRecord[];
  /** 날짜(YYYY-MM-DD)별 오늘의 퀴즈 기록 */
  daily: Record<string, DailyQuizLog>;
  /** 날짜별 학습량 */
  activity: Record<string, { solved: number; correct: number }>;

  recordAnswer: (questionId: string, correct: boolean) => void;
  removeWrong: (questionId: string) => void;
  toggleBookmark: (questionId: string) => void;
  toggleMemorized: (conceptId: string) => void;
  addExam: (record: ExamRecord) => void;
  recordDaily: (day: string, log: DailyQuizLog) => void;
  resetAll: () => void;
}

const initial = {
  attempts: {},
  wrongIds: [],
  bookmarkIds: [],
  memorizedConceptIds: [],
  exams: [],
  daily: {},
  activity: {},
};

export const useStudyStore = create<StudyState>()(
  persist(
    (set) => ({
      ...initial,

      recordAnswer: (questionId, correct) =>
        set((s) => {
          const prev = s.attempts[questionId] ?? { correct: 0, wrong: 0, last: false, at: 0 };
          const today = dateKey();
          const act = s.activity[today] ?? { solved: 0, correct: 0 };
          return {
            attempts: {
              ...s.attempts,
              [questionId]: {
                correct: prev.correct + (correct ? 1 : 0),
                wrong: prev.wrong + (correct ? 0 : 1),
                last: correct,
                at: Date.now(),
              },
            },
            wrongIds: correct ? s.wrongIds : [questionId, ...s.wrongIds.filter((id) => id !== questionId)],
            activity: { ...s.activity, [today]: { solved: act.solved + 1, correct: act.correct + (correct ? 1 : 0) } },
          };
        }),

      removeWrong: (questionId) => set((s) => ({ wrongIds: s.wrongIds.filter((id) => id !== questionId) })),

      toggleBookmark: (questionId) =>
        set((s) => ({
          bookmarkIds: s.bookmarkIds.includes(questionId)
            ? s.bookmarkIds.filter((id) => id !== questionId)
            : [questionId, ...s.bookmarkIds],
        })),

      toggleMemorized: (conceptId) =>
        set((s) => ({
          memorizedConceptIds: s.memorizedConceptIds.includes(conceptId)
            ? s.memorizedConceptIds.filter((id) => id !== conceptId)
            : [...s.memorizedConceptIds, conceptId],
        })),

      addExam: (record) => set((s) => ({ exams: [record, ...s.exams].slice(0, 50) })),

      recordDaily: (day, log) => set((s) => (s.daily[day] ? s : { daily: { ...s.daily, [day]: log } })),

      resetAll: () => set(initial),
    }),
    {
      name: 'study-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ attempts, wrongIds, bookmarkIds, memorizedConceptIds, exams, daily, activity }) => ({
        attempts,
        wrongIds,
        bookmarkIds,
        memorizedConceptIds,
        exams,
        daily,
        activity,
      }),
    },
  ),
);

/* ───────── 파생 통계 ───────── */

export function subjectStats(attempts: Record<string, AttemptStat>, subjectId?: SubjectId) {
  let solved = 0;
  let lastCorrect = 0;
  for (const [id, a] of Object.entries(attempts)) {
    const q = getQuestion(id);
    if (!q || (subjectId && q.subjectId !== subjectId)) continue;
    solved += 1;
    if (a.last) lastCorrect += 1;
  }
  return { solved, accuracy: solved ? lastCorrect / solved : 0 };
}

/** 오늘의 퀴즈 연속 참여 일수 (오늘 안 풀었으면 어제까지 기준) */
export function dailyStreak(daily: Record<string, DailyQuizLog>): number {
  let cursor = new Date();
  if (!daily[dateKey(cursor)]) cursor = addDays(cursor, -1);
  let streak = 0;
  while (daily[dateKey(cursor)]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
