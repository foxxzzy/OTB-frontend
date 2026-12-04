import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {verifyStockfish} from './verify-stockfish.mjs';

// Uses the shipped loader/WASM, no service calls or user positions. Does not rebuild it.
await verifyStockfish();
const script={src:'https://engine.invalid/stockfish.js'};
const lines=[];
const context={console,setTimeout,clearTimeout,setInterval,clearInterval,TextDecoder,TextEncoder,WebAssembly,Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,ArrayBuffer,DataView,performance,document:{currentScript:script},window:{},fetch:()=>{throw Error('Network forbidden in engine smoke test');}};
vm.createContext(context);
const deadline=setTimeout(()=>{console.error('Engine smoke exceeded 12-second deadline');process.exit(1);},12000);
try{
 const source=await readFile(new URL('../../third_party/stockfish/stockfish-18-lite-single.js',import.meta.url),'utf8');
 vm.runInContext(source,context,{timeout:3000});
 const wasm=await readFile(new URL('../../third_party/stockfish/stockfish-18-lite-single.wasm',import.meta.url));
 let finish;
 const bestmove=new Promise(resolve=>{finish=resolve;});
 const engine=await script._exports({wasmBinary:new Uint8Array(wasm),listener:line=>{
  lines.push(line);
  if(line.startsWith('bestmove '))finish();
 }});
 for(const command of ['uci','compiler','isready','position startpos','go depth 1'])engine.ccall('command',null,['string'],[command]);
 await bestmove;
 for(const expected of ['id name Stockfish 18 Lite WASM','uciok','readyok','nn-9067e33176e8.nnue'])if(!lines.some(line=>line.includes(expected)))throw Error('Missing engine evidence: '+expected);
 engine.ccall('command',null,['string'],['quit']);
 console.log(lines.filter(line=>line.startsWith('id ')||line.includes('EvalFile')||line.includes('clang')||line.includes('NNUE')||line.startsWith('bestmove ')).join('\n'));
 console.log('Shipped engine UCI/NNUE/depth-one smoke passed. This is not a source rebuild or native-device test.');
}finally{clearTimeout(deadline);}
