import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { SUBJECTS, type SubjectId } from '@/content';

export interface QuizReminder {
  enabled: boolean;
  hour: number;
  minute: number;
  subjectIds: SubjectId[];
}

interface SettingsState {
  examDate: string | null;
  examTitle: string;
  reminder: QuizReminder;
  setExam: (date: string | null, title?: string) => void;
  setReminder: (patch: Partial<QuizReminder>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      examDate: null,
      examTitle: '소방공무원 필기시험',
      reminder: { enabled: false, hour: 8, minute: 0, subjectIds: SUBJECTS.map((s) => s.id) },
      setExam: (examDate, title) => set((s) => ({ examDate, examTitle: title?.trim() || s.examTitle })),
      setReminder: (patch) => set((s) => ({ reminder: { ...s.reminder, ...patch } })),
    }),
    {
      name: 'settings-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ examDate, examTitle, reminder }) => ({ examDate, examTitle, reminder }),
    },
  ),
);
