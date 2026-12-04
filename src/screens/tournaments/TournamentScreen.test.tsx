jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import type {Tournament} from '@/features/tournaments/tournamentTypes';
import {useFocusedData} from '@/hooks/useFocusedData';
import {TournamentScreen} from './TournamentScreen';

jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useEffect:jest.fn(),useState:(initial:unknown)=>[initial,jest.fn()]}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/tournaments/tournamentRepository',()=>({getMyPlan:jest.fn(),getTournament:jest.fn(),setMyPlan:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({getClubRsvp:jest.fn()}));
jest.mock('./components/ClubEventRsvpActions',()=>({ClubEventRsvpActions:'ClubEventRsvpActions'}));
jest.mock('./components/ClubEventAttendance',()=>({ClubEventAttendance:'ClubEventAttendance'}));
jest.mock('./components/ClubEventManagement',()=>({ClubEventManagement:'ClubEventManagement'}));
jest.mock('./components/PersonalEventManagement',()=>({PersonalEventManagement:'PersonalEventManagement'}));

type Props={children?:ReactNode;label?:string;value?:string};
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...nodes(child.props.children)]:[]);}

test.each(['2030-11-05T22:30:00.000Z','2030-11-05T22:30:00+00:00'])('opening a newly saved or reloaded personal event renders its full end timestamp: %s',endsAt=>{
 const tournament={id:'saved-event',personal:true,name:'My chess night',startsAt:'2030-11-05T19:30:00Z',endsAt,timezone:'Europe/London',ratingSystems:[],sections:[],entryFeePence:0,rounds:null} as unknown as Tournament;
 jest.mocked(useFocusedData).mockReturnValueOnce({state:{status:'ready',data:tournament},reload:jest.fn()} as never).mockReturnValue({state:{status:'ready',data:{plan:{saved:true,going:false},rsvp:null}},reload:jest.fn()} as never);
 const loaded=TournamentScreen({route:{params:{tournamentId:tournament.id}}} as RootScreenProps<'Tournament'>);
 // Render the real detail component too: checking only the loading screen misses
 // crashes after the save succeeds and navigation opens the fetched record.
 const renderDetails=loaded.type as (props:typeof loaded.props)=>ReactNode;
 const detail=renderDetails(loaded.props);
 expect(nodes(detail).find(node=>node.label==='Ends')?.value).toBe('5 November · 22:30');
});
