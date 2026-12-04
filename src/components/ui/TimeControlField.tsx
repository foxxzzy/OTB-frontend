import { useState } from 'react';
import { View } from 'react-native';
import { Button } from './Button';
import { Chip } from './Chip';
import { Text } from './Text';
import { TextField } from './TextField';
import { parseTimeControlInputs } from '@/features/club/clubEventForm';
import { useTheme } from '@/styles';

const PRESETS = [{ value: '3+0', label: '3 + 0' }, { value: '10+0', label: '10 min' },
  { value: '15+10', label: '15 + 10' }, { value: '75+10', label: '75 + 10' }];

export function TimeControlField({ value, onChange, disabled = false }: {
  value: string | null; onChange: (value: string | null) => void; disabled?: boolean;
}) {
  const { colors } = useTheme();
  const [custom, setCustom] = useState(false);
  const [minutes, setMinutes] = useState('');
  const [bonus, setBonus] = useState('');
  const [error, setError] = useState('');
  return <View style={{ gap: 10 }}>
    <Text variant="bodyStrong">Time control <Text variant="caption" tone="muted">optional</Text></Text>
    <Text variant="caption" tone="muted">Minutes + bonus seconds per move</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Chip label="Not set" selected={value === null} onPress={() => { if (!disabled) { onChange(null); setCustom(false); } }} />
      {PRESETS.map(preset => <Chip key={preset.value} label={preset.label} selected={value === preset.value}
        onPress={() => { if (!disabled) { onChange(preset.value); setCustom(false); } }} />)}
    </View>
    <Button label={value && !PRESETS.some(p => p.value === value) ? `Custom · ${value}` : 'Custom time control'} variant="secondary" disabled={disabled}
      onPress={() => { const parts = value?.split('+'); setMinutes(parts?.[0] ?? ''); setBonus(parts?.[1] ?? ''); setError(''); setCustom(true); }} />
    {custom && <View style={{ padding: 14, gap: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><TextField label="Minutes" keyboardType="number-pad" value={minutes} onChangeText={setMinutes} maxLength={3} editable={!disabled} /></View>
        <View style={{ flex: 1 }}><TextField label="Bonus seconds" labelHint="optional" keyboardType="number-pad" value={bonus} onChangeText={setBonus} maxLength={3} placeholder="0" editable={!disabled} /></View>
      </View>
      {error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
      <Button label="Use this time control" disabled={disabled} onPress={() => {
        try { onChange(parseTimeControlInputs(minutes, bonus)); setCustom(false); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Check the time control.'); }
      }} />
      <Button label="Cancel custom time" variant="link" disabled={disabled} onPress={() => setCustom(false)} />
    </View>}
  </View>;
}
