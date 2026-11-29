import { Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { Card, EmptyState, Notice, Screen } from '@/components/ui';
import { LEGAL_DOCS, type LegalDocId } from '@/content/legal';
import { type } from '@/theme';

export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const data = LEGAL_DOCS[doc as LegalDocId];
  if (!data) return <EmptyState title="문서를 찾을 수 없어요" />;

  return (
    <Screen>
      <Stack.Screen options={{ title: data.title }} />
      {data.sections.some((s) => s.body.includes('[')) ? (
        <Notice tone="warning" text="초안입니다. 출시 전에 운영자 정보와 내용을 확인해 주세요." />
      ) : null}
      <Card style={{ gap: 18 }}>
        {data.sections.map((s) => (
          <View key={s.heading} style={{ gap: 6 }}>
            <Text style={type.h3}>{s.heading}</Text>
            <Text style={type.body}>{s.body}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
