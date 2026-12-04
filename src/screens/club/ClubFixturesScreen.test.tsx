jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/features/club/schedulingRepository',()=>({switchCommitment:jest.fn()}));
import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {listFixtures,listLmsMappings} from '@/features/club/fixtureRepository';
import {getClub} from '@/features/club/clubRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {ClubFixturesScreen} from './ClubFixturesScreen';

jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(value:unknown)=>value,useState:(value:unknown)=>[value,jest.fn()],useRef:(value:unknown)=>({current:value})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({listFixtures:jest.fn(),listLmsMappings:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({getClub:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
type Props={children?:ReactNode;label?:string};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...props(child.props.children)]:[]);}
const route={params:{clubId:'club'}} as RootScreenProps<'ClubFixtures'>['route'];
const data={isAdmin:true,teams:[{id:'team',canManage:true}],fixtures:[],members:[]};

beforeEach(()=>{
  jest.clearAllMocks();
  jest.mocked(useWorkspace).mockReturnValue({mode:'club'} as never);
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data},reload:jest.fn()} as never);
});
test('manual management exposes clear primary actions and an empty state, and never loads LMS configuration',async()=>{
  const entries=props(ClubFixturesScreen({route} as RootScreenProps<'ClubFixtures'>));
  expect(entries.map(p=>p.label)).toEqual(expect.arrayContaining(['Create fixture','Manage teams and captains']));
  expect(entries.some(p=>p.children==='No fixtures scheduled yet')).toBe(true);
  expect(entries.map(p=>p.label)).not.toContain('League import');
  jest.mocked(listFixtures).mockResolvedValue(data as never);
  jest.mocked(getClub).mockResolvedValue({members:[]} as never);
  await jest.mocked(useFocusedData).mock.calls[0][0]();
  expect(listLmsMappings).not.toHaveBeenCalled();
});
test('personal members do not receive management actions',()=>{
  jest.mocked(useWorkspace).mockReturnValue({mode:'user'} as never);
  const labels=props(ClubFixturesScreen({route} as RootScreenProps<'ClubFixtures'>)).map(p=>p.label);
  expect(labels).not.toContain('Create fixture');
  expect(labels).not.toContain('Manage teams and captains');
});
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
