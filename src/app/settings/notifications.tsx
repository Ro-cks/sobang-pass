import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';

import { NumberStepper } from '@/components/NumberStepper';
import { Button, Card, Chip, Notice, Screen } from '@/components/ui';
import { type SubjectId } from '@/content';
import { alert } from '@/lib/confirm';
import { formatTime } from '@/lib/date';
import {
  cancelDailyQuiz,
  notificationsSupported,
  requestNotificationPermission,
  scheduleDailyQuiz,
  sendTestNotification,
} from '@/lib/notifications';
import { useMySubjects, useSettingsStore, type QuizReminder } from '@/stores/settings';
import { toast } from '@/stores/toast';
import { colors, type } from '@/theme';

export default function NotificationSettingsScreen() {
  const { reminder, setReminder } = useSettingsStore();
  const mySubjects = useMySubjects();
  const [draft, setDraft] = useState<QuizReminder>(() => ({
    ...reminder,
    // 공부 과목에서 뺀 과목은 퀴즈 과목에서도 뺍니다.
    subjectIds: reminder.subjectIds.filter((id) => mySubjects.some((s) => s.id === id)),
  }));
  const [saving, setSaving] = useState(false);

  const toggleSubject = (id: SubjectId) =>
    setDraft((d) => ({
      ...d,
      subjectIds: d.subjectIds.includes(id) ? d.subjectIds.filter((x) => x !== id) : [...d.subjectIds, id],
    }));

  const save = async () => {
    if (!draft.subjectIds.length) {
      alert('과목을 하나 이상 골라주세요');
      return;
    }
    setSaving(true);
    try {
      if (draft.enabled && notificationsSupported) {
        const granted = await requestNotificationPermission();
        if (!granted) {
          alert('알림 권한이 꺼져 있어요', '설정 앱에서 소방합격노트의 알림을 허용해주세요.');
          Linking.openSettings().catch(() => undefined);
          return;
        }
      }
      setReminder(draft);
      if (draft.enabled) {
        const count = await scheduleDailyQuiz(draft);
        toast(notificationsSupported ? `매일 ${formatTime(draft.hour, draft.minute)}에 알려드릴게요 (${count}일치 예약)` : '설정을 저장했어요');
      } else {
        await cancelDailyQuiz();
        toast('퀴즈 알림을 껐어요');
      }
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const preview = async () => {
    const granted = await requestNotificationPermission();
    if (!granted) {
      alert('알림 권한이 필요해요', '설정 앱에서 알림을 허용해주세요.');
      return;
    }
    await sendTestNotification(draft);
    toast('5초 뒤에 미리보기 알림이 와요. 홈 화면으로 나가서 확인해보세요.');
  };

  return (
    <Screen>
      {!notificationsSupported ? (
        <Notice tone="warning" text="웹 미리보기에서는 알림이 오지 않아요. iPhone·Android 앱에서 동작합니다." />
      ) : null}

      <Card style={{ gap: 6 }}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.h3}>매일 개념 퀴즈 알림</Text>
            <Text style={type.caption}>정해진 시간에 개념 설명을 보내드려요. 무엇에 대한 설명인지 맞혀보세요!</Text>
          </View>
          <Switch
            value={draft.enabled}
            onValueChange={(enabled) => setDraft((d) => ({ ...d, enabled }))}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.white}
          />
        </View>
      </Card>

      <Card style={[{ gap: 16 }, !draft.enabled && { opacity: 0.5 }]}>
        <Text style={type.h3}>알림 시간</Text>
        <Text style={styles.timePreview}>{formatTime(draft.hour, draft.minute)}</Text>
        <View style={styles.steppers}>
          <NumberStepper label="시" value={draft.hour} min={0} max={23} wrap onChange={(hour) => setDraft((d) => ({ ...d, hour }))} />
          <NumberStepper
            label="분"
            value={draft.minute}
            min={0}
            max={55}
            step={5}
            wrap
            format={(v) => String(v).padStart(2, '0')}
            onChange={(minute) => setDraft((d) => ({ ...d, minute }))}
          />
        </View>
        <View style={styles.presets}>
          {[
            [7, 0],
            [8, 0],
            [12, 30],
            [21, 0],
          ].map(([h, m]) => (
            <Chip
              key={`${h}:${m}`}
              label={formatTime(h, m)}
              selected={draft.hour === h && draft.minute === m}
              onPress={() => setDraft((d) => ({ ...d, hour: h, minute: m }))}
              color={colors.navy}
            />
          ))}
        </View>
      </Card>

      <Card style={[{ gap: 12 }, !draft.enabled && { opacity: 0.5 }]}>
        <Text style={type.h3}>퀴즈 과목</Text>
        <View style={styles.presets}>
          {mySubjects.map((s) => (
            <Chip key={s.id} label={s.name} selected={draft.subjectIds.includes(s.id)} color={s.color} onPress={() => toggleSubject(s.id)} />
          ))}
        </View>
      </Card>

      <View style={{ gap: 10 }}>
        <Button title="저장" onPress={save} loading={saving} />
        {notificationsSupported ? <Button title="알림 미리보기 (5초 뒤)" variant="outline" icon="notifications-outline" onPress={preview} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timePreview: { fontSize: 36, fontWeight: '800', color: colors.text, textAlign: 'center', fontVariant: ['tabular-nums'] },
  steppers: { flexDirection: 'row', gap: 12 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
