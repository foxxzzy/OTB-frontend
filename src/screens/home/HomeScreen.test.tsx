import {Children,isValidElement,type ReactNode} from 'react';
import {HomeScreen} from './HomeScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import type {Game} from '@/features/games/gameTypes';
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/games/gameRepository',()=>({listMyGames:jest.fn()}));
jest.mock('./components/HomeHeader',()=>({HomeHeader:'HomeHeader'}));
jest.mock('./components/ScanGameButton',()=>({ScanGameButton:'PlayerActions'}));
jest.mock('./components/CaptainResponsibilities',()=>({CaptainResponsibilities:'Captain'}));
jest.mock('./components/SelectedFixtures',()=>({SelectedFixtures:'Upcoming'}));
jest.mock('./components/RecentRatedGames',()=>({RecentRatedGames:'RecentRated'}));
jest.mock('./components/RecentFormSection',()=>({RecentFormSection:'RecentForm'}));
jest.mock('./components/OpeningStatisticsLink',()=>({OpeningStatisticsLink:'Openings'}));
function sections(view:ReturnType<typeof HomeScreen>){return Children.toArray(view.props.children).filter(isValidElement).map(c=>c.type);}
const game={id:'game',moves:['e4','e6'],eco:'C00',colour:'white',result:'1-0'} as Game;
beforeEach(()=>jest.clearAllMocks());
test('Home keeps the exact requested order, with independent ECF form before captain and upcoming',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[game]},reload:jest.fn()} as never);
 expect(sections(HomeScreen())).toEqual(['HomeHeader','PlayerActions','RecentForm','Upcoming','RecentRated','Captain','Openings']);
 const actions=Children.toArray(HomeScreen().props.children).find(c=>isValidElement(c) && c.type==='PlayerActions');
 expect(isValidElement<{showScan:boolean}>(actions) && actions.props.showScan).toBe(false);
});
test('an empty library never hides ECF/captain/upcoming or introduces game placeholders',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[]},reload:jest.fn()} as never);
 expect(sections(HomeScreen())).toEqual(['HomeHeader','PlayerActions','RecentForm','Upcoming','RecentRated','Captain']);
 expect(JSON.stringify(HomeScreen())).not.toMatch(/Add your first game|Nothing here yet/);
});
test('games without meaningful opening stats keep the other sections without an empty openings link',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[{...game,moves:[]}]},reload:jest.fn()} as never);
 expect(sections(HomeScreen())).toEqual(['HomeHeader','PlayerActions','RecentForm','Upcoming','RecentRated','Captain']);
});
test.each([{status:'loading'},{status:'error',message:'Offline'}])('saved-game $status is explicit and does not gate independent sections',state=>{
 const retry=jest.fn();jest.mocked(useFocusedData).mockReturnValue({state,reload:retry} as never);
 const home=HomeScreen();expect(sections(home).slice(0,6)).toEqual(['HomeHeader','PlayerActions','RecentForm','Upcoming','RecentRated','Captain']);
 expect(sections(home)).not.toContain('Openings');expect(sections(home)).not.toContain('RecentGames');
 function props(node:ReactNode):Array<{label?:string;onPress?:()=>void;onRetry?:()=>void}>{return Children.toArray(node).flatMap(c=>isValidElement<{children?:ReactNode;label?:string;onPress?:()=>void;onRetry?:()=>void}>(c)?[c.props,...props(c.props.children)]:[]);}
 if(state.status==='error'){props(home).find(p=>p.onRetry!==undefined)!.onRetry!();expect(retry).toHaveBeenCalled();}
 else expect(sections(home)).toEqual(['HomeHeader','PlayerActions','RecentForm','Upcoming','RecentRated','Captain']);
});
