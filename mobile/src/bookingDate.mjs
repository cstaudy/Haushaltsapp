// A user-entered booking day is a local calendar key, not a UTC timestamp.
export function validBookingDate(value){
 if(typeof value!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value))return false;
 const [year,month,day]=value.split('-').map(Number);
 if(year<1900||year>2100||month<1||month>12||day<1)return false;
 const lastDay=new Date(Date.UTC(year,month,0)).getUTCDate();
 return day<=lastDay;
}

