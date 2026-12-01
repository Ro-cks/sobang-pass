import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui';
import { EXAM_TRACKS, getExamTrack, getQuestions, SUBJECTS, type ExamTrack, type SubjectId } from '@/content';
import type { StudyPlan } from '@/stores/settings';
import { colors, radius, type } from '@/theme';

/** 지원 분야·과목 선택 상태. 분야를 바꾸면 그 분야의 추천 과목으로 다시 채웁니다. */
export function useStudyPlanDraft(initial: StudyPlan | null) {
  const [track, setTrack] = useState<ExamTrack | null>(initial?.track ?? null);
  const [subjectIds, setSubjectIds] = useState<SubjectId[]>(initial?.subjectIds ?? []);

  const selectTrack = (next: ExamTrack) => {
    if (next === track) return;
    setTrack(next);
    setSubjectIds(getExamTrack(next).recommended);
  };

  const toggleSubject = (id: SubjectId) =>
    setSubjectIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const plan: StudyPlan | null = track && subjectIds.length ? { track, subjectIds } : null;
  return { track, subjectIds, selectTrack, toggleSubject, plan };
}

export function TrackPicker({ value, onChange }: { value: ExamTrack | null; onChange: (track: ExamTrack) => void }) {
  return (
    <View style={{ gap: 10 }} accessibilityRole="radiogroup">
      {EXAM_TRACKS.map((t) => {
        const selected = value === t.id;
        return (
          <Pressable
            key={t.id}
            onPress={() => onChange(t.id)}
            accessibilityRole="radio"
            accessibilityLabel={`${t.name} (${t.fullName})`}
            accessibilityState={{ checked: selected }}
            style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && { opacity: 0.8 }]}>
            <View style={[styles.trackIcon, selected && { backgroundColor: colors.primary }]}>
              <Ionicons name={t.icon} size={22} color={selected ? colors.white : colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={type.h3}>
                {t.name} <Text style={styles.fullName}>({t.fullName})</Text>
              </Text>
              <Text style={type.caption}>{t.description}</Text>
            </View>
            <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? colors.primary : colors.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function SubjectPicker({
  track,
  selected,
  onToggle,
}: {
  track: ExamTrack | null;
  selected: SubjectId[];
  onToggle: (id: SubjectId) => void;
}) {
  const recommended = track ? getExamTrack(track).recommended : [];
  return (
    <View style={{ gap: 10 }}>
      {SUBJECTS.map((s) => {
        const checked = selected.includes(s.id);
        const pastCount = getQuestions({ subjectId: s.id, type: 'past' }).filter((q) => !q.sample).length;
        return (
          <Pressable
            key={s.id}
            onPress={() => onToggle(s.id)}
            accessibilityRole="checkbox"
            accessibilityLabel={s.name}
            accessibilityState={{ checked }}
            style={({ pressed }) => [styles.option, checked && { borderColor: s.color, backgroundColor: s.softColor }, pressed && { opacity: 0.8 }]}>
            <View style={[styles.subjectIcon, { backgroundColor: checked ? s.color : s.softColor }]}>
              <Ionicons name={s.icon} size={20} color={checked ? colors.white : s.color} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.nameRow}>
                <Text style={type.h3}>{s.name}</Text>
                {recommended.includes(s.id) ? <Badge label="추천" color={colors.primary} bg={colors.primarySoft} /> : null}
              </View>
              <Text style={type.caption}>
                {s.description}
                {pastCount ? ` · 기출 ${pastCount}문항` : ' · 샘플 문항만 있음'}
              </Text>
            </View>
            <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={checked ? s.color : colors.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** "공채 · 소방학개론 외 2과목" 같은 요약 문구 */
export function studyPlanSummary(plan: StudyPlan | null): string {
  if (!plan) return '설정 안 함';
  const names = SUBJECTS.filter((s) => plan.subjectIds.includes(s.id)).map((s) => s.name);
  const subjects = names.length > 1 ? `${names[0]} 외 ${names.length - 1}과목` : (names[0] ?? '과목 없음');
  return `${getExamTrack(plan.track).name} · ${subjects}`;
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  trackIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  subjectIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fullName: { fontSize: 13, fontWeight: '500', color: colors.textSub },
});
