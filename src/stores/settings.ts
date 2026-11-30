import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sortSubjectIds, SUBJECTS, type ExamTrack, type Subject, type SubjectId } from '@/content';

export interface QuizReminder {
  enabled: boolean;
  hour: number;
  minute: number;
  subjectIds: SubjectId[];
}

/** 지원 분야와 공부할 과목 (처음 실행할 때 고르고, MY에서 바꿀 수 있음) */
export interface StudyPlan {
  track: ExamTrack;
  subjectIds: SubjectId[];
}

interface SettingsState {
  examDate: string | null;
  examTitle: string;
  reminder: QuizReminder;
  /** 아직 고르지 않았으면 null → 첫 실행 설정 화면으로 이동 */
  studyPlan: StudyPlan | null;
  setExam: (date: string | null, title?: string) => void;
  setReminder: (patch: Partial<QuizReminder>) => void;
  /** 공부 과목이 바뀌면 퀴즈 알림 과목도 같이 맞춥니다. */
  setStudyPlan: (plan: StudyPlan) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      examDate: null,
      examTitle: '소방공무원 필기시험',
      reminder: { enabled: false, hour: 8, minute: 0, subjectIds: SUBJECTS.map((s) => s.id) },
      studyPlan: null,
      setExam: (examDate, title) => set((s) => ({ examDate, examTitle: title?.trim() || s.examTitle })),
      setReminder: (patch) => set((s) => ({ reminder: { ...s.reminder, ...patch } })),
      setStudyPlan: (plan) => {
        const subjectIds = sortSubjectIds(plan.subjectIds);
        set((s) => ({ studyPlan: { track: plan.track, subjectIds }, reminder: { ...s.reminder, subjectIds } }));
      },
    }),
    {
      name: 'settings-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ examDate, examTitle, reminder, studyPlan }) => ({ examDate, examTitle, reminder, studyPlan }),
    },
  ),
);

/** 저장된 설정을 다 불러왔는지 (불러오기 전에는 첫 실행 화면으로 잘못 보내지 않도록) */
export function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useSettingsStore.persist.onFinishHydration(onChange),
    () => useSettingsStore.persist.hasHydrated(),
    () => useSettingsStore.persist.hasHydrated(),
  );
}

/** 내가 고른 공부 과목 id (고르지 않았으면 전체) */
export function getMySubjectIds(): SubjectId[] {
  const ids = useSettingsStore.getState().studyPlan?.subjectIds ?? [];
  const mine = sortSubjectIds(ids);
  return mine.length ? mine : SUBJECTS.map((s) => s.id);
}

/** 내가 고른 공부 과목 (화면 표시용, 고르지 않았으면 전체) */
export function useMySubjects(): Subject[] {
  const ids = useSettingsStore((s) => s.studyPlan?.subjectIds);
  return useMemo(() => {
    const mine = SUBJECTS.filter((s) => ids?.includes(s.id));
    return mine.length ? mine : SUBJECTS;
  }, [ids]);
}
