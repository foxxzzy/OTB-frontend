import { View } from 'react-native';

import { useTheme } from '@/styles';

import { CheckIcon } from './icons';

/** Small filled "success" tick. */
export function CheckBadge() {
  const { colors } = useTheme();
  return (
    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: colors.win, alignItems: 'center', justifyContent: 'center' }}>
      <CheckIcon color={colors.onWin} />
    </View>
  );
}
