// Replace exactly the profile selected for editing; validate the entire new list.
// A failed edit never removes the original or modifies any caller-owned record.
export function prepareProfileEdit(records,original,draft,validate,confirmed){
 if(confirmed!==true||typeof validate!=='function')throw Error('Profiländerung ausdrücklich bestätigen.');
 const all=validate(records),[next]=validate([draft]);
 if(original===null)return validate([...all,next]);
 const [selected]=validate([original]);
 const existing=all.find(p=>p.from===selected.from);
 if(!existing||JSON.stringify(existing)!==JSON.stringify(selected))throw Error('Profilstand geändert. Bitte Profil erneut auswählen.');
 return validate([...all.filter(p=>p.from!==selected.from),next]);
}
