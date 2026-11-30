import type { QuizReminder } from '@/stores/settings';

/** 웹 미리보기용: 로컬 알림은 iOS/Android 앱에서만 동작합니다. */
export const notificationsSupported = false;

export function configureNotifications() {}

export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

export async function cancelDailyQuiz() {}

export async function scheduleDailyQuiz(_reminder: QuizReminder): Promise<number> {
  return 0;
}

export async function sendTestNotification(_reminder: QuizReminder) {}

export function useNotificationRouting() {}
