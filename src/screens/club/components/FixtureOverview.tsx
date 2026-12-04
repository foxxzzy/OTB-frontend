import {View} from 'react-native';
import {Text} from '@/components/ui/Text';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {isFixturePast} from '@/features/club/fixtureWorkflow';
import {formatShortDate, isValidIsoDate} from '@/utils/formatDate';
import {fixtureWhen} from './FixtureCard';

export function FixtureOverview({fixture: f}: {fixture: LeagueFixture}) {
 const home = f.is_home ? f.teamName : f.opponent, away = f.is_home ? f.opponent : f.teamName;
 const when = f.starts_at && Number.isFinite(Date.parse(f.starts_at)) ? fixtureWhen(f) : `${isValidIsoDate(f.fixture_date) ? formatShortDate(f.fixture_date) : 'Date to be confirmed'} · Time to be confirmed`;
 const status = f.status === 'cancelled' ? 'Cancelled' : f.status === 'postponed' ? 'Postponed' : isFixturePast(f) ? 'Past fixture' : f.workflow_stage === 'draft' ? 'Draft fixture' : f.starts_at && Date.parse(f.starts_at) <= Date.now() ? 'In progress' : null;
 const competition = [f.competition, f.division, f.season].filter(Boolean).join(' · ');
 const format = [f.expected_boards ? `${f.expected_boards} boards` : null, f.duration_minutes ? `About ${f.duration_minutes} minutes` : null].filter(Boolean).join(' · ');
 return <View style={{gap: 12}}>
  <Text variant="sectionLabel" tone="copper" align="center">{f.clubName || 'Club fixture'}</Text>
  {!!competition && <Text variant="caption" tone="secondary" align="center">{competition}</Text>}
  <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
   <View testID="fixture-home-team" style={{flex: 1, minWidth: 0, gap: 4}}><Text variant="caption" tone="muted" align="center">Home</Text><Text variant="playerName" align="center">{home || 'Home team'}</Text></View>
   <Text variant={f.result ? 'headline' : 'caption'} tone={f.result ? 'primary' : 'muted'}>{f.result || 'vs'}</Text>
   <View testID="fixture-away-team" style={{flex: 1, minWidth: 0, gap: 4}}><Text variant="caption" tone="muted" align="center">Away</Text><Text variant="playerName" align="center">{away || 'Away team'}</Text></View>
  </View>
  <View style={{gap: 4}}>
   <Text variant="bodyStrong" align="center">{when}</Text>
   <Text tone="secondary" variant="caption" align="center">{f.venue || 'Venue to be confirmed'}</Text>
   {!!f.address && <Text variant="caption" tone="muted" align="center">{f.address}</Text>}
   {!!format && <Text variant="caption" tone="muted" align="center">{format}</Text>}
   {!!status && <Text variant="bodyStrong" tone={f.status === 'cancelled' ? 'loss' : f.status === 'postponed' ? 'warning' : 'secondary'} align="center">{status}</Text>}
  </View>
 </View>;
}
