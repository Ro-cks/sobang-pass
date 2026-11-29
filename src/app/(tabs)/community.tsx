import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/community';
import { EmptyState, Notice } from '@/components/ui';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { BOARD_MAP, BOARDS, useCommunity, type BoardId, type Post } from '@/services/community';
import { CONTENT_MAX_WIDTH, colors, radius, type } from '@/theme';

const PAGE = 20;

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const community = useCommunity();
  const { user } = useAuth();
  const [board, setBoard] = useState<BoardId>('free');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  /** before를 주면 그 이전 글을 이어서 불러옵니다 (무한 스크롤). */
  const load = useCallback(
    async (before?: string) => {
      try {
        setError(null);
        const page = await community.listPosts({ board, search: query, before, limit: PAGE });
        setPosts((prev) => (before ? [...prev, ...page] : page));
        setHasMore(page.length === PAGE);
      } catch (e) {
        setError(friendlyError(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [community, board, query],
  );

  // 화면에 돌아올 때마다(글쓰기·상세 후) 새로 불러옵니다.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const changeBoard = (id: BoardId) => {
    if (id === board) return;
    setBoard(id);
    setPosts([]);
    setLoading(true);
  };

  const write = () => {
    if (!user) router.push('/auth/login');
    else router.push({ pathname: '/community/write', params: { board } });
  };

  const current = BOARD_MAP[board];

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text style={type.display}>커뮤니티</Text>
          <View style={styles.search}>
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={() => setQuery(searchText.trim())}
              placeholder={`${current.name} 게시판 검색`}
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={styles.searchInput}
            />
            {query ? (
              <Pressable
                onPress={() => {
                  setSearchText('');
                  setQuery('');
                }}
                accessibilityLabel="검색 지우기"
                hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.tabs}>
            {BOARDS.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => changeBoard(b.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: board === b.id }}
                style={[styles.tab, board === b.id && styles.tabActive]}>
                <Text style={[styles.tabText, board === b.id && styles.tabTextActive]}>{b.name}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={type.caption}>{current.description}</Text>
          {community.mode === 'demo' ? (
            <Notice text="체험 모드예요. Supabase를 연결하기 전까지 글은 이 기기에만 저장돼요." />
          ) : null}
        </View>

        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          renderItem={({ item }) => (
            <PostCard post={item} onPress={() => router.push({ pathname: '/community/post/[id]', params: { id: item.id } })} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              tintColor={colors.primary}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasMore && !loading && posts.length) load(posts[posts.length - 1].createdAt);
          }}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
            ) : error ? (
              <EmptyState icon="cloud-offline-outline" title="글을 불러오지 못했어요" description={error} actionLabel="다시 시도" onAction={() => load()} />
            ) : (
              <EmptyState
                icon="chatbubbles-outline"
                title={query ? '검색 결과가 없어요' : '아직 글이 없어요'}
                description={query ? undefined : '첫 글을 남겨보세요!'}
              />
            )
          }
        />
      </View>

      <Pressable
        onPress={write}
        accessibilityRole="button"
        accessibilityLabel="글쓰기"
        style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 20 }, pressed && { transform: [{ scale: 0.96 }] }]}>
        <Ionicons name="create" size={20} color={colors.white} />
        <Text style={styles.fabText}>글쓰기</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  header: { paddingHorizontal: 16, gap: 12, paddingBottom: 12 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, height: '100%' },
  tabs: { flexDirection: 'row', backgroundColor: colors.divider, borderRadius: radius.md, padding: 3 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.sm + 1 },
  tabActive: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  tabText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  tabTextActive: { color: colors.text },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  fab: {
    position: 'absolute',
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    height: 50,
    borderRadius: 25,
    boxShadow: '0 6px 16px rgba(232, 68, 46, 0.35)',
  },
  fabText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
