import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ChoiceList, QuestionHeader } from '@/components/study';
import { Badge, Button, Card, EmptyState, IconButton, ProgressBar, Screen } from '@/components/ui';
import { getQuestion, getQuestions, getSubject, isSubjectId, QUESTIONS, type Question } from '@/content';
import { shuffle } from '@/lib/random';
import { getMySubjectIds } from '@/stores/settings';
import { useStudyStore } from '@/stores/study';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

type Source = 'past' | 'variant' | 'all' | 'wrong' | 'bookmark' | 'random' | 'ids';

type Params = { subjectId?: string; source?: Source; chapter?: string; year?: string; ids?: string };

const SOURCE_LABEL: Record<Source, string> = {
  past: '기출문제',
  variant: '변형문제',
  all: '단원 학습',
  wrong: '오답노트',
  bookmark: '즐겨찾기',
  random: '랜덤 10문제',
  ids: '다시 풀기',
};

function buildList(p: Params): Question[] {
  const subjectId = isSubjectId(p.subjectId) ? p.subjectId : undefined;
  const { wrongIds, bookmarkIds } = useStudyStore.getState();
  const fromIds = (ids: string[]) =>
    ids.map(getQuestion).filter((q): q is Question => !!q && (!subjectId || q.subjectId === subjectId));

  switch (p.source) {
    case 'wrong':
      return fromIds(wrongIds);
    case 'bookmark':
      return fromIds(bookmarkIds);
    case 'ids':
      return fromIds((p.ids ?? '').split(',').filter(Boolean));
    case 'random': {
      const mine = getMySubjectIds();
      return shuffle(subjectId ? getQuestions({ subjectId }) : QUESTIONS.filter((q) => mine.includes(q.subjectId))).slice(0, 10);
    }
    case 'variant':
      return getQuestions({ subjectId, type: 'variant', chapter: p.chapter });
    case 'all':
      return getQuestions({ subjectId, chapter: p.chapter });
    case 'past':
    default:
      return getQuestions({ subjectId, type: 'past', chapter: p.chapter, year: p.year ? Number(p.year) : undefined }).sort(
        (a, b) => (b.year ?? 0) - (a.year ?? 0),
      );
  }
}

export default function PracticeScreen() {
  const params = useLocalSearchParams<Params>();
  const source: Source = params.source ?? 'past';
  const subject = getSubject(params.subjectId);
  const [questions, setQuestions] = useState(() => buildList(params));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  const { recordAnswer, removeWrong, toggleBookmark, bookmarkIds, attempts } = useStudyStore();

  const title = [subject?.shortName ?? (source === 'random' ? '내 과목' : null), params.year ? `${params.year}년` : null, params.chapter ?? SOURCE_LABEL[source]]
    .filter(Boolean)
    .join(' · ');

  if (!questions.length) {
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <EmptyState
          icon={source === 'wrong' ? 'happy-outline' : 'file-tray-outline'}
          title={source === 'wrong' ? '오답노트가 비어 있어요' : source === 'bookmark' ? '즐겨찾기한 문제가 없어요' : '문제가 없어요'}
          description={
            source === 'wrong'
              ? '문제를 풀다 틀리면 여기에 모여요.'
              : source === 'bookmark'
                ? '문제 화면 오른쪽 위 별을 눌러 저장하세요.'
                : '아직 등록된 문항이 없어요.'
          }
          actionLabel="돌아가기"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (finished) {
    const wrongList = questions.filter((q) => results[q.id] === false);
    const correctCount = questions.length - wrongList.length;
    return (
      <Screen>
        <Stack.Screen options={{ title: '풀이 결과' }} />
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
          <Text style={type.bodySub}>{title}</Text>
          <Text style={styles.bigScore}>
            {correctCount}
            <Text style={styles.bigScoreTotal}> / {questions.length}</Text>
          </Text>
          <Text style={type.bodySub}>정답률 {Math.round((correctCount / questions.length) * 100)}%</Text>
        </Card>
        {wrongList.length ? (
          <Card style={{ gap: 10 }}>
            <Text style={type.h3}>틀린 문제 {wrongList.length}개</Text>
            {wrongList.map((q) => (
              <Text key={q.id} style={type.bodySub} numberOfLines={2}>
                • {q.stem.split('\n')[0]}
              </Text>
            ))}
          </Card>
        ) : null}
        <View style={{ gap: 10 }}>
          {wrongList.length ? (
            <Button
              title="틀린 문제만 다시 풀기"
              icon="refresh"
              onPress={() => {
                setQuestions(wrongList);
                setIndex(0);
                setSelected(null);
                setResults({});
                setFinished(false);
              }}
            />
          ) : null}
          <Button title="끝내기" variant="outline" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const q = questions[index];
  const answerIndex = q.answer - 1;
  const revealed = selected !== null;
  const isCorrect = selected === answerIndex;
  const bookmarked = bookmarkIds.includes(q.id);
  const wrongCount = attempts[q.id]?.wrong ?? 0;

  const choose = (i: number) => {
    if (revealed) return;
    setSelected(i);
    const correct = i === answerIndex;
    recordAnswer(q.id, correct);
    setResults((r) => ({ ...r, [q.id]: correct }));
    if (source === 'wrong' && correct) {
      removeWrong(q.id);
      toast('맞혔어요! 오답노트에서 뺐어요 👏');
    }
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setSelected(null);
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title,
          headerRight: () => (
            <IconButton
              icon={bookmarked ? 'star' : 'star-outline'}
              color={bookmarked ? colors.warning : colors.text}
              label={bookmarked ? '즐겨찾기 해제' : '즐겨찾기'}
              onPress={() => {
                toggleBookmark(q.id);
                toast(bookmarked ? '즐겨찾기를 해제했어요' : '즐겨찾기에 저장했어요');
              }}
            />
          ),
        }}
      />
      <View style={{ gap: 6 }}>
        <View style={styles.progressRow}>
          {wrongCount ? <Badge label={`지금까지 ${wrongCount}번 틀림`} color={colors.danger} bg={colors.dangerSoft} /> : <View />}
          <Text style={type.caption}>
            {index + 1} / {questions.length}
          </Text>
        </View>
        <ProgressBar value={(index + (revealed ? 1 : 0)) / questions.length} color={subject?.color ?? colors.primary} />
      </View>

      <QuestionHeader question={q} subject={subject ?? getSubject(q.subjectId)} />
      <ChoiceList choices={q.choices} selected={selected} answer={answerIndex} revealed={revealed} onSelect={choose} />

      {revealed ? (
        <View style={[styles.explain, { backgroundColor: isCorrect ? colors.successSoft : colors.dangerSoft }]}>
          <View style={styles.explainHead}>
            <Ionicons name={isCorrect ? 'checkmark-circle' : 'close-circle'} size={20} color={isCorrect ? colors.success : colors.danger} />
            <Text style={[type.h3, { color: isCorrect ? colors.success : colors.danger }]}>
              {isCorrect ? '정답이에요!' : `오답이에요 · 정답 ${q.answer}번`}
            </Text>
          </View>
          <Text style={type.body}>{q.explanation}</Text>
        </View>
      ) : (
        <Text style={[type.caption, { textAlign: 'center' }]}>보기를 누르면 바로 정답과 해설을 보여드려요</Text>
      )}

      {revealed ? <Button title={index + 1 >= questions.length ? '결과 보기' : '다음 문제'} icon="arrow-forward" onPress={next} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  explain: { borderRadius: radius.lg, padding: 16, gap: 8 },
  explainHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bigScore: { fontSize: 48, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  bigScoreTotal: { fontSize: 24, color: colors.textMuted, fontWeight: '700' },
});
