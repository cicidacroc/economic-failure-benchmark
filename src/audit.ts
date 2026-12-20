import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2];
assert.ok(root);
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
const lines=readFileSync(join(root,'runs.ndjson'),'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
const errors:string[]=[];
const hashes:Record<string,string>={};
function check(ok:unknown,message:string){if(!ok)errors.push(message);}
for(const [name,expected] of Object.entries(manifest.sourceHashes)){
  const actual=createHash('sha256').update(readFileSync(join(root,'source-snapshot',name))).digest('hex');
  check(actual===expected,'snapshot hash mismatch '+name);
}
check(lines.length===manifest.schedule.length,'run count mismatch');
for(let i=0;i<lines.length;i++){
  const x=lines[i],s=manifest.schedule[i],id=x.id;
  check(x.condition===s.condition&&x.revision===s.revision&&x.pair===s.pair,id+' schedule mismatch');
  const file=join(root,id+'.json');
  for(const suffix of ['.json','.stdout.txt','.stderr.txt']){
    const path=join(root,id+suffix);if(existsSync(path))hashes[id+suffix]=createHash('sha256').update(readFileSync(path)).digest('hex');
    else errors.push(id+' missing '+suffix);
  }
  if(x.status!==0||!existsSync(file)){errors.push(id+' failed/missing');continue;}
  const r=JSON.parse(readFileSync(file,'utf8'));
  check(r.successes===12&&r.functional.pass,id+' contract');
  check(r.ledger.every((a:any)=>a.status!=='pending'&&a.finishedMs!==null),id+' unfinished ledger');
  check(r.service.active===0&&r.service.pending===0&&r.service.peakActive<=r.condition.capacity,id+' capacity invariant');
  check(r.ledger.every((a:any,j:number)=>a.ordinal===j+1&&a.enqueuedMs<=a.startedMs&&a.startedMs<=a.finishedMs),id+' ledger order');
  for(let op=0;op<12;op++){
    const events=r.ledger.filter((a:any)=>a.operationId===op);
    if(r.condition.caseId==='EFB-001'){
      const expectedCount=r.revision==='baseline'?1:3;
      for(const stage of ['profile','metadata'])check(events.filter((a:any)=>a.stage===stage&&a.status==='success').length===expectedCount,id+' '+op+' '+stage);
      check(events.length===2*expectedCount,id+' '+op+' total');
    }else{
      const even=op%2===0,w=r.revision==='candidate'&&even?2:1,p=even?2:1;
      for(const stage of ['lookup','transform'])check(events.filter((a:any)=>a.stage===stage&&a.status==='success').length===w,id+' '+op+' '+stage);
      const publishes=events.filter((a:any)=>a.stage==='publish');
      check(publishes.length===p&&publishes.filter((a:any)=>a.status==='success').length===1,id+' '+op+' publish attempts');
      check(publishes.filter((a:any)=>a.status==='failed').length===(even?1:0),id+' '+op+' failure schedule');
      check(events.filter((a:any)=>a.commitCreated).length===1,id+' '+op+' unique commit');
      check(events.length===w*2+p,id+' '+op+' total');
    }
  }
  check(r.resource.pass===(r.revision==='baseline')&&r.cost.allAttempts.pass===(r.revision==='baseline')&&r.cost.successOnly.pass===(r.revision==='baseline'),id+' expected budget verdict');
}
const audit={runs:lines.length,filesHashed:Object.keys(hashes).length,sourceFilesChecked:Object.keys(manifest.sourceHashes).length,errors,rawFileSha256:hashes};
writeFileSync(join(root,'audit.json'),JSON.stringify(audit,null,2));
console.log(JSON.stringify({runs:audit.runs,filesHashed:audit.filesHashed,sourceFilesChecked:audit.sourceFilesChecked,errors},null,2));
if(errors.length)process.exitCode=1;
