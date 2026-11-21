// Local calendar month, independent of UTC conversion and day-of-month.
export function currentMonthRange(now=new Date()){
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('Ungültiges Datum');
 const year=now.getFullYear(),month=now.getMonth();
 const start=`${year}-${String(month+1).padStart(2,'0')}-01`;
 const last=new Date(year,month+1,0).getDate();
 const end=`${year}-${String(month+1).padStart(2,'0')}-${String(last).padStart(2,'0')}`;
 return {start,end};
}
