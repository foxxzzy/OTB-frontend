import {useNavigation} from '@react-navigation/native';
import {Pressable,View} from 'react-native';
import {SectionHeader} from '@/components/layout/SectionHeader';
import {Text} from '@/components/ui/Text';
import type {OpeningRecord} from '@/features/openings/openingTypes';
import {getGamesPlayed,getScorePercent} from '@/features/openings/openingScore';
import {pluralize} from '@/utils/pluralize';
import {layout,useTheme} from '@/styles';

export function OpeningStatisticsLink({records}:{records:OpeningRecord[]}) {
 const navigation=useNavigation();const {colors}=useTheme();
 const open=()=>navigation.navigate('Openings');
 if(!records.length)return null;
 return <View style={{marginTop:24}}>
  <SectionHeader title="Your openings" inset action={{label:'View all',onPress:open}} style={{paddingBottom:8}}/>
  <Pressable accessibilityRole="button" accessibilityLabel="View your opening statistics" onPress={open}
   style={({pressed})=>({marginHorizontal:layout.screenGutter,paddingHorizontal:14,borderWidth:1,borderColor:colors.hairline,borderRadius:16,backgroundColor:pressed?colors.chip:colors.surface})}>
   {records.slice(0,2).map((record,index)=>{
    const score=getScorePercent(record);
    return <View key={`${record.side}:${record.name}`} style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:14,borderBottomWidth:index<Math.min(records.length,2)-1?1:0,borderBottomColor:colors.hairlineFaint}}>
     <View style={{flex:1,minWidth:0,gap:5}}><Text variant="bodyStrong">{record.name}</Text><Text variant="caption" tone="muted">{record.side==='white'?'White':'Black'} · {pluralize(getGamesPlayed(record),'game')}</Text></View>
     <View style={{alignItems:'flex-end',gap:5}}><Text variant="bodyStrong" tone={score>=50?'win':'warning'}>{score}%</Text><Text variant="caption" tone="muted">Score</Text></View>
    </View>;
   })}
  </Pressable>
 </View>;
}
