import { useNavigation } from '@react-navigation/native';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { CameraIcon, PlusIcon } from '@/components/ui/icons';
import { ScanComingSoonButton } from '@/features/scanning/components/ScanComingSoonButton';
import { SCANNING_AVAILABLE } from '@/features/scanning/scanningAvailability';
import { layout } from '@/styles';

/** Keep the two related recording actions together, with manual entry first. */
export function ScanGameButton({ style,showScan=true }: { style?: StyleProp<ViewStyle>;showScan?:boolean }) {
  const navigation = useNavigation();

  return (
    <View style={[{ paddingHorizontal: layout.screenGutter, gap: 10 }, style]}>
      <Button testID="home-add-game" label="Add a game" size="large" onPress={() => navigation.navigate('GameEditor')}
        leadingIcon={(color) => <PlusIcon color={color} />} />
      {showScan && (SCANNING_AVAILABLE ? <Button label="Scan a scoresheet" variant="secondary" size="large"
        onPress={() => navigation.navigate('Camera')} leadingIcon={(color) => <CameraIcon color={color} />} /> : <ScanComingSoonButton />)}
    </View>
  );
}
