// A backup action is tied to the exact input revision and live vault session.
// Revocation does not release the running slot: await the old operation first.
export function createBackupActionGate(){
 let revision=0,current=null;
 const eligible=fn=>typeof fn==='function'&&fn()===true;
 function valid(token,active){
  return token!==null&&token===current&&token.revision===revision&&eligible(active)&&token===current&&token.revision===revision;
 }
 return {
  get revision(){return revision;},
  begin(expected,active){
   if(current!==null||expected!==revision||!eligible(active)||current!==null||expected!==revision)return null;
   current=Object.freeze({revision});return current;
  },
  valid,
  invalidate(){revision++;},
  finish(token){if(token===null||token!==current)return false;current=null;revision++;return true;}
 };
}
