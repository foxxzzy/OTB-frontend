import {useEffect,useRef,useState} from 'react';
import type {FieldValidation,FormFieldHandle} from '@/components/ui/FormField';

export type FormErrors<K extends string>=Partial<Record<K,string>>;
export type FormValidation<K extends string>={field:(key:K)=>FieldValidation;validate:()=>boolean;reset:()=>void};
export function validationMessage(check:()=>unknown):string|undefined {
  try{check();return undefined;}catch(error){return error instanceof Error?error.message:'Check this field.';}
}
/** Errors appear after submission, then clear as the corresponding value is corrected. */
export function useFormValidation<K extends string>(errors:FormErrors<K>):FormValidation<K> {
  const [submitted,setSubmitted]=useState(false),[attempt,setAttempt]=useState(0);
  const fields=useRef(new Map<K,FormFieldHandle>());const pending=useRef<K|null>(null);
  useEffect(()=>{
    if(pending.current){fields.current.get(pending.current)?.reveal();pending.current=null;}
  },[attempt]);
  return {
    field:(key:K):FieldValidation=>({error:submitted?errors[key]:undefined,fieldRef:handle=>{if(handle)fields.current.set(key,handle);else fields.current.delete(key);}}),
    validate:()=>{
      setSubmitted(true);
      const first=(Object.keys(errors) as K[]).find(key=>!!errors[key]);
      pending.current=first ?? null;if(first)setAttempt(value=>value+1);
      return !first;
    },
    reset:()=>{setSubmitted(false);pending.current=null;},
  };
}
