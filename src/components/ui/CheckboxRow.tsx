import { Pressable, View } from 'react-native';
import { useTheme } from '@/styles';
import { CheckIcon } from './icons';
import { Text } from './Text';

export function CheckboxRow({ label, checked, disabled = false, onPress }: {
  label: string; checked: boolean; disabled?: boolean; onPress: () => void;
}) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => ({ minHeight: 48, padding: 12, borderRadius: 10,
      flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1,
      borderColor: checked ? colors.copper : colors.hairline,
      backgroundColor: checked ? colors.copperTint : pressed ? colors.chip : colors.surface, opacity: disabled ? 0.5 : 1 })}>
    <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
      borderColor: checked ? colors.copper : colors.muted, backgroundColor: checked ? colors.copper : 'transparent' }}>
      {checked && <CheckIcon color={colors.onCopper} size={15} />}
    </View>
    <Text variant="bodyStrong" style={{ flex: 1 }}>{label}</Text>
    {checked && <Text variant="caption" tone="copper">Selected</Text>}
  </Pressable>;
}
