import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, CHOICE_MARKS, ProgressBar } from '@/components/ui';
import { getQuestions, questionLabel, type Concept, type Question, type Subject } from '@/content';
import { subjectStats, useStudyStore } from '@/stores/study';
import { colors, radius, type } from '@/theme';

/* ───────── 보기 목록 ───────── */

type ChoiceState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim';

export function ChoiceList({
  choices,
  selected,
  answer,
  revealed,
  onSelect,
}: {
  choices: string[];
  /** 0부터 시작하는 인덱스 */
  selected: number | null;
  /** 0부터 시작하는 정답 인덱스 (revealed일 때만 사용) */
  answer?: number;
  revealed?: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      {choices.map((choice, i) => {
        let state: ChoiceState = selected === i ? 'selected' : 'idle';
        if (revealed && answer !== undefined) {
          if (i === answer) state = 'correct';
          else if (i === selected) state = 'wrong';
          else state = 'dim';
        }
        const palette = CHOICE_PALETTE[state];
        return (
          <Pressable
            key={i}
            disabled={revealed}
            onPress={() => onSelect(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === i }}
            accessibilityLabel={`${i + 1}번 ${choice}`}
            style={({ pressed }) => [
              styles.choice,
              { backgroundColor: palette.bg, borderColor: palette.border },
              pressed && !revealed && { opacity: 0.75 },
            ]}>
            <Text style={[styles.choiceMark, { color: palette.mark }]}>{CHOICE_MARKS[i]}</Text>
            <Text style={[styles.choiceText, { color: palette.text }]}>{choice}</Text>
            {state === 'correct' ? <Ionicons name="checkmark-circle" size={22} color={colors.success} /> : null}
            {state === 'wrong' ? <Ionicons name="close-circle" size={22} color={colors.danger} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const CHOICE_PALETTE: Record<ChoiceState, { bg: string; border: string; text: string; mark: string }> = {
  idle: { bg: colors.card, border: colors.border, text: colors.text, mark: colors.textMuted },
  selected: { bg: colors.primarySoft, border: colors.primary, text: colors.text, mark: colors.primary },
  correct: { bg: colors.successSoft, border: colors.success, text: colors.text, mark: colors.success },
  wrong: { bg: colors.dangerSoft, border: colors.danger, text: colors.text, mark: colors.danger },
  dim: { bg: colors.card, border: colors.border, text: colors.textMuted, mark: colors.textMuted },
};

/* ───────── 문제 헤더 ───────── */

export function QuestionHeader({ question, subject, index }: { question: Question; subject?: Subject; index?: number }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.badgeRow}>
        {subject ? <Badge label={subject.name} color={subject.color} bg={subject.softColor} /> : null}
        <Badge
          label={questionLabel(question)}
          color={question.type === 'variant' ? colors.info : colors.textSub}
          bg={question.type === 'variant' ? colors.infoSoft : colors.divider}
        />
        <Badge label={question.chapter} />
        {question.sample ? <Badge label="샘플 문항" color={colors.warning} bg={colors.warningSoft} /> : null}
      </View>
      <Text style={styles.stem}>
        {index !== undefined ? <Text style={{ color: colors.primary }}>{`${index + 1}. `}</Text> : null}
        {question.stem}
      </Text>
      {question.source ? <Text style={type.caption}>출처: {question.source}</Text> : null}
    </View>
  );
}

/* ───────── 과목 진도 카드 ───────── */

export function SubjectProgress({ subject, compact }: { subject: Subject; compact?: boolean }) {
  const attempts = useStudyStore((s) => s.attempts);
  const total = getQuestions({ subjectId: subject.id }).length;
  const { solved, accuracy } = subjectStats(attempts, subject.id);
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.subjectRow}>
        <View style={[styles.subjectIcon, { backgroundColor: subject.softColor }]}>
          <Ionicons name={subject.icon} size={20} color={subject.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.h3}>{subject.name}</Text>
          {!compact ? <Text style={type.caption}>{subject.description}</Text> : null}
        </View>
        <Text style={styles.subjectPct}>{solved ? `${Math.round(accuracy * 100)}%` : '-'}</Text>
      </View>
      <ProgressBar value={total ? solved / total : 0} color={subject.color} />
      <Text style={type.caption}>
        {solved}/{total}문항 풀이 · 정답률 {solved ? `${Math.round(accuracy * 100)}%` : '기록 없음'}
      </Text>
    </View>
  );
}

/* ───────── 개념 요약 (한 페이지) ───────── */

export function ConceptSummary({
  concept,
  subject,
  hideTerm,
  onReveal,
}: {
  concept: Concept;
  subject?: Subject;
  hideTerm?: boolean;
  onReveal?: () => void;
}) {
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.badgeRow}>
        {subject ? <Badge label={subject.name} color={subject.color} bg={subject.softColor} /> : null}
        <Badge label={concept.chapter} />
      </View>

      {hideTerm ? (
        <Pressable onPress={onReveal} style={styles.hidden} accessibilityRole="button" accessibilityLabel="정답 보기">
          <Ionicons name="eye-off-outline" size={18} color={colors.textSub} />
          <Text style={[type.bodySub, { fontWeight: '600' }]}>무엇에 대한 설명일까요? 눌러서 확인</Text>
        </Pressable>
      ) : (
        <View style={{ gap: 6 }}>
          <Text style={styles.term}>{concept.term}</Text>
          <Text style={[styles.summary, { color: subject?.color ?? colors.primary }]}>{concept.summary}</Text>
        </View>
      )}

      <View style={styles.descBox}>
        <Text style={type.body}>{concept.description}</Text>
      </View>

      {!hideTerm ? (
        <View style={{ gap: 8 }}>
          <Text style={[type.h3, { fontSize: 15 }]}>핵심 포인트</Text>
          {concept.keyPoints.map((p) => (
            <View key={p} style={styles.point}>
              <View style={[styles.dot, { backgroundColor: subject?.color ?? colors.primary }]} />
              <Text style={[type.body, { flex: 1 }]}>{p}</Text>
            </View>
          ))}
          {concept.mnemonic ? (
            <View style={styles.mnemonic}>
              <Ionicons name="bulb" size={16} color={colors.warning} />
              <Text style={[type.bodySub, { color: colors.text, flex: 1 }]}>
                <Text style={{ fontWeight: '700' }}>암기 팁 </Text>
                {concept.mnemonic}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  choiceMark: { fontSize: 18, fontWeight: '700', width: 22 },
  choiceText: { flex: 1, fontSize: 15, lineHeight: 22 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stem: { fontSize: 17, lineHeight: 27, fontWeight: '600', color: colors.text },
  subjectRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subjectIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  subjectPct: { fontSize: 16, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  hidden: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 22,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  term: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  summary: { fontSize: 15, fontWeight: '700', lineHeight: 22 },
  descBox: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 14 },
  point: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  mnemonic: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: colors.warningSoft,
    padding: 12,
    borderRadius: radius.md,
    marginTop: 4,
  },
});
