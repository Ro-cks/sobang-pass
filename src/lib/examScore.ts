import { getQuestion, type SubjectId } from '@/content';
import { EXAM_RULES } from '@/stores/examSession';
import type { ExamRecord } from '@/stores/study';

export interface SubjectScore {
  subjectId: SubjectId;
  correct: number;
  total: number;
  /** 100점 환산 */
  score: number;
  failed: boolean;
}

export interface ExamScore {
  correct: number;
  total: number;
  average: number;
  subjects: SubjectScore[];
  /** 과락 없이 평균 기준 이상 (참고용) */
  passed: boolean;
}

export function scoreOf(exam: ExamRecord): ExamScore {
  const bySubject = new Map<SubjectId, { correct: number; total: number }>();
  for (const id of exam.subjectIds) bySubject.set(id, { correct: 0, total: 0 });
  let correct = 0;
  for (const item of exam.items) {
    const q = getQuestion(item.questionId);
    if (!q) continue;
    const bucket = bySubject.get(q.subjectId) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (item.chosen === q.answer - 1) {
      bucket.correct += 1;
      correct += 1;
    }
    bySubject.set(q.subjectId, bucket);
  }
  const subjects: SubjectScore[] = [...bySubject.entries()]
    .filter(([, v]) => v.total > 0)
    .map(([subjectId, v]) => {
      const score = Math.round((v.correct / v.total) * 100);
      return { subjectId, correct: v.correct, total: v.total, score, failed: score < EXAM_RULES.failLine };
    });
  const average = subjects.length ? Math.round(subjects.reduce((sum, s) => sum + s.score, 0) / subjects.length) : 0;
  return {
    correct,
    total: exam.items.length,
    average,
    subjects,
    passed: subjects.length > 0 && average >= EXAM_RULES.passAverage && subjects.every((s) => !s.failed),
  };
}
