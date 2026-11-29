import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { NumberStepper } from '@/components/NumberStepper';
import { Button, Card, Notice, Screen } from '@/components/ui';
import { dateKey, formatDday, formatKoreanDate, parseDateKey } from '@/lib/date';
import { useSettingsStore } from '@/stores/settings';
import { toast } from '@/stores/toast';
import { colors, radius, type } from '@/theme';

const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();

export default function ExamDateScreen() {
  const { examDate, examTitle, setExam } = useSettingsStore();
  const initial = examDate ? parseDateKey(examDate) : new Date(new Date().getFullYear() + 1, 2, 15);
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth() + 1);
  const [day, setDay] = useState(initial.getDate());
  const [title, setTitle] = useState(examTitle);

  const maxDay = daysInMonth(year, month);
  const safeDay = Math.min(day, maxDay);
  const key = dateKey(new Date(year, month - 1, safeDay));
  const thisYear = new Date().getFullYear();

  return (
    <Screen>
      <Card style={{ gap: 16 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={styles.dday}>{formatDday(key)}</Text>
          <Text style={type.bodySub}>{formatKoreanDate(key)}</Text>
        </View>
        <View style={styles.steppers}>
          <NumberStepper label="년" value={year} min={thisYear} max={thisYear + 3} onChange={setYear} />
          <NumberStepper label="월" value={month} min={1} max={12} wrap onChange={setMonth} />
          <NumberStepper label="일" value={safeDay} min={1} max={maxDay} wrap onChange={setDay} />
        </View>
      </Card>

      <Card style={{ gap: 8 }}>
        <Text style={type.h3}>시험 이름</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="예) 2027년 소방공무원 공채 필기"
          placeholderTextColor={colors.textMuted}
          maxLength={30}
          style={styles.input}
        />
      </Card>

      <Notice text="정확한 시험 일정은 소방청 및 시·도 소방본부의 채용 공고에서 꼭 확인하세요." />

      <View style={{ gap: 10 }}>
        <Button
          title="저장"
          onPress={() => {
            setExam(key, title);
            toast(`${formatDday(key)} · 시험일을 저장했어요`);
            router.back();
          }}
        />
        {examDate ? (
          <Button
            title="시험일 지우기"
            variant="ghost"
            onPress={() => {
              setExam(null);
              router.back();
            }}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dday: { fontSize: 40, fontWeight: '800', color: colors.primary, letterSpacing: -1 },
  steppers: { flexDirection: 'row', gap: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
});
