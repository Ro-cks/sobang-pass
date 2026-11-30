import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppleSignInButton } from '@/components/AppleSignInButton';
import { CheckRow, Field, TermsText } from '@/components/forms';
import { Button, Card, Notice, Screen } from '@/components/ui';
import { alert } from '@/lib/confirm';
import { findBannedWord, NICKNAME_RULE } from '@/lib/moderation';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

export default function LoginScreen() {
  const auth = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const finish = () => {
    toast('환영해요! 🔥');
    if (router.canGoBack()) router.back();
    else router.replace('/my');
  };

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

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen>
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Ionicons name="flame" size={30} color={colors.white} />
          </View>
          <Text style={type.h1}>소방합격노트 시작하기</Text>
          <Text style={[type.bodySub, { textAlign: 'center' }]}>로그인하면 커뮤니티에 글과 댓글을 남길 수 있어요.{'\n'}학습 기록은 로그인 없이도 이 기기에 저장돼요.</Text>
        </View>

        <CheckRow checked={agreed} onToggle={() => setAgreed(!agreed)}>
          <TermsText />
        </CheckRow>

        {demo ? (
          <Card style={{ gap: 12 }}>
            <Notice text="지금은 체험 모드예요. Supabase를 연결하면 카카오·Apple·이메일 로그인이 켜집니다. 체험 계정은 이 기기에만 저장돼요." />
            <Field
              label="닉네임"
              value={nickname}
              onChangeText={setNickname}
              placeholder="한글·영문·숫자 2~12자"
              maxLength={12}
              autoCapitalize="none"
            />
            <Button
              title="체험 계정으로 시작"
              loading={busy === 'demo'}
              disabled={!NICKNAME_RULE.test(nickname.trim())}
              onPress={() =>
                run('demo', async () => {
                  if (findBannedWord(nickname)) throw new Error('BANNED_WORD');
                  await auth.signInDemo(nickname);
                })
              }
            />
          </Card>
        ) : null}

        <View style={{ gap: 10, opacity: demo ? 0.45 : 1 }} pointerEvents={demo ? 'none' : 'auto'}>
          <Pressable
            onPress={() => run('kakao', auth.signInWithKakao)}
            disabled={!!busy}
            accessibilityRole="button"
            style={({ pressed }) => [styles.kakao, pressed && { opacity: 0.8 }]}>
            <Ionicons name="chatbubble" size={18} color={colors.kakaoText} />
            <Text style={styles.kakaoText}>{busy === 'kakao' ? '연결 중…' : '카카오로 계속하기'}</Text>
          </Pressable>
          <AppleSignInButton disabled={!!busy} onPress={() => run('apple', auth.signInWithApple)} />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={type.caption}>또는 이메일로 로그인</Text>
            <View style={styles.line} />
          </View>

          <Field label="이메일" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <Field label="비밀번호" value={password} onChangeText={setPassword} placeholder="8자 이상" secureTextEntry autoComplete="password" />
          <Button
            title="이메일로 로그인"
            variant="outline"
            loading={busy === 'email'}
            disabled={!email.trim() || password.length < 6}
            onPress={() => run('email', () => auth.signInWithEmail(email, password))}
          />
          <Button title="이메일로 회원가입" variant="ghost" onPress={() => router.push('/auth/signup')} />
        </View>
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
