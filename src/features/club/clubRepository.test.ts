import { supabase } from '@/lib/supabase/client';
import { deleteClubEvent, manageMember, saveClubEvent, setClubRsvp, updateClubDetails } from './clubRepository';

jest.mock('@/lib/supabase/client', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
jest.mock('@/lib/api/client', () => ({ apiRequest: jest.fn() }));
jest.mock('@/lib/supabase/currentUserId', () => ({ getCurrentUserId: jest.fn() }));
const input = { name: 'Club night', starts_at: '2026-11-10T19:30:00Z', club_visibility: 'public' as const,
  member_entry_fee_pence: 0, entry_fee_pence: 550, address: 'High Street', chess_results_url: '' };
beforeEach(() => { jest.clearAllMocks(); jest.mocked(supabase.rpc).mockResolvedValue({ data: 'event', error: null } as never); });

test('event creation and editing use authenticated role-checked RPCs and preserve the event ID', async () => {
  expect(await saveClubEvent('club', input)).toBe('event');
  expect(supabase.rpc).toHaveBeenLastCalledWith('save_club_event', { p_club_id: 'club', p_details: { ...input, chess_results_url: null } });
  expect(await saveClubEvent('club', input, 'event')).toBe('event');
  expect(supabase.rpc).toHaveBeenLastCalledWith('save_club_event', { p_club_id: 'club', p_event_id: 'event', p_details: { ...input, chess_results_url: null } });
  expect(supabase.from).not.toHaveBeenCalled();
});

test('missing migrations and validation failures never masquerade as an admin error', async () => {
  jest.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'Missing function' } } as never);
  await expect(saveClubEvent('club', input)).rejects.toThrow('docs/sql/club-management.sql');
  jest.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { code: '23514', message: 'Invalid data' } } as never);
  await expect(saveClubEvent('club', input)).rejects.toThrow('details aren’t valid');
  jest.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { code: '42501', message: 'Denied' } } as never);
  await expect(saveClubEvent('club', input)).rejects.toThrow('approved club owners and admins');
});

test('club editing and event deletion carry only the scoped resource IDs and editable details', async () => {
  await updateClubDetails('club', ' New name ', ' About us ', ' abcd ');
  expect(supabase.rpc).toHaveBeenLastCalledWith('update_club_details', { p_club_id: 'club', p_name: 'New name', p_description: 'About us', p_ecf_code: 'ABCD' });
  await deleteClubEvent('club', 'event');
  expect(supabase.rpc).toHaveBeenLastCalledWith('delete_club_event', { p_club_id: 'club', p_event_id: 'event' });
});

test('clearing an RSVP uses the current account through a checked atomic RPC', async () => {
  await setClubRsvp('event',null,3);
  expect(supabase.rpc).toHaveBeenLastCalledWith('set_club_event_rsvp',{p_event:'event',p_response:null,p_version:3});
  expect(supabase.from).not.toHaveBeenCalled();
});
test('weekly creation uses the existing event fields in one atomic series operation',async()=>{
 const weekly={...input,repeatWeekly:true,repeatUntil:'2027-12-31'};
 await saveClubEvent('club',weekly);
 expect(supabase.rpc).toHaveBeenLastCalledWith('create_club_event_series',{p_club_id:'club',p_details:{...weekly,chess_results_url:null},p_ends_on:'2027-12-31'});
});

test('the join prerequisite returns an actionable ECF error from the authenticated database function', async () => {
  jest.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { code: 'PT422', message: 'Link your ECF identity before requesting club membership' } } as never);
  await expect(manageMember('club', 'request')).rejects.toThrow('Link your ECF identity');
  expect(supabase.rpc).toHaveBeenLastCalledWith('manage_club_member', { p_club_id: 'club', p_action: 'request' });
});
