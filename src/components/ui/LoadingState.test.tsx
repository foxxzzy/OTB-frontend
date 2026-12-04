import {Children,isValidElement,type ReactNode} from 'react';
import {LoadingState,type LoadingVariant} from './LoadingState';
import {Skeleton,SkeletonCard} from './Skeleton';
import {StyleSheet} from 'react-native';
import {SkeletonList} from './SkeletonLayouts';
import {darkColors,lightColors} from '@/styles/colors';
let mockDark=true;
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:mockDark?jest.requireActual('@/styles/colors').darkColors:jest.requireActual('@/styles/colors').lightColors})}));
type Props={children?:ReactNode;onPress?:unknown;style?:unknown;accessibilityLabel?:string;accessibilityRole?:string;variant?:string;accessibilityState?:{busy?:boolean};width?:unknown;height?:number};
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...nodes(child.props.children)]:[]);}
const variants:LoadingVariant[]=['list','events','games','members','card','row','form','detail','board','chart','profile','dashboard','formResults','gameRows','stats','actions','text','recordedGames','upcoming','clubHome','clubSelector','clubGames','fixtures','discoverEvents','recordedRows','formResultsCompact','savedPreview','captainDashboard','captainFixtures'];
test.each(variants)('%s skeleton is a single accessible busy region with no interactive or fabricated content',variant=>{
 const tree=LoadingState({variant,label:'Loading your content'});const props=nodes(tree);
 expect(tree.props.accessibilityRole).toBe('progressbar');expect(tree.props.accessibilityState).toEqual({busy:true});expect(tree.props.accessibilityLabel).toBe('Loading your content');
 expect(tree.props.pointerEvents).toBe('none');expect(props.some(p=>p.onPress)).toBe(false);
 function text(node:ReactNode):string{return Children.toArray(node).map(child=>typeof child==='string'?child:isValidElement<Props>(child)?text(child.props.children):'').join('');}
 expect(text(tree)).toBe('');
});
test('event placeholders reserve date tiles; recent form reserves eight evenly spaced results',()=>{
 const tree=LoadingState({variant:'events',count:2});
 const list=nodes(tree).find(p=>p.variant==='events')!;expect(list).toMatchObject({count:2,fill:false});
 expect(JSON.stringify(tree)).toContain('events');
 const form=nodes(LoadingState({variant:'formResults'}));expect(form.filter(p=>p.height===40)).toHaveLength(8);
});
test.each([true,false])('placeholder fills and card surfaces follow the active theme (dark=%s)',dark=>{
 mockDark=dark;const colors=dark?darkColors:lightColors;
 const block=Skeleton({width:42,height:42,round:true});expect(block.props.style[0]).toMatchObject({width:42,height:42,borderRadius:21,backgroundColor:colors.secondary});
 const card=SkeletonCard({children:null});expect(StyleSheet.flatten(card.props.style)).toMatchObject({backgroundColor:colors.surface,borderColor:colors.hairline});
});
test('screen loaders have gutters; nested loaders can use their parent spacing without double insets',()=>{
 expect(StyleSheet.flatten(LoadingState({}).props.style)).toMatchObject({paddingHorizontal:20});
 expect(StyleSheet.flatten(LoadingState({inset:false}).props.style)).toMatchObject({paddingHorizontal:0});
});
test('full event and game lists request viewport coverage, while previews retain their explicit count',()=>{
 for(const variant of ['games','recordedGames','events','fixtures','upcoming','clubGames'] as const){
  const tree=LoadingState({variant});const list=Children.toArray(tree.props.children.props.children.props.children)[0];
  expect(isValidElement(list) && list.type).toBe(SkeletonList);
  expect(nodes(tree).find(p=>p.variant===variant)).toMatchObject({fill:true,count:undefined});
  expect(nodes(LoadingState({variant,count:1})).find(p=>p.variant===variant)).toMatchObject({fill:false,count:1});
 }
});
test('Home and Profile form loaders match their different result tile sizes',()=>{
 expect(nodes(LoadingState({variant:'formResults'})).filter(p=>p.height===40)).toHaveLength(8);
 expect(nodes(LoadingState({variant:'formResultsCompact'})).filter(p=>p.height===30 && p.width===30)).toHaveLength(8);
 expect(nodes(LoadingState({variant:'chart'})).some(p=>p.height===92)).toBe(true);
});
