import {useContext,useId,useState,type ReactNode} from 'react';
import {Animated,View,useWindowDimensions,type StyleProp,type ViewStyle,type DimensionValue} from 'react-native';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {useTheme,textVariants,type TextVariant} from '@/styles';
import {SkeletonPhase} from './SkeletonMotion';

function ShimmerFill(){
 const phase=useContext(SkeletonPhase);
 const {colors,scheme}=useTheme();
 const [width,setWidth]=useState(0);const id=useId().replace(/[^a-zA-Z0-9]/g,'');
 const color=scheme==='dark'?colors.primary:colors.surface;
 return <View pointerEvents="none" onLayout={event=>setWidth(event.nativeEvent.layout.width)} style={{position:'absolute',left:0,right:0,top:0,bottom:0}}>
  {phase && width>0 && <Animated.View style={{position:'absolute',left:0,top:0,bottom:0,width,transform:[{translateX:phase.interpolate({inputRange:[0,1],outputRange:[-width,width]})}]}}>
   <Svg width="100%" height="100%"><Defs><LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%"><Stop offset="0" stopColor={color} stopOpacity={0}/><Stop offset="0.5" stopColor={color} stopOpacity={0.65}/><Stop offset="1" stopColor={color} stopOpacity={0}/></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#${id})`}/></Svg>
  </Animated.View>}
 </View>;
}

export function Skeleton({width='100%',height=14,round=false,style}:{width?:DimensionValue;height?:number;round?:boolean;style?:StyleProp<ViewStyle>}){
 const {colors}=useTheme();
 return <View accessible={false} style={[{width,height,borderRadius:round?height/2:5,backgroundColor:colors.secondary,opacity:0.28,overflow:'hidden'},style]}><ShimmerFill/></View>;
}
/** Preserve the real text's line box, including accessibility font scaling. */
export function SkeletonText({variant='caption',width='80%',style}:{variant?:TextVariant;width?:DimensionValue;style?:StyleProp<ViewStyle>}){
 const {fontScale}=useWindowDimensions();const type=textVariants[variant];
 return <View style={[{height:Number(type.lineHeight)*fontScale,justifyContent:'center'},style]}><Skeleton width={width} height={Number(type.fontSize)*fontScale}/></View>;
}
export function SkeletonCard({children,style}:{children:ReactNode;style?:StyleProp<ViewStyle>}){
 const {colors}=useTheme();
 return <View style={[{padding:16,borderRadius:16,borderWidth:1,borderColor:colors.hairline,backgroundColor:colors.surface,gap:12},style]}>{children}</View>;
}
