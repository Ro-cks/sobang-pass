import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { studyPlanSummary } from '@/components/studyPlan';
import { Badge, Button, Card, ListRow, ProgressBar, Screen, SectionHeader, Stat, TopBar } from '@/components/ui';
import { CONCEPTS } from '@/content';
import { CONTACT_EMAIL } from '@/content/legal';
import { alert, confirm } from '@/lib/confirm';
import { formatDday, formatTime } from '@/lib/date';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { useMySubjects, useSettingsStore } from '@/stores/settings';
import { dailyStreak, subjectStats, useStudyStore } from '@/stores/study';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

const PROVIDER_LABEL: Record<string, string> = { kakao: '카카오', apple: 'Apple', email: '이메일', demo: '체험 계정' };

export default function MyScreen() {
  const auth = useAuth();
  const { user } = auth;
  const { attempts, daily, memorizedConceptIds, exams, resetAll } = useStudyStore();
  const { examDate, reminder, studyPlan } = useSettingsStore();
  const mySubjects = useMySubjects();
  const overall = subjectStats(attempts);

  const signOut = async () => {
    if (!(await confirm('로그아웃할까요?'))) return;
    await auth.signOut();
    toast('로그아웃했어요');
  };

  const deleteAccount = async () => {
    const ok = await confirm(
      '정말 탈퇴할까요?',
      '계정과 작성한 글·댓글이 모두 삭제되고 되돌릴 수 없어요. (이 기기의 학습 기록은 남아 있어요)',
      { okText: '탈퇴', destructive: true },
    );
    if (!ok) return;
    try {
      await auth.deleteAccount();
      toast('탈퇴가 완료됐어요. 그동안 고마웠어요.');
    } catch (e) {
      alert('탈퇴하지 못했어요', friendlyError(e));
    }
  };

  const resetStudy = async () => {
    const ok = await confirm('학습 기록을 초기화할까요?', '풀이 기록, 틀린 횟수, 오답노트, 즐겨찾기, 모의고사 기록이 모두 지워져요.', {
      okText: '초기화',
      destructive: true,
    });
    if (!ok) return;
    resetAll();
    toast('학습 기록을 초기화했어요');
  };

  return (
    <Screen topInset>
      <TopBar title="MY" />

      {/* 프로필 */}
      <Card style={styles.profile}>
        {user ? (
          <>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.nickname.slice(0, 1)}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={type.h2}>{user.nickname}</Text>
              <Badge label={`${PROVIDER_LABEL[user.provider] ?? user.provider} 로그인`} />
            </View>
            <Button title="닉네임 변경" size="md" variant="outline" onPress={() => router.push('/settings/profile')} />
          </>
        ) : (
          <>
            <View style={[styles.avatar, { backgroundColor: colors.divider }]}>
              <Ionicons name="person" size={24} color={colors.textMuted} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.h3}>로그인하고 함께 공부해요</Text>
              <Text style={type.caption}>커뮤니티 글쓰기·댓글에 필요해요</Text>
            </View>
            <Button title="로그인" size="md" onPress={() => router.push('/auth/login')} />
          </>
        )}
      </Card>

      {/* 학습 통계 */}
      <SectionHeader title="학습 통계" />
      <Card style={{ gap: 18 }}>
        <View style={styles.statsRow}>
          <Stat label="푼 문제" value={`${overall.solved}`} />
          <Stat label="정답률" value={overall.solved ? `${Math.round(overall.accuracy * 100)}%` : '-'} />
          <Stat label="외운 개념" value={`${memorizedConceptIds.length}/${CONCEPTS.length}`} />
          <Stat label="모의고사" value={`${exams.length}회`} />
        </View>
        {mySubjects.map((s) => {
          const st = subjectStats(attempts, s.id);
          return (
            <View key={s.id} style={{ gap: 6 }}>
              <View style={styles.subjectLine}>
                <Text style={[type.bodySub, { flex: 1, color: colors.text, fontWeight: '600' }]}>{s.name}</Text>
                <Text style={type.caption}>
                  {st.solved}문항 · {st.solved ? `${Math.round(st.accuracy * 100)}%` : '-'}
                </Text>
              </View>
              <ProgressBar value={st.accuracy} color={s.color} />
            </View>
          );
        })}
        <Text style={type.caption}>오늘의 퀴즈 연속 {dailyStreak(daily)}일 · 정답률은 문항별 마지막 풀이 기준이에요</Text>
      </Card>

      {/* 설정 */}
      <SectionHeader title="설정" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow
          icon="options-outline"
          title="지원 분야 · 공부 과목"
          subtitle={studyPlanSummary(studyPlan)}
          onPress={() => router.push('/settings/study-plan')}
        />
        <ListRow icon="calendar-outline" title="시험일 (D-day)" subtitle={examDate ? formatDday(examDate) : '설정 안 함'} onPress={() => router.push('/settings/exam-date')} />
        <ListRow
          icon="notifications-outline"
          title="오늘의 개념 퀴즈 알림"
          subtitle={reminder.enabled ? `매일 ${formatTime(reminder.hour, reminder.minute)}` : '꺼짐'}
          onPress={() => router.push('/settings/notifications')}
        />
        <ListRow icon="ban-outline" title="차단한 사용자" onPress={() => router.push('/settings/blocked')} />
        <ListRow icon="refresh-outline" title="학습 기록 초기화" last onPress={resetStudy} />
      </Card>

      {/* 정보 */}
      <SectionHeader title="정보" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow icon="document-text-outline" title="이용약관 · 커뮤니티 운영정책" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} />
        <ListRow icon="lock-closed-outline" title="개인정보처리방침" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} />
        <ListRow
          icon="mail-outline"
          title="문의 · 문제 오류 제보"
          subtitle={CONTACT_EMAIL}
          onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('[소방합격노트] 문의')}`).catch(() => undefined)}
        />
        <ListRow icon="information-circle-outline" title="앱 버전" right={<Text style={type.caption}>{Constants.expoConfig?.version ?? '1.0.0'}</Text>} last />
      </Card>

      {user ? (
        <Card style={{ paddingVertical: 0 }}>
          <ListRow icon="log-out-outline" title="로그아웃" onPress={signOut} />
          <ListRow icon="person-remove-outline" title="회원 탈퇴" danger last onPress={deleteAccount} />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  statsRow: { flexDirection: 'row' },
  subjectLine: { flexDirection: 'row', alignItems: 'center' },
});
