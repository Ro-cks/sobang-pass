import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppleSignInButton } from '@/components/AppleSignInButton';
import { CheckRow, Field, TermsText } from '@/components/forms';
import { Button, Card, Screen } from '@/components/ui';
import { alert } from '@/lib/confirm';
import { findBannedWord, NICKNAME_RULE } from '@/lib/moderation';
import { friendlyError, isKakaoLoginEnabled } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

/**
 * 로그인 화면
 * - 체험 모드(Supabase 미연결): 닉네임만 정하면 시작. 기록은 이 기기에만 저장
 * - Supabase 연결: 이메일·비밀번호 (카카오는 EXPO_PUBLIC_KAKAO_LOGIN=true일 때만, Apple은 iPhone 앱에서만)
 */
export default function LoginScreen() {
  const auth = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  // 화면 이동은 하지 않습니다. 로그인되면 루트 레이아웃(Stack.Protected)이 과목 선택 화면이나 홈으로 옮겨 줍니다.
  const finish = () => toast('환영해요! 🔥');

  const run = async (key: string, fn: () => Promise<boolean | void>) => {
    if (!agreed) {
      alert('약관 동의가 필요해요', '이용약관과 개인정보처리방침에 동의해야 시작할 수 있어요.');
      return;
    }
    setBusy(key);
    try {
      const ok = await fn();
      if (ok !== false) finish();
    } catch (e) {
      alert('로그인하지 못했어요', friendlyError(e));
    } finally {
      setBusy(null);
    }
  };

  const demo = auth.mode === 'demo';
  const showSocial = !demo && (isKakaoLoginEnabled || Platform.OS === 'ios');

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen topInset>
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Ionicons name="flame" size={30} color={colors.white} />
          </View>
          <Text style={type.h1}>소방합격노트 시작하기</Text>
          <Text style={[type.bodySub, { textAlign: 'center' }]}>
            {demo ? '닉네임만 정하면 바로 시작해요.' : '로그인하고 지원 분야와 공부할 과목을 고르면'}
            {'\n'}
            {demo ? '지원 분야와 과목을 고르고 기출문제를 풀어 보세요.' : '바로 기출문제를 풀 수 있어요.'}
          </Text>
        </View>

        {demo ? (
          <Card style={{ gap: 12 }}>
            <Field
              label="닉네임"
              value={nickname}
              onChangeText={setNickname}
              placeholder="한글·영문·숫자 2~12자"
              maxLength={12}
              autoCapitalize="none"
            />
            <CheckRow checked={agreed} onToggle={() => setAgreed(!agreed)}>
              <TermsText />
            </CheckRow>
            <Button
              title="시작하기"
              loading={busy === 'demo'}
              disabled={!NICKNAME_RULE.test(nickname.trim())}
              onPress={() =>
                run('demo', async () => {
                  if (findBannedWord(nickname)) throw new Error('BANNED_WORD');
                  await auth.signInDemo(nickname);
                })
              }
            />
            <Text style={type.caption}>
              공부 기록은 이 {Platform.OS === 'web' ? '브라우저' : '기기'}에 저장돼요.
              {Platform.OS === 'web' ? ' 아이폰은 Safari 공유 버튼 → "홈 화면에 추가"로 설치해 쓰면 기록이 더 안전하게 남아요.' : ''}
            </Text>
          </Card>
        ) : (
          <>
            <Card style={{ gap: 12 }}>
              <Field label="이메일" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              <Field label="비밀번호" value={password} onChangeText={setPassword} placeholder="8자 이상" secureTextEntry autoComplete="password" />
              <CheckRow checked={agreed} onToggle={() => setAgreed(!agreed)}>
                <TermsText />
              </CheckRow>
              <Button
                title="로그인"
                loading={busy === 'email'}
                disabled={!email.trim() || password.length < 6}
                onPress={() => run('email', () => auth.signInWithEmail(email, password))}
              />
              <Button title="처음이라면 회원가입" variant="outline" onPress={() => router.push('/auth/signup')} />
            </Card>

            {showSocial ? (
              <View style={{ gap: 10 }}>
                <View style={styles.divider}>
                  <View style={styles.line} />
                  <Text style={type.caption}>또는</Text>
                  <View style={styles.line} />
                </View>
                {isKakaoLoginEnabled ? (
                  <Pressable
                    onPress={() => run('kakao', auth.signInWithKakao)}
                    disabled={!!busy}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.kakao, pressed && { opacity: 0.8 }]}>
                    <Ionicons name="chatbubble" size={18} color={colors.kakaoText} />
                    <Text style={styles.kakaoText}>{busy === 'kakao' ? '연결 중…' : '카카오로 계속하기'}</Text>
                  </Pressable>
                ) : null}
                <AppleSignInButton disabled={!!busy} onPress={() => run('apple', auth.signInWithApple)} />
              </View>
            ) : null}
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  logo: { width: 60, height: 60, borderRadius: radius.lg, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  kakao: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.kakao,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  kakaoText: { fontSize: 16, fontWeight: '700', color: colors.kakaoText },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
