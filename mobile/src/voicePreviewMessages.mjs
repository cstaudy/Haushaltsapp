// User-facing, non-technical feedback for the safe voice-text preview.
const reasons={
 invalid_transcript:'Bitte einen kurzen Text eingeben.',
 invalid_date:'Bitte ein gültiges Datum im Format JJJJ-MM-TT eingeben.',
 unsupported_query:'Bitte ausdrücklich nach Einnahmen oder Ausgaben fragen.',
 ambiguous_month:'Bitte nur einen Monat nennen.',
 ambiguous_year:'Bitte nur ein Jahr nennen.',
 ambiguous_date:'Bitte nur einen Buchungstag nennen.',
 missing_period:'Bitte einen Monat oder „diesen Monat“ nennen.',
 ambiguous_query_metric:'Bitte getrennt nach Einnahmen oder Ausgaben fragen.',
 ambiguous_type:'Bitte sagen, ob es eine Einnahme oder Ausgabe war.',
 unsupported_amount_format:'Betrag nicht eindeutig erkannt. Bitte ohne Tausendertrennzeichen und mit höchstens zwei Nachkommastellen eingeben.',
 ambiguous_amount:'Mehrere Geldbeträge erkannt. Bitte nur einen Betrag nennen.',
 negative_amount:'Negative Beträge werden hier nicht automatisch übernommen.',
 missing_amount:'Bitte einen Betrag mit Euro oder € angeben.',
 invalid_amount:'Bitte einen positiven, gültigen Geldbetrag eingeben.',
 invalid_category:'Bitte eine kurze Kategorie eingeben.',
 confirmation_required:'Bitte den Vorschlag zuerst ausdrücklich bestätigen.',
 not_booking_draft:'Es liegt kein gültiger Buchungsvorschlag vor.',
 invalid_type:'Bitte Einnahme oder Ausgabe eindeutig angeben.'
};
export function voicePreviewErrorMessage(reason){
 return Object.hasOwn(reasons,reason)?reasons[reason]:'Text nicht eindeutig erkannt. Bitte Angaben prüfen und erneut versuchen.';
}
