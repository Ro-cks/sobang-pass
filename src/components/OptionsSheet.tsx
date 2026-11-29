import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/ui';
import { colors, radius, type } from '@/theme';

export interface SheetOption {
  label: string;
  icon: IconName;
  destructive?: boolean;
  onPress: () => void;
}

/** 아래에서 올라오는 선택 메뉴 (iOS/Android/웹 공통) */
export function OptionsSheet({
  visible,
  title,
  options,
  onClose,
}: {
  visible: boolean;
  title?: string;
  options: SheetOption[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기">
        <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]} onPress={() => undefined}>
          {title ? <Text style={[type.caption, styles.title]}>{title}</Text> : null}
          {options.map((o) => (
            <Pressable
              key={o.label}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                o.onPress();
              }}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.bg }]}>
              <Ionicons name={o.icon} size={20} color={o.destructive ? colors.danger : colors.text} />
              <Text style={[styles.optionText, o.destructive && { color: colors.danger }]}>{o.label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={onClose} style={styles.cancel} accessibilityRole="button">
            <Text style={[styles.optionText, { color: colors.textSub }]}>취소</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: 12,
    paddingHorizontal: 8,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  title: { textAlign: 'center', paddingVertical: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15, borderRadius: radius.md },
  optionText: { fontSize: 16, fontWeight: '600', color: colors.text },
  cancel: { alignItems: 'center', paddingVertical: 15, marginTop: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
