import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import type {SchedulingContext} from '../schedulingRepository';
export function SchedulingConflictNotice({context,conditional=false}:{context:SchedulingContext;conditional?:boolean}) {
 const navigation=useNavigation();
 return <View style={{gap:8}}>
  <Text variant="bodyStrong">You already have something scheduled</Text>
  {context.conflicts.map(c=><View key={`${c.kind}:${c.id}`} style={{gap:5}}>
    <Text tone="secondary">{c.name}</Text>
    {c.can_view && <Button multiline label="View existing plans" variant="link" style={{alignSelf:'flex-start',maxWidth:'100%'}} onPress={()=>c.kind==='fixture'?navigation.navigate('Fixture',{fixtureId:c.id}):navigation.navigate('Tournament',{tournamentId:c.id})}/>}
    {!conditional && c.kind==='fixture' && <Text tone="warning">Your captain will need a replacement.</Text>}
  </View>)}
  {context.needsScheduleDetails && <Text tone="warning">Your existing activity needs an end time before OTB can confirm a switch.</Text>}
  {conditional?<Text tone="secondary">You keep your place until you switch. Your organiser will see “May withdraw”, without details of your other plans.</Text>:<Text tone="secondary">Switching replaces your existing plans.</Text>}
 </View>;
}
