import {Children,isValidElement,type ReactNode} from 'react';
import {StyleSheet,useWindowDimensions,type ViewStyle} from 'react-native';
import {ClubHomeSkeleton,ClubSelectorSkeleton,SkeletonList,skeletonRowCount} from './SkeletonLayouts';
import {Skeleton,SkeletonCard,SkeletonText} from './Skeleton';
import {listCard,textVariants} from '@/styles';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions',()=>({__esModule:true,default:jest.fn(()=>({height:844,width:390,fontScale:1,scale:3}))}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').darkColors})}));
type Props={children?:ReactNode;style?:ViewStyle;variant?:string;width?:number;height?:number};
function shapes(node:ReactNode):Array<{type:unknown;props:Props}>{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[{type:child.type,props:child.props},...shapes(child.props.children)]:[]);}

test.each([568,844,1024])('full lists cover a %ipx viewport instead of stopping at three cards',height=>{
 jest.mocked(useWindowDimensions).mockReturnValue({height,width:390,fontScale:1,scale:3});
 for(const variant of ['events','games','recordedGames'] as const){
  const tree=SkeletonList({variant,fill:true});
  expect(Children.count(tree.props.children)).toBeGreaterThan(3);
  const row=variant==='events'?120:variant==='games'?128:112;
  expect(Children.count(tree.props.children)*row).toBeGreaterThan(height);
 }
});
test('preview counts are preserved and viewport count responds to font scaling and rotation',()=>{
 expect(skeletonRowCount(1024,120,1,1,true)).toBe(1);
 expect(skeletonRowCount(844,120,2,undefined,true)).toBe(5);
 expect(skeletonRowCount(390,120,1,undefined,true)).toBe(5);
 expect(skeletonRowCount(844,120,1,undefined,false)).toBe(3);
});
test('events and games use their loaded card spacing and reserve matching typography',()=>{
 jest.mocked(useWindowDimensions).mockReturnValue({height:844,width:390,fontScale:1.5,scale:3});
 for(const [variant,gap,padding] of [['events',listCard.eventSpacing,listCard.eventPadding],['games',listCard.gameSpacing,listCard.gamePadding]] as const){
  const list=SkeletonList({variant,count:2});expect(list.props.style.gap).toBe(gap);
  const card=Children.toArray(list.props.children)[0];expect(isValidElement(card)).toBe(true);
  const rendered=(isValidElement(card)?card.type:null) as (props:object)=>ReactNode;
  const content=shapes(rendered(isValidElement(card)?card.props as object:{}));
  expect(content.some(s=>s.props.style?.padding===padding)).toBe(true);
  if(variant==='events')expect(content.some(s=>s.props.style?.width===listCard.eventSaveWidth && s.props.style?.paddingTop===16)).toBe(true);
 }
 expect(StyleSheet.flatten(SkeletonText({variant:'rowTitle'}).props.style).height).toBe(Number(textVariants.rowTitle.lineHeight)*1.5);
});
test('Clubs has a selector, four-tab strip and grouped activity and members cards rather than dashboard tiles',()=>{
 const selector=ClubSelectorSkeleton();expect(selector.type).toBe(SkeletonCard);
 expect(selector.props.style).toMatchObject({paddingHorizontal:12,paddingVertical:10,borderRadius:12});
 expect(shapes(selector).some(s=>s.type===Skeleton && s.props.width===42)).toBe(true);
 const club=ClubHomeSkeleton();const children=Children.toArray(club.props.children);
 const tabBar=children[0];expect(isValidElement<Props>(tabBar) && Children.count(tabBar.props.children)).toBe(4);
 const cards=shapes(club).filter(s=>s.type===SkeletonCard);expect(cards).toHaveLength(2);
 expect(Children.count(cards[0].props.children)).toBe(3);
 expect(shapes(club).filter(s=>s.props.style?.minHeight===80)).toHaveLength(4);
});
test('club game loading uses one grouped container and event lists support their real outer row gap',()=>{
 const games=SkeletonList({variant:'clubGames',count:6});expect(games.type).toBe(SkeletonCard);
 expect(Children.count(games.props.children)).toBe(6);
 expect(SkeletonList({variant:'events',count:6,itemGap:22}).props.style.gap).toBe(22);
});
