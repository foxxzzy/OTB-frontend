import {parseBoardPageEvent} from './boardBridge';
import {parseEnginePageEvent,validateEngineCommand} from '@/features/analysis/engine/webview/engineBridge';
import {ENGINE_CONFIG} from '@/features/analysis/engine/engineConfig';

test('board bridge accepts only supported messages and valid squares',()=>{
 expect(parseBoardPageEvent('{"type":"ready"}')).toEqual({type:'ready'});
 expect(parseBoardPageEvent('{"type":"move","from":"e2","to":"e4"}')).toEqual({type:'move',from:'e2',to:'e4'});
 for(const raw of ['bad JSON','null','[]','{"type":"move","from":"<script>","to":"e4"}','{"type":"move","from":"e2"}','{"type":"unknown"}','x'.repeat(4097)])expect(parseBoardPageEvent(raw)).toBeNull();
});
test('engine bridge ignores malformed, oversized and unsupported data',()=>{
 const info={type:'info',id:1,depth:12,scoreCp:25,mate:null,pv:['e2e4','e7e5','e7e8q']};
 expect(parseEnginePageEvent(JSON.stringify(info))).toEqual(info);
 expect(parseEnginePageEvent('{"type":"bestmove","id":1,"bestMove":null}')).toEqual({type:'bestmove',id:1,bestMove:null});
 for(const value of [{...info,pv:['<script>']},{...info,pv:Array(257).fill('e2e4')},{...info,depth:-1},{...info,id:'1'},{...info,scoreCp:'25'},{type:'unknown'}])expect(parseEnginePageEvent(JSON.stringify(value))).toBeNull();
 expect(parseEnginePageEvent('bad JSON')).toBeNull();expect(parseEnginePageEvent('x'.repeat(32769))).toBeNull();
});
test('engine commands accept current settings while bounding memory, CPU and UCI input',()=>{
 expect(validateEngineCommand({type:'init',hashMb:ENGINE_CONFIG.hashMb,threads:ENGINE_CONFIG.threads})).not.toBeNull();
 const command={type:'analyse',id:1,fen:'8/8/8/8/8/8/K6k/8 w - - 0 1',depth:ENGINE_CONFIG.depth,movetimeMs:ENGINE_CONFIG.movetimeMs};
 expect(validateEngineCommand(command)).toEqual(command);
 for(const value of [{type:'init',hashMb:1024,threads:1},{...command,depth:10000},{...command,movetimeMs:1000000},{...command,fen:command.fen+'\ngo infinite'},null])expect(validateEngineCommand(value)).toBeNull();
});
