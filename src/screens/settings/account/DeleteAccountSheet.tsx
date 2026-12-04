import {useEffect,useRef,useState} from 'react';
import { ScrollView,View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {useAuth} from '@/features/auth/useAuth';
import { useToast } from '@/components/ui/toast/ToastProvider';

interface DeleteAccountSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** Confirmation step before deleting the account. */
export function DeleteAccountSheet({ visible, onClose }: DeleteAccountSheetProps) {
  const showToast = useToast();
  const {deleteAccount}=useAuth();
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [error,setError]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  useEffect(()=>{if(visible){setPassword('');setConfirmation('');setError(null);}},[visible]);
  const close=()=>{if(!pending.current)onClose();};

  const confirmDelete = async () => {
    if(pending.current)return;
    if(!password)return setError('Enter your current password.');
    if(confirmation.trim()!=='DELETE')return setError('Type DELETE to confirm.');
    pending.current=true;setBusy(true);setError(null);
    try{
      const result=await deleteAccount(password,confirmation.trim());
      if(result.ok){if(mounted.current){setPassword('');onClose();}showToast('Your account has been deleted.');}
      else if(mounted.current)setError(result.message);
    }finally{pending.current=false;if(mounted.current)setBusy(false);}
  };

  return (
    <BottomSheet visible={visible} onClose={close} title="Delete your account?">
      <ScrollView keyboardShouldPersistTaps="handled" style={{flexShrink:1}} contentContainerStyle={{gap:12,paddingBottom:6}}>
      <Text variant="body" tone="secondary" style={{ marginTop: 6 }}>
        Your profile, birth information, saved games, scoresheets, analysis and notification registrations will be permanently removed. This cannot be undone.
      </Text>
      <Text variant="caption" tone="muted">Other members’ records and club fixtures will stay. If you own a club, transfer its ownership or delete the club first.</Text>
      <TextField label="Current password" accessibilityLabel="Current password" value={password} onChangeText={setPassword} secureTextEntry editable={!busy} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" maxLength={1024}/>
      <TextField label="Type DELETE to confirm" accessibilityLabel="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} editable={!busy} autoCapitalize="characters" autoCorrect={false} maxLength={20}/>
      {error&&<Text variant="detail" tone="loss" accessibilityRole="alert">{error}</Text>}
      <View style={{ gap: 8, marginTop: 22 }}>
        <Button variant="destructive" label={busy?'Deleting account…':'Delete account'} onPress={()=>void confirmDelete()} disabled={busy}/>
        <Button variant="ghost" label="Keep my account" onPress={close} disabled={busy}/>
      </View>
      </ScrollView>
    </BottomSheet>
  );
}
