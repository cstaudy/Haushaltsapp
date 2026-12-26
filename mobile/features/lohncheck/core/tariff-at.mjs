// Reference tariff on already determined taxable annual income, NOT gross or net payroll.
// BGBl II 260/2026 § 3, EStG § 33. No credits, contributions or annual settlement.
const tariffFreeze=rows=>Object.freeze(rows.map(Object.freeze));
export const TARIFF_AT=Object.freeze({
 2026:tariffFreeze([[1353900,0],[2199200,20],[3645800,30],[7036500,40],[10485900,48],[100000000,50],[Infinity,55]]),
 2027:tariffFreeze([[1384600,0],[2249100,20],[3728500,30],[7196000,40],[10723600,48],[100000000,50],[Infinity,55]])
});
export function tariffReference({year,taxableCents}={}){
 if(!Number.isInteger(year)||!Object.hasOwn(TARIFF_AT,year))throw Error('Nur Tarifjahr 2026 oder 2027 unterstützt.');
 if(!Number.isSafeInteger(taxableCents)||taxableCents<0||taxableCents>9999999999)throw Error('Ungültiges steuerpflichtiges Jahreseinkommen.');
 let prev=0,sum=0; const rows=[];
 for(const [limit,rate] of TARIFF_AT[year]){const cents=Math.max(0,Math.min(taxableCents,limit)-prev);sum+=cents*rate;rows.push({rate,taxableCents:cents});if(taxableCents<=limit)break;prev=limit;}
 return {year,taxableCents,tariffTaxCents:Math.floor((sum+50)/100),rows,ruleVersion:`AT-${year}-tariff-reference-1`};
}
