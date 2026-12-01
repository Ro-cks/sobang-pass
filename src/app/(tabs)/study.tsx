import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SubjectProgress } from '@/components/study';
import { Button, Card, ListRow, Screen, SectionHeader, TopBar } from '@/components/ui';
import { getConcepts, getQuestions } from '@/content';
import { useMySubjects } from '@/stores/settings';
import { useStudyStore } from '@/stores/study';
import { colors } from '@/theme';

export default function StudyScreen() {
  const { wrongIds, bookmarkIds, favoriteConceptIds, attempts, conceptAttempts } = useStudyStore();
  const everWrong = Object.values(attempts).filter((a) => a.wrong > 0).length;
  const conceptWrong = Object.values(conceptAttempts).filter((a) => a.wrong > 0).length;
  const mySubjects = useMySubjects();

  return (
    <Screen topInset>
      <TopBar title="학습" subtitle="과목을 골라 기출·변형문제와 개념카드를 공부하세요" />

      {mySubjects.map((s) => (
        <Card key={s.id} style={{ gap: 14 }}>
          <SubjectProgress subject={s} />
          <View style={styles.actions}>
            <Button
              title={`기출 ${getQuestions({ subjectId: s.id, type: 'past' }).length}`}
              size="md"
              variant="outline"
              style={styles.action}
              onPress={() => router.push({ pathname: '/practice', params: { subjectId: s.id, source: 'past' } })}
            />
            <Button
              title={`변형 ${getQuestions({ subjectId: s.id, type: 'variant' }).length}`}
              size="md"
              variant="outline"
              style={styles.action}
              onPress={() => router.push({ pathname: '/practice', params: { subjectId: s.id, source: 'variant' } })}
            />
            <Button
              title={`개념 ${getConcepts(s.id).length}`}
              size="md"
              variant="outline"
              style={styles.action}
              onPress={() => router.push({ pathname: '/concepts/[subjectId]', params: { subjectId: s.id } })}
            />
          </View>
          <Button
            title="단원별·연도별로 보기"
            size="md"
            variant="ghost"
            icon="list"
            onPress={() => router.push({ pathname: '/subject/[id]', params: { id: s.id } })}
          />
        </Card>
      ))}

      <SectionHeader title="복습" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow
          icon="close-circle-outline"
          iconColor={colors.danger}
          title="틀린 문제 · 틀린 횟수"
          subtitle={`틀린 적 있는 문제 ${everWrong}개 · 오답노트 ${wrongIds.length}개`}
          onPress={() => router.push({ pathname: '/review', params: { tab: 'wrong' } })}
        />
        <ListRow
          icon="help-circle-outline"
          iconColor={colors.danger}
          title="틀린 개념 · 개념 퀴즈"
          subtitle={`개념 퀴즈에서 틀린 개념 ${conceptWrong}개`}
          onPress={() => router.push({ pathname: '/review', params: { tab: 'concepts' } })}
        />
        <ListRow
          icon="star-outline"
          iconColor={colors.warning}
          title="즐겨찾기"
          subtitle={`문제 ${bookmarkIds.length}개 · 개념 ${favoriteConceptIds.length}개`}
          onPress={() => router.push({ pathname: '/review', params: { tab: 'favorites' } })}
        />
        <ListRow
          icon="shuffle"
          iconColor={colors.primary}
          title="내 과목 랜덤 10문제"
          onPress={() => router.push({ pathname: '/practice', params: { source: 'random' } })}
        />
        <ListRow
          icon="options-outline"
          title="지원 분야·공부 과목 바꾸기"
          last
          onPress={() => router.push('/settings/study-plan')}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
});
