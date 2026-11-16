// Reine Cent-Rechenregeln, ohne UI oder Datenbank.
export function checkedBalanceChange(balanceCents,amountCents,direction){
 if(!Number.isSafeInteger(balanceCents)||!Number.isSafeInteger(amountCents)||amountCents<=0)throw Error('Ungültiger Betrag oder Kontostand');
 if(direction!=='in'&&direction!=='out')throw Error('Unbekannte Buchungsrichtung');
 const result=balanceCents+(direction==='in'?amountCents:-amountCents);
 if(!Number.isSafeInteger(result))throw Error('Kontostand außerhalb des gültigen Bereichs');
 return result;
}
export function previewSavingsTransfer(balanceCents,amountCents){
 return checkedBalanceChange(balanceCents,amountCents,'out');
}


export function bookingBalanceAfter(balanceCents,amountCents,kind){if(kind!=='income'&&kind!=='expense')throw Error('Ungültige Buchungsart');return checkedBalanceChange(balanceCents,amountCents,kind==='income'?'in':'out')}
export function reversedBookingBalance(balanceCents,amountCents,kind){if(kind!=='income'&&kind!=='expense')throw Error('Ungültige Buchungsart');return checkedBalanceChange(balanceCents,amountCents,kind==='income'?'out':'in')}
