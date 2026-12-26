import {decodeLog} from './worklog.mjs';
import {validateTargets,validateAccount} from './calendar.mjs';
import {defaultSchedule,validateSchedule} from './schedule.mjs';
import {validatePayrollMap} from './payroll.mjs';
export function decodeState(raw){const x=JSON.parse(raw);if(x?.version===1)return {version:4,shifts:decodeLog(raw),targets:{},account:null,schedule:defaultSchedule(),payroll:{}};if(x?.version!==2&&x?.version!==3&&x?.version!==4)throw Error('Unbekanntes Speicherformat');return {version:4,shifts:decodeLog(JSON.stringify({version:1,shifts:x.shifts})),targets:validateTargets(x.targets),account:x.account===null?null:validateAccount(x.account),schedule:x.version===2?defaultSchedule():validateSchedule(x.schedule),payroll:x.version===4?validatePayrollMap(x.payroll):{}};}
