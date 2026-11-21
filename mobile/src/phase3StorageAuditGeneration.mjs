// Pure, read-only guard for asynchronous storage audit results.
// A household can change A -> B -> A while the same audit is in flight.
export function isCurrentStorageAudit({startedGeneration,currentGeneration,startedHousehold,currentHousehold}={}){
 return Number.isSafeInteger(startedGeneration)&&startedGeneration>=0&&
  Number.isSafeInteger(currentGeneration)&&currentGeneration>=0&&
  Number.isSafeInteger(startedHousehold)&&startedHousehold>0&&
  startedGeneration===currentGeneration&&startedHousehold===currentHousehold;
}
