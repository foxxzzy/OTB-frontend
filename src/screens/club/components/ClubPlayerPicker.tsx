import {useState} from 'react';
import {Pressable,View} from 'react-native';
import {Avatar} from '@/components/ui/Avatar';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {useTheme} from '@/styles';

export function ClubPlayerPicker({members,selectedIds,onToggle,disabled=false}:{
  members:Array<{id:string;name:string;detail?:string}>;selectedIds:string[];onToggle:(id:string)=>void;disabled?:boolean;
}) {
  const [search,setSearch]=useState('');
  const {colors}=useTheme();
  const visible=members.filter(m=>m.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return <View style={{gap:10}}>
    <TextField label="Find a club member" placeholder="Search by name" value={search} onChangeText={setSearch}/>
    {!visible.length && <Text tone="muted">No members match your search.</Text>}
    {visible.map(m=>{
      const checked=selectedIds.includes(m.id);
      return <Pressable key={m.id} accessibilityRole="checkbox" accessibilityLabel={m.name} accessibilityState={{checked,disabled}} disabled={disabled} onPress={()=>onToggle(m.id)}
        style={({pressed})=>({minHeight:60,padding:12,borderRadius:12,borderWidth:1,borderColor:checked?colors.accent:colors.hairline,backgroundColor:checked?colors.accentTint:pressed?colors.chip:colors.surface,flexDirection:'row',alignItems:'center',gap:12,opacity:disabled?0.55:1})}>
        <Avatar initials={m.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}/>
        <View style={{flex:1,minWidth:0,gap:4}}><Text variant="bodyStrong">{m.name}</Text>{m.detail && <Text variant="caption" tone="secondary">{m.detail}</Text>}</View>
        <Text variant="caption" tone={checked?'accent':'muted'}>{checked?'Selected ✓':'Select'}</Text>
      </Pressable>;
    })}
  </View>;
}
