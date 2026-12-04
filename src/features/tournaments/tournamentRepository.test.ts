import { apiRequest, ApiError } from '@/lib/api/client';
import { getNextClubEvent, getUpcomingClubEvents } from '@/features/club/clubRepository';
import { supabase } from '@/lib/supabase/client';
import { getCurrentUserId } from '@/lib/supabase/currentUserId';
import type { TableRow } from '@/lib/supabase/database.types';
import { getMyNextTournament, getMyPlan, getTournament, listMyPlans, listUpcomingTournaments, listMyUpcomingTournaments, setMyPlan } from './tournamentRepository';

jest.mock('@/lib/supabase/client', () => ({ supabase: {rpc:jest.fn(), from: jest.fn(), auth: { getSession: jest.fn() } } }));
jest.mock('@/lib/supabase/currentUserId', () => ({ getCurrentUserId: jest.fn() }));
jest.mock('@/lib/api/client', () => ({ ...jest.requireActual('@/lib/api/client'), apiRequest: jest.fn() }));
jest.mock('@/features/club/clubRepository', () => ({ getNextClubEvent: jest.fn(), getUpcomingClubEvents: jest.fn() }));

function rowsQuery(data: unknown[]) {
  const query = { select: () => query, eq: () => query, order: () => query, in: () => query, gt: () => query, or:()=>query, neq: () => query,
    range: async () => ({ data, error: null }),
    then: (resolve: (value: unknown) => unknown) => resolve({ data, error: null }) };
  return query;
}

const row: TableRow<'events'> = {
  owner_id:null,address: null, member_entry_fee_pence: null,
  chess_results_url: 'https://s3.chess-results.com/tnr1445162.aspx',
  series_id:null,occurrence_local:null,occurrence_skipped:false,series_suspended:false,occurrence_cancelled:false,attendance_version:1,
  club_id: null, club_visibility: 'members', club_status: 'published',
  id: 'stable-event-id', source: 'ecf_calendar', source_id: '123', source_url: 'https://ecf.example/event', entry_url: 'https://entry.example/form',
  synced_at: '2026-10-29T12:00:00Z', name: 'A real congress', starts_at: '2026-10-24T09:00:00Z', ends_at: '2026-11-01T23:59:59Z',
  venue: 'London', latitude: null, longitude: null, rounds: null, time_control: null, rating_systems: ['ECF', 'FIDE'],
  entry_fee_pence: null, entries_close_on: null, organiser: null, sections: [],
  description: 'Published description', image_url: null, all_day: true, timezone: 'Europe/London',
  event_types: ['Standard', 'Rapid', 'Blitz'], rating_status: 'rated',
};

beforeEach(() => {
  jest.useFakeTimers({now:new Date('2026-10-31T12:00:00Z')});
  jest.clearAllMocks();
  jest.mocked(getCurrentUserId).mockResolvedValue('authenticated-user');
  jest.mocked(getNextClubEvent).mockResolvedValue(null);
  jest.mocked(getUpcomingClubEvents).mockResolvedValue([]);
});
afterEach(()=>jest.useRealTimers());
test('cached club and saved events cannot keep ended activities in Home; live activities remain',async()=>{
 const live={...row,id:'live',starts_at:'2026-10-30T09:00:00Z',ends_at:'2026-11-01T20:00:00Z'};
 const ended={...row,id:'ended',starts_at:'2026-10-30T09:00:00Z',ends_at:'2026-10-31T12:00:00Z'};
 jest.mocked(getUpcomingClubEvents).mockResolvedValue([{event:ended,clubName:'Club'}]);
 jest.mocked(supabase.from).mockImplementation((table:string)=>rowsQuery(table==='user_events'
   ?[live,ended].map(e=>({event_id:e.id,saved:true,going:true})):table==='events'?[live,ended]:[]) as never);
 expect((await listMyUpcomingTournaments()).map(e=>e.tournament.id)).toEqual(['live']);
});

test('Discover loads the complete authenticated API dataset and details preserve stable IDs and links', async () => {
  const rows = Array.from({ length: 254 }, (_, index) => ({ ...row, id: `event-${index}` }));
  jest.mocked(apiRequest).mockResolvedValueOnce({ events: rows, stale: false, syncedAt: row.synced_at }).mockResolvedValueOnce(row);
  const events = await listUpcomingTournaments();
  expect(events).toHaveLength(254);
  expect(events[253].types).toEqual(['Standard', 'Rapid', 'Blitz']);
  expect(events[0].entryFeePence).toBeNull();
  expect(apiRequest).toHaveBeenNthCalledWith(1, '/events',{signal:undefined});
  const detail = await getTournament(row.id);
  expect(apiRequest).toHaveBeenLastCalledWith('/events/stable-event-id',{signal:undefined});
  expect(detail).toMatchObject({ id: row.id, description: row.description, entryUrl: row.entry_url, sourceUrl: row.source_url, chessResultsUrl: row.chess_results_url, allDay: true });
  expect(supabase.from).not.toHaveBeenCalled();
});

test('only a missing event becomes empty state; outages never become mock results', async () => {
  jest.mocked(apiRequest).mockRejectedValueOnce(new ApiError(404, 'Event not found'));
  await expect(getTournament(row.id)).resolves.toBeNull();
  jest.mocked(apiRequest).mockRejectedValue(new ApiError(502, 'Calendar unavailable'));
  await expect(listUpcomingTournaments()).rejects.toMatchObject({ status: 502 });
  await expect(getTournament(row.id)).rejects.toMatchObject({ status: 502 });
});

test('saved/going writes still use the authenticated Supabase profile and the stable event ID', async () => {
  const chain = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn(), delete: jest.fn(), upsert: jest.fn() };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.delete.mockReturnValue(chain);
  chain.maybeSingle.mockResolvedValue({ data: { saved: true, going: false }, error: null });
  chain.upsert.mockResolvedValue({ error: null });
  jest.mocked(supabase.from).mockReturnValue(chain as never);
  jest.mocked(supabase.rpc).mockResolvedValue({error:null} as never);
  await setMyPlan(row.id, { saved: true, going: false });
  expect(supabase.rpc).toHaveBeenLastCalledWith('set_event_plan',{p_event:row.id,p_saved:true,p_going:false,p_version:1});
  expect(await getMyPlan(row.id)).toEqual({ saved: true, going: false });
  expect(chain.eq).toHaveBeenCalledWith('profile_id', 'authenticated-user');
  expect(chain.eq).toHaveBeenCalledWith('event_id', row.id);
  await setMyPlan(row.id, { saved: false, going: false });
  expect(supabase.rpc).toHaveBeenLastCalledWith('set_event_plan',{p_event:row.id,p_saved:false,p_going:false,p_version:1});
});

test('home next-event and Saved reuse stored plans and include ongoing calendar events', async () => {
  jest.mocked(supabase.from).mockReturnValue(rowsQuery([{ event_id: row.id, saved: false, going: true }]) as never);
  expect(await listMyPlans()).toEqual(new Map([[row.id, { saved: false, going: true }]]));
  jest.mocked(apiRequest).mockResolvedValue({ events: [row] });
  expect(await getMyNextTournament()).toMatchObject({ tournament: { id: row.id }, plan: { going: true } });
});

test('Home shows the next relevant club event even when no personal events are saved', async () => {
  jest.mocked(supabase.from).mockReturnValue(rowsQuery([]) as never);
  jest.mocked(getNextClubEvent).mockResolvedValue({ event: { ...row, club_id: 'club' }, clubName: 'My club' });
  expect(await getMyNextTournament()).toMatchObject({ tournament: { id: row.id, clubId: 'club' }, clubName: 'My club' });
});

test('a cached club event stays available when calendar loading fails', async () => {
  jest.mocked(supabase.from).mockReturnValue(rowsQuery([{ event_id: 'personal', saved: true, going: false }]) as never);
  jest.mocked(getNextClubEvent).mockResolvedValue({ event: { ...row, club_id: 'club' }, clubName: 'My club' });
  jest.mocked(apiRequest).mockRejectedValue(new ApiError(502, 'Calendar unavailable'));
  expect(await getMyNextTournament()).toMatchObject({ clubName: 'My club' });
});

test('declining a saved club event removes it from Home recommendations', async () => {
  const plans = { data: [{ event_id: row.id, saved: true, going: false }], error: null };
  const responses = { data: [{ event_id: row.id }], error: null };
  jest.mocked(supabase.from).mockImplementation((table: string) => rowsQuery(table === 'user_events' ? plans.data : responses.data) as never);
  jest.mocked(apiRequest).mockResolvedValue({ events: [{ ...row, club_id: 'club' }] });
  expect(await getMyNextTournament()).toBeNull();
});

test('the full upcoming list merges all club events and stored plans, deduplicates and sorts by actual start time', async () => {
  const clubEvent = { ...row, id: 'club-event', starts_at: '2030-11-05T19:30:00Z', club_id: 'club' };
  const saved = { ...row, id: 'saved', starts_at: '2030-11-01T09:00:00Z' };
  jest.mocked(getUpcomingClubEvents).mockResolvedValue([{ event: clubEvent, clubName: 'My club' }]);
  jest.mocked(supabase.from).mockImplementation((table: string) => rowsQuery(table === 'user_events'
    ? [{ event_id: saved.id, saved: true, going: false }, { event_id: clubEvent.id, saved: true, going: true }]
    : table === 'events' ? [clubEvent, saved] : []) as never);
  const events = await listMyUpcomingTournaments();
  expect(events.map(e => e.tournament.id)).toEqual(['saved', 'club-event']);
  expect(events[1]).toMatchObject({ clubName: 'My club', plan: { going: true } });
  expect(apiRequest).not.toHaveBeenCalled(); // saved events come directly from the database cache
});
test('declined club events are omitted even if they remain saved', async () => {
  const clubEvent = { ...row, club_id: 'club', starts_at: '2030-11-05T19:30:00Z' };
  jest.mocked(supabase.from).mockImplementation((table: string) => rowsQuery(table === 'user_events'
    ? [{ event_id: row.id, saved: true, going: false }] : table === 'events' ? [clubEvent] : [{ event_id: row.id }]) as never);
  expect(await listMyUpcomingTournaments()).toEqual([]);
});
test('saved plans load past the first database page', async () => {
  const query = rowsQuery([]);
  const range = jest.fn().mockResolvedValueOnce({ data: Array.from({ length: 500 }, (_, i) => ({ event_id: `event-${i}`, saved: true, going: false })), error: null })
    .mockResolvedValueOnce({ data: [{ event_id: 'last', saved: false, going: true }], error: null });
  query.range = range;
  jest.mocked(supabase.from).mockReturnValue(query as never);
  expect((await listMyPlans()).size).toBe(501);
  expect(range).toHaveBeenLastCalledWith(500, 999);
});
