import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DateField } from '@/components/ui/DateField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import type { ClubTeam, FixtureInput, LeagueFixture } from '@/features/club/fixtureTypes';
import { saveFixture } from '@/features/club/fixtureRepository';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { FixtureDeleteAction } from './FixtureDeleteAction';
import {FormField} from '@/components/ui/FormField';
import {useFormValidation} from '@/hooks/useFormValidation';
export function FixtureEditor({ clubId, teams, fixture, fixtures, onSaved, onClose, onDeleted, initialTeamId, onDirtyChange, onBusyChange, captainOnly=false }: {
    clubId: string;
    teams: ClubTeam[];
    fixture?: LeagueFixture;
    fixtures: LeagueFixture[];
    onSaved: (id: string) => void;
    onClose: () => void;
    onDeleted?: () => void;
    initialTeamId?: string;
    onDirtyChange?: (dirty:boolean)=>void;
    onBusyChange?: (busy:boolean)=>void;
    captainOnly?: boolean;
}) {
    const [team, setTeam] = useState(fixture?.team_id ?? teams.find(t=>t.id===initialTeamId && t.canManage)?.id ?? teams.find(t => t.canManage)?.id ?? '');
    const [opponent, setOpponent] = useState(fixture?.opponent ?? '');
    const [start, setStart] = useState(fixture?.starts_at ?? '');
    const [home, setHome] = useState(fixture?.is_home ?? true);
    const [venue, setVenue] = useState(fixture?.venue ?? '');
    const [address, setAddress] = useState(fixture?.address ?? '');
    const [competition, setCompetition] = useState(fixture?.competition ?? '');
    const [division, setDivision] = useState(fixture?.division ?? '');
    const [season, setSeason] = useState(fixture?.season ?? '');
    const [notes, setNotes] = useState(fixture?.notes ?? '');
    const [boards, setBoards] = useState(fixture?.expected_boards?.toString() ?? '');
    const [status, setStatus] = useState<FixtureInput['status']>(fixture?.status ?? 'scheduled');
    const [result, setResult] = useState(fixture?.result ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [more,setMore]=useState(false);
    const originalEnd=fixture?.starts_at && Number.isFinite(Date.parse(fixture.starts_at))
      ? new Date(Date.parse(fixture.starts_at)+(fixture.duration_minutes ?? 240)*60_000).toISOString() : '';
    const [end,setEnd]=useState(originalEnd);
    const timeChanged=!fixture || start!==fixture.starts_at || end!==originalEnd;
    const minimumEnd=new Date(Math.max(Number.isFinite(Date.parse(start))?Date.parse(start)+15*60_000:0,
      timeChanged?Math.ceil(Date.now()/60_000)*60_000:0)).toISOString();
    const maximumEnd=Number.isFinite(Date.parse(start))?new Date(Date.parse(start)+1440*60_000).toISOString():undefined;
    const changeStart=(value:string)=>{
      setStart(value);
      if(Number.isFinite(Date.parse(value)))setEnd(current=>{
        const suggested=Date.parse(value)+3_600_000;
        return Number.isFinite(Date.parse(current)) && Date.parse(current)>=Date.parse(value)+15*60_000 && Date.parse(current)>Date.now()
          ? current : new Date(Math.max(suggested,Math.ceil(Date.now()/60_000)*60_000)).toISOString();
      });
    };
    const endError=()=>{
      if(!end || !Number.isFinite(Date.parse(end)))return 'Choose the match end date and time.';
      if(!Number.isFinite(Date.parse(start)))return undefined;
      const minutes=(Date.parse(end)-Date.parse(start))/60_000;
      if(!Number.isInteger(minutes) || minutes<15 || minutes>1440)return 'Choose an end between 15 minutes and 24 hours after the start.';
      if(timeChanged && Date.parse(end)<=Date.now())return 'End time cannot be in the past.';
      return undefined;
    };
    const validation=useFormValidation({
      team:team?undefined:'Choose a club team.',
      opponent:opponent.trim()?undefined:'Enter the opponent team.',
      start:!start || !Number.isFinite(Date.parse(start))?'Choose the match date and start time.':
        (!fixture || start!==fixture.starts_at) && Date.parse(start)<Date.now()?'Choose a future match date and start time.':undefined,
      end:endError(),
      venue:venue.trim()?undefined:'Enter the venue or location.',
      boards:Number.isInteger(Number(boards)) && Number(boards)>=1 && Number(boards)<=100?undefined:'Enter between 1 and 100 boards.',
    });
    const pending = useRef(false);
    const snapshot=JSON.stringify([team,opponent,start,home,venue,address,competition,division,season,notes,boards,status,result,end]);
    const original=useRef(snapshot);
    useEffect(()=>onDirtyChange?.(snapshot!==original.current),[snapshot,onDirtyChange]);
    useEffect(()=>onBusyChange?.(busy),[busy,onBusyChange]);
    const duplicate = fixtures.some(f => f.id !== fixture?.id && f.source === 'ecf_lms' && f.team_id === team && f.opponent.toLowerCase() === opponent.trim().toLowerCase()
        && f.starts_at && start && Math.abs(Date.parse(f.starts_at) - Date.parse(start)) < 86400000);
    const save = async () => {
        if (pending.current)
            return;
        if(!validation.validate())return;
        pending.current = true;
        setBusy(true);
        setError('');
        try {
            const count = boards.trim() ? Number(boards) : null;
            if (count !== null && (!Number.isInteger(count) || count < 1 || count > 100))
                throw new Error('Enter between 1 and 100 boards.');
            if(count===null)throw new Error('Enter the number of boards.');
            const endMessage=endError();
            if(endMessage)throw new Error(endMessage);
            const minutes=(Date.parse(end)-Date.parse(start))/60_000;
            const saved = await saveFixture(clubId, { team_id: team, opponent: opponent.trim(), starts_at: start, timezone: 'Europe/London', is_home: home, venue: venue.trim(), address: address.trim() || null,
                duration_minutes:minutes,captain_only:captainOnly,
                competition: competition.trim() || null, division: division.trim() || null, season: season.trim() || null, notes: notes.trim() || null, expected_boards: count, status, result: result.trim() || null,
                ...(!fixture?{workflow_stage:'draft' as const}:{selection_mode:fixture.selection_mode}),
                ...(fixture ? { updated_at: fixture.updated_at } : {}) }, fixture?.id);
            onSaved(saved.id);
        }
        catch (e) {
            setError(getErrorMessage(e, e instanceof Error ? e.message : 'Couldn’t save fixture.'));
        }
        finally {
            pending.current = false;
            setBusy(false);
        }
    };
    return <View style={{ gap: 14 }}>
    {fixture?.canManage && onDeleted && !busy && <FixtureDeleteAction fixture={fixture} onDeleted={onDeleted}/>}
    <FormField label="Club team" required {...validation.field('team')}>{teams.length===1?<Text variant="bodyStrong">{teams[0].name}</Text>:<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{teams.filter(t => t.canManage).map(t => <Chip key={t.id} label={t.name} selected={team === t.id} onPress={() => { if (!busy)
        setTeam(t.id); }}/>)}</View>}</FormField>
    <TextField label="Opponent team" required {...validation.field('opponent')} value={opponent} onChangeText={setOpponent} maxLength={200} editable={!busy}/>
    {!fixture && <Text tone="secondary">Save the details as a draft first. You’ll choose who to invite next.</Text>}
    <DateField label="Match date and start time · UK" required {...validation.field('start')} value={start} onChange={changeStart} mode="datetime" disabled={busy}/>
    <DateField label="Match end date and time · UK" required {...validation.field('end')} value={end} onChange={setEnd} minimum={minimumEnd} maximum={maximumEnd && maximumEnd>=minimumEnd?maximumEnd:undefined} mode="datetime" disabled={busy}/>
    <SegmentedControl options={[{ value: 'home', label: 'Home' }, { value: 'away', label: 'Away' }]} value={home ? 'home' : 'away'} onChange={v => { if (!busy)
        setHome(v === 'home'); }} fill/>
    <TextField label="Venue / location" required {...validation.field('venue')} value={venue} onChangeText={setVenue} maxLength={300} editable={!busy}/>
    <TextField label="Number of boards" required {...validation.field('boards')} value={boards} onChangeText={setBoards} keyboardType="number-pad" maxLength={3} editable={!busy}/>
    <Button label={more?'Fewer details':'More details'} variant="link" style={{alignSelf:'flex-start'}} onPress={()=>setMore(!more)}/>
    {more && <>
    <TextField label="Full address" labelHint="optional" value={address} onChangeText={setAddress} maxLength={1000} editable={!busy}/>
    <TextField label="League / competition" labelHint="optional" value={competition} onChangeText={setCompetition} maxLength={200} editable={!busy}/>
    <TextField label="Division" labelHint="optional" value={division} onChangeText={setDivision} maxLength={100} editable={!busy}/>
    <TextField label="Season" labelHint="optional" value={season} onChangeText={setSeason} maxLength={100} editable={!busy}/>
    <TextField label="Notes" labelHint="visible to club members" value={notes} onChangeText={setNotes} maxLength={4000} multiline editable={!busy}/>
    {fixture && fixture.status!=='cancelled' && <><Text variant="bodyStrong">Status</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['scheduled', 'postponed', 'completed'] as const).map(s => <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} selected={status === s} onPress={() => { if (!busy)
            setStatus(s); }}/>)}</View>
      <TextField label="Match result" labelHint="optional" value={result} onChangeText={setResult} maxLength={100} editable={!busy}/></>}
    </>}
    {duplicate && <Text tone="warning">Possible duplicate: an imported fixture has this team and opponent on the same day. Check before saving; these will remain separate fixtures.</Text>}
    {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
    <Button label={busy ? 'Saving…' : fixture?'Save fixture':'Save draft'} onPress={save} disabled={busy}/>
    <Button label="Cancel" variant="link" disabled={busy} onPress={onClose}/>
  </View>;
}
