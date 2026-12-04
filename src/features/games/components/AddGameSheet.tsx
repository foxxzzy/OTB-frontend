import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { CameraIcon } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';

interface AddGameSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * The first step of adding a game. With a scoresheet, the game is scanned so
 * its moves can be read; without one, only the details and result are recorded.
 */
export function AddGameSheet({ visible, onClose }: AddGameSheetProps) {
  const navigation = useNavigation();

  const go = (route: 'Camera' | 'GameEditor') => {
    onClose();
    navigation.navigate(route);
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Do you have the scoresheet?">
      <Text variant="body" tone="secondary" style={{ marginTop: 6 }}>
        Scanning it gives us the moves, so the game can be replayed and analysed.
      </Text>
      <View style={{ gap: 8, marginTop: 20 }}>
        <Button label="Yes, scan it" onPress={() => go('Camera')} leadingIcon={(color) => <CameraIcon color={color} />} />
        <Button variant="secondary" label="No, enter it by hand" onPress={() => go('GameEditor')} />
      </View>
      <Text variant="caption" tone="muted" style={{ marginTop: 12 }}>
        Without the moves we can only record the result and details. You can add a PGN or scan the scoresheet later.
      </Text>
    </BottomSheet>
  );
}
