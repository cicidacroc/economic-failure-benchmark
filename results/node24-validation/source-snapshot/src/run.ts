import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync,appendFileSync,copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { config } from './config.ts';
const base=dirname(dirname(fileURLToPath(import.meta.url)));
const root=process.argv[2]??join(base,'results','run-'+new Date().toISOString().replace(/[:.]/g,'-'));
if(existsSync(root))throw Error('Output directory exists; use a new path.');
mkdirSync(root,{recursive:true});
const sourcePaths=[...readdirSync(join(base,'src')).filter(f=>f.endsWith('.ts')).map(f=>'src/'+f),'fixtures/config.json','protocol.md'];
const sourceHashes:Record<string,string>={};
for(const rel of sourcePaths){const from=join(base,rel),to=join(root,'source-snapshot',rel);mkdirSync(dirname(to),{recursive:true});copyFileSync(from,to);sourceHashes[rel]=createHash('sha256').update(readFileSync(from)).digest('hex');}
let rng=config.seed;
function random(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/2**32;}
function shuffle<T>(x:T[]){for(let i=x.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
const schedule:{condition:string,pair:number,revision:string}[]=[];
for(const c of config.conditions){
  const starts=shuffle(Array.from({length:config.pairs},(_,i)=>i<config.pairs/2));
  for(let pair=0;pair<config.pairs;pair++) for(const revision of starts[pair]?['baseline','candidate']:['candidate','baseline'])schedule.push({condition:c.id,pair,revision});
}
writeFileSync(join(root,'manifest.json'),JSON.stringify({config,schedule,sourceHashes,node:process.versions,platform:os.platform(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,ramBytes:os.totalmem(),started:new Date().toISOString()},null,2));
const start=performance.now();
let completed=0;
for(const entry of schedule){
  const id=[entry.condition,entry.pair,entry.revision].join('-');
  const output=join(root,id+'.json'),args=[join(base,'src/workload.ts'),entry.condition,entry.revision,output];
  const begin=performance.now();
  const run=spawnSync(process.execPath,args,{encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024});
  writeFileSync(join(root,id+'.stdout.txt'),run.stdout??'');
  writeFileSync(join(root,id+'.stderr.txt'),run.stderr??'');
  appendFileSync(join(root,'runs.ndjson'),JSON.stringify({...entry,id,args,status:run.status,signal:run.signal,error:run.error?.message??null,elapsedMs:performance.now()-begin,hasResult:existsSync(output)})+'\n');
  completed++;
  if(completed%6===0||run.status!==0)console.log(completed+'/'+schedule.length,entry.condition,run.status,'elapsedSeconds',Math.round((performance.now()-start)/1000));
}
writeFileSync(join(root,'finished.json'),JSON.stringify({completed,elapsedMs:performance.now()-start,finished:new Date().toISOString()},null,2));
