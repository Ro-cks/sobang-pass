import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, Chip, CHOICE_MARKS, EmptyState, ProgressBar, Screen, SectionHeader } from '@/components/ui';
import { getQuestion, getSubject } from '@/content';
import { formatDuration } from '@/lib/date';
import { scoreOf } from '@/lib/examScore';
import { EXAM_RULES } from '@/stores/examSession';
import { useStudyStore } from '@/stores/study';
import { colors, radius, type } from '@/theme';

export default function ExamResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exam = useStudyStore((s) => s.exams.find((e) => e.id === id));
  const [filter, setFilter] = useState<'all' | 'wrong'>('wrong');
  const [open, setOpen] = useState<string | null>(null);

  if (!exam) {
    return (
      <Screen>
        <EmptyState title="결과를 찾을 수 없어요" actionLabel="모의고사 홈으로" onAction={() => router.replace('/exam')} />
      </Screen>
    );
  }

  const result = scoreOf(exam);
  const rows = exam.items
    .map((item, i) => ({ ...item, no: i + 1, q: getQuestion(item.questionId) }))
    .filter((r) => r.q)
    .map((r) => ({ ...r, correct: r.chosen === r.q!.answer - 1 }));
  const wrongIds = rows.filter((r) => !r.correct).map((r) => r.questionId);
  const visible = filter === 'wrong' ? rows.filter((r) => !r.correct) : rows;

  return (
    <Screen>
      <Card style={styles.hero}>
        <Text style={type.bodySub}>{new Date(exam.createdAt).toLocaleString('ko-KR')}</Text>
        <Text style={styles.score}>
          {result.average}
          <Text style={styles.scoreUnit}>점</Text>
        </Text>
        <Badge
          label={result.passed ? '합격권 (참고)' : result.subjects.some((s) => s.failed) ? '과락 과목 있음' : '조금만 더!'}
          color={result.passed ? colors.success : colors.danger}
          bg={result.passed ? colors.successSoft : colors.dangerSoft}
        />
        <Text style={[type.caption, { marginTop: 6 }]}>
          {result.correct}/{result.total}문항 맞힘 · 소요 {formatDuration(exam.usedSec)} / 제한 {formatDuration(exam.limitSec)}
        </Text>
      </Card>

      <Card style={{ gap: 16 }}>
        {result.subjects.map((s) => {
          const subject = getSubject(s.subjectId);
          return (
            <View key={s.subjectId} style={{ gap: 8 }}>
              <View style={styles.subjectRow}>
                <Text style={[type.h3, { flex: 1 }]}>{subject?.name}</Text>
                {s.failed ? <Badge label="과락" color={colors.danger} bg={colors.dangerSoft} /> : null}
                <Text style={styles.subjectScore}>{s.score}점</Text>
              </View>
              <ProgressBar value={s.score / 100} color={s.failed ? colors.danger : (subject?.color ?? colors.primary)} height={8} />
              <Text style={type.caption}>
                {s.correct}/{s.total}문항
              </Text>
            </View>
          );
        })}
        <Text style={type.caption}>
          ※ 과목별 {EXAM_RULES.failLine}점 미만은 과락, 평균 {EXAM_RULES.passAverage}점 이상을 참고 기준으로 표시해요. 실제 합격선은 시험마다 달라요.
        </Text>
      </Card>

      <View style={{ gap: 10 }}>
        {wrongIds.length ? (
          <Button
            title={`틀린 문제 ${wrongIds.length}개 다시 풀기`}
            icon="refresh"
            onPress={() => router.push({ pathname: '/practice', params: { source: 'ids', ids: wrongIds.join(',') } })}
          />
        ) : null}
        <Button title="모의고사 홈으로" variant="outline" onPress={() => router.replace('/exam')} />
      </View>

      <SectionHeader title="문항별 확인" />
      <View style={styles.chips}>
        <Chip label={`틀린 문제 ${wrongIds.length}`} selected={filter === 'wrong'} onPress={() => setFilter('wrong')} color={colors.navy} />
        <Chip label={`전체 ${rows.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} color={colors.navy} />
      </View>
      {visible.length === 0 ? <EmptyState icon="trophy-outline" title="모두 맞혔어요!" /> : null}
      {visible.map((r) => {
        const q = r.q!;
        const expanded = open === r.questionId;
        return (
          <Card key={r.questionId} style={{ gap: 10 }}>
            <Pressable onPress={() => setOpen(expanded ? null : r.questionId)} style={styles.rowHead} accessibilityRole="button">
              <Ionicons name={r.correct ? 'checkmark-circle' : 'close-circle'} size={22} color={r.correct ? colors.success : colors.danger} />
              <Text style={[type.body, { flex: 1 }]} numberOfLines={expanded ? undefined : 2}>
                {r.no}. {q.stem}
              </Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
            </Pressable>
            <Text style={type.caption}>
              내 답 {r.chosen === null ? '미응답' : CHOICE_MARKS[r.chosen]} · 정답 {CHOICE_MARKS[q.answer - 1]}
            </Text>
            {expanded ? (
              <View style={styles.explain}>
                {q.choices.map((c, i) => (
                  <Text key={i} style={[type.bodySub, i === q.answer - 1 && { color: colors.success, fontWeight: '700' }]}>
                    {CHOICE_MARKS[i]} {c}
                  </Text>
                ))}
                <View style={styles.divider} />
                <Text style={type.body}>{q.explanation}</Text>
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 4, paddingVertical: 28 },
  score: { fontSize: 56, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'], letterSpacing: -1 },
  scoreUnit: { fontSize: 24, color: colors.textMuted },
  subjectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subjectScore: { fontSize: 18, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', gap: 8 },
  rowHead: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  explain: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 12, gap: 6 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 4 },
});
