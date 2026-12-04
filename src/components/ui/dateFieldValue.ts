import type {FieldValidation} from './FormField';
import { formatShortDate, todayIsoDate } from '@/utils/formatDate';
import { formatUkDateTime, parseUkDateTime } from '@/utils/ukDateTime';
import {calendarDay} from '@/utils/activityTime';

export interface DateFieldProps extends FieldValidation {
  label: string;
  labelHint?: string;
  /** YYYY-MM-DD for date, an ISO instant for datetime. Empty means unselected. */
  value: string;
  onChange: (value: string) => void;
  mode?: 'date' | 'datetime';
  disabled?: boolean;
  clearable?: boolean;
  maximum?: string;
  minimum?: string;
  /** Game recording and date-of-birth entry permit selecting historical dates. */
  allowPast?: boolean;
}

/** New choices respect now even if a picker was opened before midnight. */
export function dateFieldBounds(mode:'date'|'datetime',minimum?:string,maximum?:string,allowPast=false,now=Date.now()) {
  const explicitMin=minimum && Number.isFinite(Date.parse(minimum))?minimum:undefined;
  const explicitMax=maximum && Number.isFinite(Date.parse(maximum))?maximum:undefined;
  const floor=allowPast?undefined:mode==='date'?calendarDay(now):new Date(Math.ceil(now/60_000)*60_000).toISOString();
  let min=explicitMin;
  if(floor && (!min || pickerDate(min,mode)<pickerDate(floor,mode)))min=floor;
  if(mode==='datetime' && min)min=new Date(Math.ceil(Date.parse(min)/60_000)*60_000).toISOString();
  const max=mode==='datetime' && explicitMax?new Date(Math.floor(Date.parse(explicitMax)/60_000)*60_000).toISOString():explicitMax;
  return {minimum:min,maximum:max,empty:!!min && !!max && pickerDate(min,mode)>pickerDate(max,mode)};
}

export function constrainPickerDate(date:Date,mode:'date'|'datetime',minimum?:string,maximum?:string,allowPast=false,now=Date.now()):Date|null {
  if(!Number.isFinite(date.getTime()))return null;
  const bounds=dateFieldBounds(mode,minimum,maximum,allowPast,now);
  if(bounds.empty)return null;
  let selected=pickerDate(pickerValue(date,mode),mode);
  if(bounds.minimum && selected<pickerDate(bounds.minimum,mode))selected=pickerDate(bounds.minimum,mode);
  if(bounds.maximum && selected>pickerDate(bounds.maximum,mode))selected=pickerDate(bounds.maximum,mode);
  return selected;
}

export function pickerDate(value: string, mode: 'date' | 'datetime'): Date {
  const date = mode === 'date' ? new Date(`${value || todayIsoDate()}T12:00:00Z`) : new Date(value || Date.now());
  return Number.isFinite(date.getTime()) ? date : new Date();
}

export function pickerValue(value: Date, mode: 'date' | 'datetime'): string {
  return mode === 'date' ? value.toISOString().slice(0, 10)
    : new Date(Math.floor(value.getTime() / 60_000) * 60_000).toISOString();
}

export function dateFieldLabel(value: string, mode: 'date' | 'datetime'): string {
  if (!value || !Number.isFinite(Date.parse(value))) return mode === 'date' ? 'Choose date' : 'Choose date and time';
  if (mode === 'date') return formatShortDate(value);
  const [date, time] = formatUkDateTime(value).split(' ');
  return `${formatShortDate(date)} · ${time} UK`;
}

export function browserDateValue(value: string, mode: 'date' | 'datetime'): string {
  if (value && !Number.isFinite(Date.parse(value))) return '';
  return !value || mode === 'date' ? value : formatUkDateTime(value).replace(' ', 'T');
}

export function parseBrowserDate(value: string, mode: 'date' | 'datetime'): string {
  return !value || mode === 'date' ? value : parseUkDateTime(value.replace('T', ' '));
}
