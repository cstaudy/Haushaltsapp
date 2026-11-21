// A spoken category is a suggestion, never a reason to silently reuse a prior selection.
export function matchVoiceEntryCategory(categories,spoken){
 const requested=typeof spoken==='string'?spoken.trim():'';
 if(!requested)return {categoryId:null,warning:null};
 const matches=(Array.isArray(categories)?categories:[]).filter(c=>
  typeof c?.name==='string'&&c.name.trim().toLocaleLowerCase('de')===requested.toLocaleLowerCase('de')
 );
 if(matches.length===1&&Number.isSafeInteger(matches[0].id)&&matches[0].id>0)
  return {categoryId:matches[0].id,warning:null};
 return {categoryId:null,warning:`Die Kategorie „${requested}“ wurde nicht eindeutig gefunden. Bitte eine Hauptkategorie auswählen.`};
}
