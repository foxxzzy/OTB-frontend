import {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {CheckIcon} from '@/components/ui/icons';
import {setFixtureAvailability} from '@/features/club/fixtureRepository';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {canReplyToFixtureAvailability} from '@/features/club/fixtureWorkflow';
import {SchedulingConflictNotice} from '@/features/club/components/SchedulingConflictNotice';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {useTheme} from '@/styles';

type Response = 'available'|'conditional'|'unavailable';
type Acknowledged = {id: string; round: number; response: Response; previousVersion: string|null; previousFixtureVersion: string};
const copy = {
 available: ["You're marked as available.", 'The captain can now consider you for the team.'],
 unavailable: ["You're marked as unavailable.", 'The captain knows you cannot play this fixture.'],
 conditional: ["You'd switch if selected.", 'Your existing commitment stays in place until you complete a valid switch.'],
 unanswered: ['Can you play in this fixture?', "Let your captain know whether you're available."],
} as const;

export function AvailabilityOption({label, selected, disabled, saving, onPress, testID}: {label: string; selected: boolean; disabled: boolean; saving: boolean; onPress: () => void; testID: string}) {
 const {colors} = useTheme();
 return <Pressable testID={testID} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{checked: selected, disabled, busy: saving}} disabled={disabled} onPress={() => {void onPress();}} style={({pressed}) => ({minHeight: 54, flexGrow: 1, flexBasis: 130, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, borderWidth: selected ? 2 : 1, borderColor: selected ? colors.copper : colors.hairline, backgroundColor: selected ? colors.copperTint : pressed ? colors.chip : colors.surface})}>
  <View testID={selected ? `${testID}-check` : undefined} style={{width: 20, height: 20, borderRadius: 10, borderWidth: selected ? 0 : 1, borderColor: colors.textMuted, backgroundColor: selected ? colors.copper : 'transparent', alignItems: 'center', justifyContent: 'center'}}>{saving ? <ActivityIndicator size="small" color={selected ? colors.onCopper : colors.copper}/> : selected ? <CheckIcon size={13} color={colors.onCopper}/> : null}</View>
  <Text variant={selected ? 'bodyStrong' : 'body'} tone={selected ? 'copper' : disabled ? 'muted' : 'secondary'} style={{flexShrink: 1}}>{label}</Text>
 </Pressable>;
}

/** An acknowledged write may bridge a refresh, but never an optimistic response. */
export function FixtureAvailabilityReply({fixture, onChanged, showClosed = false}: {fixture: LeagueFixture; onChanged: () => void|Promise<void>; showClosed?: boolean}) {
 const [saving, setSaving] = useState<Response|null>(null), [acknowledged, setAcknowledged] = useState<Acknowledged|null>(null), [error, setError] = useState<string|null>(null);
 const [showConflict, setShowConflict] = useState(false);
 const pending = useRef(false), mounted = useRef(true);
 useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);
 const round = fixture.invitation?.request_round ?? 1;
 const record = fixture.availability && (fixture.availability.request_round === undefined || fixture.availability.request_round === round) ? fixture.availability : null;
 const incomingVersion = record?.updated_at ?? null;
 const ack = acknowledged?.id === fixture.id && acknowledged.round === round ? acknowledged : null;
 // Server timestamps only: older snapshots cannot undo a committed response.
 const fixtureAdvanced = !!ack && Date.parse(fixture.updated_at) > Date.parse(ack.previousFixtureVersion);
 const awaitingFreshRecord = !!ack && !fixtureAdvanced && (!incomingVersion || incomingVersion === ack.previousVersion || !!ack.previousVersion && Date.parse(incomingVersion) <= Date.parse(ack.previousVersion));
 const response = awaitingFreshRecord ? ack!.response : record?.response ?? null;
 const canReply = canReplyToFixtureAvailability(fixture);
 if (!canReply && !showClosed) return null;
 const context = fixture.schedulingContext, conflicts = !!context?.conflicts.length;
 const conditionalAllowed = context?.canExpressConditional ?? (!!context && context.conflicts.length === 1 && Date.parse(context.conflicts[0].starts_at) > Date.now());
 const refresh = () => {void Promise.resolve().then(onChanged).catch(() => {if (mounted.current) setError('Your response was saved, but fixture details could not refresh. Reopen the fixture to check.');});};
 const reply = async (next: Response) => {
  if (pending.current || !canReply || response === next || next === 'conditional' && !conditionalAllowed) return;
  pending.current = true; setSaving(next); setError(null);
  try {
   await setFixtureAvailability(fixture.id, next, round);
   if (mounted.current) {setAcknowledged({id: fixture.id, round, response: next, previousVersion: incomingVersion, previousFixtureVersion: fixture.updated_at}); refresh();}
  } catch (failure) {
   if (mounted.current) {setError(getErrorMessage(failure, 'Couldn’t update availability. Your previous confirmed response is still shown.')); void Promise.resolve().then(onChanged).catch(() => {});}
  } finally {pending.current = false; if (mounted.current) setSaving(null);}
 };
 const [title, description] = copy[response ?? 'unanswered'];
 return <View style={{gap: 12}}>
  <View accessibilityLiveRegion="polite" style={{gap: 4}}><Text variant="bodyStrong">{canReply || response ? title : 'No availability response recorded.'}</Text><Text tone="secondary">{canReply || response ? description : 'Availability is not open for this fixture.'}</Text></View>
  {canReply && conflicts && <View style={{gap: 4}}><Text variant="caption" tone="warning">You have an overlapping commitment.</Text><Button label={showConflict ? 'Hide existing plans' : 'Review existing plans'} variant="link" size="small" onPress={() => setShowConflict(value => !value)}/>{showConflict && <SchedulingConflictNotice context={context!} conditional/>}</View>}
  {canReply && conflicts && !conditionalAllowed && <Text tone="warning">{context?.reason ?? 'Review your existing plans before replying.'}</Text>}
  <View accessibilityRole="radiogroup" accessibilityLabel="Your availability" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
   {(!conflicts || response === 'available') && <AvailabilityOption testID="fixture-available" label="Available" selected={response === 'available'} saving={saving === 'available'} disabled={!!saving || !canReply || conflicts} onPress={() => reply('available')}/>}
   {(conflicts || response === 'conditional') && <AvailabilityOption testID="fixture-conditional" label="I’d switch if selected" selected={response === 'conditional'} saving={saving === 'conditional'} disabled={!!saving || !canReply || !conflicts || !conditionalAllowed} onPress={() => reply('conditional')}/>}
   <AvailabilityOption testID="fixture-unavailable" label="Unavailable" selected={response === 'unavailable'} saving={saving === 'unavailable'} disabled={!!saving || !canReply} onPress={() => reply('unavailable')}/>
  </View>
  {response === 'conditional' && !conflicts && <Text variant="caption" tone="secondary">Your saved response is conditional. Choose Available or Unavailable to update it.</Text>}
  {!!saving && <Text variant="caption" tone="secondary" accessibilityLiveRegion="polite">Saving availability…</Text>}
  {!saving && awaitingFreshRecord && !error && <Text variant="caption" tone="copper" accessibilityLiveRegion="polite">Availability saved.</Text>}
  {!canReply && !!response && <Text variant="caption" tone="muted">Availability is closed for this request. Any selection confirmation is handled separately below.</Text>}
  {error && <Text accessibilityRole="alert" tone="loss">{error}</Text>}
 </View>;
}
