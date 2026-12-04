import {useEffect, useRef, useState} from 'react';
import {Linking, ScrollView, View} from 'react-native';

import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {supportMailto, SUPPORT_EMAIL} from '@/features/legal/legalDocuments';
import {supabase} from '@/lib/supabase/client';
import {getErrorMessage} from '@/lib/supabase/dataErrors';

import {BirthDateField} from './BirthDateField';
import {birthInformationError} from './onboarding';

/** Mounted only while open, so a dismissed form does not retain birth details. */
export function BirthCorrectionSheet({onClose}: {onClose: () => void}) {
  const showToast = useToast();
  const [birthDate, setBirthDate] = useState('');
  const [reason, setReason] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);

  const close = () => {if (!pending.current) onClose();};
  const submit = async () => {
    if (pending.current || submitted) return;
    const invalidDate = birthInformationError(birthDate);
    const invalidReason = reason.trim().length < 10 ? 'Explain the mistake in at least 10 characters.' : null;
    setDateError(invalidDate); setReasonError(invalidReason); setError(null);
    if (invalidDate || invalidReason) return;
    pending.current = true; setBusy(true);
    try {
      const result = await supabase.rpc('request_birth_date_correction', {p_birth_date: birthDate, p_reason: reason.trim()});
      if (result.error) throw result.error;
      if (mounted.current) {setSubmitted(true); setBirthDate(''); setReason('');}
    } catch (failure) {
      if (mounted.current) setError(
        failure && typeof failure === 'object' && 'code' in failure && failure.code === '23505'
          ? 'You already have a correction awaiting review. Contact support if you need help with it.'
          : getErrorMessage(failure, 'Couldn’t save your correction request. Please try again.'),
      );
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return <BottomSheet visible title={submitted ? 'Request saved' : 'Change date of birth'} onClose={close}>
    <ScrollView testID="birth-correction-scroll" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{flexShrink: 1}} contentContainerStyle={{paddingTop: 12, paddingBottom: 4, gap: 18}}>
      {submitted ? <>
        <Text variant="body" accessibilityLiveRegion="polite">Your correction request has been saved privately. Your date of birth and current privacy protections stay unchanged until it is approved.</Text>
        <Button label="Done" onPress={close}/>
      </> : <>
        <Text variant="caption" tone="secondary">Request a correction if you entered the wrong date. Your current date and privacy protections stay in place until approval.</Text>
        <View style={{gap: 6}}>
          <BirthDateField label="Correct date of birth" value={birthDate} onChange={value => {setBirthDate(value); setDateError(null);}} disabled={busy}/>
          {dateError && <Text variant="detail" tone="loss" accessibilityRole="alert">{dateError}</Text>}
        </View>
        <TextField label="Reason for correction" value={reason} onChangeText={value => {setReason(value); setReasonError(null);}} maxLength={1000} multiline editable={!busy} error={reasonError ?? undefined}/>
        {error && <Text variant="detail" tone="loss" accessibilityRole="alert">{error}</Text>}
        <View style={{gap: 8}}>
          <Button label={busy ? 'Saving request…' : 'Request correction'} onPress={() => void submit()} disabled={busy} multiline/>
          <Button label="Cancel" variant="ghost" onPress={close} disabled={busy}/>
        </View>
      </>}
      <Button label="Contact support" variant="link" size="small" disabled={busy} onPress={() => {
        void Linking.openURL(supportMailto('OTB date of birth correction')).catch(() => showToast(`Couldn't open your email app. Contact ${SUPPORT_EMAIL}.`));
      }}/>
    </ScrollView>
  </BottomSheet>;
}
