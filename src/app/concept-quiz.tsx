import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ChoiceList, ConceptSummary } from '@/components/study';
import { Badge, Button, Card, EmptyState, IconButton, ProgressBar, Screen } from '@/components/ui';
import { CONCEPTS, getConcept, getConcepts, getSubject, isSubjectId, type Concept } from '@/content';
import { buildConceptChoices } from '@/lib/dailyQuiz';
import { makeId, shuffle } from '@/lib/random';
import { getMySubjectIds } from '@/stores/settings';
import { useStudyStore } from '@/stores/study';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

type Source = 'mine' | 'subject' | 'wrong' | 'favorite';
type Params = { source?: Source; subjectId?: string };

const TITLE: Record<Source, string> = {
  mine: '개념 퀴즈',
  subject: '개념 퀴즈',
  wrong: '틀린 개념 다시 풀기',
  favorite: '즐겨찾기 개념 퀴즈',
};

/** 퀴즈로 낼 개념 목록. 틀린 개념은 많이 틀린 순서, 나머지는 섞어서 10개까지. */
function buildConcepts(p: Params): Concept[] {
  const { conceptAttempts, favoriteConceptIds } = useStudyStore.getState();
  switch (p.source) {
    case 'wrong':
      return Object.entries(conceptAttempts)
        .filter(([, a]) => a.wrong > 0)
        .sort(([, a], [, b]) => b.wrong - a.wrong || b.at - a.at)
        .map(([id]) => getConcept(id))
        .filter((c): c is Concept => !!c);
    case 'favorite':
      return favoriteConceptIds.map(getConcept).filter((c): c is Concept => !!c);
    case 'subject':
      return shuffle(isSubjectId(p.subjectId) ? getConcepts(p.subjectId) : CONCEPTS).slice(0, 10);
    default: {
      const mine = getMySubjectIds();
      return shuffle(CONCEPTS.filter((c) => mine.includes(c.subjectId))).slice(0, 10);
    }
  }
}

function buildItems(p: Params) {
  const seed = makeId();
  return buildConcepts(p).map((concept) => ({ concept, ...buildConceptChoices(concept, `${seed}-${concept.id}`) }));
}

/** 개념 설명을 보고 무엇인지 맞히는 퀴즈. 풀 때마다 개념별 맞힌·틀린 횟수가 쌓입니다. */
export default function ConceptQuizScreen() {
  const params = useLocalSearchParams<Params>();
  const source: Source = params.source ?? 'mine';
  const [items, setItems] = useState(() => buildItems(params));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const { recordConceptAnswer, conceptAttempts, favoriteConceptIds, toggleFavoriteConcept } = useStudyStore();

  const subjectName = source === 'subject' ? getSubject(params.subjectId)?.name : undefined;
  const title = subjectName ? `${subjectName} 개념 퀴즈` : TITLE[source];

  if (!items.length) {
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <EmptyState
          icon={source === 'wrong' ? 'happy-outline' : 'albums-outline'}
          title={source === 'wrong' ? '틀린 개념이 없어요' : source === 'favorite' ? '즐겨찾기한 개념이 없어요' : '아직 개념카드가 없어요'}
          description={
            source === 'wrong'
              ? '개념 퀴즈에서 틀리면 여기에 모여요.'
              : source === 'favorite'
                ? '개념 화면의 별을 눌러 저장하세요.'
                : '개념카드가 있는 과목(소방학개론 등)을 공부 과목에 넣어 보세요.'
          }
          actionLabel="돌아가기"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const restart = () => {
    setItems(buildItems(params));
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '퀴즈 결과' }} />
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
          <Text style={type.bodySub}>{title}</Text>
          <Text style={styles.bigScore}>
            {score}
            <Text style={styles.bigScoreTotal}> / {items.length}</Text>
          </Text>
        </Card>
        <View style={{ gap: 10 }}>
          <Button title="다시 풀기" icon="refresh" onPress={restart} />
          <Button title="틀린 개념 모아 보기" variant="outline" icon="close-circle-outline" onPress={() => router.replace({ pathname: '/review', params: { tab: 'concepts' } })} />
          <Button title="끝내기" variant="ghost" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const { concept, choices, answerIndex } = items[index];
  const subject = getSubject(concept.subjectId);
  const revealed = selected !== null;
  const correct = selected === answerIndex;
  const wrongCount = conceptAttempts[concept.id]?.wrong ?? 0;
  const favorite = favoriteConceptIds.includes(concept.id);

  const choose = (i: number) => {
    if (revealed) return;
    setSelected(i);
    recordConceptAnswer(concept.id, i === answerIndex);
    if (i === answerIndex) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= items.length) setFinished(true);
    else {
      setIndex(index + 1);
      setSelected(null);
    }
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title,
          headerRight: () => (
            <IconButton
              icon={favorite ? 'star' : 'star-outline'}
              color={favorite ? colors.warning : colors.text}
              label={favorite ? '즐겨찾기 해제' : '즐겨찾기'}
              onPress={() => {
                toggleFavoriteConcept(concept.id);
                toast(favorite ? '즐겨찾기를 해제했어요' : '즐겨찾기에 저장했어요');
              }}
            />
          ),
        }}
      />
      <View style={{ gap: 6 }}>
        <View style={styles.row}>
          {wrongCount ? <Badge label={`지금까지 ${wrongCount}번 틀림`} color={colors.danger} bg={colors.dangerSoft} /> : <View />}
          <Text style={type.caption}>
            {index + 1} / {items.length}
          </Text>
        </View>
        <ProgressBar value={(index + (revealed ? 1 : 0)) / items.length} color={subject?.color ?? colors.primary} />
      </View>

      <Card style={{ gap: 12, padding: 20 }}>
        {subject ? <Badge label={subject.name} color={subject.color} bg={subject.softColor} /> : null}
        <Text style={type.bodySub}>다음 설명은 무엇에 대한 내용일까요?</Text>
        <Text style={styles.quote}>“{concept.description}”</Text>
      </Card>

      <ChoiceList choices={choices} selected={selected} answer={answerIndex} revealed={revealed} onSelect={choose} />

      {revealed ? (
        <>
          <View style={[styles.result, { backgroundColor: correct ? colors.successSoft : colors.dangerSoft }]}>
            <Ionicons name={correct ? 'checkmark-circle' : 'close-circle'} size={22} color={correct ? colors.success : colors.danger} />
            <Text style={[type.h3, { color: correct ? colors.success : colors.danger, flex: 1 }]}>
              {correct ? '정답이에요!' : `아쉬워요. 정답은 '${concept.term}'`}
            </Text>
          </View>
          <Card style={{ padding: 20 }}>
            <ConceptSummary concept={concept} subject={subject} />
          </Card>
          <Button title={index + 1 >= items.length ? '결과 보기' : '다음 문제'} icon="arrow-forward" onPress={next} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quote: { fontSize: 18, lineHeight: 29, fontWeight: '600', color: colors.text },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: radius.lg },
  bigScore: { fontSize: 48, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  bigScoreTotal: { fontSize: 24, color: colors.textMuted, fontWeight: '700' },
});
