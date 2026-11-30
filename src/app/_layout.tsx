import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { ToastHost } from '@/components/ToastHost';
import { configureNotifications, scheduleDailyQuiz, useNotificationRouting } from '@/lib/notifications';
import { AuthProvider } from '@/services/auth';
import { useSettingsStore } from '@/stores/settings';
import { colors } from '@/theme';

configureNotifications();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.bg, card: colors.bg, text: colors.text, border: colors.border },
};

/** 알림 탭 → 퀴즈 화면 이동, 앱을 열 때마다 앞으로 14일치 퀴즈 알림을 다시 채웁니다. */
function NotificationBootstrap() {
  useNotificationRouting();
  useEffect(() => {
    const refill = () => {
      const { reminder } = useSettingsStore.getState();
      if (reminder.enabled) scheduleDailyQuiz(reminder).catch(() => undefined);
    };
    const unsubscribe = useSettingsStore.persist.onFinishHydration(refill);
    if (useSettingsStore.persist.hasHydrated()) refill();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refill());
    return () => {
      unsubscribe();
      sub.remove();
    };
  }, []);
  return null;
}

export default function RootLayout() {
  return (
    <ThemeProvider value={navTheme}>
      <AuthProvider>
        <NotificationBootstrap />
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: '700', fontSize: 17 },
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.bg },
            contentStyle: { backgroundColor: colors.bg },
            headerBackButtonDisplayMode: 'minimal',
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '홈' }} />
          <Stack.Screen name="subject/[id]" options={{ title: '과목' }} />
          <Stack.Screen name="practice" options={{ title: '문제 풀기' }} />
          <Stack.Screen name="concepts/[subjectId]" options={{ title: '개념카드' }} />
          <Stack.Screen name="concept/[id]" options={{ title: '개념 요약' }} />
          <Stack.Screen name="daily-quiz" options={{ title: '오늘의 개념 퀴즈' }} />
          <Stack.Screen name="exam/session" options={{ title: '모의고사', gestureEnabled: false }} />
          <Stack.Screen name="exam/result/[id]" options={{ title: '모의고사 결과' }} />
          <Stack.Screen name="settings/notifications" options={{ title: '퀴즈 알림 설정' }} />
          <Stack.Screen name="settings/exam-date" options={{ title: '시험일 설정' }} />
          <Stack.Screen name="settings/profile" options={{ title: '닉네임 변경' }} />
          <Stack.Screen name="settings/blocked" options={{ title: '차단한 사용자' }} />
          <Stack.Screen name="community/post/[id]" options={{ title: '' }} />
          <Stack.Screen name="community/write" options={{ title: '글쓰기', presentation: 'modal' }} />
          <Stack.Screen name="auth/login" options={{ title: '로그인', presentation: 'modal' }} />
          <Stack.Screen name="auth/signup" options={{ title: '이메일 회원가입' }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
          <Stack.Screen name="legal/[doc]" options={{ title: '약관' }} />
        </Stack>
        <ToastHost />
      </AuthProvider>
    </ThemeProvider>
  );
}
