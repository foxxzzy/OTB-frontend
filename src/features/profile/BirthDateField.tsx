import {DateField} from '@/components/ui/DateField';
import {birthDateBounds} from './onboarding';
/** Birthdays are the explicit exception to future-only scheduling pickers. */
export function BirthDateField({value,onChange,disabled=false,label='Date of birth'}:{value:string;onChange:(date:string)=>void;disabled?:boolean;label?:string}){
 return <DateField label={label} required value={value} onChange={onChange} mode="date" allowPast disabled={disabled} {...birthDateBounds()}/>;
}
