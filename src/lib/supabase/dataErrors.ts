import type { PostgrestError } from '@supabase/supabase-js';
import {AppError,normaliseError,type ErrorKind} from '@/lib/network/errors';

/**
 * Error thrown by repositories. `message` is always safe to show to the
 * user; the underlying Supabase error is kept as `cause` for debugging.
 */
export class DataAccessError extends AppError {
  constructor(message: string, options?: { cause?: unknown;kind?:ErrorKind;status?:number;source?:string;uncertainWrite?:boolean }) {
    const cause=options?.cause instanceof AppError?options.cause:undefined;
    super(options?.kind ?? cause?.kind ?? databaseErrorKind(options?.cause) ?? 'unexpected',cause?.message ?? message,{...options,source:options?.source ?? cause?.source,status:options?.status ?? cause?.status,uncertainWrite:options?.uncertainWrite ?? cause?.uncertainWrite});
    this.name = 'DataAccessError';
  }
}

function databaseErrorKind(error:unknown):ErrorKind|undefined {
  const code=error && typeof error==='object' && 'code' in error?String(error.code):'';
  return code==='42501'?'permission':['PGRST301','PGRST302','PGRST303'].includes(code)?'auth'
    :['PGRST116','P0002'].includes(code)?'not_found':/^(22|23|PT4)/.test(code) || code==='P0001'?'validation':undefined;
}

// Postgres / PostgREST codes we can explain better than a generic message.
const MESSAGES_BY_CODE: Record<string, string> = {
  '42501': 'You don’t have permission to do that.', // RLS / privilege violation
  '23505': 'That already exists.', // unique violation
  '23514': 'Some of those details aren’t valid.', // check constraint
  '23503': 'That refers to something that no longer exists.', // foreign key
  '22P02': 'Some of those details aren’t valid.', // invalid text representation
  '22007': 'That date isn’t valid.', // invalid datetime format
  '22008': 'That date isn’t valid.', // datetime out of range
  PGRST116: 'We couldn’t find that. It may have been deleted, or you may not have access to it.',
};

/** Converts a Supabase query error into a `DataAccessError`. */
export function toDataAccessError(error: PostgrestError, fallbackMessage: string): DataAccessError {
  if(error.code?.startsWith('OTB_'))return new DataAccessError(error.message,{cause:error,kind:error.code.slice(4).toLowerCase() as ErrorKind,source:'supabase',uncertainWrite:error.hint==='OTB_WRITE_OUTCOME_UNKNOWN'});
  const kind=databaseErrorKind(error);
  return new DataAccessError(MESSAGES_BY_CODE[error.code] ?? fallbackMessage, { cause: error,kind });
}

/** Message for anything a repository threw (network failures included). */
export function getErrorMessage(error: unknown, fallbackMessage: string): string {
  return normaliseError(error,fallbackMessage).message;
}
