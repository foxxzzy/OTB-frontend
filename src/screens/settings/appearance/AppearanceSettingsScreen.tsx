import { View } from 'react-native';

import { ChoiceRow } from '@/components/ui/ChoiceRow';
import { ChessBoard, STARTING_FEN } from '@/features/chessboard';
import { layout, useAppearance, type AppearancePreference } from '@/styles';

import { SettingsGroup } from '../components/SettingsGroup';
import { SettingsPage } from '../components/SettingsPage';
import { APPEARANCE_DESCRIPTIONS, APPEARANCE_LABELS } from './appearanceOptions';

const OPTIONS: AppearancePreference[] = ['system', 'light', 'dark'];

// Theme switching works (in memory only). Board and piece themes are shown
// as a preview; choosing between them arrives with more Chessground themes.
export function AppearanceSettingsScreen() {
  const { appearance, setAppearance } = useAppearance();

  return (
    <SettingsPage title="Appearance" intro="Choose how OTB looks. Changes apply straight away.">
      <SettingsGroup title="Theme">
        {OPTIONS.map((option) => (
          <ChoiceRow
            key={option}
            label={APPEARANCE_LABELS[option]}
            description={APPEARANCE_DESCRIPTIONS[option]}
            selected={option === appearance}
            onPress={() => setAppearance(option)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup title="Board" note="Walnut board with Lichess cburnett pieces. More board and piece styles are planned.">
        <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 4 }}>
          <View style={{ width: 180 }}>
            <ChessBoard fen={STARTING_FEN} showCoordinates={false} accessibilityLabel="Board style preview" />
          </View>
        </View>
      </SettingsGroup>
    </SettingsPage>
  );
}
