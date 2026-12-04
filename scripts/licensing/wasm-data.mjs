/** Decode active WASM data segments, including zero-filled gaps omitted by LLVM. */
export function reconstructDataMemory(bytes){
 if(Buffer.from(bytes.subarray(0,8)).toString('hex')!=='0061736d01000000')throw Error('Unsupported WASM header');
 let cursor=8;const segments=[];
 const leb=()=>{let value=0,shift=0;for(let n=0;n<5;n++){if(cursor>=bytes.length)throw Error('Truncated WASM');const b=bytes[cursor++];value+=(b&127)*2**shift;if(!(b&128))return value;shift+=7;}throw Error('Invalid WASM integer');};
 while(cursor<bytes.length){
  const section=bytes[cursor++],size=leb(),end=cursor+size;if(end>bytes.length)throw Error('Truncated WASM section');
  if(section===11){
   const count=leb();if(count>10000)throw Error('Too many data segments');
   for(let index=0;index<count;index++){
    const flags=leb();if(flags===2 && leb()!==0)throw Error('Unexpected memory index');
    if(flags!==0 && flags!==2)throw Error('Passive data requires a new verification review');
    if(bytes[cursor++]!==0x41)throw Error('Unsupported offset expression');
    const offset=leb();if(bytes[cursor++]!==0x0b)throw Error('Unsupported offset expression');
    const length=leb();if(offset+length>64*1024*1024 || cursor+length>end)throw Error('Invalid data segment bounds');
    segments.push({offset,bytes:bytes.subarray(cursor,cursor+length)});cursor+=length;
   }
  }
  cursor=end;
 }
 if(!segments.length)throw Error('Missing WASM data');
 const memory=Buffer.alloc(Math.max(...segments.map(segment=>segment.offset+segment.bytes.length)));
 for(const segment of segments)memory.set(segment.bytes,segment.offset);
 return {memory,segmentCount:segments.length};
}
