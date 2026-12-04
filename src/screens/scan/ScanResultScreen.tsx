import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { Button } from '@/components/ui/Button';
import { CheckBadge } from '@/components/ui/CheckBadge';
import { Text } from '@/components/ui/Text';
import { scanSummary } from '@/mocks/scan'; // Replace with the scanning service result.
import { useTheme } from '@/styles';
import { pluralize } from '@/utils/pluralize';

import { NeedsCheckingBadge } from './components/NeedsCheckingBadge';

// Framed as success: most moves ready, a few to check. No OCR language.
export function ScanResultScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const summary = scanSummary;

  const rows = [
    { label: 'Read clearly', value: summary.readClearly, icon: <CheckBadge /> },
    { label: 'Need checking', value: summary.needsChecking, icon: <NeedsCheckingBadge /> },
  ];

  return (
    <FocusedScreen
      topSpacing={60}
      actions={
        <>
          <Button label={`Review ${pluralize(summary.needsChecking, 'move')}`} onPress={() => navigation.navigate('MoveReview')} />
          <Button variant="ghost" label="Page 2 looks off — retake it" onPress={() => navigation.navigate('ScanProblem')} />
        </>
      }
    >
      <Text variant="eyebrow" tone="copper">
        SCAN COMPLETE
      </Text>
      <Text variant="resultTitle" accessibilityRole="header" style={{ marginTop: 14 }}>
        {summary.movesFound} moves found
      </Text>
      <View style={{ marginTop: 22, borderBottomWidth: 1, borderBottomColor: colors.hairlineFaint }}>
        {rows.map((row) => (
          <View
            key={row.label}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 13,
              borderTopWidth: 1,
              borderTopColor: colors.hairlineFaint,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              {row.icon}
              <Text variant="body" tone="secondary">
                {row.label}
              </Text>
            </View>
            <Text variant="monoLarge">{row.value}</Text>
          </View>
        ))}
      </View>
      <Text variant="body" tone="muted" style={{ marginTop: 20, maxWidth: 320, fontSize: 14 }}>
        {summary.explanation}
      </Text>
    </FocusedScreen>
  );
}
