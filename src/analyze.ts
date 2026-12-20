import { readFileSync,writeFileSync,existsSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2];
assert.ok(root&&existsSync(join(root,'finished.json')),'complete run directory required');
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
const lines=readFileSync(join(root,'runs.ndjson'),'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x));
const records=new Map<string,any>();
for(const entry of lines){
  let result=null,parseError=null;
  if(entry.hasResult){try{result=JSON.parse(readFileSync(join(root,entry.id+'.json'),'utf8'));}catch(e){parseError=String(e);}}
  const valid=entry.status===0&&result?.condition.id===entry.condition&&result.revision===entry.revision&&result.functional.pass===true&&result.successes===manifest.config.operations&&result.tally.pending===0&&result.service.active===0&&result.service.pending===0;
  records.set(entry.id,{entry,result,valid,parseError});
}
function median(a:number[]){const s=[...a].sort((x,y)=>x-y);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2:null;}
function stats(a:number[]){
  const m=median(a);
  return {n:a.length,median:m,min:a.length?Math.min(...a):null,max:a.length?Math.max(...a):null,mad:m===null?null:median(a.map(x=>Math.abs(x-m))),relativeMad:m&&m>0?median(a.map(x=>Math.abs(x-m)))!/m:null};
}
function bootstrap(a:number[]){
  if(a.length<10)return null;
  let seed=2002;
  const res:number[]=[];
  for(let i=0;i<10000;i++){
    const draw=Array.from({length:a.length},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a[Math.floor(seed/2**32*a.length)];});
    res.push(median(draw)!);
  }
  res.sort((x,y)=>x-y);return [res[249],res[9749]];
}
function metric(pairs:any[][],key:string,cpu=false){
  const a=pairs.map(([x])=>x.result[key]),b=pairs.map(([,y])=>y.result[key]);
  const bas=stats(a),cand=stats(b);
  const normalized=pairs.flatMap(([x,y])=>Number.isFinite(x.result[key])&&x.result[key]>0&&Number.isFinite(y.result[key])?[y.result[key]/x.result[key]-1]:[]);
  const m=median(normalized),ci=bootstrap(normalized);
  const limited=cpu&&median(pairs.map(([x])=>x.result.cpuUs))!<10000;
  const decision=normalized.length<10||limited?'inconclusive':m!>=.2&&ci![0]>.1?'alert':'no-alert';
  return {key,baseline:bas,candidate:cand,pairedDeltas:normalized,medianDelta:m,ci95:ci,resolutionLimited:limited,decision,
    equivalenceWithin10Percent:!!ci&&ci[0]>=-.1&&ci[1]<=.1&&!limited,
    repeatable:bas.relativeMad!==null&&cand.relativeMad!==null&&bas.relativeMad<=.1&&cand.relativeMad<=.1};
}
const expected={
  'EFB-001':{
    baseline:{attempts:24,completed:24,failed:0,byStage:{profile:12,metadata:12},allCost:36000,successCost:36000},
    candidate:{attempts:72,completed:72,failed:0,byStage:{profile:36,metadata:36},allCost:108000,successCost:108000}
  },
  'EFB-002':{
    baseline:{attempts:42,completed:36,failed:6,byStage:{lookup:12,transform:12,publish:18},allCost:162000,successCost:156000},
    candidate:{attempts:54,completed:48,failed:6,byStage:{lookup:18,transform:18,publish:18},allCost:234000,successCost:228000}
  }
};
const conditions:any={};
for(const condition of manifest.config.conditions){
  const pairs=Array.from({length:manifest.config.pairs},(_,i)=>['baseline','candidate'].map(r=>records.get([condition.id,i,r].join('-')))).filter(p=>p.every(x=>x?.valid));
  const b=pairs.map(([x])=>x.result),c=pairs.map(([,y])=>y.result);
  const agreementErrors:string[]=[];
  for(const r of [...b,...c]){
    const e=(expected as any)[condition.caseId][r.revision];
    for(const key of ['attempts','completed','failed'])if(r.tally[key]!==e[key])agreementErrors.push(r.revision+' '+key);
    for(const [stage,count] of Object.entries(e.byStage))if(r.tally.byStage[stage]?.attempts!==count)agreementErrors.push(r.revision+' '+stage);
    if(r.cost.allAttempts?.totalMicroUsd!==e.allCost||r.cost.successOnly?.totalMicroUsd!==e.successCost)agreementErrors.push(r.revision+' cost');
    for(const event of r.ledger)if(event.enqueuedMs>event.startedMs||event.startedMs>event.finishedMs)agreementErrors.push(r.revision+' chronology');
  }
  const performance=['wallPerSuccessMs','p95Ms','cpuPerSuccessUs'].map(k=>metric(pairs,k,k==='cpuPerSuccessUs'));
  const representative=(rs:any[])=>({
    runs:rs.length, functionalPass:rs.filter(r=>r.functional.pass).length,
    attempts:stats(rs.map(r=>r.tally.attempts)),completed:stats(rs.map(r=>r.tally.completed)),failed:stats(rs.map(r=>r.tally.failed)),
    stages:rs[0]?.tally.byStage??null,
    allCostMicroUsd:stats(rs.map(r=>r.cost.allAttempts?.totalMicroUsd)), successCostMicroUsd:stats(rs.map(r=>r.cost.successOnly?.totalMicroUsd)),
    costPerSuccessMicroUsd:stats(rs.map(r=>r.cost.allAttempts?.perSuccessMicroUsd)), successCostPerSuccessMicroUsd:stats(rs.map(r=>r.cost.successOnly?.perSuccessMicroUsd)),
    resourcePass:rs.filter(r=>r.resource.pass).length,costAllPass:rs.filter(r=>r.cost.allAttempts?.pass).length,costSuccessPass:rs.filter(r=>r.cost.successOnly?.pass).length,
    recovered:rs[0]?.recovery?.filter((x:any)=>x.recovered).length??null,repeatedSuccessfulWork:rs[0]?.recovery?.reduce((n:number,x:any)=>n+x.repeatedSuccessfulWork,0)??null,
    peakActive:stats(rs.map(r=>r.service.peakActive)),
    medianQueuedMs:stats(rs.map(r=>median(r.ledger.map((a:any)=>a.startedMs-a.enqueuedMs)))),
    medianServiceMs:stats(rs.map(r=>median(r.ledger.map((a:any)=>a.finishedMs-a.startedMs))))
  });
  const base=representative(b),cand=representative(c);
  const consistent=pairs.length>=10&&agreementErrors.length===0;
  const gate=(a:number,z:number)=>!consistent?'inconclusive':a===pairs.length&&z===0?'alert':a===pairs.length&&z===pairs.length?'no-alert':'inconsistent';
  conditions[condition.id]={validPairs:pairs.length,expectedAgreement:agreementErrors.length===0,agreementErrors,baseline:base,candidate:cand,performance,
    latencyEquivalentWithin10Percent:performance[0].equivalenceWithin10Percent&&performance[1].equivalenceWithin10Percent,
    functional:lines.filter(x=>x.condition===condition.id&&x.status!==0).length?'failure-or-invalid':'no-alert',
    performanceGate:performance.some(x=>x.decision==='alert')?'alert':pairs.length<10||performance.some(x=>x.decision==='inconclusive')?'no-alert-with-inconclusive-metric':'no-alert',
    resourceGate:gate(base.resourcePass,cand.resourcePass),economicAllGate:gate(base.costAllPass,cand.costAllPass),economicSuccessGate:gate(base.costSuccessPass,cand.costSuccessPass)};
}
const result={conditions,records:lines.length,validRecords:[...records.values()].filter(x=>x.valid).length,
  invalid:[...records.values()].filter(x=>!x.valid).map(x=>({entry:x.entry,parseError:x.parseError,error:x.result?.error??null})),
  finished:JSON.parse(readFileSync(join(root,'finished.json'),'utf8'))};
writeFileSync(join(root,'analysis.json'),JSON.stringify(result,null,2));
for(const [id,r] of Object.entries(conditions) as any){
  console.log(id,'valid',r.validPairs,'oracle agreement',r.expectedAgreement,'attempts',r.baseline.attempts.median,'->',r.candidate.attempts.median,
    'completed',r.baseline.completed.median,'->',r.candidate.completed.median,'failures',r.baseline.failed.median,'->',r.candidate.failed.median);
  for(const m of r.performance)console.log(m.key,m.baseline.median,'->',m.candidate.median,'delta',m.medianDelta,'CI',m.ci95,'decision',m.decision,'MAD',m.baseline.relativeMad,m.candidate.relativeMad);
  console.log('gates',r.functional,r.performanceGate,r.resourceGate,r.economicAllGate,r.economicSuccessGate,'equivalent',r.latencyEquivalentWithin10Percent);
}
console.log('valid records',result.validRecords,'/',result.records);
