import { useId, useRef, useState } from 'react';
import { fontFamily, useTheme } from '@/styles';
import { Button } from './Button';
import { browserDateValue, dateFieldBounds, parseBrowserDate, pickerDate, type DateFieldProps } from './dateFieldValue';
import {FormField} from './FormField';

export function DateField({ label, labelHint, value, onChange, mode = 'date', disabled = false, clearable = false, maximum,minimum,allowPast=false,error:validationError,fieldRef,required }: DateFieldProps) {
  const { colors } = useTheme();
  const id = useId();
  const [error, setError] = useState('');
  const input=useRef<HTMLInputElement>(null);
  const message=validationError || error;
  const bounds=dateFieldBounds(mode,minimum,maximum,allowPast);
  return <FormField fieldRef={fieldRef} error={message} errorID={`${id}-error`} highlight={false} focus={()=>input.current?.focus()}>
    <label htmlFor={id} style={{ color: message?colors.lossText:colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13 }}>{label}{required && <span style={{color:colors.loss}}> *</span>}{labelHint ? ` · ${labelHint}` : ''}</label>
    <input ref={input} id={id} type={mode === 'date' ? 'date' : 'datetime-local'} value={browserDateValue(value, mode)}
      disabled={disabled || bounds.empty} min={bounds.minimum ? browserDateValue(bounds.minimum, mode) : undefined} max={bounds.maximum ? browserDateValue(bounds.maximum, mode) : undefined} aria-invalid={!!message}
      onFocus={event=>{
        const current=dateFieldBounds(mode,minimum,maximum,allowPast);
        event.currentTarget.min=current.minimum?browserDateValue(current.minimum,mode):'';
        event.currentTarget.max=current.maximum?browserDateValue(current.maximum,mode):'';
      }}
      aria-describedby={message ? `${id}-error` : undefined}
      style={{ minHeight: 48, boxSizing: 'border-box', width: '100%', padding: '10px 13px', borderRadius: 10,
        border: `1px solid ${message?colors.loss:colors.hairline}`, backgroundColor: colors.surface, color: colors.ink,
        fontFamily: fontFamily.medium, fontSize: 15, colorScheme: 'light dark', accentColor:colors.focus,caretColor:colors.focus,outlineColor:colors.focus }}
      onChange={event => {
        try {
          const next = parseBrowserDate(event.target.value, mode);
          const current=dateFieldBounds(mode,minimum,maximum,allowPast);
          if(next && (current.empty || current.minimum && pickerDate(next,mode)<pickerDate(current.minimum,mode)))throw new Error(allowPast?'Choose a date within the allowed range.':mode==='date'?'Choose today or a future date.':'Choose a future date and time.');
          if(next && current.maximum && pickerDate(next,mode)>pickerDate(current.maximum,mode))throw new Error('Choose a date within the allowed range.');
          setError(''); onChange(next);
        }
        catch (failure) { setError(failure instanceof Error ? failure.message : 'Choose a valid date and time.'); }
      }} />
    {clearable && value ? <Button label={`Clear ${label.toLowerCase()}`} variant="link" size="small" disabled={disabled} onPress={() => { setError(''); onChange(''); }} /> : null}
  </FormField>;
}
