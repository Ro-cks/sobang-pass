import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Button, Chip, EmptyState, Notice, Screen } from '@/components/ui';
import { alert } from '@/lib/confirm';
import { findBannedWord } from '@/lib/moderation';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { BOARD_MAP, BOARDS, useCommunity, type BoardId } from '@/services/community';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

export default function WriteScreen() {
  const params = useLocalSearchParams<{ board?: BoardId }>();
  const { user } = useAuth();
  const community = useCommunity();
  const [board, setBoard] = useState<BoardId>(params.board && BOARD_MAP[params.board] ? params.board : 'free');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [anonChoice, setAnonChoice] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <Screen>
        <EmptyState icon="lock-closed-outline" title="로그인이 필요해요" actionLabel="로그인하기" onAction={() => router.replace('/auth/login')} />
      </Screen>
    );
  }

  const current = BOARD_MAP[board];
  const anonymous = anonChoice ?? current.anonymousByDefault;
  const canSubmit = title.trim().length >= 2 && body.trim().length >= 1;

  const submit = async () => {
    if (findBannedWord(`${title} ${body}`)) {
      alert('사용할 수 없는 단어가 있어요', '서로 존중하는 표현으로 바꿔주세요.');
      return;
    }
    setSaving(true);
    try {
      const id = await community.createPost({ board, title: title.trim(), body: body.trim(), isAnonymous: anonymous });
      toast('글을 올렸어요');
      router.replace({ pathname: '/community/post/[id]', params: { id } });
    } catch (e) {
      alert('글을 올리지 못했어요', friendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen>
        <View style={{ gap: 8 }}>
          <Text style={type.h3}>게시판</Text>
          <View style={styles.chips}>
            {BOARDS.map((b) => (
              <Chip key={b.id} label={b.name} selected={board === b.id} onPress={() => setBoard(b.id)} />
            ))}
          </View>
          <Text style={type.caption}>{current.writeHint}</Text>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="제목 (2자 이상)"
          placeholderTextColor={colors.textMuted}
          maxLength={100}
          style={[styles.input, styles.title]}
        />
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="내용을 입력하세요"
          placeholderTextColor={colors.textMuted}
          maxLength={5000}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.body]}
        />
        <Text style={[type.caption, { textAlign: 'right' }]}>{body.length}/5000</Text>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={type.h3}>익명으로 올리기</Text>
            <Text style={type.caption}>닉네임 대신 ‘익명’으로 표시돼요</Text>
          </View>
          <Switch value={anonymous} onValueChange={setAnonChoice} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.white} />
        </View>

        <Notice
          tone="warning"
          icon="shield-checkmark-outline"
          text="욕설·비방, 광고, 음란물, 개인정보 노출, 시험 문제 무단 유출 글은 신고 시 숨겨지고 이용이 제한될 수 있어요."
        />

        <Button title="등록하기" onPress={submit} disabled={!canSubmit} loading={saving} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  title: { fontWeight: '700' },
  body: { minHeight: 220, lineHeight: 23 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
