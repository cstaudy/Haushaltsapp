// Calendar date in the device's local timezone, never UTC.
export function localDateKey(value=new Date()){
 if(!(value instanceof Date)||!Number.isFinite(value.getTime()))throw Error('Ungültiges Datum');
 return `${String(value.getFullYear()).padStart(4,'0')}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
}
