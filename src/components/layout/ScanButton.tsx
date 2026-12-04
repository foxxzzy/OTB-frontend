import { useNavigation } from '@react-navigation/native';
import { Pressable } from 'react-native';

import { CameraIcon, PlusIcon } from '@/components/ui/icons';
import { SCANNING_AVAILABLE } from '@/features/scanning/scanningAvailability';
import { makeStyles, useTheme } from '@/styles';

/**
 * Floating action shown on tab screens other than Home: scan a game, or add
 * one by hand while scanning isn't available.
 */
export function ScanButton() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={SCANNING_AVAILABLE ? 'Scan game' : 'Add a game'}
      onPress={() => navigation.navigate(SCANNING_AVAILABLE ? 'Camera' : 'GameEditor')}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors.accentPressed }]}
    >
      {SCANNING_AVAILABLE ? <CameraIcon color={colors.onAccent} size={22} /> : <PlusIcon color={colors.onAccent} size={22} />}
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  button: {
    position: 'absolute',
    right: 18,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0B09',
    shadowOpacity: 0.26,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
}));
