import { useState } from 'react';
import { Keyboard, Platform, Pressable } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useTheme } from '@/styles';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Text } from './Text';
import {FormField} from './FormField';
import { constrainPickerDate, dateFieldBounds, dateFieldLabel, pickerDate, pickerValue, type DateFieldProps } from './dateFieldValue';

/** Calendar dates stay calendar dates; event times are always shown in UK time. */
export function DateField({ label, labelHint, value, onChange, mode = 'date', disabled = false, clearable = false, maximum,minimum,allowPast=false,error,fieldRef,required }: DateFieldProps) {
  const { colors,scheme } = useTheme();
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState(() => pickerDate(value, mode));
  const timeZoneName = mode === 'date' ? 'UTC' : 'Europe/London';
  const bounds=dateFieldBounds(mode,minimum,maximum,allowPast);
  const maximumDate = bounds.maximum ? pickerDate(bounds.maximum, mode) : undefined;
  const minimumDate = bounds.minimum ? pickerDate(bounds.minimum, mode) : undefined;
  const commit = (date: Date) => {
    if (!date || !Number.isFinite(date.getTime())) return;
    const selected=constrainPickerDate(date,mode,minimum,maximum,allowPast);
    if(selected)onChange(pickerValue(selected,mode));
  };
  const open = () => {
    const current=dateFieldBounds(mode,minimum,maximum,allowPast);
    if (disabled || current.empty) return;
    Keyboard.dismiss();
    const initial = constrainPickerDate(pickerDate(value,mode),mode,minimum,maximum,allowPast)!;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: initial, mode: 'date', timeZoneName,
        maximumDate:current.maximum?pickerDate(current.maximum,mode):undefined,minimumDate:current.minimum?pickerDate(current.minimum,mode):undefined,
        display: 'calendar', positiveButton: { label: mode === 'datetime' ? 'Next: time' : 'Choose date' },
        onValueChange: (_event, date) => {
          if (!date || !Number.isFinite(date.getTime())) return;
          if (mode === 'date') { commit(date); return; }
          const time=constrainPickerDate(date,mode,minimum,maximum,allowPast);
          if(!time)return;
          DateTimePickerAndroid.open({ value: time, mode: 'time', timeZoneName, is24Hour: true,
            display: 'clock', positiveButton: { label: 'Choose time' },
            onValueChange: (_timeEvent, time) => commit(time),
          });
        },
      });
    } else { setDraft(initial); setVisible(true); }
  };
  return <FormField error={error} fieldRef={fieldRef} highlight={false} style={{minWidth:0}}>
    <Text variant="footnote" tone={error?'loss':'muted'}>{label}{required && <Text tone="loss"> *</Text>}{labelHint ? ` · ${labelHint}` : ''}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${dateFieldLabel(value, mode)}`}
      accessibilityHint={mode === 'date' ? 'Opens the date picker' : 'Opens the date and time picker in UK time'}
      accessibilityState={{ disabled:disabled || bounds.empty }} disabled={disabled || bounds.empty} onPress={open}
      style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 13, paddingVertical: 12, borderWidth: 1,
        borderRadius: 10, borderColor: error?colors.loss:colors.hairline, backgroundColor: pressed ? colors.chip : colors.surface,
        opacity: disabled || bounds.empty ? 0.5 : 1, flexDirection: 'row', alignItems: 'center', gap: 10 })}>
      <Text variant="bodyStrong" tone={value ? 'primary' : 'muted'} style={{ flex: 1 }}>{dateFieldLabel(value, mode)}</Text>
      <Text variant="caption" tone="copper">{value ? 'Change' : 'Choose'}</Text>
    </Pressable>
    {clearable && value ? <Button label={`Clear ${label.toLowerCase()}`} variant="link" size="small" disabled={disabled} onPress={() => onChange('')} /> : null}
    {visible && <BottomSheet visible title={label} onClose={() => setVisible(false)}>
      <DateTimePicker value={draft} mode={mode} display="spinner" locale="en-GB" timeZoneName={timeZoneName}
        maximumDate={maximumDate} minimumDate={minimumDate} themeVariant={scheme} accentColor={colors.focus} textColor={colors.ink} onValueChange={(_event, date) => { if (date && Number.isFinite(date.getTime())) setDraft(date); }} />
      <Button label="Done" onPress={() => { commit(draft); setVisible(false); }} />
      <Button label="Cancel" variant="ghost" onPress={() => setVisible(false)} />
    </BottomSheet>}
  </FormField>;
}
