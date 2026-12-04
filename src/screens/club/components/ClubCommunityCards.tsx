import type {ReactNode} from 'react';
import {Pressable,View,type StyleProp,type ViewStyle} from 'react-native';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {Chevron} from '@/components/ui/Chevron';
import type {IconComponent} from '@/components/ui/icons';
import {useTheme} from '@/styles';

export function CommunityCard({children,style}:{children:ReactNode;style?:StyleProp<ViewStyle>}){
 const {colors}=useTheme();
 return <View style={[{backgroundColor:colors.surface,borderColor:colors.hairline,borderWidth:1,borderRadius:16,padding:16},style]}>{children}</View>;
}
export function CommunityEmpty({Icon,title,message,action}:{Icon:IconComponent;title:string;message:string;action?:{label:string;onPress:()=>void}}){
 const {colors}=useTheme();
 return <CommunityCard style={{alignItems:'center',gap:16,paddingVertical:28}}>
  <View style={{width:64,height:64,borderRadius:20,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center'}}><Icon color={colors.copper} size={30}/></View>
  <Text variant="rowTitle" style={{textAlign:'center'}}>{title}</Text>
  <Text tone="secondary" style={{textAlign:'center'}}>{message}</Text>
  {action && <Button label={action.label} onPress={action.onPress} style={{alignSelf:'stretch',marginTop:6}}/>}
 </CommunityCard>;
}
export function ActivityRow({Icon,title,detail,onPress,last=false}:{Icon:IconComponent;title:string;detail?:string;onPress:()=>void;last?:boolean}){
 const {colors}=useTheme();
 return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>({flexDirection:'row',gap:12,alignItems:'center',minHeight:80,paddingVertical:14,borderBottomWidth:last?0:1,borderBottomColor:colors.hairline,opacity:pressed?0.65:1})}>
  <View style={{width:46,height:46,borderRadius:12,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center'}}><Icon color={colors.copper} size={24}/></View>
  <View style={{flex:1,minWidth:0,gap:5}}><Text variant="rowTitle">{title}</Text>{detail && <Text variant="caption" tone="secondary">{detail}</Text>}</View>
  <Chevron/>
 </Pressable>;
}
