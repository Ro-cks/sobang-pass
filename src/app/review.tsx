import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, SectionHeader } from '@/components/ui';
import { getConcept, getQuestion, getSubject, questionLabel, type Concept, type Question } from '@/content';
import type { AttemptStat } from '@/stores/study';
import { useStudyStore } from '@/stores/study';
import { colors, radius, type } from '@/theme';

type Tab = 'wrong' | 'concepts' | 'favorites';
const TABS: { id: Tab; label: string }[] = [
  { id: 'wrong', label: '틀린 문제' },
  { id: 'concepts', label: '틀린 개념' },
  { id: 'favorites', label: '즐겨찾기' },
];
/** 한 번에 다시 풀 문항 수 (주소 길이 제한) */
const RETRY_LIMIT = 30;

function isTab(v: unknown): v is Tab {
  return v === 'wrong' || v === 'concepts' || v === 'favorites';
}

/** 많이 틀린 순서 → 최근에 푼 순서 */
function byWrong<T>(entries: [T, AttemptStat][]) {
  return entries.filter(([, a]) => a.wrong > 0).sort(([, a], [, b]) => b.wrong - a.wrong || b.at - a.at);
}

const openQuestions = (ids: string[]) =>
  router.push({ pathname: '/practice', params: { source: 'ids', ids: ids.slice(0, RETRY_LIMIT).join(',') } });

/** 복습 노트: 문제·개념별 틀린 횟수와 즐겨찾기를 한곳에서 봅니다. */
export default function ReviewScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(isTab(params.tab) ? params.tab : 'wrong');
  const { attempts, conceptAttempts, wrongIds, bookmarkIds, favoriteConceptIds } = useStudyStore();

  const wrongQuestions = byWrong(
    Object.entries(attempts)
      .map(([id, a]) => [getQuestion(id), a] as [Question | undefined, AttemptStat])
      .filter((e): e is [Question, AttemptStat] => !!e[0]),
  );
  const wrongConcepts = byWrong(
    Object.entries(conceptAttempts)
      .map(([id, a]) => [getConcept(id), a] as [Concept | undefined, AttemptStat])
      .filter((e): e is [Concept, AttemptStat] => !!e[0]),
  );
  const favQuestions = bookmarkIds.map(getQuestion).filter((q): q is Question => !!q);
  const favConcepts = favoriteConceptIds.map(getConcept).filter((c): c is Concept => !!c);

  return (
    <Screen>
      <View style={styles.segment}>
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.id }}
            style={[styles.segmentItem, tab === t.id && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === t.id && { color: colors.text }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'wrong' ? (
        wrongQuestions.length ? (
          <>
            <Text style={type.caption}>
              한 번이라도 틀린 문제 {wrongQuestions.length}개 · 많이 틀린 순서예요. 아직 못 맞힌 오답노트 문제는 {wrongIds.length}개예요.
            </Text>
            <View style={styles.actions}>
              <Button
                title={`오답노트 풀기 (${wrongIds.length})`}
                size="md"
                icon="close-circle-outline"
                style={{ flex: 1 }}
                disabled={!wrongIds.length}
                onPress={() => router.push({ pathname: '/practice', params: { source: 'wrong' } })}
              />
              <Button
                title="많이 틀린 순 다시 풀기"
                size="md"
                variant="outline"
                icon="refresh"
                style={{ flex: 1 }}
                onPress={() => openQuestions(wrongQuestions.map(([q]) => q.id))}
              />
            </View>
            <Card style={{ paddingVertical: 0 }}>
              {wrongQuestions.map(([q, a], i) => (
                <QuestionRow key={q.id} question={q} stat={a} last={i === wrongQuestions.length - 1} />
              ))}
            </Card>
          </>
        ) : (
          <EmptyState icon="happy-outline" title="아직 틀린 문제가 없어요" description="문제를 풀다 틀리면 몇 번 틀렸는지 여기에 쌓여요." />
        )
      ) : null}

      {tab === 'concepts' ? (
        wrongConcepts.length ? (
          <>
            <Text style={type.caption}>개념 퀴즈(오늘의 퀴즈 포함)에서 틀린 개념 {wrongConcepts.length}개 · 많이 틀린 순서예요.</Text>
            <Button
              title="틀린 개념 다시 풀기"
              size="md"
              icon="refresh"
              onPress={() => router.push({ pathname: '/concept-quiz', params: { source: 'wrong' } })}
            />
            <Card style={{ paddingVertical: 0 }}>
              {wrongConcepts.map(([c, a], i) => (
                <ConceptRow key={c.id} concept={c} stat={a} last={i === wrongConcepts.length - 1} />
              ))}
            </Card>
          </>
        ) : (
          <EmptyState
            icon="help-circle-outline"
            title="아직 틀린 개념이 없어요"
            description="개념 퀴즈에서 틀리면 몇 번 틀렸는지 여기에 쌓여요."
            actionLabel="개념 퀴즈 풀기"
            onAction={() => router.push({ pathname: '/concept-quiz', params: { source: 'mine' } })}
          />
        )
      ) : null}

      {tab === 'favorites' ? (
        favQuestions.length || favConcepts.length ? (
          <>
            <SectionHeader title={`문제 ${favQuestions.length}`} />
            {favQuestions.length ? (
              <>
                <Button
                  title="즐겨찾기 문제 풀기"
                  size="md"
                  icon="play"
                  onPress={() => router.push({ pathname: '/practice', params: { source: 'bookmark' } })}
                />
                <Card style={{ paddingVertical: 0 }}>
                  {favQuestions.map((q, i) => (
                    <QuestionRow key={q.id} question={q} stat={attempts[q.id]} last={i === favQuestions.length - 1} />
                  ))}
                </Card>
              </>
            ) : (
              <Text style={type.caption}>문제 화면 오른쪽 위 별을 누르면 여기에 모여요.</Text>
            )}

            <SectionHeader title={`개념 ${favConcepts.length}`} />
            {favConcepts.length ? (
              <>
                <Button
                  title="즐겨찾기 개념 퀴즈"
                  size="md"
                  variant="outline"
                  icon="help-circle-outline"
                  onPress={() => router.push({ pathname: '/concept-quiz', params: { source: 'favorite' } })}
                />
                <Card style={{ paddingVertical: 0 }}>
                  {favConcepts.map((c, i) => (
                    <ConceptRow key={c.id} concept={c} stat={conceptAttempts[c.id]} last={i === favConcepts.length - 1} />
                  ))}
                </Card>
              </>
            ) : (
              <Text style={type.caption}>개념카드나 개념 화면의 별을 누르면 여기에 모여요.</Text>
            )}
          </>
        ) : (
          <EmptyState icon="star-outline" title="즐겨찾기가 비어 있어요" description="문제나 개념 화면의 별을 눌러 다시 볼 것을 모아두세요." />
        )
      ) : null}
    </Screen>
  );
}

function CountBadges({ stat }: { stat?: AttemptStat }) {
  if (!stat) return <Badge label="아직 안 풂" />;
  return (
    <View style={styles.badges}>
      <Badge label={`${stat.wrong}번 틀림`} color={stat.wrong ? colors.danger : colors.textSub} bg={stat.wrong ? colors.dangerSoft : colors.divider} />
      <Badge label={`${stat.correct}번 맞힘`} color={colors.success} bg={colors.successSoft} />
      <Badge label={stat.last ? '최근 정답' : '최근 오답'} />
    </View>
  );
}

function QuestionRow({ question, stat, last }: { question: Question; stat?: AttemptStat; last: boolean }) {
  const subject = getSubject(question.subjectId);
  return (
    <Pressable
      onPress={() => openQuestions([question.id])}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { opacity: 0.6 }]}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={type.caption}>
          {subject?.shortName} · {questionLabel(question)}
        </Text>
        <Text style={type.body} numberOfLines={2}>
          {question.stem.split('\n')[0]}
        </Text>
        <CountBadges stat={stat} />
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function ConceptRow({ concept, stat, last }: { concept: Concept; stat?: AttemptStat; last: boolean }) {
  const subject = getSubject(concept.subjectId);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/concept/[id]', params: { id: concept.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { opacity: 0.6 }]}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={type.caption}>
          {subject?.shortName} · {concept.chapter}
        </Text>
        <Text style={type.h3}>{concept.term}</Text>
        <CountBadges stat={stat} />
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', backgroundColor: colors.divider, borderRadius: radius.md, padding: 3 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.sm + 1 },
  segmentActive: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  segmentText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  actions: { flexDirection: 'row', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
