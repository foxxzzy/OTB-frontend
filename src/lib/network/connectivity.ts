type Connectivity='unknown'|'online'|'offline';
let state:Connectivity='unknown';
const listeners=new Set<(state:Connectivity)=>void>();
export function connectivity(){return state;}
export function setConnectivity(next:Connectivity){if(next!==state){state=next;listeners.forEach(listener=>listener(state));}}
export function subscribeConnectivity(listener:(state:Connectivity)=>void){listeners.add(listener);return()=>{listeners.delete(listener);};}
