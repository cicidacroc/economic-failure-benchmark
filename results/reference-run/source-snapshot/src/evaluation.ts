import assert from 'node:assert/strict';
import { config,type CaseId,type Stage } from './config.ts';
import type { Attempt } from './service.ts';
export function summarize(ledger:Attempt[]){
  const byStage:Record<string,{attempts:number,completed:number,failed:number,pending:number}>={};
  for(const a of ledger){
    const s=byStage[a.stage]??={attempts:0,completed:0,failed:0,pending:0};
    s.attempts++;
    if(a.status==='success')s.completed++;else if(a.status==='failed')s.failed++;else s.pending++;
  }
  return {attempts:ledger.length,completed:ledger.filter(x=>x.status==='success').length,
    failed:ledger.filter(x=>x.status==='failed').length,pending:ledger.filter(x=>x.status==='pending').length,byStage};
}
export function resourceAssertions(caseId:CaseId,ledger:Attempt[],n:number){
  const failures:string[]=[];
  for(let id=0;id<n;id++){
    const budgets:Partial<Record<Stage,number>>=caseId==='EFB-001'?{profile:1,metadata:1}:{lookup:1,transform:1,publish:id%2===0?2:1};
    for(const [stage,budget] of Object.entries(budgets)){
      const actual=ledger.filter(x=>x.operationId===id&&x.stage===stage).length;
      try{assert.ok(actual<=budget,stage+' operation '+id+': '+actual+' > '+budget);}
      catch(e){failures.push((e as Error).message);}
    }
  }
  return {pass:failures.length===0,failures};
}
export function modeledCosts(caseId:CaseId,ledger:Attempt[],successes:number,expectedOperations:number){
  if(successes!==expectedOperations||successes<=0||ledger.some(a=>a.status==='pending'||!Number.isSafeInteger(config.pricingMicroUsd[a.stage])||config.pricingMicroUsd[a.stage]<0))
    return {valid:false,reason:'incomplete outcomes or missing/invalid pricing',allAttempts:null,successOnly:null};
  const rules=['allAttempts','successOnly'] as const;
  const results=Object.fromEntries(rules.map(rule=>{
    const totalMicroUsd=ledger.filter(a=>rule==='allAttempts'||a.status==='success').reduce((sum,a)=>sum+config.pricingMicroUsd[a.stage],0);
    const budgetPerSuccessMicroUsd=config.unitBudgetsMicroUsd[caseId][rule];
    let pass=true,reason:string|null=null;
    try{assert.ok(totalMicroUsd<=budgetPerSuccessMicroUsd*successes,'modeled usage cost exceeds declared budget');}
    catch(e){pass=false;reason=(e as Error).message;}
    return [rule,{totalMicroUsd,perSuccessMicroUsd:totalMicroUsd/successes,budgetPerSuccessMicroUsd,pass,reason}];
  }));
  return {valid:true,...results};
}
