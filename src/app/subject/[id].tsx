import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SubjectProgress } from '@/components/study';
import { Card, Chip, EmptyState, ListRow, Screen, SectionHeader, type IconName } from '@/components/ui';
import { getChapters, getConcepts, getQuestion, getQuestions, getSubject, getYears } from '@/content';
import { useStudyStore } from '@/stores/study';
import { colors, radius, type } from '@/theme';

export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const subject = getSubject(id);
  const { wrongIds, bookmarkIds, memorizedConceptIds } = useStudyStore();

  if (!subject) return <EmptyState title="과목을 찾을 수 없어요" />;

  const past = getQuestions({ subjectId: subject.id, type: 'past' });
  const variant = getQuestions({ subjectId: subject.id, type: 'variant' });
  const concepts = getConcepts(subject.id);
  const memorized = concepts.filter((c) => memorizedConceptIds.includes(c.id)).length;
  const wrong = wrongIds.filter((qid) => getQuestion(qid)?.subjectId === subject.id).length;
  const bookmarks = bookmarkIds.filter((qid) => getQuestion(qid)?.subjectId === subject.id).length;
  const years = getYears(subject.id);
  const chapters = getChapters(subject.id);

  const practice = (params: Record<string, string>) =>
    router.push({ pathname: '/practice', params: { subjectId: subject.id, ...params } });

  return (
    <Screen>
      <Stack.Screen options={{ title: subject.name }} />
      <Card>
        <SubjectProgress subject={subject} />
      </Card>

      <View style={styles.grid}>
        <MenuTile icon="document-text-outline" color={subject.color} title="기출문제" meta={`${past.length}문항`} onPress={() => practice({ source: 'past' })} />
        <MenuTile icon="git-branch-outline" color={colors.info} title="변형문제" meta={`${variant.length}문항`} onPress={() => practice({ source: 'variant' })} />
        <MenuTile
          icon="albums-outline"
          color={colors.success}
          title="개념카드"
          meta={`${memorized}/${concepts.length} 외움`}
          onPress={() => router.push({ pathname: '/concepts/[subjectId]', params: { subjectId: subject.id } })}
        />
        <MenuTile icon="close-circle-outline" color={colors.danger} title="오답노트" meta={`${wrong}문항`} onPress={() => practice({ source: 'wrong' })} />
      </View>

      {years.length ? (
        <>
          <SectionHeader title="연도별 기출" />
          <View style={styles.chips}>
            {years.map((y) => (
              <Chip key={y} label={`${y}년`} onPress={() => practice({ source: 'past', year: String(y) })} />
            ))}
          </View>
        </>
      ) : null}

      <SectionHeader title="단원별 학습" />
      <Card style={{ paddingVertical: 0 }}>
        {chapters.map((ch, i) => {
          const qCount = getQuestions({ subjectId: subject.id, chapter: ch }).length;
          const cCount = concepts.filter((c) => c.chapter === ch).length;
          return (
            <ListRow
              key={ch}
              title={ch}
              subtitle={`문제 ${qCount} · 개념 ${cCount}`}
              last={i === chapters.length - 1}
              onPress={qCount ? () => practice({ source: 'all', chapter: ch }) : undefined}
            />
          );
        })}
      </Card>

      <Card style={{ paddingVertical: 0 }}>
        <ListRow
          icon="bookmark-outline"
          iconColor={colors.info}
          title="북마크한 문제"
          subtitle={`${bookmarks}문항`}
          last
          onPress={() => practice({ source: 'bookmark' })}
        />
      </Card>
    </Screen>
  );
}

function MenuTile({ icon, color, title, meta, onPress }: { icon: IconName; color: string; title: string; meta: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.tile, pressed && { opacity: 0.75 }]}>
      <View style={[styles.tileIcon, { backgroundColor: `${color}1A` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={type.h3}>{title}</Text>
      <Text style={type.caption}>{meta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  tileIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
