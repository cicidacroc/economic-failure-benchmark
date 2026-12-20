import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { config, profile, metadata, lookup, transform, receipt, type Stage } from './config.ts';

export class TransientPublishFailure extends Error {
  constructor(){super('synthetic pre-commit publish failure');this.name='TransientPublishFailure';}
}
export type Attempt = {
  operationId:number,stage:Stage,attempt:number,ordinal:number,plannedMs:number,
  enqueuedMs:number,startedMs:number|null,finishedMs:number|null,
  status:'pending'|'success'|'failed',reason:string|null,commitCreated:boolean
};
export function simulatedService(capacity:number){
  assert.ok(Number.isInteger(capacity)&&capacity>0);
  const ledger:Attempt[]=[];
  const attempts=new Map<string,number>();
  const commits=new Map<number,ReturnType<typeof receipt>>();
  let active=0,peakActive=0;
  const waiters:(()=>void)[]=[];
  async function acquire(){
    if(active<capacity){active++;peakActive=Math.max(peakActive,active);return;}
    // Transfer existing occupied slot to the oldest waiter; no bypass.
    await new Promise<void>(resolve=>waiters.push(resolve));
  }
  function release(){const next=waiters.shift();if(next)next();else active--;}
  async function execute(stage:Stage,id:number,input?:unknown):Promise<unknown>{
    const key=id+':'+stage;
    const attempt=(attempts.get(key)??0)+1;attempts.set(key,attempt);
    const item:Attempt={operationId:id,stage,attempt,ordinal:ledger.length+1,plannedMs:config.delaysMs[stage],
      enqueuedMs:performance.now(),startedMs:null,finishedMs:null,status:'pending',reason:null,commitCreated:false};
    ledger.push(item); // independent boundary: count every attempted call, including failed and queued.
    await acquire();
    item.startedMs=performance.now();
    try{
      await delay(item.plannedMs);
      const f=config.failureSchedule;
      if(stage===f.stage&&id%f.operationIdModulo===f.remainder&&attempt===f.attempt){
        assert.equal(f.beforeCommit,true);
        throw new TransientPublishFailure();
      }
      let output:unknown;
      switch(stage){
        case 'profile':output=profile(id);break;
        case 'metadata':output=metadata(id);break;
        case 'lookup':output=lookup(id);break;
        case 'transform':assert.deepEqual(input,lookup(id));output=transform(id);break;
        case 'publish':
          assert.deepEqual(input,transform(id));
          if(!commits.has(id)){commits.set(id,receipt(id));item.commitCreated=true;}
          output=commits.get(id);break;
      }
      item.status='success';return output;
    }catch(err){
      item.status='failed';item.reason=err instanceof Error?err.name+': '+err.message:String(err);
      throw err;
    }finally{
      item.finishedMs=performance.now();release();
    }
  }
  return {execute,ledger,commits,stats:()=>({capacity,peakActive,active,pending:waiters.length})};
}
export type Service=ReturnType<typeof simulatedService>;
