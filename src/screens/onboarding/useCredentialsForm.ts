import { useCallback, useRef, useState } from 'react';

import type { EmailPasswordCredentials } from '@/features/auth/authTypes';
import {useFormValidation} from '@/hooks/useFormValidation';

/** Returns an error message to show, or null when the submission succeeded. */
type SubmitCredentials = (credentials: EmailPasswordCredentials) => Promise<string | null>;

// Local form state shared by the sign-in and create-account screens.
export function useCredentialsForm(onSubmit: SubmitCredentials) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State updates are asynchronous, so a fast double tap could slip past
  // `isSubmitting`; the ref blocks the second request immediately.
  const inFlight = useRef(false);
  const validation=useFormValidation({email:email.trim()?undefined:'Enter your email address.',password:password?undefined:'Enter your password.'});

  const submit = useCallback(async () => {
    if (inFlight.current) return;
    if(!validation.validate())return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) return setError('Enter your email address.');
    if (!password) return setError('Enter your password.');

    inFlight.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      setError(await onSubmit({ email: trimmedEmail, password }));
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  }, [email, password, onSubmit,validation.validate]);

  // An error describes the last attempt; once the user edits, it no longer applies.
  const changeEmail = useCallback((value: string) => {
    setEmail(value);
    setError(null);
  }, []);
  const changePassword = useCallback((value: string) => {
    setPassword(value);
    setError(null);
  }, []);

  return { email, setEmail: changeEmail, password, setPassword: changePassword, error, isSubmitting, submit,validation };
}
