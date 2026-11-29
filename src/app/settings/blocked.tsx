import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button, Card, EmptyState, ListRow, Screen } from '@/components/ui';
import { alert } from '@/lib/confirm';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { useCommunity, type BlockedUser } from '@/services/community';
import { toast } from '@/stores/toast';

export default function BlockedUsersScreen() {
  const { user } = useAuth();
  const community = useCommunity();
  const [items, setItems] = useState<BlockedUser[] | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await community.listBlocked());
    } catch (e) {
      alert('목록을 불러오지 못했어요', friendlyError(e));
      setItems([]);
    }
  }, [community]);

  useFocusEffect(
    useCallback(() => {
      if (user) load();
    }, [user, load]),
  );

  if (!user) {
    return (
      <Screen>
        <EmptyState icon="lock-closed-outline" title="로그인이 필요해요" actionLabel="로그인하기" onAction={() => router.push('/auth/login')} />
      </Screen>
    );
  }
  if (!items) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <Screen>
      {items.length === 0 ? (
        <EmptyState icon="happy-outline" title="차단한 사용자가 없어요" description="글이나 댓글의 ⋯ 메뉴에서 차단할 수 있어요." />
      ) : (
        <Card style={{ paddingVertical: 0 }}>
          {items.map((b, i) => (
            <ListRow
              key={b.blockedId}
              icon="person-remove-outline"
              title={b.label}
              subtitle={`${new Date(b.createdAt).toLocaleDateString('ko-KR')} 차단`}
              last={i === items.length - 1}
              right={
                <Button
                  title="차단 해제"
                  size="md"
                  variant="outline"
                  onPress={async () => {
                    try {
                      await community.unblock(b.blockedId);
                      toast('차단을 해제했어요');
                      load();
                    } catch (e) {
                      alert('해제하지 못했어요', friendlyError(e));
                    }
                  }}
                />
              }
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}
