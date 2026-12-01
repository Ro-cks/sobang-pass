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
  /** 문제별 풀이 기록 (맞힌·틀린 횟수) */
  attempts: Record<string, AttemptStat>;
  /** 개념 퀴즈(오늘의 퀴즈 포함)별 풀이 기록 */
  conceptAttempts: Record<string, AttemptStat>;
  /** 오답노트 (최근 틀린 문제가 앞) */
  wrongIds: string[];
  /** 즐겨찾기한 문제 (예전 이름 '북마크'를 그대로 저장 키로 씀) */
  bookmarkIds: string[];
  /** 즐겨찾기한 개념 */
  favoriteConceptIds: string[];
  memorizedConceptIds: string[];
  exams: ExamRecord[];
  /** 날짜(YYYY-MM-DD)별 오늘의 퀴즈 기록 */
  daily: Record<string, DailyQuizLog>;
  /** 날짜별 학습량 */
  activity: Record<string, { solved: number; correct: number }>;

  recordAnswer: (questionId: string, correct: boolean) => void;
  recordConceptAnswer: (conceptId: string, correct: boolean) => void;
  removeWrong: (questionId: string) => void;
  toggleBookmark: (questionId: string) => void;
  toggleFavoriteConcept: (conceptId: string) => void;
  toggleMemorized: (conceptId: string) => void;
  addExam: (record: ExamRecord) => void;
  recordDaily: (day: string, log: DailyQuizLog) => void;
  resetAll: () => void;
}

const initial = {
  attempts: {},
  conceptAttempts: {},
  wrongIds: [],
  bookmarkIds: [],
  favoriteConceptIds: [],
  memorizedConceptIds: [],
  exams: [],
  daily: {},
  activity: {},
};

function nextStat(prev: AttemptStat | undefined, correct: boolean): AttemptStat {
  const p = prev ?? { correct: 0, wrong: 0, last: false, at: 0 };
  return { correct: p.correct + (correct ? 1 : 0), wrong: p.wrong + (correct ? 0 : 1), last: correct, at: Date.now() };
}

function toggleIn(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
}

export const useStudyStore = create<StudyState>()(
  persist(
    (set) => ({
      ...initial,

      recordAnswer: (questionId, correct) =>
        set((s) => {
          const today = dateKey();
          const act = s.activity[today] ?? { solved: 0, correct: 0 };
          return {
            attempts: { ...s.attempts, [questionId]: nextStat(s.attempts[questionId], correct) },
            wrongIds: correct ? s.wrongIds : [questionId, ...s.wrongIds.filter((id) => id !== questionId)],
            activity: { ...s.activity, [today]: { solved: act.solved + 1, correct: act.correct + (correct ? 1 : 0) } },
          };
        }),

      recordConceptAnswer: (conceptId, correct) =>
        set((s) => ({ conceptAttempts: { ...s.conceptAttempts, [conceptId]: nextStat(s.conceptAttempts[conceptId], correct) } })),

      removeWrong: (questionId) => set((s) => ({ wrongIds: s.wrongIds.filter((id) => id !== questionId) })),

      toggleBookmark: (questionId) => set((s) => ({ bookmarkIds: toggleIn(s.bookmarkIds, questionId) })),

      toggleFavoriteConcept: (conceptId) => set((s) => ({ favoriteConceptIds: toggleIn(s.favoriteConceptIds, conceptId) })),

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
      partialize: ({ attempts, conceptAttempts, wrongIds, bookmarkIds, favoriteConceptIds, memorizedConceptIds, exams, daily, activity }) => ({
        attempts,
        conceptAttempts,
        wrongIds,
        bookmarkIds,
        favoriteConceptIds,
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
