import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ChoiceList, ConceptSummary } from '@/components/study';
import { Badge, Button, Card, EmptyState, Notice, Screen } from '@/components/ui';
import { getConcept, getSubject } from '@/content';
import { buildConceptChoices, pickConceptForDate } from '@/lib/dailyQuiz';
import { dateKey } from '@/lib/date';
import { useSettingsStore } from '@/stores/settings';
import { dailyStreak, useStudyStore } from '@/stores/study';
import { colors, radius, type } from '@/theme';

export default function DailyQuizScreen() {
  const params = useLocalSearchParams<{ conceptId?: string; day?: string }>();
  const subjectIds = useSettingsStore((s) => s.reminder.subjectIds);
  const day = params.day || dateKey();
  const concept = (params.conceptId && getConcept(params.conceptId)) || pickConceptForDate(day, subjectIds);
  const { daily, recordDaily, recordConceptAnswer } = useStudyStore();
  const [{ choices, answerIndex }] = useState(() => buildConceptChoices(concept, `${day}-${concept.id}`));
  const [selected, setSelected] = useState<number | null>(null);

  if (!concept) return <EmptyState title="퀴즈를 불러오지 못했어요" />;

  const subject = getSubject(concept.subjectId);
  const previous = daily[day];
  const revealed = selected !== null;
  const correct = selected === answerIndex;
  const isToday = day === dateKey();

  const choose = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    // 개념별 틀린 횟수는 다시 풀 때마다 쌓입니다. (오늘의 퀴즈 연속 기록은 첫 풀이만)
    recordConceptAnswer(concept.id, i === answerIndex);
    // 오늘 날짜의 첫 풀이만 기록 (알림을 늦게 눌러도 그날 기록으로 남음)
    if (!previous && day <= dateKey()) recordDaily(day, { conceptId: concept.id, correct: i === answerIndex });
  };

  return (
    <Screen>
      <View style={styles.head}>
        <Badge label={isToday ? '오늘의 퀴즈' : `${day} 퀴즈`} color={colors.primary} bg={colors.primarySoft} />
        {subject ? <Badge label={subject.name} color={subject.color} bg={subject.softColor} /> : null}
      </View>

      <Card style={{ gap: 12, padding: 20 }}>
        <Text style={type.bodySub}>다음 설명은 무엇에 대한 내용일까요?</Text>
        <Text style={styles.quote}>“{concept.description}”</Text>
      </Card>

      {previous && !revealed ? (
        <Notice text={`이미 이 날의 퀴즈를 풀었어요 (${previous.correct ? '정답' : '오답'}). 다시 풀어도 기록은 바뀌지 않아요.`} />
      ) : null}

      <ChoiceList choices={choices} selected={selected} answer={answerIndex} revealed={revealed} onSelect={choose} />

      {revealed ? (
        <>
          <View style={[styles.result, { backgroundColor: correct ? colors.successSoft : colors.dangerSoft }]}>
            <Ionicons name={correct ? 'checkmark-circle' : 'close-circle'} size={22} color={correct ? colors.success : colors.danger} />
            <Text style={[type.h3, { color: correct ? colors.success : colors.danger, flex: 1 }]}>
              {correct ? '정답이에요!' : `아쉬워요. 정답은 '${concept.term}'`}
            </Text>
            <Text style={type.caption}>연속 {dailyStreak(daily)}일</Text>
          </View>
          <Card style={{ padding: 20 }}>
            <ConceptSummary concept={concept} subject={subject} />
          </Card>
          <View style={{ gap: 10 }}>
            <Button
              title="개념 퀴즈 더 풀기"
              icon="help-circle-outline"
              onPress={() => router.replace({ pathname: '/concept-quiz', params: { source: 'mine' } })}
            />
            <Button
              title={`${subject?.name ?? ''} 개념카드 보기`}
              variant="outline"
              icon="albums-outline"
              onPress={() => router.replace({ pathname: '/concepts/[subjectId]', params: { subjectId: concept.subjectId } })}
            />
            <Button title="홈으로" variant="outline" onPress={() => router.replace('/')} />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 6 },
  quote: { fontSize: 18, lineHeight: 29, fontWeight: '600', color: colors.text },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: radius.lg },
});
