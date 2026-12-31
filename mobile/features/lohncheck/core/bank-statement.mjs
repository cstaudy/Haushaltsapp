import { validMonth } from './calendar.mjs';

const MAX_TEXT = 200_000;
const MAX_LINES = 2_000;
const DATE_AT_START = /^\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{4})\s+/;
const MONEY = /[+-]?\s*(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}\s*(?:EUR|€)?/gi;
const INCOME_WORDS = /\b(?:gehalt|lohn|entgelt|salary|gutschrift|zahlungseingang|überweisungseingang|eingang|haben)\b/i;
const EXPENSE_WORDS = /\b(?:lastschrift|abbuchung|kartenzahlung|belastung|ausgang|soll)\b/i;

function parseDate(value) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const local = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(value);
  if (!iso && !local) return null;
  const year = Number(iso?.[1] ?? local[3]);
  const month = Number(iso?.[2] ?? local[2]);
  const day = Number(iso?.[3] ?? local[1]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 2199 || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseAmount(value) {
  const compact = value.replace(/\s|EUR|€/gi, '').replace(/\./g, '').replace(',', '.');
  const cents = Math.round(Number(compact) * 100);
  if (!Number.isSafeInteger(cents) || cents === 0 || Math.abs(cents) > 999_999_999_999) return null;
  return cents;
}

function inspectLine(raw, line) {
  const dateMatch = DATE_AT_START.exec(raw);
  if (!dateMatch) return { ignored: true };
  const date = parseDate(dateMatch[1]);
  if (!date) return { issue: { line, reason: 'Ungültiges Buchungsdatum' } };
  const rest = raw.slice(dateMatch[0].length).trim();
  const matches = [...rest.matchAll(MONEY)];
  if (matches.length !== 1) return { issue: { line, reason: matches.length ? 'Mehrere Beträge in einer Zeile' : 'Kein eindeutiger Betrag in der Zeile' } };
  const match = matches[0];
  const amountCents = parseAmount(match[0]);
  if (!amountCents) return { issue: { line, reason: 'Betrag ungültig oder null' } };
  const description = `${rest.slice(0, match.index)} ${rest.slice(match.index + match[0].length)}`.replace(/[|;\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (description.length < 2 || description.length > 240) return { issue: { line, reason: 'Buchungstext fehlt oder ist zu lang' } };
  const explicitSign = /^[+\-]/.test(match[0].trim());
  const income = INCOME_WORDS.test(description);
  const expense = EXPENSE_WORDS.test(description);
  if (income && expense) return { issue: { line, reason: 'Zahlungsrichtung widersprüchlich' } };
  const direction = explicitSign ? (match[0].trim().startsWith('-') ? 'expense' : 'income') : income ? 'income' : expense ? 'expense' : 'unknown';
  return { transaction: Object.freeze({ line, date, month: date.slice(0, 7), description, amountCents: Math.abs(amountCents), direction, signExplicit: explicitSign }) };
}

function parseCsvRow(raw, separator) {
  const cells = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    if (quoted) {
      if (char === '"' && raw[index + 1] === '"') { value += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"' && value === '') quoted = true;
    else if (char === separator) { cells.push(value.trim()); value = ''; }
    else value += char;
  }
  if (quoted) throw new Error('CSV enthält ein nicht geschlossenes Anführungszeichen.');
  cells.push(value.trim());
  return cells;
}

const normalizedHeader = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('de-AT').replace(/[^a-z0-9]+/g, ' ').trim();
const headerIs = (value, names) => names.includes(normalizedHeader(value));

function parseCsv(text) {
  const lines = text.split(/\r\n|\n|\r/).filter(line => line.trim());
  if (lines.length < 2) throw new Error('CSV benötigt eine Kopfzeile und mindestens eine Buchungszeile.');
  const separator = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : null;
  if (!separator) throw new Error('CSV-Trennzeichen nicht eindeutig. Unterstützt werden Semikolon und Tabulator.');
  const header = parseCsvRow(lines[0], separator);
  if (header.length > 30 || new Set(header.map(normalizedHeader)).size !== header.length) throw new Error('CSV-Kopfzeile ist zu groß oder enthält doppelte Spalten.');
  const dateIndex = header.findIndex(cell => headerIs(cell, ['buchungsdatum', 'buchungstag', 'valutadatum', 'wertstellung', 'datum', 'date', 'booking date']));
  const descriptionIndex = header.findIndex(cell => headerIs(cell, ['buchungstext', 'buchung', 'verwendungszweck', 'beschreibung', 'description', 'name', 'auftraggeber empfaenger']));
  const amountIndexes = header.map((cell, index) => ({ index, name: normalizedHeader(cell) }))
    .filter(cell => ['betrag', 'umsatz', 'amount', 'betrag eur', 'amount eur'].includes(cell.name));
  const creditIndex = header.findIndex(cell => headerIs(cell, ['haben', 'gutschrift', 'credit', 'eingang']));
  const debitIndex = header.findIndex(cell => headerIs(cell, ['soll', 'belastung', 'debit', 'ausgang']));
  const singleAmount = amountIndexes.length === 1 && creditIndex < 0 && debitIndex < 0;
  const splitAmounts = amountIndexes.length === 0 && (creditIndex >= 0 || debitIndex >= 0);
  if (dateIndex < 0 || descriptionIndex < 0 || !(singleAmount || splitAmounts) || (creditIndex >= 0 && creditIndex === debitIndex)) {
    throw new Error('CSV-Spalten nicht eindeutig. Benötigt werden Datum, Buchungstext und Betrag oder getrennte Haben-/Soll-Spalten.');
  }
  const transactions = [];
  const issues = [];
  let ignored = 0;
  lines.slice(1).forEach((raw, offset) => {
    const line = offset + 2;
    let cells;
    try { cells = parseCsvRow(raw, separator); }
    catch (error) { issues.push(Object.freeze({ line, reason: error.message })); return; }
    if (cells.length !== header.length) { issues.push(Object.freeze({ line, reason: 'Spaltenanzahl stimmt nicht mit der Kopfzeile überein' })); return; }
    const date = parseDate(cells[dateIndex]);
    const description = cells[descriptionIndex].replace(/\s+/g, ' ').trim();
    if (!date) { issues.push(Object.freeze({ line, reason: 'Ungültiges Buchungsdatum' })); return; }
    if (!description || description.length > 240) { issues.push(Object.freeze({ line, reason: 'Buchungstext fehlt oder ist zu lang' })); return; }
    let rawAmount;
    let direction = 'unknown';
    if (singleAmount) {
      rawAmount = cells[amountIndexes[0].index];
      const signed = /^[+-]/.test(rawAmount.trim());
      if (signed) direction = rawAmount.trim().startsWith('-') ? 'expense' : 'income';
      else {
        const income = INCOME_WORDS.test(description);
        const expense = EXPENSE_WORDS.test(description);
        if (income !== expense) direction = income ? 'income' : 'expense';
      }
    } else {
      const credit = creditIndex < 0 ? '' : cells[creditIndex];
      const debit = debitIndex < 0 ? '' : cells[debitIndex];
      if (credit && debit) { issues.push(Object.freeze({ line, reason: 'Haben- und Soll-Betrag gleichzeitig befüllt' })); return; }
      if (!credit && !debit) { ignored += 1; return; }
      rawAmount = credit || debit;
      direction = credit ? 'income' : 'expense';
    }
    const amountCents = parseAmount(rawAmount);
    if (!amountCents) { issues.push(Object.freeze({ line, reason: 'Betrag ungültig oder null' })); return; }
    transactions.push(Object.freeze({ line, date, month: date.slice(0, 7), description, amountCents: Math.abs(amountCents), direction, signExplicit: /^[+-]/.test(rawAmount.trim()) }));
  });
  return { transactions, issues, ignored };
}

export function parseBankStatementText(text) {
  if (typeof text !== 'string' || text.length > MAX_TEXT || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) throw new Error('Bankbelegtext ungültig oder zu groß.');
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.length > MAX_LINES) throw new Error(`Der Bankbeleg enthält mehr als ${MAX_LINES} Zeilen.`);
  const header = lines.find(line => line.trim());
  if (header && (header.includes(';') || header.includes('\t')) && /(?:buchungsdatum|buchungstag|valutadatum|wertstellung|datum|date)/i.test(header)) {
    const csv = parseCsv(text);
    const seen = new Set();
    const transactions = csv.transactions.map(transaction => {
      const key = `${transaction.date}|${transaction.direction}|${transaction.amountCents}|${transaction.description.toLocaleLowerCase('de-AT')}`;
      const possibleDuplicate = seen.has(key);
      seen.add(key);
      return Object.freeze({ ...transaction, possibleDuplicate });
    });
    return Object.freeze({ transactions: Object.freeze(transactions), issues: Object.freeze(csv.issues), ignored: csv.ignored, possibleDuplicateCount: transactions.filter(item => item.possibleDuplicate).length });
  }
  const transactions = [];
  const issues = [];
  let ignored = 0;
  lines.forEach((raw, index) => {
    const value = raw.normalize('NFC').replace(/[\u00a0\u202f]/g, ' ').trim();
    if (!value) return;
    const parsed = inspectLine(value, index + 1);
    if (parsed.transaction) transactions.push(parsed.transaction);
    else if (parsed.issue) issues.push(Object.freeze(parsed.issue));
    else ignored += 1;
  });
  const duplicateKeys = new Set();
  const seen = new Set();
  const marked = transactions.map(transaction => {
    const key = `${transaction.date}|${transaction.direction}|${transaction.amountCents}|${transaction.description.toLocaleLowerCase('de-AT')}`;
    const possibleDuplicate = seen.has(key);
    seen.add(key);
    if (possibleDuplicate) duplicateKeys.add(key);
    return Object.freeze({ ...transaction, possibleDuplicate });
  });
  return Object.freeze({ transactions: Object.freeze(marked), issues: Object.freeze(issues), ignored, possibleDuplicateCount: duplicateKeys.size });
}

export function compareBankPaymentToPayroll({ transaction, payrollMonth, reportedNetCents, confirmed = false } = {}) {
  if (confirmed !== true) throw new Error('Zahlung und Abrechnungsmonat zuerst ausdrücklich prüfen.');
  if (!transaction || transaction.direction !== 'income' || !Number.isSafeInteger(transaction.amountCents) || transaction.amountCents <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(transaction.date)) throw new Error('Einen eindeutig erkannten Zahlungseingang auswählen.');
  if (!validMonth(payrollMonth)) throw new Error('Abrechnungsmonat ungültig.');
  if (!Number.isSafeInteger(reportedNetCents) || reportedNetCents <= 0) throw new Error('Für den ausgewählten Monat ist kein bestätigter Lohnzettel-Netto gespeichert.');
  return Object.freeze({ payrollMonth, paymentDate: transaction.date, paymentCents: transaction.amountCents, reportedNetCents, differenceCents: transaction.amountCents - reportedNetCents, exactMatch: transaction.amountCents === reportedNetCents, possibleDuplicate: transaction.possibleDuplicate === true });
}
