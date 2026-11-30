import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { ConceptSummary } from '@/components/study';
import { Button, Card, EmptyState, Screen } from '@/components/ui';
import { getConcept, getQuestions, getSubject } from '@/content';
import { useStudyStore } from '@/stores/study';

export default function ConceptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const concept = getConcept(id);
  const { memorizedConceptIds, toggleMemorized } = useStudyStore();

  if (!concept) return <EmptyState title="개념을 찾을 수 없어요" />;
  const subject = getSubject(concept.subjectId);
  const memorized = memorizedConceptIds.includes(concept.id);
  const related = getQuestions({ subjectId: concept.subjectId, chapter: concept.chapter });

  return (
    <Screen>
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
