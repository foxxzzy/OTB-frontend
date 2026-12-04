import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import type { ClubEventInput } from '@/features/club/clubApiTypes';
import { eventPriceInput, parseEventPrice, parseRatingSections, ratingSectionDrafts } from '@/features/club/clubEventForm';
import { TimeControlField } from '@/components/ui/TimeControlField';
import { EventRatingFields } from './EventRatingFields';
import type { EventRatingSystem } from '@/features/tournaments/tournamentTypes';
import { normalizeChessResultsUrl } from '@/features/tournaments/chessResults';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import {useFormValidation,validationMessage} from '@/hooks/useFormValidation';
import {formatUkDateTime} from '@/utils/ukDateTime';
import {FormField} from '@/components/ui/FormField';

export function ClubEventEditor({ event, onSave, onCancel, onDirtyChange, onBusyChange,personal=false }: {
  event: ClubEventInput | null; onSave: (input: ClubEventInput) => Promise<void>; onCancel: () => void;
  personal?:boolean;
  onDirtyChange?: (dirty:boolean)=>void;
  onBusyChange?: (busy:boolean)=>void;
}) {
  const [repeatWeekly,setRepeatWeekly]=useState(false);
  const [repeatUntil,setRepeatUntil]=useState('');
  const [name, setName] = useState(event?.name ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [address, setAddress] = useState(event?.address ?? '');
  const [start, setStart] = useState(event?.starts_at ?? '');
  const [end, setEnd] = useState(event?.ends_at ?? '');
  const minimumEnd = Number.isFinite(Date.parse(start)) ? new Date(Date.parse(start) + 3_600_000).toISOString() : undefined;
  const changeStart = (value: string) => {
    setStart(value);
    if (Number.isFinite(Date.parse(value))) {
      const earliest = Date.parse(value) + 3_600_000;
      setEnd(current => Number.isFinite(Date.parse(current)) && Date.parse(current) >= earliest ? current : new Date(earliest).toISOString());
    }
  };
  const [resultsUrl, setResultsUrl] = useState(event?.chess_results_url ?? '');
  const [timeControl, setTimeControl] = useState(event?.time_control ?? null);
  const [ratingStatus, setRatingStatus] = useState<'unknown' | 'unrated' | 'rated'>(event?.rating_status ?? (event?.rating_systems?.length ? 'rated' : 'unknown'));
  const [ratingSystems, setRatingSystems] = useState<EventRatingSystem[]>(event?.rating_systems ?? []);
  const [ratingSections, setRatingSections] = useState(() => ratingSectionDrafts(event?.sections));
  const [visibility, setVisibility] = useState<'members' | 'public'>(event?.club_visibility ?? 'members');
  const [memberPrice, setMemberPrice] = useState(event ? eventPriceInput(event.member_entry_fee_pence ?? (event.club_visibility !== 'public' ? event.entry_fee_pence : null)) : '0.00');
  const [publicPrice, setPublicPrice] = useState(event ? eventPriceInput(event.club_visibility === 'public' ? event.entry_fee_pence : null) : '0.00');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const validation=useFormValidation({
    name:name.trim()?undefined:'Enter an event name.',
    start:!start || !Number.isFinite(Date.parse(start))?'Choose the event start date and time.':
      (!event || start!==event.starts_at) && Date.parse(start)<Date.now()?'Choose a future event date and start time.':undefined,
    repeatUntil:repeatWeekly && repeatUntil && start && Number.isFinite(Date.parse(start)) && repeatUntil<formatUkDateTime(start).slice(0,10)?'End date must be on or after the first event.':undefined,
    end:!end?'Choose the event end date and time.':!Number.isFinite(Date.parse(end))?'Choose a valid end date and time.':Date.parse(end)<=Date.parse(start)?'End must be after the start.':undefined,
    sections:validationMessage(()=>parseRatingSections(ratingSections)),
    memberPrice:validationMessage(()=>parseEventPrice(memberPrice)),
    publicPrice:visibility==='public'?validationMessage(()=>parseEventPrice(publicPrice)):undefined,
    resultsUrl:validationMessage(()=>normalizeChessResultsUrl(resultsUrl)),
  });
  const pending = useRef(false);
  const snapshot=JSON.stringify([repeatWeekly,repeatUntil,name,description,venue,address,start,end,resultsUrl,timeControl,ratingStatus,ratingSystems,ratingSections,visibility,memberPrice,publicPrice]);
  const original=useRef(snapshot);
  useEffect(()=>onDirtyChange?.(snapshot!==original.current),[snapshot,onDirtyChange]);
  useEffect(()=>onBusyChange?.(busy),[busy,onBusyChange]);
  return <View style={{ gap: 14 }}>
    <TextField label="Event name" required {...validation.field('name')} value={name} onChangeText={setName} maxLength={200} editable={!busy} />
    <TextField label="Description" value={description} onChangeText={setDescription} maxLength={10000} multiline editable={!busy} />
    <TextField label="Venue" labelHint="optional" value={venue} onChangeText={setVenue} placeholder="e.g. The community centre" maxLength={300} editable={!busy} />
    <TextField label="Address / postcode" labelHint="optional" value={address} onChangeText={setAddress} maxLength={1000} editable={!busy} />
    <DateField label="Start · UK time" required {...validation.field('start')} value={start} onChange={changeStart} mode="datetime" disabled={busy} />
    <DateField required label="End · UK time" {...validation.field('end')} value={end} minimum={minimumEnd} onChange={setEnd} mode="datetime" disabled={busy} />
    {!event && !personal && <>
      <Text variant="sectionLabel">Repeat</Text>
      <SegmentedControl options={[{value:'once',label:'One date'},{value:'weekly',label:'Every week'}]} value={repeatWeekly?'weekly':'once'} onChange={value=>{if(!busy)setRepeatWeekly(value==='weekly');}} fill/>
      {repeatWeekly && <><Text variant="caption" tone="muted">Same weekday and UK time each week. You can skip individual dates or pause the series later.</Text>
        <DateField label="Last weekly date" labelHint="optional" {...validation.field('repeatUntil')} value={repeatUntil} minimum={start && Number.isFinite(Date.parse(start))?formatUkDateTime(start).slice(0,10):undefined} onChange={setRepeatUntil} disabled={busy} clearable/>
      </>}
    </>}
    <TimeControlField value={timeControl} onChange={setTimeControl} disabled={busy} />
    {!personal && <FormField {...validation.field('sections')}><EventRatingFields status={ratingStatus} systems={ratingSystems} sections={ratingSections} disabled={busy}
      onRating={(status, systems) => { setRatingStatus(status); setRatingSystems(systems); }} onSections={setRatingSections} /></FormField>}
    {!personal && <SegmentedControl options={[{ value: 'members', label: 'Members only' }, { value: 'public', label: 'Public' }]} value={visibility}
      onChange={value => { if (!busy) setVisibility(value); }} fill />}
    <View style={{ flexDirection: 'row', flexWrap:'wrap', gap: 12 }}>
      <View style={{flexGrow:1,flexBasis:140,minWidth:0}}><TextField label={personal?"Cost (£)":"Members (£)"} {...validation.field('memberPrice')} labelHint="optional" value={memberPrice} onChangeText={setMemberPrice} keyboardType="decimal-pad" placeholder="0.00" editable={!busy} /></View>
      {!personal && visibility === 'public' && <View style={{flexGrow:1,flexBasis:140,minWidth:0}}><TextField label="Non-members (£)" {...validation.field('publicPrice')} labelHint="optional" value={publicPrice} onChangeText={setPublicPrice} keyboardType="decimal-pad" placeholder="0.00" editable={!busy} /></View>}
    </View>
    <Text variant="caption" tone="muted">0.00 means free. Leave blank if the cost isn’t confirmed.</Text>
    <TextField label="Chess-Results tournament link" {...validation.field('resultsUrl')} labelHint="optional" value={resultsUrl} onChangeText={setResultsUrl}
      placeholder="https://chess-results.com/tnr123456.aspx" autoCapitalize="none" autoCorrect={false} keyboardType="url" editable={!busy} />
    {error ? <Text variant="caption" tone="loss" accessibilityRole="alert">{error}</Text> : null}
    <Button label={busy ? 'Saving…' : 'Save event'} disabled={busy} onPress={async () => {
      if (pending.current) return;
      if(!validation.validate())return;
      pending.current = true; setBusy(true); setError('');
      try {
        const startsAt = new Date(start).toISOString();
        const endsAt = end ? new Date(end).toISOString() : null;
        if (!endsAt || endsAt <= startsAt) throw new Error('End must be after the start.');
        const memberFee = parseEventPrice(memberPrice);
        await onSave({ repeatWeekly,repeatUntil:repeatUntil || null,name: name.trim(), starts_at: startsAt, ends_at: endsAt, venue: venue.trim() || null, address: address.trim() || null,
          description: description.trim() || null, club_visibility: visibility, member_entry_fee_pence: memberFee,
          entry_fee_pence: !personal && visibility === 'public' ? parseEventPrice(publicPrice) : memberFee,
          chess_results_url: normalizeChessResultsUrl(resultsUrl), time_control: timeControl,
          rating_status: ratingStatus, rating_systems: ratingSystems, sections: parseRatingSections(ratingSections) });
      } catch (failure) { setError(getErrorMessage(failure, failure instanceof Error ? failure.message : 'Couldn’t save the event.')); }
      finally { pending.current = false; setBusy(false); }
    }} />
    <Button label="Cancel" variant="link" onPress={onCancel} disabled={busy} />
  </View>;
}
