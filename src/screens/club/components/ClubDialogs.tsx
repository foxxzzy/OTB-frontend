import {FormScrollView,FormField} from '@/components/ui/FormField';
import { useRef, useState } from 'react';
import { Pressable } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { CheckIcon, NextMoveIcon } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ToggleButton } from '@/components/ui/ToggleButton';
import type { ClubSummary } from '@/features/club/clubApiTypes';
import { createClub, updateClubDetails } from '@/features/club/clubRepository';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { useTheme } from '@/styles';
import {useFormValidation} from '@/hooks/useFormValidation';

/** Club name and metadata share a compact row, with a tick for the active club. */
export function ClubSelectRow({ label, detail, selected, onPress }: {
  label: string; detail?: string; selected?: boolean; onPress: () => void;
}) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole={selected === undefined ? 'button' : 'radio'}
    accessibilityLabel={[label, detail].filter(Boolean).join(', ')} accessibilityState={selected === undefined ? undefined : { checked: selected }}
    onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12,
      minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
      backgroundColor: selected ? colors.accentTint : pressed ? colors.chip : 'transparent' })}>
    <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{label}</Text>
    {detail ? <Text variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{detail}</Text> : null}
    {selected ? <CheckIcon color={colors.accent} size={16} />
      : <NextMoveIcon color={colors.muted} size={16} />}
  </Pressable>;
}

export function ClubPicker({ clubs, selected, management, onChoose, onFind, onCreate, onClose }: {
  clubs: ClubSummary[]; selected?: string; management: boolean; onChoose: (id: string) => void;
  onFind: () => void; onCreate: () => void; onClose: () => void;
}) {
  return <BottomSheet visible title={management ? 'Clubs you manage' : 'Your clubs'} onClose={onClose}>
    <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled">
      {clubs.map(club => <ClubSelectRow key={club.id} label={club.name} selected={club.id === selected}
        detail={`${club.memberCount} members${management ? ` · ${club.role === 'owner' ? 'Owner' : club.role === 'admin' ? 'Admin' : 'Captain'}` : ''}`} onPress={() => onChoose(club.id)} />)}
      {!clubs.length && <Text variant="body" tone="muted" style={{ paddingVertical: 20 }}>
        {management ? 'Clubs appear here when you are an owner, approved admin or assigned team captain. You don’t need to create one to use OTB.' : 'You haven’t joined a club yet. Find your club and ask to join.'}
      </Text>}
      {management ? <ClubSelectRow label="Set up a club" onPress={onCreate} />
        : <ClubSelectRow label="Find or join a club" onPress={onFind} />}
    </FormScrollView>
  </BottomSheet>;
}

export function ClubDirectory({ clubs, onChoose, onClose }: { clubs: ClubSummary[]; onChoose: (id: string) => void; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const results = clubs.filter(club => `${club.name} ${club.ecf_code ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <BottomSheet visible title="Find your club" onClose={onClose}>
    <Text variant="caption" tone="muted" style={{ marginBottom: 14 }}>Already a member in real life? Find your club here and request to join—no need to create another one.</Text>
    <TextField placeholder="Club name or ECF code" value={search} onChangeText={setSearch} size="compact" />
    <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{ flexShrink: 1, marginTop: 12 }} keyboardShouldPersistTaps="handled">
      {results.map(club => <ClubSelectRow key={club.id} label={club.name} detail={club.status === 'pending' ? 'Pending' : `${club.memberCount} members`}
        onPress={() => onChoose(club.id)} />)}
      {!results.length && <Text variant="body" tone="muted" style={{ paddingVertical: 20 }}>No clubs found. Ask someone who runs your club to set it up, or try another name.</Text>}
    </FormScrollView>
  </BottomSheet>;
}

export function ClubCreation({ onCreated, onClose }: { onCreated: (id: string) => void; onClose: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [responsible, setResponsible] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState('');
  const validation=useFormValidation({name:name.trim().length>=2?undefined:'Enter a club name with at least 2 characters.',
    code:code.trim() && !/^[A-Z0-9]{2,12}$/i.test(code.trim())?'Use 2–12 letters or numbers for the ECF club code.':undefined,
    responsible:responsible?undefined:'Confirm that you help run this club.'});
  return <BottomSheet visible title="Set up a club" onClose={() => { if (!busy) onClose(); }}>
    <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16, paddingTop: 10 }}>
      <Text variant="body" tone="secondary">Only set up a club if you organise or administer it. If it’s already on OTB, ask its owner to add you as an admin instead.</Text>
      <TextField label="Club name" required {...validation.field('name')} value={name} onChangeText={setName} maxLength={100} editable={!busy} />
      <TextField label="About the club" labelHint="optional" value={description} onChangeText={setDescription} maxLength={2000} editable={!busy} multiline />
      <TextField label="ECF club code" {...validation.field('code')} labelHint="optional" value={code} onChangeText={setCode} maxLength={12} autoCapitalize="characters" editable={!busy} />
      <Text variant="caption" tone="muted">An ECF code links the chess identity; it does not verify ownership. Creating a club does not import or expose anyone’s games.</Text>
      <FormField required label="Confirm your role" {...validation.field('responsible')}><ToggleButton label="I help run this club" isActive={responsible} onPress={() => { if (!busy) setResponsible(current => !current); }} /></FormField>
      {error ? <Text variant="caption" tone="loss" accessibilityRole="alert">{error}</Text> : null}
      <Button label={busy ? 'Setting up…' : 'Create club'} disabled={busy} onPress={async () => {
        if (pending.current) return;
        if(!validation.validate())return;
        pending.current = true; setBusy(true); setError('');
        try {
          const normalizedCode = code.trim().toUpperCase();
          if (normalizedCode && !/^[A-Z0-9]{2,12}$/.test(normalizedCode)) throw new Error('Use 2–12 letters or numbers for the ECF club code.');
          const id = await createClub(name.trim(), description.trim(), normalizedCode);
          onCreated(id);
        } catch (failure) { setError(getErrorMessage(failure, failure instanceof Error ? failure.message : 'Couldn’t create the club.')); }
        finally { pending.current = false; setBusy(false); }
      }} />
      <Button label="Cancel" variant="ghost" disabled={busy} onPress={onClose} />
    </FormScrollView>
  </BottomSheet>;
}

export function ClubEdit({ club, onSaved, onClose }: { club: ClubSummary; onSaved: () => void; onClose: () => void }) {
  const [name, setName] = useState(club.name);
  const [description, setDescription] = useState(club.description);
  const [code, setCode] = useState(club.ecf_code ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const validation=useFormValidation({name:name.trim().length>=2?undefined:'Enter a club name with at least 2 characters.',
    code:code.trim() && !/^[A-Z0-9]{2,12}$/i.test(code.trim())?'Use 2–12 letters or numbers for the ECF club code.':undefined});
  return <BottomSheet visible title="Edit club details" onClose={() => { if (!pending.current) onClose(); }}>
    <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16, paddingTop: 10 }}>
      <TextField label="Club name" required {...validation.field('name')} value={name} onChangeText={setName} maxLength={100} editable={!busy} />
      <TextField label="About the club" value={description} onChangeText={setDescription} maxLength={2000} multiline editable={!busy} />
      <TextField label="ECF club code" {...validation.field('code')} labelHint="optional" value={code} onChangeText={setCode} maxLength={12} autoCapitalize="characters" editable={!busy} />
      {error ? <Text variant="caption" tone="loss" accessibilityRole="alert">{error}</Text> : null}
      <Button label={busy ? 'Saving…' : 'Save club details'} disabled={busy} onPress={async () => {
        if (pending.current) return;
        if(!validation.validate())return;
        pending.current = true; setBusy(true); setError('');
        try {
          const normalizedCode = code.trim().toUpperCase();
          if (normalizedCode && !/^[A-Z0-9]{2,12}$/.test(normalizedCode)) throw new Error('Use 2–12 letters or numbers for the ECF club code.');
          await updateClubDetails(club.id, name, description, normalizedCode); onSaved();
        } catch (failure) { setError(getErrorMessage(failure, failure instanceof Error ? failure.message : 'Couldn’t update the club.')); }
        finally { pending.current = false; setBusy(false); }
      }} />
      <Button label="Cancel" variant="ghost" disabled={busy} onPress={onClose} />
    </FormScrollView>
  </BottomSheet>;
}

export function ClubExitConfirmation({ club, deleting, onConfirm, onClose }: {
  club: ClubSummary; deleting: boolean; onConfirm: (confirmation: string) => Promise<void>; onClose: () => void;
}) {
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState('');
  return <BottomSheet visible title={deleting ? 'Delete this club?' : `Leave ${club.name}?`} onClose={() => { if (!busy) onClose(); }}>
    <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16, paddingTop: 12 }}>
      <Text variant="body" tone="secondary">{deleting
        ? 'This permanently deletes the club, its events and memberships. Original games are kept. Games shared only with this club become private; sharing with other clubs stays unchanged.'
        : 'You’ll lose access to this club’s members-only events and games. Your own games are kept and withdrawn from this club, without affecting sharing with other clubs.'}</Text>
      {deleting && <TextField label={`Type ${club.name} to confirm`} value={confirmation} onChangeText={setConfirmation} autoCorrect={false} autoCapitalize="none" editable={!busy} />}
      {error ? <Text variant="caption" tone="loss" accessibilityRole="alert">{error}</Text> : null}
      <Button label={busy ? 'Please wait…' : deleting ? 'Permanently delete club' : 'Leave club'} variant="destructive"
        disabled={busy || (deleting && confirmation !== club.name)} onPress={async () => {
          if (pending.current) return;
          pending.current = true; setBusy(true); setError('');
          try { await onConfirm(confirmation); }
          catch (failure) { setError(getErrorMessage(failure, 'Couldn’t complete this action. Check your permissions and try again.')); }
          finally { pending.current = false; setBusy(false); }
        }} />
      <Button label={deleting ? 'Keep club' : 'Stay in club'} variant="secondary" disabled={busy} onPress={onClose} />
    </FormScrollView>
  </BottomSheet>;
}
