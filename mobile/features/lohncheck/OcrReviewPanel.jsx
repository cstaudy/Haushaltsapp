import React,{useRef,useState} from 'react';
import {Text,View} from 'react-native';
import {REVIEW_FIELDS} from './core/review.mjs';
import {newOcrDraft,tryEditOcrDraft,identifyOcrDraft,analyzeOcrDraft,pickOcrDraft,checkOcrDraft,applyOcrDraft} from './lib/ocr-draft.mjs';
const status={agree:'Übereinstimmend – prüfen',single:'Nur eine Quelle',conflict:'Widersprüchlich',missing:'Fehlt',ambiguous:'Mehrdeutig – gesperrt'};
const amount=c=>c?(c.negative?'-':'')+(c.cents/100).toFixed(2).replace('.',',')+' € · Zeile '+c.line:'Nicht erkannt';
export default function OcrReviewPanel({month,initialOriginal,isActive,onApply,onCancel,Field,Button,Card,Heading,styles:s}){
 const [draft,setDraft]=useState(()=>newOcrDraft(month,initialOriginal)),[error,setError]=useState('');
 const current=useRef(draft);
 function update(fn){try{if(!isActive())throw Error('Tresor gesperrt.');const next=fn(current.current);current.current=next;setDraft(next);setError('');}catch(e){setError(e.message);}}
 function edit(source,text){if(!isActive()){setError('Tresor gesperrt.');return;}const next=tryEditOcrDraft(current.current,source,text);current.current=next.draft;setDraft(next.draft);setError(next.error);}
 function apply(){try{const values=applyOcrDraft(current.current,month,isActive);onApply(values);}catch(e){setError(e.message);}}
 const comparison=draft.comparison;
 return <Card><Heading>OCR-Doppelprüfung · {month}</Heading><Text style={s.muted}>Zwei Textfassungen derselben Abrechnung manuell einfügen. Nur Testdaten. Keine zusätzliche Bilderkennung oder Bildoptimierung auf dem Gerät. Auch gleiche Beträge am Original prüfen.</Text>
 <Field label="OCR Original (Testdaten)" value={draft.original} multiline onChangeText={v=>edit('original',v)}/>
 <Field label="OCR Optimiert (Testdaten)" value={draft.optimized} multiline onChangeText={v=>edit('optimized',v)}/>
 <Button secondary onPress={()=>update(d=>identifyOcrDraft(d,!d.sameDocument))}>{draft.sameDocument?'✓':'○'} Dasselbe Dokument und Zielmonat bestätigt</Button>
 <Button disabled={!draft.sameDocument||!draft.original.trim()||!draft.optimized.trim()} onPress={()=>update(d=>analyzeOcrDraft(d,isActive))}>OCR-Texte vergleichen</Button>
 {comparison&&<><Text style={s.muted}>Monat Original: {comparison.hints.original.month??'nicht eindeutig'} · Optimiert: {comparison.hints.optimized.month??'nicht eindeutig'}</Text>{comparison.monthBlocked&&<Text accessibilityRole="alert" style={s.warning}>Monat unklar oder abweichend: Auswahl gesperrt.</Text>}
 {comparison.rows.map(row=><View key={row.id} style={{gap:4}}><Text style={s.headingSmall}>{REVIEW_FIELDS.find(f=>f[0]===row.id)?.[1]}</Text><Text style={row.status==='agree'?s.muted:s.warning}>{status[row.status]}</Text>{['original','optimized'].map(source=><View key={source}><Text style={s.text}>{source==='original'?'Original':'Optimiert'}: {amount(row[source])}</Text>{row.issues.filter(i=>i.source===source).map((i,n)=><Text key={n} style={s.warning}>{i.reason} · Zeilen {i.lines.join(', ')}</Text>)}{row[source]&&row.status!=='ambiguous'&&!comparison.monthBlocked&&<Button secondary onPress={()=>update(d=>pickOcrDraft(d,row.id,source))}>{draft.selections.some(v=>v.id===row.id&&v.source===source)?'✓':'○'} {source==='original'?'Original':'Optimiert'} wählen</Button>}</View>)}{draft.selections.some(v=>v.id===row.id)&&<Button secondary onPress={()=>update(d=>pickOcrDraft(d,row.id,'skip'))}>Nicht übernehmen</Button>}</View>)}
 <Button secondary disabled={!draft.selections.length||comparison.monthBlocked} onPress={()=>update(d=>checkOcrDraft(d,!d.checked))}>{draft.checked?'✓':'○'} Alle gewählten Beträge und Monat am Original geprüft</Button>
 <Button disabled={!draft.checked||comparison.monthBlocked} onPress={apply}>Bestätigte Auswahl als neue Istwerte übernehmen</Button></>}
 <Button secondary onPress={onCancel}>Doppelprüfung verwerfen</Button>{!!error&&<Text accessibilityRole="alert" style={s.warning}>{error}</Text>}</Card>;
}
