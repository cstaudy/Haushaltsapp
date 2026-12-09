// Convert a recognized month query into a local report date interval.
// Pure helper: no database or network access.
export function voiceQueryRange(query){
 if(!query||query.kind!=='query'||!['income','expense'].includes(query.metric)||
  !Number.isInteger(query.year)||query.year<1900||query.year>2100||
  !Number.isInteger(query.month)||query.month<1||query.month>12)
  return null;
 const prefix=String(query.year)+'-'+String(query.month).padStart(2,'0')+'-';
 const last=new Date(Date.UTC(query.year,query.month,0)).getUTCDate();
 return {start:prefix+'01',end:prefix+String(last).padStart(2,'0'),metric:query.metric};
}
