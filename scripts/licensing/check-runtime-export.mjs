import {readFile, stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readdir} from 'node:fs/promises';

const root=fileURLToPath(new URL('../../',import.meta.url));
async function maps(directory){
 const items=await readdir(directory,{withFileTypes:true});
 return (await Promise.all(items.map(item=>item.isDirectory()?maps(path.join(directory,item.name)):item.name.endsWith('.map')?[path.join(directory,item.name)]:[]))).flat();
}
export async function checkRuntimeExport(directory){
 const inventory=JSON.parse(await readFile(path.join(root,'third_party/licensing/runtime-inventory.json'),'utf8'));
 const reviewed=new Map(inventory.packages.map(item=>[item.location,item]));
 const observed=new Set();
 async function add(source){
  if(!source.includes('node_modules/'))return;
  let location=source.startsWith('/node_modules/')?path.join(root,source.slice(1)):path.resolve(root,source);
  // Export maps refer to installed source files. Resolve the nearest actual package.
  while(location.startsWith(root) && location!==root){
   try{
    const pkg=JSON.parse(await readFile(path.join(location,'package.json'),'utf8'));
    if(pkg.name && pkg.version){
     const key=path.relative(root,location),entry=reviewed.get(key);
     if(!entry||entry.name!==pkg.name||entry.version!==pkg.version)throw Error('Unreviewed bundled package: '+key+' '+pkg.version);
     observed.add(key);return;
    }
   }catch(error){if(error.message.startsWith('Unreviewed'))throw error;if(!['ENOENT','ENOTDIR'].includes(error.code))throw error;}
   location=path.dirname(location);
  }
  throw Error('Cannot establish source package: '+source);
 }
 async function walk(map){for(const source of map.sources??[])await add(source);for(const section of map.sections??[])await walk(section.map);}
 const files=await maps(directory);
 if(files.length<3)throw Error('Release licence inventory requires iOS, Android and web production source maps.');
 for(const platform of ['ios','android','web'])if(!files.some(file=>file.includes(path.sep+platform+path.sep)))throw Error('Missing '+platform+' production map.');
 for(const file of files)await walk(JSON.parse(await readFile(file,'utf8')));
 const assets=JSON.parse(await readFile(path.join(directory,'assetmap.json'),'utf8'));
 for(const entry of Object.values(assets))for(const file of entry.files)await add(file);
 if(!observed.size)throw Error('No runtime dependencies were inspected.');
 for(const entry of reviewed.values())for(const name of entry.notices)await stat(path.join(root,entry.location,name));
 return {maps:files.length,reviewedPackagesObserved:observed.size};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{if(!process.argv[2])throw Error('Supply the offline Expo production export directory with --source-maps --dump-assetmap for all platforms.');console.log('Runtime export licence inventory checked:',await checkRuntimeExport(path.resolve(process.argv[2])));}catch(error){console.error(error.message);process.exitCode=1;}
}
