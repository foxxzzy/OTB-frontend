jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { useFocusedData } from '@/hooks/useFocusedData';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { getClubMembers, getClubMemberManagement, manageMember } from '@/features/club/clubRepository';
import type { ClubOverview } from '@/features/club/clubApiTypes';
import { MembersScreen } from './MembersScreen';

jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@/features/club/WorkspaceProvider', () => ({ useWorkspace: jest.fn() }));
jest.mock('@/features/profile/useProfile', () => ({ useLoadedProfile: () => ({ id: 'me' }) }));
jest.mock('@/features/club/clubRepository', () => ({ getClubMembers: jest.fn(), getClubMemberManagement: jest.fn(), manageMember: jest.fn() }));
jest.mock('@/features/club/useRequestAffiliations', () => ({ useRequestAffiliations: () => ({ forMember: (member: { affiliation?: unknown }) => ({ affiliation: member.affiliation }), retry: jest.fn() }) }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => ({ colors: {} }) }));
let mockStates: Record<number, unknown> = {};
let mockIndex = 0;
const mockSetState = jest.fn();
jest.mock('react', () => ({ ...jest.requireActual('react'),
  useState: (initial: unknown) => { const index = mockIndex++; return [Object.hasOwn(mockStates, index) ? mockStates[index] : initial, mockSetState]; },
  useRef: (initial: unknown) => ({ current: initial }), useCallback: (callback: unknown) => callback, useEffect: jest.fn(),
}));
const base: ClubOverview = {
  club: { id: 'club', name: 'Our club', description: '', ecf_code: '9BAJ', created_at: '', role: 'owner', status: 'approved', memberCount: 2 },
  members: [
    { id: 'me', name: 'Owner', role: 'owner', status: 'approved', ecfCode: '120787J' },
    { id: 'alice', name: 'Alice', role: 'member', status: 'approved', ecfCode: '383735L' },
    { id: 'bob', name: 'Bob', role: 'member', status: 'pending', ecfCode: '123456A', affiliation: { status: 'affiliated', clubs: [{ code: '9BAJ', name: 'Our club' }], checkedAt: null, needsRefresh: false } },
    { id: 'removed', name: 'Removed', role: 'member', status: 'removed' }, { id: 'rejected', name: 'Rejected', role: 'member', status: 'rejected' },
  ], events: [], games: [], reports: [],
};
type Props = { children?: ReactNode; label?: string; name?: string; disabled?: boolean; accessibilityLabel?: string; onPress?: () => Promise<void>; options?: Array<{ value: string; label: string }> };
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}
const render = (panel?: 'members' | 'requests', management=true) => MembersScreen({ management,
  route: {key:'members-test',name:'Members',params:{clubId:'club',...(panel?{panel}:{})}} });
const reload = jest.fn();
beforeEach(() => {
  jest.clearAllMocks(); mockStates = {}; mockIndex = 0;
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'club' } as never);
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: base }, reload, reloadAfterMutation:reload } as never);
});

test('Members and Requests are separate panels; removed/rejected records never appear', () => {
  const props = propsIn(render());
  expect(props.find(item => item.options)?.options).toEqual([{ value: 'members', label: 'Members (2)' }, { value: 'requests', label: 'Requests (1)' }]);
  expect(props.map(item => item.name).filter(Boolean)).toEqual(['Owner · you', 'Alice']);
  expect(props.some(item => item.children?.toString().includes('ECF 383735L'))).toBe(true);
  expect(props.some(item => item.accessibilityLabel === 'Manage Alice')).toBe(true);
  expect(props.map(item => item.label)).not.toContain('Make admin');
  expect(props.map(item => item.label)).not.toContain('Remove member');
});

test('Requests shows only applicants, their ECF codes and review controls', () => {
  const props = propsIn(render('requests'));
  expect(props.map(item => item.name).filter(Boolean)).toEqual(['Bob']);
  expect(props.some(item => item.children?.toString().includes('ECF 123456A'))).toBe(true);
  expect(props.some(item => item.label === 'Approve' && !item.disabled)).toBe(true);
  expect(props.map(item => item.label)).toContain('Decline');
});

test('the ellipsis menu contains owner actions; other admins cannot manage peer admins', () => {
  mockStates[1] = 'alice';
  let labels = propsIn(render()).map(item => item.label);
  expect(labels).toEqual(expect.arrayContaining(['Make admin', 'Transfer ownership', 'Remove member']));
  mockIndex = 0;
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: {
    ...base, club: { ...base.club, role: 'admin' }, members: base.members.map(member => member.id === 'alice' ? { ...member, role: 'admin' } : member),
  } }, reload, reloadAfterMutation:reload } as never);
  labels = propsIn(render()).map(item => item.label);
  expect(labels).not.toContain('Make member');
  expect(labels).not.toContain('Transfer ownership');
  expect(labels).not.toContain('Remove member');
});

test('personal browsing hides request review and member management controls', () => {
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'user' } as never);
  const props = propsIn(render('requests',false));
  expect(props.some(item => item.options)).toBe(false);
  expect(props.some(item => item.accessibilityLabel?.startsWith('Manage '))).toBe(false);
  expect(props.map(item => item.name).filter(Boolean)).toEqual(['Owner · you', 'Alice']);
});

test('confirmed removal uses the selected member, hides them locally and reloads once', async () => {
  mockStates = { 1: 'alice', 2: 'remove' };
  const button = propsIn(render()).find(item => item.label === 'Remove member')!;
  await Promise.all([button.onPress!(), button.onPress!()]);
  expect(manageMember).toHaveBeenCalledTimes(1);
  expect(manageMember).toHaveBeenCalledWith('club', 'remove', 'alice');
  expect(reload).toHaveBeenCalledTimes(1);
  const changes = mockSetState.mock.calls.map(([argument]) => typeof argument === 'function' ? argument({}) : argument);
  expect(changes).toContainEqual({ alice: 'removed' });
});

test('a legacy applicant who unlinked ECF cannot be approved', () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { ...base,
    members: base.members.map(member => member.id === 'bob' ? { ...member, ecfCode: null } : member),
  } }, reload, reloadAfterMutation:reload } as never);
  expect(propsIn(render('requests')).find(item => item.label === 'Approve')?.disabled).toBe(true);
});

test('ordinary administrator browsing calls only the directory API; administration uses its separate server-authorised API',async()=>{
  jest.mocked(getClubMembers).mockResolvedValue(base);
  jest.mocked(getClubMemberManagement).mockResolvedValue(base);
  render(undefined,false);
  await jest.mocked(useFocusedData).mock.calls.at(-1)![0]();
  expect(getClubMembers).toHaveBeenCalledWith('club',undefined);
  expect(getClubMemberManagement).not.toHaveBeenCalled();
  mockIndex=0;
  render(undefined,true);
  await jest.mocked(useFocusedData).mock.calls.at(-1)![0]();
  expect(getClubMemberManagement).toHaveBeenCalledWith('club',undefined);
});

test('a failed privilege revalidation cannot leave a cached administrative roster on screen',()=>{
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:base,refreshError:{kind:'permission'}},reload,reloadAfterMutation:reload} as never);
  const props=propsIn(render());
  expect(props.map(item=>item.name).filter(Boolean)).toEqual([]);
  expect(props.some(item=>item.accessibilityLabel?.startsWith('Manage '))).toBe(false);
});
