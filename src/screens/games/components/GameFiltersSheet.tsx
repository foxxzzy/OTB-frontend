import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import type { SegmentOption } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import type { GameFilters } from '@/features/games/filterGames';
import { pluralize } from '@/utils/pluralize';

import { COLOUR_OPTIONS, OUTCOME_OPTIONS } from '../gameFilterOptions';

interface GameFiltersSheetProps {
  visible: boolean;
  onClose: () => void;
  filters: GameFilters;
  /** Opening families present in the user's games. */
  openingOptions: SegmentOption<GameFilters['openingFamily']>[];
  resultCount: number;
  onChangeFilters: (changes: Partial<GameFilters>) => void;
  onClear: () => void;
}

export function GameFiltersSheet({ visible, onClose, filters, openingOptions, resultCount, onChangeFilters, onClear }: GameFiltersSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filters"
      headerAction={<Button variant="link" label="Clear all" onPress={onClear} />}
    >
      <FilterGroup label="Colour" options={COLOUR_OPTIONS} value={filters.colour} onChange={(colour) => onChangeFilters({ colour })} />
      {openingOptions.length > 1 && (
        <FilterGroup
          label="Opening"
          options={openingOptions}
          value={filters.openingFamily}
          onChange={(openingFamily) => onChangeFilters({ openingFamily })}
        />
      )}
      <FilterGroup label="Result" options={OUTCOME_OPTIONS} value={filters.outcome} onChange={(outcome) => onChangeFilters({ outcome })} />
      <Button label={`Show ${pluralize(resultCount, 'game')}`} onPress={onClose} style={{ marginTop: 22 }} />
    </BottomSheet>
  );
}

interface FilterGroupProps<T extends string> {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

function FilterGroup<T extends string>({ label, options, value, onChange }: FilterGroupProps<T>) {
  return (
    <View style={{ marginTop: 16 }}>
      <Text variant="sectionLabel" tone="muted" style={{ fontSize: 12.5, marginBottom: 9 }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {options.map((option) => (
          <Chip key={option.value} label={option.label} selected={option.value === value} onPress={() => onChange(option.value)} />
        ))}
      </View>
    </View>
  );
}
