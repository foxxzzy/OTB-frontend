import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Text } from '@/components/ui/Text';
import { SAMPLE_GAME_PLIES } from '@/mocks/sampleGamePlies';
import { movesToReview } from '@/mocks/scan'; // Replace with the scanning service result.
import { layout } from '@/styles';

import { ManualMoveEntry } from './components/ManualMoveEntry';
import { MoveCandidates } from './components/MoveCandidates';
import { ReviewProgress } from './components/ReviewProgress';
import { ScoresheetCrop } from './components/ScoresheetCrop';

// Crop, position, two candidates. Three taps, not forty.
export function MoveReviewScreen() {
  const navigation = useNavigation();
  const [index, setIndex] = useState(0);
  const item = movesToReview[index];
  const plies = SAMPLE_GAME_PLIES;

  // Choices are not recorded anywhere yet; resolving just advances the flow.
  const resolveMove = () => {
    if (index < movesToReview.length - 1) setIndex(index + 1);
    else navigation.navigate('ConfirmGame');
  };

  const header = (
    <ScreenHeader
      backLabel="Cancel"
      backVariant="plain"
      title={
        <Text variant="mono" tone="muted">
          {index + 1} of {movesToReview.length}
        </Text>
      }
    />
  );

  return (
    <Screen header={header} width="focused">
      <ReviewProgress total={movesToReview.length} current={index} />
      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 22 }}>
        <Text variant="headline" accessibilityRole="header">
          {item.heading}
        </Text>
        <Text variant="detail" tone="muted" style={{ marginTop: 6 }}>
          {item.reason}
        </Text>
      </View>
      <ScoresheetCrop writtenText={item.writtenText} page={item.page} />
      <MoveCandidates item={item} plies={plies} onChoose={resolveMove} />
      <ManualMoveEntry onSubmit={resolveMove} />
    </Screen>
  );
}
