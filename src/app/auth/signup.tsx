import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';

import { CheckRow, Field, TermsText } from '@/components/forms';
import { Button, Card, EmptyState, Screen } from '@/components/ui';
import { alert } from '@/lib/confirm';
import { findBannedWord, NICKNAME_RULE } from '@/lib/moderation';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { toast } from '@/stores/toast';

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupScreen() {
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [nickname, setNickname] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [over14, setOver14] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const errors = {
    email: email && !EMAIL_RULE.test(email.trim()) ? '이메일 형식을 확인해주세요' : null,
    password: password && password.length < 8 ? '8자 이상 입력해주세요' : null,
    password2: password2 && password2 !== password ? '비밀번호가 일치하지 않아요' : null,
    nickname: nickname && !NICKNAME_RULE.test(nickname.trim()) ? '한글·영문·숫자·_ 2~12자' : null,
  };
  const valid =
    EMAIL_RULE.test(email.trim()) && password.length >= 8 && password === password2 && NICKNAME_RULE.test(nickname.trim()) && agreed && over14;

  const submit = async () => {
    if (findBannedWord(nickname)) {
      alert('사용할 수 없는 닉네임이에요');
      return;
    }
    setBusy(true);
    try {
      if (!(await auth.isNicknameAvailable(nickname))) {
        alert('이미 사용 중인 닉네임이에요', '다른 닉네임을 입력해주세요.');
        return;
      }
      const { needsConfirmation } = await auth.signUpWithEmail(email, password, nickname);
      if (needsConfirmation) setSentTo(email.trim());
      // 바로 로그인된 경우: 루트 레이아웃이 과목 선택 화면으로 옮겨 줍니다.
      else toast('가입을 완료했어요! 🔥');
    } catch (e) {
      alert('가입하지 못했어요', friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Screen>
        <EmptyState
          icon="mail-unread-outline"
          title="인증 메일을 보냈어요"
          description={`${sentTo} 메일함에서 인증 링크를 누른 뒤 로그인해주세요.`}
          actionLabel="로그인 화면으로"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen>
        <Card style={{ gap: 14 }}>
          <Field label="이메일" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com" />
          <Field label="비밀번호" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry autoComplete="new-password" placeholder="8자 이상" />
          <Field label="비밀번호 확인" value={password2} onChangeText={setPassword2} error={errors.password2} secureTextEntry autoComplete="new-password" />
          <Field
            label="닉네임"
            value={nickname}
            onChangeText={setNickname}
            error={errors.nickname}
            hint="커뮤니티에 표시돼요. 나중에 바꿀 수 있어요."
            maxLength={12}
            autoCapitalize="none"
            placeholder="한글·영문·숫자 2~12자"
          />
        </Card>
        <CheckRow checked={agreed} onToggle={() => setAgreed(!agreed)}>
          <TermsText />
        </CheckRow>
        <CheckRow checked={over14} onToggle={() => setOver14(!over14)}>
          만 14세 이상입니다. (필수)
        </CheckRow>
        <Button title="가입하기" onPress={submit} disabled={!valid} loading={busy} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
