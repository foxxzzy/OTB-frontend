import { StackActions, useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { Button } from '@/components/ui/Button';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { formatResult } from '@/features/games/gameOutcome';
import { scannedGameDraft } from '@/mocks/scan'; // Replace with the draft game from the scanning service.
import { useTheme } from '@/styles';
import { pluralize } from '@/utils/pluralize';

// Last look at the metadata, then the game is permanent. MOCK: the final
// validated save belongs to the Express BFF once scans are processed.
export function ConfirmGameScreen() {
  const navigation = useNavigation();
  const showToast = useToast();
  const { colors } = useTheme();
  const draft = scannedGameDraft;

  const saveGame = () => {
    showToast('Saving scanned games arrives with the scanning service');
    navigation.dispatch(StackActions.popToTop());
  };

  return (
    <FocusedScreen
      topSpacing={60}
      actions={
        <>
          <Button label="Save game" onPress={saveGame} />
          <Button variant="ghost" label="Check the moves again" onPress={() => navigation.goBack()} />
        </>
      }
    >
      <Text variant="eyebrow" tone="accent">
        ALL MOVES RESOLVED
      </Text>
      <Text variant="resultTitle" accessibilityRole="header" style={{ marginTop: 14 }}>
        Game ready
      </Text>

      <View style={{ marginTop: 26, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.hairlineFaint }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <View style={{ flexShrink: 1 }}>
            <Text variant="rowTitle" style={{ fontSize: 16 }}>
              {draft.white}
            </Text>
            <Text variant="rowTitle" style={{ fontSize: 16, marginTop: 6 }}>
              {draft.black}
            </Text>
          </View>
          <Text variant="statNumber">{formatResult(draft.result)}</Text>
        </View>
        <Text variant="detail" tone="muted" style={{ marginTop: 14 }}>
          {pluralize(draft.moveCount, 'move')} · {draft.opening}
        </Text>
      </View>

      <View style={{ marginTop: 22, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.hairlineFaint }}>
        {draft.details.map((detail, index) => (
          <KeyValueRow key={detail.label} label={detail.label} value={detail.value} isLast={index === draft.details.length - 1} />
        ))}
      </View>
    </FocusedScreen>
  );
}
