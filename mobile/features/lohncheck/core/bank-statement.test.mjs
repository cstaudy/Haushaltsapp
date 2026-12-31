import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBankPaymentToPayroll, parseBankStatementText } from './bank-statement.mjs';

test('parses explicit synthetic salary credits and expenses from German statement lines', () => {
  const result = parseBankStatementText('Buchungsdatum Umsatz Buchungstext\n15.12.2026 Gehalt Beispiel GmbH +2.345,67 EUR\n16.12.2026 Kartenzahlung Supermarkt -48,90 EUR');
  assert.equal(result.transactions.length, 2);
  assert.deepEqual(result.transactions.map(({ date, direction, amountCents }) => ({ date, direction, amountCents })), [
    { date: '2026-12-15', direction: 'income', amountCents: 234567 },
    { date: '2026-12-16', direction: 'expense', amountCents: 4890 },
  ]);
});

test('parses a quoted Austrian semicolon CSV without confusing a comma in the description', () => {
  const result = parseBankStatementText('Buchungsdatum;Buchungstext;Betrag\n15.12.2026;"Gehalt; Beispiel GmbH";+2.345,67 EUR\n16.12.2026;Kartenzahlung Supermarkt;-48,90 EUR');
  assert.equal(result.transactions.length, 2);
  assert.deepEqual(result.transactions.map(({ date, description, direction, amountCents }) => ({ date, description, direction, amountCents })), [
    { date: '2026-12-15', description: 'Gehalt; Beispiel GmbH', direction: 'income', amountCents: 234567 },
    { date: '2026-12-16', description: 'Kartenzahlung Supermarkt', direction: 'expense', amountCents: 4890 },
  ]);
  assert.deepEqual(result.issues, []);
});

test('parses separate Haben/Soll columns and reports malformed rows instead of guessing', () => {
  const result = parseBankStatementText('Buchungstag;Verwendungszweck;Haben;Soll\n15.12.2026;Gehalt Beispiel;2.345,67;\n16.12.2026;Supermarkt;;48,90\n17.12.2026;Widerspruch;1,00;1,00\n18.12.2026;Falsche Spalten;1,00');
  assert.deepEqual(result.transactions.map(({ direction, amountCents }) => ({ direction, amountCents })), [
    { direction: 'income', amountCents: 234567 },
    { direction: 'expense', amountCents: 4890 },
  ]);
  assert.deepEqual(result.issues.map(issue => issue.reason), ['Haben- und Soll-Betrag gleichzeitig befüllt', 'Spaltenanzahl stimmt nicht mit der Kopfzeile überein']);
});

test('accepts a common Valutadatum/Buchung/Betrag EUR export header', () => {
  const result = parseBankStatementText('Valutadatum;Buchung;Betrag (EUR)\n15.12.2026;Gehalt Beispiel GmbH;1.500,00');
  assert.equal(result.transactions.length, 1);
  assert.deepEqual({ date: result.transactions[0].date, direction: result.transactions[0].direction, amountCents: result.transactions[0].amountCents }, { date: '2026-12-15', direction: 'income', amountCents: 150000 });
});

test('does not classify unsigned generic transfers as income and flags ambiguous amount rows', () => {
  const result = parseBankStatementText('15.12.2026 Überweisung 120,00 EUR\n16.12.2026 Gehalt Firma 2.400,00 EUR Kontostand 3.100,00 EUR');
  assert.equal(result.transactions[0].direction, 'unknown');
  assert.equal(result.transactions.length, 1);
  assert.deepEqual(result.issues.map(issue => issue.reason), ['Mehrere Beträge in einer Zeile']);
});

test('marks possible duplicates without silently discarding statement rows', () => {
  const result = parseBankStatementText('15.12.2026 Gehalt Beispiel GmbH +2.345,67 EUR\n15.12.2026 Gehalt Beispiel GmbH +2.345,67 EUR');
  assert.equal(result.transactions.length, 2);
  assert.deepEqual(result.transactions.map(row => row.possibleDuplicate), [false, true]);
  assert.equal(result.possibleDuplicateCount, 1);
});

test('payroll comparison requires confirmation and only compares explicit positive income', () => {
  const transaction = parseBankStatementText('15.12.2026 Gehalt Beispiel GmbH +2.345,67 EUR').transactions[0];
  assert.throws(() => compareBankPaymentToPayroll({ transaction, payrollMonth: '2026-11', reportedNetCents: 234567 }), /ausdrücklich prüfen/);
  assert.deepEqual(compareBankPaymentToPayroll({ transaction, payrollMonth: '2026-11', reportedNetCents: 230000, confirmed: true }), {
    payrollMonth: '2026-11', paymentDate: '2026-12-15', paymentCents: 234567, reportedNetCents: 230000, differenceCents: 4567, exactMatch: false, possibleDuplicate: false,
  });
  assert.throws(() => compareBankPaymentToPayroll({ transaction: { ...transaction, direction: 'unknown' }, payrollMonth: '2026-11', reportedNetCents: 230000, confirmed: true }), /Zahlungseingang/);
});

test('rejects invalid text and dates instead of fabricating transaction values', () => {
  assert.throws(() => parseBankStatementText('15.12.2026 Gehalt Firma +12,34 EUR\u0000'), /ungültig/);
  const result = parseBankStatementText('31.02.2026 Gehalt Beispiel +1,00 EUR');
  assert.equal(result.transactions.length, 0);
  assert.equal(result.issues[0].reason, 'Ungültiges Buchungsdatum');
  assert.equal(parseBankStatementText('15.12.2026 Gehalt Beispiel +1.500.00 EUR').transactions.length, 0, 'dot-decimal input is not guessed as an Austrian amount');
});
