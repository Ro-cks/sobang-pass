import { router } from 'expo-router';
import { useState } from 'react';

import { Field } from '@/components/forms';
import { Button, Card, EmptyState, Screen } from '@/components/ui';
import { alert } from '@/lib/confirm';
import { findBannedWord, NICKNAME_RULE } from '@/lib/moderation';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { toast } from '@/stores/toast';

export default function ProfileScreen() {
  const auth = useAuth();
  const [nickname, setNickname] = useState(auth.user?.nickname ?? '');
  const [busy, setBusy] = useState(false);

  if (!auth.user) return <EmptyState title="로그인이 필요해요" />;

  const trimmed = nickname.trim();
  const invalid = trimmed.length > 0 && !NICKNAME_RULE.test(trimmed);

  const save = async () => {
    if (findBannedWord(trimmed)) {
      alert('사용할 수 없는 닉네임이에요');
      return;
    }
    setBusy(true);
    try {
      if (!(await auth.isNicknameAvailable(trimmed))) {
        alert('이미 사용 중인 닉네임이에요');
        return;
      }
      await auth.updateNickname(trimmed);
      toast('닉네임을 바꿨어요');
      router.back();
    } catch (e) {
      alert('바꾸지 못했어요', friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card>
        <Field
          label="닉네임"
          value={nickname}
          onChangeText={setNickname}
          maxLength={12}
          autoCapitalize="none"
          error={invalid ? '한글·영문·숫자·_ 2~12자' : null}
          hint="익명으로 쓴 글에는 닉네임이 표시되지 않아요."
        />
      </Card>
      <Button title="저장" onPress={save} loading={busy} disabled={invalid || !trimmed || trimmed === auth.user.nickname} />
    </Screen>
  );
}
