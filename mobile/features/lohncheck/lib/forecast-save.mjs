// A forecast save belongs to the confirmed draft, archive revision and day.
// A cancelled or superseded dialog must never save an earlier scenario.
export function createForecastSaveGate(){
 let revision=0,pending=null,running=null;
 const live=t=>t.revision===revision&&t.isCurrent()===true&&t.today()===t.asOf&&t.revision===revision;
 return {
  get revision(){return revision;},
  invalidate(){revision++;pending=null;},
  offer(expected,asOf,isCurrent,today){
   if(running!==null||expected!==revision||typeof isCurrent!=='function'||typeof today!=='function')return null;
   const token=Object.freeze({revision,asOf,isCurrent,today});
   if(!live(token)||running!==null)return null;
   pending=token;return token;
  },
  cancel(token){if(token!==null&&pending===token)pending=null;},
  consume(token){
   if(!token||pending!==token||running!==null||!live(token)||pending!==token||running!==null)return null;
   pending=null;running=token;
   return ()=>running===token&&live(token)&&running===token;
  },
  finish(token){if(token!==null&&running===token){running=null;revision++;return true;}return false;}
 };
}
