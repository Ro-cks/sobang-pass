import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConceptSummary } from '@/components/study';
import { Button, Card, Chip, EmptyState, ListRow, Screen } from '@/components/ui';
import { getConcepts, getSubject, type Concept } from '@/content';
import { useStudyStore } from '@/stores/study';
import { CONTENT_MAX_WIDTH, colors, radius, type } from '@/theme';

type Mode = 'card' | 'list';

export default function ConceptCardsScreen() {
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const subject = getSubject(subjectId);
  const insets = useSafeAreaInsets();
  const { memorizedConceptIds, toggleMemorized, favoriteConceptIds, toggleFavoriteConcept } = useStudyStore();

  const [mode, setMode] = useState<Mode>('card');
  const [hideTerms, setHideTerms] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  /** "안 외운 것만" 필터를 켠 순간의 목록 (외웠어요를 눌러도 카드가 사라지지 않도록) */
  const [filterIds, setFilterIds] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const listRef = useRef<FlatList<Concept>>(null);

  if (!subject) return <EmptyState title="과목을 찾을 수 없어요" />;

  const all = getConcepts(subject.id);
  const concepts = filterIds ? all.filter((c) => filterIds.includes(c.id)) : all;
  const memorizedCount = all.filter((c) => memorizedConceptIds.includes(c.id)).length;

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(concepts.length - 1, i));
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
  };

  const toggleFilter = () => {
    setFilterIds(filterIds ? null : all.filter((c) => !memorizedConceptIds.includes(c.id)).map((c) => c.id));
    setIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const header = (
    <View style={styles.controls}>
      <View style={styles.segment}>
        {(['card', 'list'] as Mode[]).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
            style={[styles.segmentItem, mode === m && styles.segmentActive]}>
            <Text style={[styles.segmentText, mode === m && { color: colors.text }]}>{m === 'card' ? '카드 넘기기' : '목록'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.chipRow}>
        <Chip label="개념 이름 가리기" selected={hideTerms} onPress={() => setHideTerms(!hideTerms)} color={colors.navy} />
        <Chip label={`안 외운 것만`} selected={!!filterIds} onPress={toggleFilter} color={colors.navy} />
        <Text style={[type.caption, { marginLeft: 'auto' }]}>
          외움 {memorizedCount}/{all.length}
        </Text>
      </View>
      {all.length ? (
        <Button
          title="이 과목 개념 퀴즈 풀기"
          size="md"
          variant="outline"
          icon="help-circle-outline"
          onPress={() => router.push({ pathname: '/concept-quiz', params: { source: 'subject', subjectId: subject.id } })}
        />
      ) : null}
    </View>
  );

  if (mode === 'list') {
    return (
      <Screen>
        <Stack.Screen options={{ title: `${subject.name} 개념카드` }} />
        {header}
        <Card style={{ paddingVertical: 0 }}>
          {concepts.map((c, i) => (
            <ListRow
              key={c.id}
              title={hideTerms ? `${c.chapter} · 개념 ${i + 1}` : c.term}
              subtitle={hideTerms ? c.description : c.summary}
              last={i === concepts.length - 1}
              right={
                <View style={styles.rowIcons}>
                  {favoriteConceptIds.includes(c.id) ? <Ionicons name="star" size={18} color={colors.warning} /> : null}
                  {memorizedConceptIds.includes(c.id) ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  )}
                </View>
              }
              onPress={() => router.push({ pathname: '/concept/[id]', params: { id: c.id } })}
            />
          ))}
        </Card>
      </Screen>
    );
  }

  const current = concepts[index];
  const isMemorized = current ? memorizedConceptIds.includes(current.id) : false;
  const isFavorite = current ? favoriteConceptIds.includes(current.id) : false;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: `${subject.name} 개념카드` }} />
      <View style={styles.inner}>
        <View style={{ paddingHorizontal: 16 }}>{header}</View>
        {concepts.length === 0 ? (
          all.length === 0 ? (
            <EmptyState icon="albums-outline" title="아직 개념카드가 없어요" description="이 과목의 개념카드는 준비 중이에요." />
          ) : (
            <EmptyState icon="trophy-outline" title="모든 개념을 외웠어요!" description="필터를 끄면 전체 카드를 다시 볼 수 있어요." />
          )
        ) : (
          <View style={{ flex: 1 }} onLayout={(e) => setPageWidth(e.nativeEvent.layout.width)}>
            {pageWidth > 0 ? (
              <FlatList
                ref={listRef}
                data={concepts}
                keyExtractor={(c) => c.id}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
                scrollEventThrottle={16}
                onScroll={(e) => {
                  const i = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
                  if (i !== index && i >= 0 && i < concepts.length) setIndex(i);
                }}
                renderItem={({ item }) => (
                  <ScrollView style={{ width: pageWidth }} contentContainerStyle={styles.page}>
                    <Card style={{ padding: 20 }}>
                      <ConceptSummary
                        concept={item}
                        subject={subject}
                        hideTerm={hideTerms && !revealed[item.id]}
                        onReveal={() => setRevealed((r) => ({ ...r, [item.id]: true }))}
                      />
                    </Card>
                  </ScrollView>
                )}
              />
            ) : null}
          </View>
        )}

        {current ? (
          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
            <Pressable onPress={() => goTo(index - 1)} disabled={index === 0} style={[styles.navBtn, index === 0 && { opacity: 0.3 }]} accessibilityLabel="이전 카드">
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => toggleMemorized(current.id)}
              accessibilityRole="button"
              style={[styles.memoBtn, isMemorized && { backgroundColor: colors.success, borderColor: colors.success }]}>
              <Ionicons name={isMemorized ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={isMemorized ? colors.white : colors.textSub} />
              <Text style={[styles.memoText, isMemorized && { color: colors.white }]}>{isMemorized ? '외웠어요' : '외웠으면 체크'}</Text>
            </Pressable>
            <Pressable
              onPress={() => toggleFavoriteConcept(current.id)}
              style={styles.navBtn}
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? '즐겨찾기 해제' : '즐겨찾기'}>
              <Ionicons name={isFavorite ? 'star' : 'star-outline'} size={20} color={isFavorite ? colors.warning : colors.textSub} />
            </Pressable>
            <Text style={styles.pageText}>
              {index + 1}/{concepts.length}
            </Text>
            <Pressable
              onPress={() => goTo(index + 1)}
              disabled={index >= concepts.length - 1}
              style={[styles.navBtn, index >= concepts.length - 1 && { opacity: 0.3 }]}
              accessibilityLabel="다음 카드">
              <Ionicons name="chevron-forward" size={22} color={colors.text} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  controls: { gap: 10, paddingTop: 8 },
  segment: { flexDirection: 'row', backgroundColor: colors.divider, borderRadius: radius.md, padding: 3 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.sm + 1 },
  segmentActive: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  segmentText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  page: { padding: 16, paddingBottom: 24 },
  rowIcons: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memoBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memoText: { fontSize: 15, fontWeight: '700', color: colors.textSub },
  pageText: { fontSize: 13, fontWeight: '700', color: colors.textSub, minWidth: 40, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
