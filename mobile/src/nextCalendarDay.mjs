// SQL reports use an exclusive end date; the UI uses an inclusive end date.
export function nextCalendarDay(dateKey){
 if(typeof dateKey!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(dateKey))throw Error('Ungültiges Datum');
 const [year,month,day]=dateKey.split('-').map(Number);
 if(year<1900||year>2100||month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate())throw Error('Ungültiges Datum');
 return new Date(Date.UTC(year,month-1,day+1)).toISOString().slice(0,10);
}
