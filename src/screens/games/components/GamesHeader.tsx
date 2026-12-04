import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ToggleButton } from '@/components/ui/ToggleButton';
import type { GameFilters } from '@/features/games/filterGames';
import { layout } from '@/styles';

import { OUTCOME_OPTIONS } from '../gameFilterOptions';

interface GamesHeaderProps {
  onAddGame: () => void;
  filters: GameFilters;
  activeSheetFilterCount: number;
  onChangeFilters: (changes: Partial<GameFilters>) => void;
  onOpenFilters: () => void;
}

export function GamesHeader({ onAddGame, filters, activeSheetFilterCount, onChangeFilters, onOpenFilters }: GamesHeaderProps) {

  return (
    <View>
      <View style={styles.titleRow}>
        <Text variant="screenTitle" accessibilityRole="header">
          Games
        </Text>
          <Button variant="link" label="Add game" onPress={onAddGame} />
      </View>

      <View style={styles.search}>
        <TextField
          size="compact"
          placeholder="Search opponent, event or opening"
          value={filters.query}
          onChangeText={(query) => onChangeFilters({ query })}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>

      <View style={styles.filterRow}>
        <SegmentedControl
          options={OUTCOME_OPTIONS}
          value={filters.outcome}
          onChange={(outcome) => onChangeFilters({ outcome })}
          emphasis="accent"
          fill
          style={styles.segment}
        />
        <ToggleButton
          label={activeSheetFilterCount > 0 ? `Filters · ${activeSheetFilterCount}` : 'Filters'}
          isActive={activeSheetFilterCount > 0}
          onPress={onOpenFilters}
          role="button"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenGutter,
  },
  search: {
    paddingHorizontal: layout.screenGutter,
    paddingTop: 16,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: layout.screenGutter,
    paddingTop: 14,
    paddingBottom: 12,
  },
  segment: {
    flex: 1,
    minWidth: 0,
  },
});
