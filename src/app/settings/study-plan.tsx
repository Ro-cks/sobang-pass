import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { SubjectPicker, TrackPicker, useStudyPlanDraft } from '@/components/studyPlan';
import { Button, Notice, Screen } from '@/components/ui';
import { scheduleDailyQuiz } from '@/lib/notifications';
import { useSettingsStore } from '@/stores/settings';
import { toast } from '@/stores/toast';
import { type } from '@/theme';

export default function StudyPlanSettingsScreen() {
  const studyPlan = useSettingsStore((s) => s.studyPlan);
  const setStudyPlan = useSettingsStore((s) => s.setStudyPlan);
  const draft = useStudyPlanDraft(studyPlan);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!draft.plan) return;
    setSaving(true);
    try {
      setStudyPlan(draft.plan);
      // 퀴즈 알림 과목도 바뀌었으니 예약된 알림을 다시 채웁니다.
      const { reminder } = useSettingsStore.getState();
      if (reminder.enabled) await scheduleDailyQuiz(reminder).catch(() => undefined);
      toast('지원 분야와 공부 과목을 저장했어요');
      // 웹에서 주소로 바로 들어온 경우처럼 돌아갈 화면이 없으면 MY로 보냅니다.
      if (router.canGoBack()) router.back();
      else router.replace('/my');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={{ gap: 10 }}>
        <Text style={type.h2}>지원 분야</Text>
        <TrackPicker value={draft.track} onChange={draft.selectTrack} />
      </View>
      <View style={{ gap: 10 }}>
        <Text style={type.h2}>공부 과목</Text>
        <SubjectPicker track={draft.track} selected={draft.subjectIds} onToggle={draft.toggleSubject} />
      </View>
      <Notice text="지원 분야를 바꾸면 추천 과목으로 다시 채워져요. 고른 과목만 홈·학습·모의고사에 보이고, 퀴즈 알림 과목도 같이 바뀌어요. 학습 기록은 그대로 남아요." />
      <Button title="저장" onPress={save} loading={saving} disabled={!draft.plan} />
    </Screen>
  );
}
