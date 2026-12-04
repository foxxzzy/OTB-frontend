import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { RatingSectionDraft } from '@/features/club/clubEventForm';
import type { EventRatingSystem } from '@/features/tournaments/tournamentTypes';

export function EventRatingFields({ status, systems, sections, onRating, onSections, disabled }: {
  status: 'unknown' | 'unrated' | 'rated'; systems: EventRatingSystem[]; sections: RatingSectionDraft[];
  onRating: (status: 'unknown' | 'unrated' | 'rated', systems: EventRatingSystem[]) => void;
  onSections: (value: RatingSectionDraft[]) => void; disabled: boolean;
}) {
  const selected = status !== 'rated' ? status : systems.length > 1 ? 'both' : systems[0];
  const edit = (sectionIndex: number, ruleIndex: number, patch: Partial<RatingSectionDraft['rules'][number]>) => {
    onSections(sections.map((section, i) => i === sectionIndex ? { ...section,
      rules: section.rules.map((rule, j) => j === ruleIndex ? { ...rule, ...patch } : rule) } : section));
  };
  return <View style={{ gap: 12 }}>
    <Text variant="bodyStrong">Rated by <Text variant="caption" tone="muted">optional</Text></Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {[['unknown', 'Not specified'], ['unrated', 'Unrated'], ['ECF', 'ECF'], ['FIDE', 'FIDE'], ['both', 'ECF & FIDE']].map(([key, label]) =>
        <Chip key={key} label={label} selected={selected === key} onPress={() => {
          if (disabled) return;
          if (key === 'unknown' || key === 'unrated') onRating(key, []);
          else onRating('rated', key === 'both' ? ['ECF', 'FIDE'] : [key as EventRatingSystem]);
        }} />)}
    </View>
    {sections.map((section, i) => <View key={i} style={{ gap: 10 }}>
      <Text variant="bodyStrong">{section.name}</Text>
      {section.rules.map((rule, j) => <View key={j} style={{ gap: 8 }}>
        <SegmentedControl fill value={rule.system} options={[{ value: 'ECF', label: 'ECF rating' }, { value: 'FIDE', label: 'FIDE rating' }]}
          onChange={system => { if (!disabled) edit(i, j, { system }); }} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><TextField label="Minimum rating" labelHint="optional" keyboardType="number-pad" value={rule.min} onChangeText={min => edit(i, j, { min })} editable={!disabled} maxLength={4} /></View>
          <View style={{ flex: 1 }}><TextField label="Maximum rating" labelHint="optional" keyboardType="number-pad" value={rule.max} onChangeText={max => edit(i, j, { max })} editable={!disabled} maxLength={4} /></View>
        </View>
        <Button label="Remove rating limit" variant="link" disabled={disabled} onPress={() => onSections(sections.map((s, index) => index === i ? { ...s, rules: s.rules.filter((_, index) => index !== j) } : s).filter(s => s.rules.length))} />
      </View>)}
    </View>)}
    <Button label="Add rating requirement" variant="secondary" disabled={disabled || (sections[0]?.rules.length ?? 0) >= 2} onPress={() => {
      const rule = { system: sections[0]?.rules[0]?.system === 'ECF' ? 'FIDE' as const : 'ECF' as const, min: '', max: '' };
      onSections(sections.length ? sections.map((section, i) => i === 0 ? { ...section, rules: [...section.rules, rule] } : section) : [{ name: 'Entry requirements', rules: [rule] }]);
    }} />
  </View>;
}
