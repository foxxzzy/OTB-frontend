import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { scanProblem } from '@/mocks/scan'; // Replace with the scanning service result.
import { useTheme } from '@/styles';

import { BlurredPagePreview } from './components/BlurredPagePreview';

export function ScanProblemScreen() {
  const navigation = useNavigation();
  const showToast = useToast();
  const { colors } = useTheme();
  const problem = scanProblem;

  return (
    <FocusedScreen
      topSpacing={70}
      actions={
        <>
          <Button label="Retake photo" onPress={() => navigation.navigate('Camera')} />
          <Button variant="secondary" label="Adjust crop" onPress={() => showToast('Crop handles are not built yet')} />
          <Button
            variant="ghost"
            label={`Keep the ${problem.movesKept} moves we have`}
            onPress={() => navigation.navigate('MoveReview')}
          />
        </>
      }
    >
      <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="rowTitle" tone="warning" style={{ fontSize: 20, lineHeight: 24 }}>
          !
        </Text>
      </View>
      <Text variant="screenTitle" accessibilityRole="header" style={{ marginTop: 20 }}>
        {problem.title}
      </Text>
      <Text variant="body" tone="secondary" style={{ marginTop: 10, maxWidth: 320 }}>
        {problem.description}
      </Text>
      <BlurredPagePreview note={problem.unreadableNote} />
    </FocusedScreen>
  );
}
