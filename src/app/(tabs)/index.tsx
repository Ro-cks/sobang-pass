import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExamSummaryLine } from '@/components/exam';
import { SubjectProgress } from '@/components/study';
import { Badge, Card, IconButton, Screen, SectionHeader, Stat, TopBar, type IconName } from '@/components/ui';
import { getConcept, getSubject } from '@/content';
import { pickConceptForDate } from '@/lib/dailyQuiz';
import { dateKey, formatDday, formatKoreanDate, formatTime } from '@/lib/date';
import { useMySubjects, useSettingsStore } from '@/stores/settings';
import { dailyStreak, useStudyStore } from '@/stores/study';
import { colors, radius, type } from '@/theme';

export default function HomeScreen() {
  const { examDate, examTitle, reminder } = useSettingsStore();
  const { daily, activity, wrongIds, bookmarkIds, favoriteConceptIds, exams } = useStudyStore();
  const mySubjects = useMySubjects();

  const today = dateKey();
  const todayLog = daily[today];
  const todayConcept = todayLog ? getConcept(todayLog.conceptId) : pickConceptForDate(today, reminder.subjectIds);
  const todaySubject = getSubject(todayConcept?.subjectId);
  const streak = dailyStreak(daily);
  const act = activity[today] ?? { solved: 0, correct: 0 };
  const lastExam = exams[0];

  return (
    <Screen topInset>
      <TopBar
        subtitle="오늘도 합격에 한 걸음 🔥"
        title="소방합격노트"
        right={<IconButton icon="notifications-outline" label="퀴즈 알림 설정" onPress={() => router.push('/settings/notifications')} />}
      />

      {/* D-day */}
      <Pressable onPress={() => router.push('/settings/exam-date')} accessibilityRole="button" style={styles.dday}>
        {examDate ? (
          <>
            <Text style={styles.ddayLabel}>{examTitle}</Text>
            <Text style={styles.ddayValue}>{formatDday(examDate)}</Text>
            <Text style={styles.ddayDate}>{formatKoreanDate(examDate)}</Text>
          </>
        ) : (
          <>
            <Text style={styles.ddayLabel}>시험일을 등록해 보세요</Text>
            <Text style={[styles.ddayValue, { fontSize: 24 }]}>D-day 설정하기</Text>
            <Text style={styles.ddayDate}>소방청 채용 공고의 필기시험 일정을 확인하세요</Text>
          </>
        )}
        <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" style={styles.ddayChevron} />
      </Pressable>

      {/* 오늘의 개념 퀴즈 */}
      {todayConcept ? (
        <Card onPress={() => router.push({ pathname: '/daily-quiz', params: { conceptId: todayConcept.id, day: today } })}>
          <View style={styles.quizHead}>
            <View style={styles.quizIcon}>
              <Ionicons name="flash" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.h3}>오늘의 개념 퀴즈</Text>
              <Text style={type.caption}>
                {reminder.enabled ? `매일 ${formatTime(reminder.hour, reminder.minute)} 알림` : '알림이 꺼져 있어요'} · 연속 {streak}일
              </Text>
            </View>
            {todayLog ? (
              <Badge
                label={todayLog.correct ? '정답 ✓' : '오답'}
                color={todayLog.correct ? colors.success : colors.danger}
                bg={todayLog.correct ? colors.successSoft : colors.dangerSoft}
              />
            ) : (
              <Badge label="풀기" color={colors.primary} bg={colors.primarySoft} />
            )}
          </View>
          <Text style={styles.quizDesc} numberOfLines={3}>
            “{todayConcept.description}”
          </Text>
          <Text style={type.caption}>{todaySubject?.name} · 무엇에 대한 설명일까요?</Text>
        </Card>
      ) : null}

      {/* 오늘 학습 */}
      <Card style={styles.statsRow}>
        <Stat label="오늘 푼 문제" value={`${act.solved}`} />
        <View style={styles.vline} />
        <Stat label="오늘 정답률" value={act.solved ? `${Math.round((act.correct / act.solved) * 100)}%` : '-'} />
        <View style={styles.vline} />
        <Stat label="퀴즈 연속" value={`${streak}일`} color={colors.primary} />
      </Card>

      {/* 바로가기 */}
      <View style={styles.quickGrid}>
        <QuickAction icon="close-circle-outline" label="오답노트" count={wrongIds.length} onPress={() => router.push({ pathname: '/review', params: { tab: 'wrong' } })} />
        <QuickAction
          icon="star-outline"
          label="즐겨찾기"
          count={bookmarkIds.length + favoriteConceptIds.length}
          onPress={() => router.push({ pathname: '/review', params: { tab: 'favorites' } })}
        />
        <QuickAction icon="shuffle" label="랜덤 10문제" onPress={() => router.push({ pathname: '/practice', params: { source: 'random' } })} />
        <QuickAction icon="timer-outline" label="모의고사" onPress={() => router.push('/exam')} />
      </View>

      <SectionHeader title="내 과목" actionLabel="과목 변경" onAction={() => router.push('/settings/study-plan')} />
      {mySubjects.map((s) => (
        <Card key={s.id} onPress={() => router.push({ pathname: '/subject/[id]', params: { id: s.id } })}>
          <SubjectProgress subject={s} compact />
        </Card>
      ))}

      {lastExam ? (
        <>
          <SectionHeader title="최근 모의고사" actionLabel="기록 보기" onAction={() => router.push('/exam')} />
          <Card onPress={() => router.push({ pathname: '/exam/result/[id]', params: { id: lastExam.id } })}>
            <ExamSummaryLine exam={lastExam} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function QuickAction({ icon, label, count, onPress }: { icon: IconName; label: string; count?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.quick, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={22} color={colors.text} />
      <Text style={styles.quickLabel}>{label}</Text>
      {count !== undefined ? <Text style={styles.quickCount}>{count}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dday: { backgroundColor: colors.navy, borderRadius: radius.xl, padding: 20, gap: 4, overflow: 'hidden' },
  ddayLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: '600' },
  ddayValue: { color: colors.white, fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  ddayDate: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  ddayChevron: { position: 'absolute', right: 16, top: 20 },
  quizHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  quizIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  quizDesc: { ...type.body, marginBottom: 6 },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  vline: { width: StyleSheet.hairlineWidth, height: 32, backgroundColor: colors.border },
  quickGrid: { flexDirection: 'row', gap: 10 },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickLabel: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
  quickCount: { fontSize: 12, fontWeight: '700', color: colors.primary },
});
