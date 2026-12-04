import { View } from 'react-native';

import { LoadingState } from '@/components/ui/LoadingState';
import {layout} from '@/styles';
import { useTheme } from '@/styles';

/** Full-screen placeholder shown while the app restores its state on launch. */
export function LoadingScreen() {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel="Loading"
      style={{ flex: 1, paddingHorizontal:layout.screenGutter,paddingTop:48, backgroundColor: colors.background }}
    >
      <LoadingState inset={false} variant="dashboard" label="Loading your app"/>
    </View>
  );
}
