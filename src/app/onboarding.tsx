import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SubjectPicker, TrackPicker, useStudyPlanDraft } from '@/components/studyPlan';
import { Button, Screen } from '@/components/ui';
import { useAuth } from '@/services/auth';
import { useSettingsStore } from '@/stores/settings';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

/** 로그인 직후 한 번: 지원 분야(공채·경채) → 공부 과목 선택. 저장하면 홈으로 이동합니다. */
export default function OnboardingScreen() {
  const { user } = useAuth();
  const setStudyPlan = useSettingsStore((s) => s.setStudyPlan);
  const draft = useStudyPlanDraft(null);
  const [step, setStep] = useState<1 | 2>(1);

  const finish = () => {
    if (!draft.plan) return;
    setStudyPlan(draft.plan);
    toast('준비 완료! 오늘도 합격에 한 걸음 🔥');
  };

  return (
    <Screen topInset>
      <View style={styles.steps}>
        {[1, 2].map((n) => (
          <View key={n} style={[styles.step, n <= step && styles.stepOn]} />
        ))}
        <Text style={type.caption}>{step} / 2</Text>
      </View>

      {step === 1 ? (
        <>
          <View style={styles.head}>
            <Text style={type.h1}>{user ? `${user.nickname}님, ` : ''}어떤 시험을 준비하나요?</Text>
            <Text style={type.bodySub}>지원 분야에 맞는 과목을 추천해 드려요. 나중에 MY에서 언제든 바꿀 수 있어요.</Text>
          </View>
          <TrackPicker value={draft.track} onChange={draft.selectTrack} />
          <Button title="다음" disabled={!draft.track} onPress={() => setStep(2)} />
        </>
      ) : (
        <>
          <View style={styles.head}>
            <Text style={type.h1}>공부할 과목을 골라주세요</Text>
            <Text style={type.bodySub}>고른 과목만 홈·학습·모의고사에 보여요. 여러 과목을 고를 수 있어요.</Text>
          </View>
          <SubjectPicker track={draft.track} selected={draft.subjectIds} onToggle={draft.toggleSubject} />
          <View style={{ gap: 8 }}>
            <Button title={draft.subjectIds.length ? `${draft.subjectIds.length}과목으로 시작하기` : '과목을 골라주세요'} disabled={!draft.plan} onPress={finish} />
            <Button title="이전" variant="ghost" onPress={() => setStep(1)} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  step: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.divider },
  stepOn: { backgroundColor: colors.primary },
  head: { gap: 8, paddingVertical: 8 },
});
