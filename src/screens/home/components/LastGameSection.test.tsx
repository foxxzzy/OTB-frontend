import {Children,isValidElement,type ReactNode} from 'react';
import {LastGameSection} from './LastGameSection';
import type {Game} from '@/features/games/gameTypes';
const mockNavigate=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/features/games/components/GameRow',()=>({GameRow:'GameRow'}));
type Props={children?:ReactNode;game?:Game;onPress?:()=>void;action?:{label:string;onPress:()=>void}};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
test('the compact recent preview preserves game replay and the full Games destination',()=>{
 const games=Array.from({length:5},(_,id)=>({id:String(id)})) as Game[];
 const nodes=props(LastGameSection({games}));
 expect(nodes.flatMap(p=>p.game?[p.game.id]:[])).toEqual(['0','1','2']);
 nodes.find(p=>p.game?.id==='1')!.onPress!();expect(mockNavigate).toHaveBeenLastCalledWith('GameDetails',{gameId:'1'});
 nodes.find(p=>p.action?.label==='View library')!.action!.onPress();expect(mockNavigate).toHaveBeenLastCalledWith('MainTabs',{screen:'Games'});
 expect(LastGameSection({games:[]})).toBeNull();
});
