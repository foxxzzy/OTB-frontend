import {useCallback,useEffect,useRef,useState} from 'react';
import {Pressable,View} from 'react-native';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {useFocusedData} from '@/hooks/useFocusedData';
import {listNotifications,markAllNotificationsRead,markNotificationRead} from '@/features/notifications/notificationRepository';
import {useNotifications} from '@/features/notifications/NotificationsProvider';
import type {InboxNotification} from '@/features/notifications/types';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout,useTheme} from '@/styles';
export function NotificationsScreen(){
 const {colors}=useTheme();const toast=useToast();const notifications=useNotifications();
 const load=useCallback((signal?:AbortSignal)=>listNotifications(signal),[]);
 const {state,reload}=useFocusedData(load,'Couldn’t load notifications.',30_000);
 const [more,setMore]=useState<InboxNotification[]>([]);const [busy,setBusy]=useState(false);const [hasMore,setHasMore]=useState(false);
 const pending=useRef(false);const mounted=useRef(true);const pageAbort=useRef<AbortController|null>(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;pageAbort.current?.abort();};},[]);
 useEffect(()=>{if(notifications.revision>0)void reload();},[notifications.revision,reload]);
 useEffect(()=>{if(state.status==='ready'&&!state.refreshing&&!state.refreshError){pageAbort.current?.abort();setMore([]);setHasMore(state.data.notifications.length===30);notifications.counts(state.data.unread_count,state.data.as_of);}},[state.status==='ready'?state.updatedAt:null]);
 const data=state.status==='ready'?state.data:null;
 const items=[...new Map([...(data?.notifications??[]),...more].map(n=>[n.id,n])).values()];
 const mutate=async(work:()=>Promise<unknown>)=>{
  if(pending.current)return;pending.current=true;setBusy(true);
  try{await work();notifications.changed();await reload();}catch(error){toast(getErrorMessage(error,'Couldn’t update notifications.'));}
  finally{pending.current=false;if(mounted.current)setBusy(false);}
 };
 const nextPage=async()=>{
  const last=items.at(-1);if(!last||pending.current)return;pending.current=true;setBusy(true);const controller=new AbortController();pageAbort.current=controller;
  try{const page=await listNotifications(controller.signal,last);if(mounted.current&&!controller.signal.aborted){setMore(previous=>[...previous,...page.notifications]);setHasMore(page.notifications.length===30);}}
  catch(error){if(!controller.signal.aborted)toast(getErrorMessage(error,'Couldn’t load more notifications.'));}
  finally{pending.current=false;if(mounted.current)setBusy(false);}
 };
 return <Screen header={<ScreenHeader/>} onRefresh={()=>void reload()}>
  <View style={{paddingHorizontal:layout.screenGutter,gap:8,marginBottom:18}}><Text variant="screenTitle">Notifications</Text>
   {data&&<Text variant="caption" tone="muted">{data.unread_count} unread · {data.action_count} need action</Text>}
   {!!data?.unread_count&&<Button label="Mark all as read" variant="link" size="small" disabled={busy} style={{alignSelf:'flex-start'}} onPress={()=>void mutate(()=>markAllNotificationsRead(data.as_of))}/>}
  </View>
  {state.status==='loading'&&<LoadingState variant="notifications"/>}
  {state.status==='error'&&<ErrorState state={state} onRetry={reload}/>}
  {data&&!items.length&&<EmptyState title="You’re all caught up" message="Fixture requests, selections and updates will appear here, even when push notifications are off."/>}
  {items.map(item=><View key={item.id} style={{marginHorizontal:layout.screenGutter,marginBottom:12,padding:16,borderRadius:16,borderWidth:1,borderColor:colors.hairline,backgroundColor:colors.surface,gap:10}}>
   <Pressable testID={`notification-${item.type}-${item.fixture_id}`} accessibilityRole="button" accessibilityLabel={`${item.read_at?'':'Unread. '}${item.title}. ${item.body}${item.needs_action?' Response needed.':''}`} onPress={()=>notifications.open(item.id)} style={{gap:7}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}>{!item.read_at&&<View style={{height:7,width:7,borderRadius:4,backgroundColor:colors.copper}}/>}<Text variant="bodyStrong" style={{flex:1}}>{item.title}</Text></View>
    <Text variant="caption" tone="secondary">{item.body}</Text>
    {item.needs_action&&<Text variant="caption" tone="warning">{item.action==='captain'?'Replacement may be needed':'Response needed'}</Text>}
    <Text variant="footnote" tone="muted">{new Date(item.created_at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</Text>
   </Pressable>
   {!item.read_at&&<Button label="Mark read" variant="link" size="small" disabled={busy} style={{alignSelf:'flex-start'}} onPress={()=>void mutate(()=>markNotificationRead(item.id))}/>}
  </View>)}
  {hasMore&&<Button label={busy?'Loading…':'Load more'} variant="link" disabled={busy} onPress={()=>void nextPage()}/>}
 </Screen>;
}
