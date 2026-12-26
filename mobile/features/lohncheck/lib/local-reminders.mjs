import {reminderPlan} from '../core/reminder-plan.mjs';
export const MARKER='lohncheck-reminder-v1';
export const LIMIT=32;
export const GENERIC_CONTENT=Object.freeze({title:'LohnCheck',body:'Bitte prüfe deine persönlichen Erinnerungen in der App.',data:Object.freeze({kind:MARKER})});
// One generic notification per day; no deadline ID, amount or description leaves the vault.
export function notificationDates(rows,now,lead=7){
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('Ungültige Gerätezeit');
 const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
 const all=[...new Set(reminderPlan(rows,today,lead).map(r=>r.remindOn))];
 const dates=all.map(d=>{const [y,m,day]=d.split('-').map(Number);return new Date(y,m-1,day,9,0,0,0)});
 const future=dates.filter(d=>d.getTime()>now.getTime()+60000);
 return {dates:future.slice(0,LIMIT),skipped:dates.length-future.length,deferred:Math.max(0,future.length-LIMIT)};
}
const own=item=>item?.content?.data?.kind===MARKER;
const validId=id=>typeof id==='string'&&id.trim().length>0;
function ownItems(pending){
 if(!Array.isArray(pending))throw Error('System-Erinnerungen nicht lesbar');
 const items=pending.filter(own);
 for(const item of items)if(!validId(item.identifier)||pending.filter(x=>x?.identifier===item.identifier).length!==1)throw Error('System-Erinnerungs-ID nicht eindeutig');
 return items;
}
const generic=item=>item.content.title===GENERIC_CONTENT.title&&item.content.body===GENERIC_CONTENT.body&&Object.keys(item.content.data).length===1;
function requireActive(active){if(typeof active!=='function'||active()!==true)throw Error('Tresor geschlossen oder Planung geändert');}
// All operations serialized across screens, including after lock/unmount.
export function createReminderService(adapter){
 let tail=Promise.resolve();
 const enqueue=fn=>{const job=tail.then(fn);tail=job.catch(()=>{});return job;};
 async function clear(){
  for(const item of ownItems(await adapter.list()))await adapter.cancel(item.identifier);
  if(ownItems(await adapter.list()).length)throw Error('Alte Erinnerungen konnten nicht vollständig entfernt werden');
 }
 return {
  clear:()=>enqueue(clear),
  status:()=>enqueue(()=>adapter.permission()),
  request:()=>enqueue(()=>adapter.request()),
  async replace(rows,now,active=()=>false){
   requireActive(active);
   // Snapshot dates before waiting for other system operations; no mutable rows retained.
   const plan=notificationDates(rows,now),times=plan.dates.map(d=>d.getTime());
   return enqueue(async()=>{
    requireActive(active);
    if(await adapter.permission()!==true)throw Error('Mitteilungen zuerst im gesperrten Bereich erlauben');
    requireActive(active);
    await clear();
    try{
     const ids=new Set();
     for(const time of times){
      requireActive(active);
      const id=await adapter.schedule(new Date(time),GENERIC_CONTENT);
      requireActive(active);
      if(!validId(id)||ids.has(id))throw Error('Systemplan konnte nicht bestätigt werden: ungültige ID');
      ids.add(id);
     }
     requireActive(active);
     const pending=ownItems(await adapter.list());
     if(pending.length!==ids.size||pending.some(x=>!ids.has(x.identifier)||!generic(x)))throw Error('Systemplan konnte nicht bestätigt werden');
     requireActive(active);
     return {scheduled:times.length,skipped:plan.skipped,deferred:plan.deferred};
    }catch(e){try{await clear();}catch{throw Error('Erinnerungen eventuell noch aktiv. Im gesperrten Bereich erneut entfernen oder Mitteilungen im System deaktivieren.');}throw e;}
   });
  }
 };
}
