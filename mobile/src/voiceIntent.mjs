// Conservative, offline-first parser for German voice transcription.
// No microphone, network, persistence, or automatic booking.
const months={januar:1,februar:2,maerz:3,märz:3,april:4,mai:5,juni:6,juli:7,august:8,september:9,oktober:10,november:11,dezember:12};
const money=/(?:^|[^\d])(\d{1,7})(?:[,.](\d{1,2})|\s+euro(?:\s+(?:und\s+)?(\d{1,2})(?:\s+cent)?)?|\s*€)(?=\D|$)/i;
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function parseVoiceIntent(transcript,{now=new Date()}={}){
 if(typeof transcript!=='string'||!transcript.trim()||transcript.length>500)return {kind:'unknown',reason:'invalid_transcript'};
 if(!(now instanceof Date)||Number.isNaN(now.getTime()))return {kind:'unknown',reason:'invalid_date'};
 const t=transcript.trim().toLocaleLowerCase('de-AT');
 const query=/\b(?:zeig(?:e)?(?:\s+mir)?|wie viel|wieviel|auswertung|anzeigen)\b/.test(t)||t.includes('übersicht');
 const income=/\b(?:einnahme|eingenommen|erhalten|verdient|gehalt)\b/.test(t);
 const expense=/\b(?:ausgabe|ausgegeben|bezahlt|gekauft|gekostet)\b/.test(t);
 if(query){
  if(!/\b(?:ausgaben|ausgegeben|einnahmen|eingenommen)\b/.test(t))return {kind:'unknown',reason:'unsupported_query'};
  const mentions=Object.entries(months).filter(([name])=>new RegExp('\\b'+name+'\\b').test(t));
  if(mentions.length>1)return {kind:'unknown',reason:'ambiguous_month'};
  // Named month and relative month are two distinct periods unless they agree.
  if(mentions.length&&/\bdiesen monat\b/.test(t)&&mentions[0][1]!==now.getMonth()+1)
   return {kind:'unknown',reason:'ambiguous_month'};
  const years=[...t.matchAll(/\b(20\d{2})\b/g)].map(match=>Number(match[1]));
  if(new Set(years).size>1)return {kind:'unknown',reason:'ambiguous_year'};
  const yearMatch=years[0];
  const month=mentions.length?mentions[0][1]:/\bdiesen monat\b/.test(t)?now.getMonth()+1:null;
  if(!month)return {kind:'unknown',reason:'missing_period'};
  const year=yearMatch??(mentions.length&&month>now.getMonth()+1?now.getFullYear()-1:now.getFullYear());
  const asksIncome=/\b(?:einnahmen|eingenommen)\b/.test(t);
  const asksExpense=/\b(?:ausgaben|ausgegeben)\b/.test(t);
  if(asksIncome&&asksExpense)return {kind:'unknown',reason:'ambiguous_query_metric'};
  return {kind:'query',metric:asksIncome?'income':'expense',year,month,needsConfirmation:true};
 }
 if(income&&expense)return {kind:'unknown',reason:'ambiguous_type'};
 const inferredExpense=/\b(?:tanken|tankstelle|benzin|diesel|lebensmittel|einkauf|billa|spar|hofer)\b/.test(t);
 if(!income&&!expense&&!inferredExpense)return {kind:'unknown',reason:'ambiguous_type'};
 // Never silently interpret a grouped amount (e.g. 1.234,56) as 234,56.
 // A later release can normalize locale-formatted amounts explicitly.
 if(/\b\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?(?=\s*(?:€|euro)\b|\s*€)/i.test(t))return {kind:'unknown',reason:'unsupported_amount_format'};
 // A following amount can otherwise be consumed as supposed cents ("12 Euro und 34 Euro").
 // Count currency markers separately before applying the legacy amount matcher.
 // Negative monetary amounts must never be silently converted to positive bookings.
 if(/(?:^|[^\d])[-−]\s*\d+(?:[,.]\d{1,2})?\s*(?:€|euro\b)/i.test(t))
  return {kind:'unknown',reason:'negative_amount'};
 // Spoken cents with 3+ digits must not be partially read as two digits.
 // Example: "12 Euro 150 Cent" must never become 12.15 Euro.
 if(/\beuro\s+(?:und\s+)?\d{3,}(?:\s+cent\b|\b)/i.test(t))
  return {kind:'unknown',reason:'unsupported_amount_format'};
 // Decimal euros followed by a second spoken cent amount are contradictory.
 // Never silently discard the additional cents (e.g. "12,34 Euro und 56 Cent").
 if(/\b\d+[,.]\d{1,2}\s*(?:€|euro)\s+(?:und\s+)?\d{1,2}\s*cent\b/i.test(t))
  return {kind:'unknown',reason:'ambiguous_amount'};
 // Two spoken cent amounts are ambiguous, even with only one Euro marker.
 // Example: "12 Euro 34 Cent und 20 Cent" must not become 12.34.
 if([...t.matchAll(/\b\d+\s*cent\b/g)].length>1)
  return {kind:'unknown',reason:'ambiguous_amount'};
 const currencyMarkers=[...t.matchAll(/€|\beuro\b/gi)];
 if(currencyMarkers.length>1)return {kind:'unknown',reason:'ambiguous_amount'};
 // Reject decimal fractions longer than two digits and currency numbers embedded in larger numbers.
 // Otherwise a partial regex match could silently turn 12,345 into 345 Euro.
 if(/\d+[,.]\d{3,}(?=\s*(?:euro\b|€))/i.test(t))
  return {kind:'unknown',reason:'unsupported_amount_format'};
 const matches=[...t.matchAll(new RegExp(money.source,'gi'))];
 if(matches.length>1)return {kind:'unknown',reason:'ambiguous_amount'};
 const match=matches[0];
 if(!match)return {kind:'unknown',reason:'missing_amount'};
 const euros=Number(match[1]);
 // A decimal comma/point is a fractional euro: 12,3 means 12.30, not 12.03.
 // Spoken "Euro 3" is kept as 3 cents until a richer speech-number parser exists.
 const cents=match[2]!==undefined?Number(match[2].padEnd(2,'0')):Number(match[3]??0);
 if(cents>99)return {kind:'unknown',reason:'invalid_amount'};
 const amountCents=euros*100+cents;
 if(amountCents<=0)return {kind:'unknown',reason:'invalid_amount'};
 // Conflicting relative dates must never silently choose one booking day.
 if(/\bgestern\b/.test(t)&&/\bvorgestern\b/.test(t))
  return {kind:'unknown',reason:'ambiguous_date'};
 const date=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(/\bvorgestern\b/.test(t))date.setDate(date.getDate()-2);
 else if(/\bgestern\b/.test(t))date.setDate(date.getDate()-1);
 const category=/\b(?:lebensmittel|einkauf|billa|spar|hofer)\b/.test(t)?'Lebensmittel':/\b(?:tanken|tankstelle|benzin|diesel)\b/.test(t)?'Mobilität':null;
 return {kind:'booking_draft',type:income?'income':'expense',amountCents,bookedOn:iso(date),category,transcript:transcript.trim(),needsConfirmation:true};
}
