import { readFileSync } from 'node:fs';
export type Stage = 'profile'|'metadata'|'lookup'|'transform'|'publish';
export type CaseId = 'EFB-001'|'EFB-002';
export type Revision = 'baseline'|'candidate';
export type Condition = {id:string,caseId:CaseId,capacity:number};
export type Config = {
  schemaVersion:number,operations:number,warmupOperations:number,seed:number,pairs:number,
  conditions:Condition[],delaysMs:Record<Stage,number>,pricingMicroUsd:Record<Stage,number>,
  unitBudgetsMicroUsd:Record<CaseId,{allAttempts:number,successOnly:number}>,
  failureSchedule:{stage:Stage,operationIdModulo:number,remainder:number,attempt:number,beforeCommit:boolean},
  maxRecoveryAttempts:number
};
export const config=JSON.parse(readFileSync(new URL('../fixtures/config.json',import.meta.url),'utf8')) as Config;
export const profile=(id:number)=>({id,name:'profile-'+id});
export const metadata=(id:number)=>({id,plan:'synthetic-'+(id%3)});
export const lookup=(id:number)=>({id,source:'data-'+id});
export const transform=(id:number)=>({id,text:'normalized-data-'+id});
export const receipt=(id:number)=>({id,receipt:'published-'+id,text:transform(id).text});
export const expected=(caseId:CaseId,id:number)=>caseId==='EFB-001'?{profile:profile(id),metadata:metadata(id)}:receipt(id);
