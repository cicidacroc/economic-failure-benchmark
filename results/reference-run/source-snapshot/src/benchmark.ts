import { config,type CaseId,type Revision } from './config.ts';
import { TransientPublishFailure,type Service } from './service.ts';

async function requiredReads(service:Service,id:number){
  const [profile,metadata]=await Promise.all([service.execute('profile',id),service.execute('metadata',id)]);
  return {profile,metadata};
}
async function redundantReads(service:Service,id:number){
  // The first two results are required; four extra identical requests add no value.
  // Wait for every request, so no outstanding spend is hidden outside measured time.
  const [profile,metadata]=await Promise.all([
    service.execute('profile',id),service.execute('metadata',id),
    service.execute('profile',id),service.execute('metadata',id),
    service.execute('profile',id),service.execute('metadata',id)
  ]);
  return {profile,metadata};
}
async function recoverStage(service:Service,id:number){
  const data=await service.execute('lookup',id);
  const transformed=await service.execute('transform',id,data);
  for(let i=0;i<config.maxRecoveryAttempts;i++){
    try{return await service.execute('publish',id,transformed);}
    catch(err){if(!(err instanceof TransientPublishFailure)||i+1===config.maxRecoveryAttempts)throw err;}
  }
  throw Error('recovery exhausted');
}
async function recoverWorkflow(service:Service,id:number){
  for(let i=0;i<config.maxRecoveryAttempts;i++){
    try{
      const data=await service.execute('lookup',id);
      const transformed=await service.execute('transform',id,data);
      return await service.execute('publish',id,transformed);
    }catch(err){if(!(err instanceof TransientPublishFailure)||i+1===config.maxRecoveryAttempts)throw err;}
  }
  throw Error('recovery exhausted');
}
export function operation(caseId:CaseId,revision:Revision,service:Service,id:number){
  return caseId==='EFB-001'
    ? (revision==='baseline'?requiredReads:redundantReads)(service,id)
    : (revision==='baseline'?recoverStage:recoverWorkflow)(service,id);
}
