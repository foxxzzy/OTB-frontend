import {isValidIsoDate} from '@/utils/formatDate';
import type {Profile} from './profileTypes';
export function needsProfileCompletion(profile:Profile){
 return !profile.username||!profile.displayName||!profile.onboarding?.birthComplete||!profile.onboarding?.ecfComplete;
}
/** Calendar-only UTC bounds agree with the server; no birth data is used as an identifier. */
export function birthDateBounds(today=new Date()){
 const year=today.getUTCFullYear()-120,month=today.getUTCMonth();
 const day=Math.min(today.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 return {minimum:new Date(Date.UTC(year,month,day)).toISOString().slice(0,10),maximum:today.toISOString().slice(0,10)};
}
export function birthInformationError(date:string,today=new Date()):string|null{
 if(!isValidIsoDate(date))return 'Choose your full date of birth.';
 const {minimum,maximum}=birthDateBounds(today);
 if(date<minimum||date>maximum)return 'Choose a plausible date of birth that is not in the future.';
 return null;
}
