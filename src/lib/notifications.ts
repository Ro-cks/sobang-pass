import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { getSubject } from '@/content';
import { pickConceptForDate } from '@/lib/dailyQuiz';
import { addDays, dateKey } from '@/lib/date';
import type { QuizReminder } from '@/stores/settings';

/**
 * 매일 퀴즈 알림 (서버 없이 기기에서 예약하는 로컬 알림).
 * 날짜마다 다른 개념을 보내기 위해 하루짜리 알림을 앞으로 14일치 예약하고,
 * 앱을 열 때마다 다시 채워 넣습니다. (iOS는 예약 알림이 최대 64개까지 가능)
 */
export const notificationsSupported = true;

const ID_PREFIX = 'daily-quiz-';
const DAYS_AHEAD = 14;
const CHANNEL_ID = 'daily-quiz';

export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: '오늘의 개념 퀴즈',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function cancelDailyQuiz() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(ID_PREFIX))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

function buildContent(day: string, reminder: QuizReminder): Notifications.NotificationContentInput {
  const concept = pickConceptForDate(day, reminder.subjectIds);
  const subject = getSubject(concept.subjectId);
  const desc = concept.description.length > 90 ? `${concept.description.slice(0, 90)}…` : concept.description;
  return {
    title: `🔥 오늘의 개념 퀴즈 · ${subject?.name ?? ''}`,
    body: `"${desc}"\n무엇에 대한 설명일까요?`,
    data: { type: 'daily-quiz', conceptId: concept.id, day },
  };
}

/** 예약된 개수를 돌려줍니다. 권한이 없으면 0 */
export async function scheduleDailyQuiz(reminder: QuizReminder): Promise<number> {
  await cancelDailyQuiz();
  if (!reminder.enabled) return 0;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return 0;

  const now = new Date();
  let count = 0;
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const at = addDays(now, i);
    at.setHours(reminder.hour, reminder.minute, 0, 0);
    if (at.getTime() <= now.getTime() + 30_000) continue;
    const day = dateKey(at);
    await Notifications.scheduleNotificationAsync({
      identifier: `${ID_PREFIX}${day}`,
      content: buildContent(day, reminder),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
    });
    count += 1;
  }
  return count;
}

/** 알림 미리보기: 5초 뒤 오늘의 퀴즈 알림을 한 번 보냅니다. */
export async function sendTestNotification(reminder: QuizReminder) {
  await Notifications.scheduleNotificationAsync({
    content: buildContent(dateKey(), reminder),
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL_ID },
  });
}

/** 알림을 눌러 앱이 열리면 퀴즈 화면으로 이동합니다. */
export function useNotificationRouting() {
  useEffect(() => {
    function open(response: Notifications.NotificationResponse | null) {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const data = response.notification.request.content.data as { type?: string; conceptId?: string; day?: string };
      if (data?.type !== 'daily-quiz' || !data.conceptId) return;
      router.push({ pathname: '/daily-quiz', params: { conceptId: data.conceptId, day: data.day ?? dateKey() } });
      Notifications.clearLastNotificationResponse();
    }
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
}
