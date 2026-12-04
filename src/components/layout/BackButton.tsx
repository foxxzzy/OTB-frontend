import { useNavigation } from '@react-navigation/native';
import { Pressable } from 'react-native';

import { Chevron } from '@/components/ui/Chevron';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/styles';
import { useWorkspace } from '@/features/club/WorkspaceProvider';

interface BackButtonProps {
  label?: string;
  /** Defaults to going back, or to Home when there is no history (e.g. a deep link). */
  onPress?: () => void;
  /** "Cancel"-style buttons have no chevron and use the secondary colour. */
  variant?: 'back' | 'plain';
}

export function BackButton({ label = 'Back', onPress, variant = 'back' }: BackButtonProps) {
  const navigation = useNavigation();
  const {mode} = useWorkspace();
  const { colors } = useTheme();
  const textColor = variant === 'back' ? colors.ink : colors.copper;

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else if(mode==='club') navigation.navigate('ClubWorkspace',{screen:'ManagementHome'});
    else navigation.navigate('MainTabs', { screen: 'Home' });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress ?? goBack}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 48,
        paddingVertical: 8,
        paddingHorizontal: 8,
        opacity: pressed ? 0.5 : 1,
      })}
    >
      {variant === 'back' && <Chevron direction="left" size={9} strokeWidth={1.8} color={colors.copper} />}
      <Text variant="bodyStrong" color={textColor} style={{ fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );
}
