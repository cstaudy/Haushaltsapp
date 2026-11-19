'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../public-demo/index.html'),'utf8');
const start=html.indexOf('const monthSummary=month=>'),end=html.indexOf(';\nconst householdIncomePreview=',start);
assert.ok(start>=0&&end>start);
const source=html.slice(start,end+1);
for(const item of [{name:'partly paid',income:250000,expenses:[[40000,1],[20000,null]],expected:160000},{name:'fully paid',income:200000,expenses:[[70000,1]],expected:130000},{name:'no income',income:0,expenses:[[20000,null]],expected:-90000}])test('Monthly remainder: '+item.name,()=>{
 const entries=[...(item.income?[{type:'income',amount:item.income,date:'2026-11-01'}]:[]),...item.expenses.map(([amount,fixedId])=>({type:'expense',amount,date:'2026-11-03',...(fixedId?{fixedId}:{})}))];
 const data={entries,fixed:[{id:1,amount:70000}],plannedIncome:{},variableBudgets:{}};
 const entriesInMonth=m=>entries.filter(x=>x.date?.slice(0,7)===m);
 const fixedActual=(id,m)=>entriesInMonth(m).filter(x=>x.type==='expense'&&Number(x.fixedId)===Number(id)).reduce((n,x)=>n+x.amount,0);
 const summary=vm.runInNewContext(source+'\nmonthSummary',{data,entriesInMonth,activeFixed:()=>data.fixed,fixedMonthlyAmount:x=>x.amount,fixedActual,variableBudgetTotal:()=>0},{timeout:1000})('2026-11');
 assert.equal(summary.income-summary.expenses-summary.fixedOpen,item.expected);
});
test('Remainder appears before fixed cost panel',()=>{const section=html.slice(html.indexOf('const dashboardOverview='),html.indexOf("let tab='home'"));assert.ok(section.indexOf('Was bleibt übrig?')>=0&&section.indexOf('Was bleibt übrig?')<section.indexOf('Fixkosten</h2>'));});
