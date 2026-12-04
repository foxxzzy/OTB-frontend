import {validateFen} from 'chess.js';
import type {ShareCard,SharedGameDTO} from './types';
const cardKeys=['shareId','canManage','whiteDisplayName','blackDisplayName','startPly','endPly','result','eco'];
function card(value:unknown):value is ShareCard{
 if(!value||typeof value!=='object')return false;const v=value as ShareCard;
 return typeof v.shareId==='string'&&typeof v.canManage==='boolean'&&typeof v.whiteDisplayName==='string'&&typeof v.blackDisplayName==='string'&&Number.isInteger(v.startPly)&&v.startPly>=1&&Number.isInteger(v.endPly)&&v.endPly>=v.startPly&&['1-0','0-1','1/2-1/2','*'].includes(v.result)&&(v.eco===null||typeof v.eco==='string'&&/^[A-E][0-9]{2}$/.test(v.eco));
}
export function isSharedGame(value:unknown):value is SharedGameDTO{
 if(!card(value))return false;const v=value as SharedGameDTO;
 return Object.keys(v).every(k=>[...cardKeys,'startingFen','selectedMoves'].includes(k))&&typeof v.startingFen==='string'&&validateFen(v.startingFen).ok&&Array.isArray(v.selectedMoves)&&v.selectedMoves.every(m=>typeof m==='string'&&/^(O-O(-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?)[+#]?$/.test(m))&&v.selectedMoves.length===v.endPly-v.startPly+1;
}
export function shareCards(value:unknown):ShareCard[]{
 if(!Array.isArray(value)||value.some(v=>!card(v)||!Object.keys(v).every(k=>cardKeys.includes(k))))throw Error('Shared games require the current sharing update.');return value;
}
