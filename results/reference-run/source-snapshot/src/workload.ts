import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { writeFileSync,existsSync } from 'node:fs';
import { config,expected,type Revision } from './config.ts';
import { simulatedService } from './service.ts';
import { operation } from './benchmark.ts';
import { summarize,resourceAssertions,modeledCosts } from './evaluation.ts';

const [conditionId,revisionArg,out]=process.argv.slice(2);
const condition=config.conditions.find(c=>c.id===conditionId);
assert.ok(condition,'unknown condition');
assert.ok(revisionArg==='baseline'||revisionArg==='candidate');
assert.ok(out&&!existsSync(out),'fresh output path required');
const revision=revisionArg as Revision;
test(condition.id+' '+revision+' shared correctness workload',async()=>{
  const warm=simulatedService(condition.capacity),service=simulatedService(condition.capacity);
  let warmSuccess=0,successes=0,error:string|null=null;
  const latencyMs:number[]=[];
  const cpu0=process.cpuUsage();
  let cpu=cpu0,wallMs=0,memoryStart=process.memoryUsage(),memoryEnd=memoryStart;
  let measured=false;
  try{
    for(let i=0;i<config.warmupOperations;i++){
      assert.deepEqual(await operation(condition.caseId,revision,warm,i),expected(condition.caseId,i));warmSuccess++;
    }
    memoryStart=process.memoryUsage();
    const start=performance.now(),startCpu=process.cpuUsage();
    measured=true;
    try{
      for(let i=0;i<config.operations;i++){
        const t=performance.now();
        const value=await operation(condition.caseId,revision,service,i);
        assert.deepEqual(value,expected(condition.caseId,i));
        latencyMs.push(performance.now()-t);successes++;
      }
      assert.deepEqual(service.stats().active,0);assert.deepEqual(service.stats().pending,0);
      if(condition.caseId==='EFB-002'){
        assert.equal(service.commits.size,config.operations);
        assert.equal(service.ledger.filter(a=>a.commitCreated).length,config.operations);
      }
    }finally{
      wallMs=performance.now()-start;cpu=process.cpuUsage(startCpu);memoryEnd=process.memoryUsage();
    }
  }catch(e){error=(e as Error).stack??String(e);}
  finally{
    const sorted=[...latencyMs].sort((a,b)=>a-b);
    const tally=summarize(service.ledger);
    const recovery=condition.caseId==='EFB-002'?Array.from({length:config.operations},(_,id)=>{
      const events=service.ledger.filter(a=>a.operationId===id);
      const byStage=summarize(events).byStage;
      return {id,failed:events.filter(a=>a.status==='failed').length,recovered:events.some(a=>a.status==='failed')&&service.commits.has(id),
        repeatedSuccessfulWork:['lookup','transform'].reduce((n,s)=>n+Math.max(0,(byStage[s]?.completed??0)-1),0),
        commits:events.filter(a=>a.commitCreated).length,byStage};
    }):null;
    const record={condition,revision,measured,successes,expectedOperations:config.operations,error,
      warmup:{successes:warmSuccess,tally:summarize(warm.ledger)},wallMs,wallPerSuccessMs:successes?wallMs/successes:null,
      cpuUs:cpu.user+cpu.system,cpuPerSuccessUs:successes?(cpu.user+cpu.system)/successes:null,
      throughputPerSec:wallMs>0?successes*1000/wallMs:null,
      p95Ms:sorted.length?sorted[Math.ceil(.95*sorted.length)-1]:null,latencyMs,memoryStart,memoryEnd,
      service:service.stats(),tally,commits:[...service.commits.values()],recovery,ledger:service.ledger,
      functional:{pass:!error&&successes===config.operations},
      resource:resourceAssertions(condition.caseId,service.ledger,config.operations),
      cost:modeledCosts(condition.caseId,service.ledger,successes,config.operations)};
    writeFileSync(out,JSON.stringify(record,null,2),{flag:'wx'});
  }
  if(error)assert.fail(error);
});
