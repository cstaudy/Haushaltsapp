// A capability belongs to exactly one mounted OCR panel. Consume before changing
// the parent form; delayed or duplicate UI events must not reuse it.
export function createOcrTransferGate(){
 let current=null,sequence=0;
 const active=fn=>typeof fn==='function'&&fn()===true;
 function isCurrent(token,isActive){
  return token!==null&&token===current&&active(isActive)&&token===current;
 }
 return {
  begin(isActive){
   if(current!==null||!active(isActive)||current!==null)return null;
   current=Object.freeze({id:++sequence});
   return current;
  },
  isCurrent,
  consume(token,isActive){
   if(!isCurrent(token,isActive))return false;
   current=null;
   return true;
  },
  reset(){current=null;}
 };
}
