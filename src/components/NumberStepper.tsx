import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/theme';

/** 플랫폼 공통 숫자 선택기 (시간·날짜 입력용) */
export function NumberStepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format = (v) => String(v),
  wrap = false,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  wrap?: boolean;
}) {
  const change = (delta: number) => {
    let next = value + delta;
    if (next > max) next = wrap ? min : max;
    if (next < min) next = wrap ? max - ((max - min) % step) : min;
    onChange(next);
  };
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable accessibilityLabel={`${label} 줄이기`} onPress={() => change(-step)} style={styles.btn} hitSlop={6}>
          <Ionicons name="remove" size={18} color={colors.text} />
        </Pressable>
        <Text style={styles.value}>{format(value)}</Text>
        <Pressable accessibilityLabel={`${label} 늘리기`} onPress={() => change(step)} style={styles.btn} hitSlop={6}>
          <Ionicons name="add" size={18} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSub },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  value: { minWidth: 44, textAlign: 'center', fontSize: 20, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
});
