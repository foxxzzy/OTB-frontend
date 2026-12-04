jest.mock('@/features/ecf/archiveRepository',()=>({getEcfResults:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import {useFocusedData} from '@/hooks/useFocusedData';
import { useEcf } from '@/features/ecf/useEcf';
import type { EcfSummary, EcfState } from '@/features/ecf/ecfTypes';
import { RecentFormSection } from '@/screens/home/components/RecentFormSection';
import { RecordSection } from './RecordSection';

jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/ecf/useEcf', () => ({ useEcf: jest.fn() }));
jest.mock('@/styles', () => ({
  ...jest.requireActual('@/styles'),
  useTheme: () => ({ colors: { win: 'green', chip: 'grey', loss: 'red', inkSecondary: 'white' } }),
}));

const record = { games: 3, wins: 1, draws: 1, losses: 1 };
const summary: EcfSummary = {
  identity: { ecfCode: '383735L', name: 'A Player', memberNumber: null, membershipCategory: null,
    membershipDueDate: null, fideId: null, title: null, federation: null, lastGameDate: null, primaryClub: null, clubs: [] },
  rating: { domain: 'standard', currentRating: 1300, previousRating: null, change: null, effectiveDate: '2026-10-01', history: [] },
  historyComplete: true, syncStatus: 'complete',
  activity: { ...record, source: 'ECF', white: record, black: { games: 0, wins: 0, draws: 0, losses: 0 },
    month: record, recentForm: ['win', 'draw', 'loss'], latestGameDate: '2026-10-29' },
};

function mockState(state:EcfState) {
 jest.mocked(useEcf).mockReturnValue({state,reload:jest.fn()});
 const summary=state.status==='ready'?state.summary:null;
 const activity=summary?.timeControls?.rapid?.activity ?? summary?.activity;
 const results=activity?.recentForm.map((outcome,i)=>({id:String(i),domain:summary?.timeControls?'R':'S',played_on:'2026-10-01',colour:'white',result:outcome==='win'?'1-0':outcome==='draw'?'1/2-1/2':'0-1'})) ?? [];
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{linked:!!activity,results}},reload:jest.fn()} as never);
}

function statValues(node: ReactNode): unknown[] {
  return Children.toArray(node).flatMap(child => {
    if (!isValidElement<{ children?: ReactNode; value?: unknown }>(child)) return [];
    return [...('value' in child.props ? [child.props.value] : []), ...statValues(child.props.children)];
  });
}

test('profile record uses only cached ECF results, including during refresh', () => {
  for (const syncStatus of ['complete', 'running'] as const) {
    mockState({ status: 'ready', summary: { ...summary, syncStatus } });
    expect(statValues(RecordSection())).toEqual([3, 1, 1, 1]);
    expect(JSON.stringify(RecentFormSection())).toContain('ECF recent form');
  }
});

test('unlinked/loading/error or missing ECF data never falls back to manually entered games', () => {
  for (const state of [{ status: 'unlinked' }, { status: 'loading' }, { status: 'error', message: 'Offline' }] as const) {
    mockState(state);
    if(state.status==='loading'){
      expect(JSON.stringify(RecordSection())).toContain('stats');
      expect(statValues(RecordSection())).toEqual([]);
    }else expect(RecordSection()).toBeNull();
    expect(RecentFormSection()).toBeNull();
  }
  mockState({ status: 'ready', summary: { ...summary, activity: null, syncStatus: 'running' } });
  expect(statValues(RecordSection())).toEqual([]);
  expect(JSON.stringify(RecordSection())).toContain('background');
  expect(RecentFormSection()).toBeNull();
});

test('profile record and form select only the chosen time control, never combined totals', () => {
  const rapid = { ...summary.activity!, games: 10, wins: 6, draws: 3, losses: 1 };
  const empty = { ...summary.activity!, games: 0, wins: 0, draws: 0, losses: 0, recentForm: [] };
  mockState({ status: 'ready', summary: { ...summary, timeControls: {
    standard: { rating: summary.rating, activity: summary.activity! },
    rapid: { rating: { ...summary.rating, domain: 'rapid' }, activity: { ...rapid, recentForm: ['draw'] } },
    blitz: { rating: { ...summary.rating, domain: 'blitz' }, activity: empty },
  } } });
  expect(statValues(RecordSection({ domain: 'standard' }))).toEqual([3, 1, 1, 1]);
  expect(statValues(RecordSection({ domain: 'rapid' }))).toEqual([10, 6, 3, 1]);
  expect(statValues(RecordSection({ domain: 'blitz' }))).toEqual([0, 0, 0, 0]);
  expect(JSON.stringify(RecentFormSection({ domain: 'rapid' }))).toContain('draw');
  mockState({ status: 'ready', summary });
  expect(statValues(RecordSection({ domain: 'rapid' }))).toEqual([]);
  expect(JSON.stringify(RecentFormSection({ domain: 'rapid' }))).toContain('No games yet this month.');
});

test('an ECF zero-game record stays zero rather than using app game totals', () => {
  const empty = { games: 0, wins: 0, draws: 0, losses: 0 };
  mockState({ status: 'ready', summary: { ...summary, activity: { ...summary.activity!, ...empty,
    white: empty, black: empty, month: empty, recentForm: [] } } });
  expect(statValues(RecordSection())).toEqual([0, 0, 0, 0]);
  expect(JSON.stringify(RecentFormSection())).toContain('No games yet this month.');
});
