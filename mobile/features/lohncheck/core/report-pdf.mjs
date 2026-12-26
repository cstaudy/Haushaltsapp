import {validateHistory,validateHistoryRecord} from './history.mjs';
import {REVIEW_FIELDS} from './review.mjs';
// PDF 1.4, two A4 pages, standard PDF fonts with WinAnsi encoding. No external resources.
const winAnsi=new Map([['€',128],['–',150],['—',151],['„',132],['“',147],['”',148],['’',146]]);
function literal(value){return '('+Array.from(String(value),c=>{const code=winAnsi.get(c)??c.charCodeAt(0);if(code<32||code>255)throw Error('Nicht unterstütztes Berichtszeichen');return code>126?'\\'+code.toString(8).padStart(3,'0'):/[()\\]/.test(c)?'\\'+c:c;}).join('')+')';}
function euros(n){if(n===null)return '–';const a=Math.abs(n);return (n<0?'−':'').replace('−','-')+String(Math.floor(a/100)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+String(a%100).padStart(2,'0')+' €';}
const sourceNames={manual:'Manuell bestätigte Sollwerte','gross-model':'Brutto-Modell, ggf. manuell ergänzt','standard-model':'Netto-Standardmodell 2026, ggf. manuell ergänzt'};
const guidance={
 base:'Arbeitsvertrag, gültiges Grundlohnprofil und Abrechnungszeitraum prüfen.',
 extraBase:'Erfasste Zusatzstunden, Grundstundensatz und Auszahlungsumfang prüfen.',
 extraPremium:'Zuschlagssatz, Stundenart und bereits abgegoltene Beträge prüfen.',
 night:'Nachtstunden, Pausen, gültigen Zulagensatz und Überschneidungen prüfen.',
 otherEarnings:'Weitere laufende Bezüge und ihre Zuordnung prüfen.',
 gross:'Laufende Bruttobezüge und Summenumfang auf beiden Seiten prüfen.',
 sv:'Beitragsgrundlage, Umlagen und Abrechnungsumfang prüfen.',
 tax:'Steuergrundlage, berücksichtigte Absetzbeträge und Zeitraum prüfen.',
 otherDeductions:'Weitere Nettoabzüge und deren Bezeichnung prüfen.',
 net:'Laufendes Brutto und Abzüge abgleichen; kein Abgleich mit Bankzahlungen.'
};
// Only use validated review rows. These are review suggestions, not inferred causes.
export function reviewHint(row){
 if(!Object.hasOwn(guidance,row.id))throw Error('Unbekannte Prüfposition');
 if(row.status==='missing')return 'Fehlt: '+(row.expectedCents===null&&row.reportedCents===null?'Soll und Ist':row.expectedCents===null?'Soll':'Ist')+'. Fehlende Angaben ergänzen und Vergleichbarkeit prüfen.';
 if(row.status==='review')return guidance[row.id];
 return 'Beträge stimmen rechnerisch überein; keine Anspruchsbestätigung.';
}
export function payrollReportPdf(record){
 const {record:validated,result:r}=validateHistoryRecord(record);const commands=[];
 const text=(x,y,t,size=10,font='F1',color='0.14 0.19 0.24')=>commands.push(`BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm ${literal(t)} Tj ET`);
 const box=(x,y,w,h,color)=>commands.push(`${color} rg ${x} ${y} ${w} ${h} re f`);
 box(0,751,595,91,'0.07 0.19 0.22');text(40,803,'LohnCheck',25,'F2','1 1 1');text(40,777,'Unverbindlicher Prüfbericht  |  Testprototyp',12,'F1','0.82 0.93 0.9');
 text(40,717,'Abrechnungsmonat: '+r.month,16,'F2');text(40,696,'Sollquelle: '+sourceNames[r.source]);
 box(40,632,515,48,'0.91 0.95 0.94');text(52,661,`${r.counts.match} übereinstimmend   |   ${r.counts.review} prüfen   |   ${r.counts.missing} nicht prüfbar`,12,'F2');text(52,643,'Differenz = Soll minus Ist; fehlende Werte werden nicht als null behandelt.',10);
 box(40,600,515,23,'0.14 0.25 0.29');for(const [x,t] of [[47,'Position'],[238,'Soll'],[322,'Ist'],[406,'Differenz'],[498,'Status']])text(x,608,t,9,'F2','1 1 1');
 r.rows.forEach((v,i)=>{const y=580-i*25; if(i%2===0)box(40,y-8,515,24,'0.95 0.96 0.97');text(47,y,v.label,9);text(238,y,euros(v.expectedCents),9);text(322,y,euros(v.reportedCents),9);text(406,y,euros(v.differenceCents),9);text(498,y,v.status==='match'?'gleich':v.status==='review'?'prüfen':'offen',9,'F2',v.status==='review'?'0.57 0.27 0.08':'0.14 0.19 0.24');});
 text(40,323,'Rechnerische Summenprüfung',12,'F2');
 if(!r.checks.length)text(40,304,'Nicht angefordert: Vollständigkeit der Summenpositionen nicht bestätigt.');
 if(!validated.completeExpected||!validated.completeReported)text(40,231,'Summenumfang nicht bestätigt: '+[!validated.completeExpected?'Soll':null,!validated.completeReported?'Ist':null].filter(Boolean).join(' und '),9,'F2');
 r.checks.forEach((v,i)=>text(40,304-i*18,`${v.side}: ${v.label} – ${v.status==='missing'?'Angaben fehlen':v.status==='match'?'konsistent':'Differenz '+euros(v.differenceCents)}`,10));
 box(40,122,515,96,'0.96 0.95 0.91');text(52,197,'Hinweise zur Interpretation',12,'F2');
 ['Keine bestätigten Lohnansprüche und keine Rechts- oder Bankprüfung.','Bei Abzügen bedeutet eine negative Differenz einen höheren Ist-Abzug.','Einzelne Differenzen nicht addieren; keine Aussage über Zahlungseingänge.','Summenprüfung ohne Sonderzahlungen, Sachbezüge, Rückrechnungen','und sonstige Nettozugänge. Nur Testdaten verwenden.'].forEach((t,i)=>text(52,180-i*13,t,10));
 text(40,84,'Vertraulich: PDF ist unverschlüsselt. Empfänger und Angaben selbst prüfen.',10,'F2');text(40,44,'LohnCheck  |  Lokal erzeugt',9);text(520,44,'1 / 2',9);
 const stream=commands.join('\n')+'\n';commands.length=0;
 box(0,751,595,91,'0.07 0.19 0.22');text(40,803,'LohnCheck',25,'F2','1 1 1');text(40,777,'Prüfhinweise  |  '+r.month,12,'F1','0.82 0.93 0.9');
 text(40,720,'Was sollte ich überprüfen?',18,'F2');
 text(40,699,'Mögliche Prüfschritte, keine festgestellten Fehlerursachen oder Ansprüche.',10);
 const open=r.rows.filter(v=>v.status!=='match');
 if(!open.length)text(40,660,'Alle zehn verglichenen Positionen stimmen rechnerisch überein.',11,'F2');
 open.forEach((v,i)=>{const y=670-i*45;box(40,y-24,515,41,i%2===0?'0.95 0.96 0.97':'1 1 1');text(49,y,v.label+'  |  '+(v.status==='missing'?'Nicht prüfbar':'Abweichung '+euros(v.differenceCents)),10,'F2');text(49,y-15,reviewHint(v),9);});
 text(40,178,'Nächste Schritte',12,'F2');
 ['1. Originalabrechnung und eigenen Vergleich auf denselben Zeitraum prüfen.','2. Fehlende Angaben ergänzen, bei Bedarf fachliche Auskunft einholen.','3. Vor Weitergabe dieses unverschlüsselte PDF und den Empfänger prüfen.'].forEach((t,i)=>text(40,158-i*17,t,10));
 text(40,76,'Nur Testdaten. Kein Nachweis einer Unterzahlung oder eines Zahlungseingangs.',10,'F2');
 text(40,44,'LohnCheck  |  Lokal erzeugt',9);text(520,44,'2 / 2',9);
 const guidanceStream=commands.join('\n')+'\n';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 7 0 R] /Count 2 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',`<< /Length ${stream.length} >>\nstream\n${stream}endstream`,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 8 0 R >>',`<< /Length ${guidanceStream.length} >>\nstream\n${guidanceStream}endstream`];
 let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});const xref=pdf.length;pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return Uint8Array.from(pdf,c=>c.charCodeAt(0));
}

// One year of archived comparisons, not a new wage calculation. Sum only matched pairs
// of the same position; never sum different positions or replace missing values by zero.
export function annualReview(history,year){
 if(!Number.isInteger(year)||year<1900||year>2199)throw Error('Ungültiges Jahr');
 const records=validateHistory(history).records.filter(r=>Number(r.month.slice(0,4))===year);
 const byMonth=new Map(records.map(r=>[r.month,validateHistoryRecord(r)]));
 const months=Array.from({length:12},(_,i)=>{
  const month=year+'-'+String(i+1).padStart(2,'0'),v=byMonth.get(month);
  if(!v)return {month,status:'not-recorded',reviewCount:null,missingCount:null,arithmeticReviewCount:null,netDifferenceCents:null};
  const {record,result}=v,arithmeticReviewCount=result.checks.filter(c=>c.status==='review').length;
  const status=result.counts.review||arithmeticReviewCount?'review':result.counts.missing||!record.completeExpected||!record.completeReported||result.checks.some(c=>c.status==='missing')?'incomplete':'compared';
  return {month,status,reviewCount:result.counts.review,missingCount:result.counts.missing,arithmeticReviewCount,netDifferenceCents:result.rows.find(r=>r.id==='net').differenceCents};
 });
 const positions=REVIEW_FIELDS.map(([id,label])=>{
  const pairs=[...byMonth.values()].map(v=>v.result.rows.find(r=>r.id===id)).filter(r=>r.differenceCents!==null);
  const sum=fn=>pairs.length?pairs.reduce((s,r)=>s+fn(r.differenceCents),0):null;
  return {id,label,pairs:pairs.length,reviewCount:pairs.filter(r=>r.status==='review').length,positiveCents:sum(n=>Math.max(0,n)),negativeCents:sum(n=>Math.min(0,n)),differenceCents:sum(n=>n)};
 });
 return {year,months,positions,recorded:records.length,reviewMonths:months.filter(m=>m.status==='review').length,incompleteMonths:months.filter(m=>m.status==='incomplete').length,comparedMonths:months.filter(m=>m.status==='compared').length,net:positions.find(p=>p.id==='net')};
}
const annualLabels={'not-recorded':'Nicht archiviert',review:'Prüfen',incomplete:'Unvollständig',compared:'Rechnerisch gleich'};
export function annualReviewPdf(history,year){
 const r=annualReview(history,year);if(!r.recorded)throw Error('Keine archivierten Vergleiche für dieses Jahr');
 const commands=[],streams=[];
 const text=(x,y,t,size=10,font='F1',color='0.14 0.19 0.24')=>commands.push(`BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm ${literal(t)} Tj ET`);
 const box=(x,y,w,h,color)=>commands.push(`${color} rg ${x} ${y} ${w} ${h} re f`);
 const header=(label)=>{box(0,751,595,91,'0.07 0.19 0.22');text(40,803,'LohnCheck',25,'F2','1 1 1');text(40,777,label+'  |  '+year,12,'F1','0.82 0.93 0.9');};
 const footer=n=>{text(40,78,'Nur Testdaten. Kein Nachweis einer Lohnforderung oder eines Zahlungseingangs.',10,'F2');text(40,61,'Vertraulich: PDF unverschlüsselt; Empfänger und Angaben selbst prüfen.',10);text(40,40,'LohnCheck  |  Lokal erzeugt',9);text(520,40,n+' / 2',9);streams.push(commands.join('\n')+'\n');commands.length=0;};
 const tableHead=(cols,y)=>{box(40,y-7,515,23,'0.14 0.25 0.29');cols.forEach(([x,t])=>text(x,y,t,9,'F2','1 1 1'));};
 header('Jahresprüfbericht');text(40,721,'Archivierte Monatsvergleiche',18,'F2');
 text(40,697,`${r.recorded}/12 archiviert  |  ${r.reviewMonths} prüfen  |  ${r.incompleteMonths} unvollständig  |  ${r.comparedMonths} gleich`,11,'F2');
 text(40,676,'Status prüfen hat Vorrang, auch wenn Angaben fehlen. Keine neue Lohnberechnung.');
 tableHead([[47,'Monat'],[120,'Status'],[250,'Abw.'],[298,'Offen'],[350,'Summenabw.'],[445,'Netto-Diff.']],646);
 r.months.forEach((m,i)=>{const y=621-i*24;if(i%2===0)box(40,y-7,515,23,'0.95 0.96 0.97');for(const [x,v] of [[47,m.month],[120,annualLabels[m.status]],[250,m.reviewCount??'–'],[298,m.missingCount??'–'],[350,m.arithmeticReviewCount??'–'],[445,euros(m.netDifferenceCents)]])text(x,y,v,9);});
 box(40,220,515,94,'0.91 0.95 0.94');text(52,291,'Netto-Differenzen der vergleichbaren Monatswerte',12,'F2');text(52,271,`${r.net.pairs}/12 Monate mit Soll und Ist  |  ${r.net.reviewCount} davon abweichend`);
 text(52,251,'Positiv: '+euros(r.net.positiveCents)+'   Negativ: '+euros(r.net.negativeCents),10);text(52,232,(r.net.pairs===12?'Saldo: ':'Teilsaldo: ')+euros(r.net.differenceCents),12,'F2');
 text(40,190,'Differenz = Soll minus Ist. Fehlende Monate sind nicht null Euro.');text(40,173,'Die Sollquelle kann sich zwischen Monaten unterscheiden.');text(40,156,'Nur laufende Bezüge; keine vollständige Jahresabrechnung oder Bankprüfung.');footer(1);
 header('Positionsübersicht');text(40,721,'Abweichungen je Lohnposition',18,'F2');text(40,698,'Je Position nur Monate mit Soll und Ist; unterschiedliche Abdeckung möglich.');
 tableHead([[47,'Position'],[217,'Paare'],[257,'Abw.'],[300,'Positiv'],[386,'Negativ'],[472,'Saldo']],665);
 r.positions.forEach((p,i)=>{const y=640-i*30;if(i%2===0)box(40,y-9,515,29,'0.95 0.96 0.97');for(const [x,v] of [[47,p.label],[217,p.pairs+'/12'],[257,p.reviewCount],[300,euros(p.positiveCents)],[386,euros(p.negativeCents)],[472,euros(p.differenceCents)]])text(x,y,v,8.5);});
 text(40,315,'Interpretation',13,'F2');['Bei Abzügen bedeutet ein negativer Saldo höhere Ist-Abzüge.','Positive und negative Werte bleiben getrennt sichtbar.','Einzelpositionen und Gesamtbeträge niemals addieren.','Auch ein Nullsaldo kann sich aus gegenläufigen Abweichungen ergeben.','Fehlende Angaben und Summenhinweise im Monatsbericht überprüfen.'].forEach((t,i)=>text(40,294-i*19,t));footer(2);
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 7 0 R] /Count 2 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',`<< /Length ${streams[0].length} >>\nstream\n${streams[0]}endstream`,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 8 0 R >>',`<< /Length ${streams[1].length} >>\nstream\n${streams[1]}endstream`];
 let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});const xref=pdf.length;pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return Uint8Array.from(pdf,c=>c.charCodeAt(0));
}
