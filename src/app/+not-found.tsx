import { router } from 'expo-router';

import { EmptyState, Screen } from '@/components/ui';

export default function NotFound() {
  return (
    <Screen>
      <EmptyState icon="compass-outline" title="페이지를 찾을 수 없어요" actionLabel="홈으로" onAction={() => router.replace('/')} />
    </Screen>
  );
}
