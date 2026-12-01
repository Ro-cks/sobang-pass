import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { ExamSummaryLine } from '@/components/exam';
import { Button, Card, Chip, EmptyState, Notice, Screen, SectionHeader, TopBar } from '@/components/ui';
import { type SubjectId } from '@/content';
import { countAvailable, EXAM_RULES, useExamSession } from '@/stores/examSession';
import { useMySubjects } from '@/stores/settings';
import { useStudyStore } from '@/stores/study';
import { colors, type } from '@/theme';

export default function ExamScreen() {
  const mySubjects = useMySubjects();
  const [picked, setPicked] = useState<SubjectId[]>(() => mySubjects.map((s) => s.id));
  // 공부 과목을 바꾼 뒤에도 내 과목에 있는 것만 출제합니다.
  const subjectIds = mySubjects.map((s) => s.id).filter((id) => picked.includes(id));
  const [perSubject, setPerSubject] = useState(20);
  const [includeVariants, setIncludeVariants] = useState(true);
  const exams = useStudyStore((s) => s.exams);
  const start = useExamSession((s) => s.start);

  const toggleSubject = (id: SubjectId) =>
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const counts = subjectIds.map((id) => Math.min(perSubject, countAvailable(id, includeVariants)));
  const total = counts.reduce((a, b) => a + b, 0);
  const short = subjectIds.some((id) => countAvailable(id, includeVariants) < perSubject);
  const minutes = Math.ceil((total * EXAM_RULES.secondsPerQuestion) / 60);

  return (
    <Screen topInset>
      <TopBar title="모의고사" subtitle="실전처럼 시간을 재고 한 번에 풀어보세요" />

      <Card style={{ gap: 18 }}>
        <View style={{ gap: 10 }}>
          <Text style={type.h3}>과목</Text>
          <View style={styles.chips}>
            {mySubjects.map((s) => (
              <Chip key={s.id} label={s.name} selected={subjectIds.includes(s.id)} color={s.color} onPress={() => toggleSubject(s.id)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={type.h3}>과목당 문항 수</Text>
          <View style={styles.chips}>
            {EXAM_RULES.questionOptions.map((n) => (
              <Chip key={n} label={`${n}문항`} selected={perSubject === n} onPress={() => setPerSubject(n)} color={colors.navy} />
            ))}
          </View>
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={type.h3}>변형문제 포함</Text>
            <Text style={type.caption}>끄면 기출문제만 출제돼요</Text>
          </View>
          <Switch
            value={includeVariants}
            onValueChange={setIncludeVariants}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.white}
          />
        </View>

        {short && subjectIds.length ? (
          <Notice tone="warning" text="문항이 모자란 과목은 가진 문항만큼만 출제돼요." />
        ) : null}

        <View style={styles.summary}>
          <Text style={type.bodySub}>
            총 <Text style={styles.summaryStrong}>{total}문항</Text> · 제한시간 <Text style={styles.summaryStrong}>{minutes}분</Text>
          </Text>
          <Text style={type.caption}>문항당 {EXAM_RULES.secondsPerQuestion}초 · 과목별 {EXAM_RULES.failLine}점 미만 과락 표시</Text>
        </View>

        <Button
          title="모의고사 시작"
          icon="play"
          disabled={!subjectIds.length || total === 0}
          onPress={() => {
            start({ subjectIds, perSubject, includeVariants });
            router.push('/exam/session');
          }}
        />
      </Card>

      <SectionHeader title="응시 기록" />
      {exams.length ? (
        exams.map((e) => (
          <Card key={e.id} onPress={() => router.push({ pathname: '/exam/result/[id]', params: { id: e.id } })}>
            <ExamSummaryLine exam={e} />
          </Card>
        ))
      ) : (
        <EmptyState icon="timer-outline" title="아직 응시 기록이 없어요" description="첫 모의고사로 현재 실력을 확인해 보세요." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summary: { gap: 4, alignItems: 'center', paddingVertical: 4 },
  summaryStrong: { color: colors.text, fontWeight: '800' },
});
