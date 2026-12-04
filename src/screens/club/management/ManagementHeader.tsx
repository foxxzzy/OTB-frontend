import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Chevron } from '@/components/ui/Chevron';
import { Button } from '@/components/ui/Button';
import { SettingsIcon } from '@/components/ui/icons';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { useTheme, layout } from '@/styles';
import { ClubPicker } from '../components/ClubDialogs';
import { useManagedClub } from './ClubManagementContext';
import { useNavigation } from '@react-navigation/native';

export function ManagementHeader() {
  const { club, choices } = useManagedClub();
  const { selectClub } = useWorkspace();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);
  return <View style={{ paddingTop: Math.max(insets.top,12), paddingHorizontal: layout.screenGutter, paddingBottom:12, gap:8, backgroundColor:colors.background }}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}>
      <Text variant="micro" tone="muted" style={{flex:1}}>CLUB MANAGEMENT</Text>
      <Button label="Settings" size="small" variant="secondary" leadingIcon={color=><SettingsIcon color={color}/>} onPress={()=>navigation.navigate('Settings')}/>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Switch club, ${club.name}`} accessibilityState={{expanded:picking}}
      onPress={()=>setPicking(true)} style={({pressed})=>({minHeight:48,flexDirection:'row',alignItems:'center',gap:12,opacity:pressed?0.65:1})}>
      <Text variant="pageTitle" style={{flex:1}}>{club.name}</Text><View style={{transform:[{rotate:'90deg'}]}}><Chevron /></View>
    </Pressable>
    {club.ecf_code && <Text variant="caption" tone="secondary">ECF club code: {club.ecf_code}</Text>}
    {picking && <ClubPicker management clubs={choices} selected={club.id} onClose={()=>setPicking(false)}
      onChoose={id=>{setPicking(false);selectClub(id);}}
      onCreate={()=>{setPicking(false);navigation.navigate('ClubManagementTools',{create:true});}}
      onFind={()=>setPicking(false)} />}
  </View>;
}
