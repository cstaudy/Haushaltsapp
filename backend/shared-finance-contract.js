// Versioned, side-effect-free contract for shared household bookings.
const CONTRACT_VERSION=1;
const dateOk=x=>{if(typeof x!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(x))return false;const [y,m,d]=x.split('-').map(Number);return y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
export function validateSharedBookingRequest(input){
 if(!input||input.contract_version!==CONTRACT_VERSION||!id(input.household_id)||!id(input.request_id)||!Array.isArray(input.members)||!input.entry)throw Error('Ungültiger Vertrag gemeinsamer Buchung');
 const members=input.members.map(m=>m?.id).filter(id);if(members.length!==input.members.length||new Set(members).size!==members.length)throw Error('Ungültige Beteiligte');
 const e=input.entry;const kind=e.kind||'expense';if(!id(e.author_id)||!id(e.payer_id)||!members.includes(e.author_id)||!members.includes(e.payer_id)||!Number.isSafeInteger(e.amount_cents)||e.amount_cents<=0||!dateOk(e.booked_on)||!['shared','private_shared_funds'].includes(e.visibility)||!['expense','income'].includes(kind))throw Error('Ungültige Buchung');
 if(!Array.isArray(input.approvals)||new Set(input.approvals).size!==input.approvals.length||input.approvals.some(x=>!members.includes(x)))throw Error('Ungültige Freigaben');
 const split=input.split||{mode:'none'};if(split.mode==='fixed_percent'){if(!members.every(x=>Number.isSafeInteger(split.shares?.[x])&&split.shares[x]>=0)||members.reduce((s,x)=>s+split.shares[x],0)!==100)throw Error('Aufteilung muss 100 Prozent ergeben')}else if(split.mode!=='none')throw Error('Aufteilung ungültig');
 return Object.freeze({contract_version:CONTRACT_VERSION,household_id:input.household_id,request_id:input.request_id,entry:Object.freeze({...e,kind}),members:Object.freeze([...members]),approvals:Object.freeze([...input.approvals]),split:Object.freeze({...split})});
}

