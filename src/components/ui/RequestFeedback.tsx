import {useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {View} from 'react-native';
import {RequestScope,useRequestIssue,type RequestFeedback,type RequestIssue,type RequestState} from '@/lib/async/RequestScope';
import {failureGroup,isConnectionError,normaliseError,type AppError} from '@/lib/network/errors';
import {Button} from './Button';
import {Text} from './Text';
import {layout,useTheme} from '@/styles';

// React Navigation calls screenLayout as a factory, not as a component.
// Keep hooks inside the returned boundary so route changes cannot reorder them.
export function requestScreenLayout({children}:{children:ReactNode}){
 return <RequestBoundary>{children}</RequestBoundary>;
}

export function RequestBoundary({children}:{children:ReactNode}){
 const [records,setRecords]=useState<Map<string,RequestIssue>>(()=>new Map());
 const report=useCallback((issue:RequestIssue)=>setRecords(current=>{const next=new Map(current);next.set(issue.id,issue);return next;}),[]);
 const remove=useCallback((id:string)=>setRecords(current=>{if(!current.has(id))return current;const next=new Map(current);next.delete(id);return next;}),[]);
 const value=useMemo(()=>({report,remove,issues:[...records.values()]}),[report,remove,records]);
 return <RequestScope.Provider value={value}>{children}</RequestScope.Provider>;
}
function Registration({state,reload}:RequestFeedback){useRequestIssue(state,reload);return null;}
export function ScreenRequests({requests=[]}:{requests?:RequestFeedback[]}){
 return <>{requests.map((request,index)=><Registration key={index} {...request}/>)}<ScreenRequestErrors/></>;
}
export function groupedIssues(issues:RequestIssue[]){
 const groups=new Map<string,RequestIssue[]>();
 for(const issue of issues){
  if(!isConnectionError(issue.error) && !issue.hasData)continue;
  const key=isConnectionError(issue.error)?failureGroup(issue.error):issue.id;
  groups.set(key,[...(groups.get(key) ?? []),issue]);
 }
 return [...groups.entries()];
}
function ScreenRequestErrors(){
 const scope=useContext(RequestScope);
 return <>{groupedIssues(scope?.issues ?? []).map(([key,issues])=><FailureNotice key={key} error={issues.find(issue=>issue.error.kind==='offline')?.error ?? issues.find(issue=>issue.error.kind==='connection')?.error ?? issues[0].error}
  stale={issues.some(issue=>issue.hasData)} retry={()=>Promise.allSettled([...new Set(issues.map(issue=>issue.retry))].map(retry=>Promise.resolve().then(retry)))}/>)}</>;
}
export function ErrorState({state,onRetry,title,local=false}:{state:RequestState;onRetry:()=>Promise<unknown>|void;title?:string;local?:boolean}){
 const {error,scope}=useRequestIssue(state,onRetry);
 const failure=error ?? normaliseError(null,state.message);
 if(failure.kind==='cancelled' || !local && scope && isConnectionError(failure))return null;
 return <FailureNotice error={failure} retry={onRetry} title={title} stale={state.status==='ready'}/>;
}
function FailureNotice({error,retry,stale=false,title}:{error:AppError;retry:()=>Promise<unknown>|void;stale?:boolean;title?:string}){
 const {colors}=useTheme();const [busy,setBusy]=useState(false);const pending=useRef(false);const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 return <View accessibilityRole="alert" style={{marginHorizontal:layout.screenGutter,marginVertical:10,padding:14,gap:7,borderWidth:1,borderColor:colors.hairline,borderRadius:12,backgroundColor:colors.surface}}>
  {title && !isConnectionError(error) && <Text variant="bodyStrong">{title}</Text>}
  <Text variant="caption" tone="secondary">{error.message}</Text>
  {stale && <Text variant="caption" tone="muted">Showing previously loaded information.</Text>}
  {(error.retryable || error.kind==='offline') && <Button label={busy?'Retrying…':'Retry'} variant="link" size="small" disabled={busy} style={{alignSelf:'flex-start'}} onPress={async()=>{
   if(pending.current)return;pending.current=true;setBusy(true);
   try{await retry();}finally{pending.current=false;if(mounted.current)setBusy(false);}
  }}/>}
 </View>;
}
