import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {IconButton} from '@/components/ui/IconButton';
import {Text} from '@/components/ui/Text';
import {useTheme} from '@/styles';
import {useNotifications} from './NotificationsProvider';
export function NotificationBell(){
 const navigation=useNavigation();const {colors}=useTheme();const {unread}=useNotifications();
 return <IconButton testID="home-notifications" accessibilityLabel={unread===null?'Notifications':`Notifications, ${unread} unread`} onPress={()=>navigation.navigate('Notifications')}>
  <Svg width={23} height={23} viewBox="0 0 24 24"><Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" stroke={colors.copper} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round"/></Svg>
  {!!unread&&<View style={{position:'absolute',top:0,right:0,minWidth:18,height:18,paddingHorizontal:3,borderRadius:9,backgroundColor:colors.copper,alignItems:'center',justifyContent:'center'}}><Text variant="micro" color={colors.onCopper}>{unread>99?'99+':unread}</Text></View>}
 </IconButton>;
}
