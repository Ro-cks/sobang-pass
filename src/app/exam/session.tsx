import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChoiceList, QuestionHeader } from '@/components/study';
import { Button, EmptyState, Screen } from '@/components/ui';
import { getSubject } from '@/content';
import { confirm } from '@/lib/confirm';
import { formatDuration } from '@/lib/date';
import { submitExam, useExamSession } from '@/stores/examSession';
import { colors, radius, type } from '@/theme';

export default function ExamSessionScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { active, questions, answers, startedAt, limitSec, choose, clear } = useExamSession();
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);

  // 1초마다 타이머 갱신, 시간이 다 되면 자동 제출
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      const s = useExamSession.getState();
      if (s.active && s.limitSec > 0 && Date.now() - s.startedAt >= s.limitSec * 1000) {
        const id = submitExam();
        if (id) setResultId(id);
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const remaining = Math.max(0, limitSec - Math.floor((now - startedAt) / 1000));

  // 시험 도중 뒤로가기를 막고 확인을 받습니다.
  usePreventRemove(active && !resultId, ({ data }) => {
    confirm('모의고사를 그만둘까요?', '지금 나가면 응시 기록이 저장되지 않아요.', { okText: '나가기', destructive: true }).then((ok) => {
      if (!ok) return;
      clear();
      navigation.dispatch(data.action);
    });
  });

  // 제출 후 결과 화면으로 이동 (뒤로가기 방지가 풀린 다음에 실행되도록 effect에서 처리)
  useEffect(() => {
    if (resultId) router.replace({ pathname: '/exam/result/[id]', params: { id: resultId } });
  }, [resultId]);

  if (resultId) return null;
  if (!active || !questions.length) {
    return (
      <Screen>
        <EmptyState icon="timer-outline" title="진행 중인 모의고사가 없어요" actionLabel="모의고사 홈으로" onAction={() => router.replace('/exam')} />
      </Screen>
    );
  }

  const q = questions[index];
  const answeredCount = answers.filter((a) => a !== null).length;
  const isLast = index === questions.length - 1;

  const submit = async () => {
    const left = questions.length - answeredCount;
    const ok = await confirm(
      left ? `안 푼 문제가 ${left}개 있어요` : '답안을 제출할까요?',
      left ? '그래도 제출할까요? 안 푼 문제는 오답으로 처리돼요.' : '제출하면 답을 바꿀 수 없어요.',
      { okText: '제출' },
    );
    if (!ok) return;
    const id = submitExam();
    if (id) setResultId(id);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen
        options={{
          title: `${index + 1} / ${questions.length}`,
          headerRight: () => (
            <View style={[styles.timer, remaining < 60 && { backgroundColor: colors.dangerSoft }]}>
              <Ionicons name="time-outline" size={16} color={remaining < 60 ? colors.danger : colors.text} />
              <Text style={[styles.timerText, remaining < 60 && { color: colors.danger }]}>{formatDuration(remaining)}</Text>
            </View>
          ),
        }}
      />
      <Screen>
        <QuestionHeader question={q} subject={getSubject(q.subjectId)} index={index} />
        <ChoiceList choices={q.choices} selected={answers[index]} onSelect={(c) => choose(index, c)} />
      </Screen>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable onPress={() => setSheetOpen(true)} style={styles.sheetBtn} accessibilityRole="button" accessibilityLabel="답안지 보기">
          <Ionicons name="grid-outline" size={18} color={colors.text} />
          <Text style={styles.sheetBtnText}>
            {answeredCount}/{questions.length}
          </Text>
        </Pressable>
        <Button title="이전" size="md" variant="outline" disabled={index === 0} onPress={() => setIndex(index - 1)} style={{ flex: 1 }} />
        {isLast ? (
          <Button title="제출하기" size="md" onPress={submit} style={{ flex: 1 }} />
        ) : (
          <Button title="다음" size="md" onPress={() => setIndex(index + 1)} style={{ flex: 1 }} />
        )}
      </View>

      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={() => setSheetOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={type.h2}>답안지</Text>
            <Text style={type.caption}>번호를 누르면 해당 문제로 이동해요</Text>
            <View style={styles.grid}>
              {questions.map((item, i) => {
                const answered = answers[i] !== null;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setIndex(i);
                      setSheetOpen(false);
                    }}
                    style={[styles.cell, answered && styles.cellAnswered, i === index && styles.cellCurrent]}>
                    <Text style={[styles.cellText, answered && { color: colors.white }]}>{i + 1}</Text>
                    {answered ? <Text style={styles.cellAnswer}>{(answers[i] ?? 0) + 1}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
            <Button title="제출하기" onPress={() => { setSheetOpen(false); submit(); }} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerText: { fontSize: 15, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  bottomBar: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  sheetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetBtnText: { fontSize: 14, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 20, gap: 12, width: '100%', maxWidth: 480, alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  cell: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  cellAnswered: { backgroundColor: colors.navy, borderColor: colors.navy },
  cellCurrent: { borderColor: colors.primary, borderWidth: 2.5 },
  cellText: { fontSize: 14, fontWeight: '800', color: colors.text },
  cellAnswer: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.75)' },
});
