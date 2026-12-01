import { DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { ToastHost } from '@/components/ToastHost';
import { configureNotifications, scheduleDailyQuiz, useNotificationRouting } from '@/lib/notifications';
import { AuthProvider, useAuth } from '@/services/auth';
import { useSettingsHydrated, useSettingsStore } from '@/stores/settings';
import { colors } from '@/theme';

configureNotifications();
// 로그인 상태와 저장된 설정을 불러올 때까지 스플래시 화면을 유지합니다.
SplashScreen.preventAutoHideAsync();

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
    refill();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refill());
    return () => sub.remove();
  }, []);
  return null;
}

export default function RootLayout() {
  return (
    <ThemeProvider value={navTheme}>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
        <ToastHost />
      </AuthProvider>
    </ThemeProvider>
  );
}

/**
 * 화면 접근 순서: 로그인(회원가입) → 지원 분야·과목 선택 → 앱.
 * 조건이 바뀌면 Expo Router의 Stack.Protected가 알맞은 화면으로 옮겨 줍니다.
 */
function RootNavigator() {
  const auth = useAuth();
  const hydrated = useSettingsHydrated();
  const onboarded = useSettingsStore((s) => Boolean(s.studyPlan?.subjectIds.length));

  const loading = !auth.ready || !hydrated;
  const loggedIn = Boolean(auth.user);
  // 불러오는 동안에는 지금 주소(새로고침, 알림으로 연 화면)를 그대로 두고 로딩 화면으로 가립니다.
  const canUseApp = loading || (loggedIn && onboarded);
  const needsLogin = !loading && !loggedIn;
  const needsOnboarding = !loading && loggedIn && !onboarded;

  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);

  return (
    <>
      {!loading && canUseApp ? <NotificationBootstrap /> : null}
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Protected guard={canUseApp} redirectTo={needsLogin ? '/auth/login' : '/onboarding'}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '홈' }} />
          <Stack.Screen name="subject/[id]" options={{ title: '과목' }} />
          <Stack.Screen name="practice" options={{ title: '문제 풀기' }} />
          <Stack.Screen name="concepts/[subjectId]" options={{ title: '개념카드' }} />
          <Stack.Screen name="concept/[id]" options={{ title: '개념 요약' }} />
          <Stack.Screen name="daily-quiz" options={{ title: '오늘의 개념 퀴즈' }} />
          <Stack.Screen name="concept-quiz" options={{ title: '개념 퀴즈' }} />
          <Stack.Screen name="review" options={{ title: '복습 노트' }} />
          <Stack.Screen name="exam/session" options={{ title: '모의고사', gestureEnabled: false }} />
          <Stack.Screen name="exam/result/[id]" options={{ title: '모의고사 결과' }} />
          <Stack.Screen name="settings/study-plan" options={{ title: '지원 분야·공부 과목' }} />
          <Stack.Screen name="settings/notifications" options={{ title: '퀴즈 알림 설정' }} />
          <Stack.Screen name="settings/exam-date" options={{ title: '시험일 설정' }} />
          <Stack.Screen name="settings/profile" options={{ title: '닉네임 변경' }} />
          <Stack.Screen name="settings/blocked" options={{ title: '차단한 사용자' }} />
          <Stack.Screen name="community/post/[id]" options={{ title: '' }} />
          <Stack.Screen name="community/write" options={{ title: '글쓰기', presentation: 'modal' }} />
        </Stack.Protected>

        <Stack.Protected guard={needsOnboarding} redirectTo={needsLogin ? '/auth/login' : '/'}>
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack.Protected>

        <Stack.Protected guard={needsLogin} redirectTo={needsOnboarding ? '/onboarding' : '/'}>
          <Stack.Screen name="auth/login" options={{ headerShown: false }} />
          <Stack.Screen name="auth/signup" options={{ title: '이메일 회원가입' }} />
        </Stack.Protected>

        {/* 로그인 여부와 상관없이 열 수 있는 화면 */}
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        <Stack.Screen name="legal/[doc]" options={{ title: '약관' }} />
      </Stack>
      {loading ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} /> : null}
    </>
  );
}
