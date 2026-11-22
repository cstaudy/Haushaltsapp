// Pure shared-household rules. No network, SQLite or UI side effects.
const positive=x=>Number.isSafeInteger(x)&&x>0;
const dateOk=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
export function validateSharedExpense(entry,members){
 if(!entry||!positive(entry.amount_cents)||!dateOk(entry.booked_on)||!positive(entry.author_id)||!positive(entry.payer_id))throw Error('Gemeinsame Buchung ungÃ¼ltig');
 const ids=new Set((members||[]).map(m=>m.id));
 if(!ids.has(entry.author_id)||!ids.has(entry.payer_id))throw Error('Erfasser oder Zahler gehÃ¶rt nicht zum Haushalt');
 if(!['shared','private_shared_funds'].includes(entry.visibility))throw Error('Sichtbarkeit ungÃ¼ltig');
 const approvals=entry.approvals||[];if(!Array.isArray(approvals)||new Set(approvals).size!==approvals.length||approvals.some(id=>!ids.has(id)))throw Error('Freigaben ungÃ¼ltig');
 return Object.freeze({...entry,approvals:[...approvals]});
}
export function sharedExpenseSummary(entries,members,{split='none',shares={}}={}){
 const valid=entries.map(e=>validateSharedExpense(e,members)).filter(e=>e.visibility==='shared'&&e.approvals.length===members.length);
 const total=valid.reduce((s,e)=>s+e.amount_cents,0);
 const byPayer=Object.fromEntries(members.map(m=>[m.id,0]));for(const e of valid)byPayer[e.payer_id]=(byPayer[e.payer_id]||0)+e.amount_cents;
 const result={total_cents:total,count:valid.length,by_payer:Object.freeze(byPayer),split};
 if(split==='none')return Object.freeze(result);
 if(split!=='fixed_percent')throw Error('Aufteilung ungÃ¼ltig');
 const sum=members.reduce((s,m)=>s+(shares[m.id]||0),0);if(sum!==100)throw Error('Aufteilung muss 100 Prozent ergeben');
 const target=Object.fromEntries(members.map(m=>[m.id,Math.round(total*(shares[m.id]||0)/100)]));
 return Object.freeze({...result,target_cents:Object.freeze(target),balance_cents:Object.freeze(Object.fromEntries(members.map(m=>[m.id,byPayer[m.id]-target[m.id]])))});
}

