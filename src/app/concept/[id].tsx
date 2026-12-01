import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { ConceptSummary } from '@/components/study';
import { Badge, Button, Card, EmptyState, IconButton, Screen } from '@/components/ui';
import { getConcept, getQuestions, getSubject } from '@/content';
import { useStudyStore } from '@/stores/study';
import { toast } from '@/stores/toast';
import { colors } from '@/theme';

export default function ConceptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const concept = getConcept(id);
  const { memorizedConceptIds, toggleMemorized, favoriteConceptIds, toggleFavoriteConcept, conceptAttempts } = useStudyStore();

  if (!concept) return <EmptyState title="개념을 찾을 수 없어요" />;
  const subject = getSubject(concept.subjectId);
  const memorized = memorizedConceptIds.includes(concept.id);
  const favorite = favoriteConceptIds.includes(concept.id);
  const stat = conceptAttempts[concept.id];
  const related = getQuestions({ subjectId: concept.subjectId, chapter: concept.chapter });

  return (
    <Screen>
      <Stack.Screen
        options={{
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
      {stat ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Badge label={`퀴즈에서 ${stat.wrong}번 틀림`} color={stat.wrong ? colors.danger : colors.textSub} bg={stat.wrong ? colors.dangerSoft : colors.divider} />
          <Badge label={`${stat.correct}번 맞힘`} color={colors.success} bg={colors.successSoft} />
        </View>
      ) : null}
      <Card style={{ padding: 20 }}>
        <ConceptSummary concept={concept} subject={subject} />
      </Card>
      <View style={{ gap: 10 }}>
        <Button
          title={memorized ? '외웠어요 ✓' : '외웠어요로 표시'}
          variant={memorized ? 'secondary' : 'primary'}
          icon={memorized ? 'checkmark-circle' : 'checkmark-circle-outline'}
          onPress={() => toggleMemorized(concept.id)}
        />
        {related.length ? (
          <Button
            title={`'${concept.chapter}' 단원 문제 풀기 (${related.length})`}
            variant="outline"
            icon="create-outline"
            onPress={() =>
              router.push({ pathname: '/practice', params: { subjectId: concept.subjectId, source: 'all', chapter: concept.chapter } })
            }
          />
        ) : null}
      </View>
    </Screen>
  );
}
