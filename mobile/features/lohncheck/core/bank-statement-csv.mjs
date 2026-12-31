const DATE_HEADERS = new Set(['datum', 'buchungsdatum', 'buchungstag', 'valuta', 'wertstellung', 'date', 'bookingdate', 'booking date', 'transaction date']);
const AMOUNT_HEADERS = new Set(['betrag', 'umsatz', 'amount', 'transaction amount', 'betrag eur', 'amount eur']);
const TEXT_HEADERS = new Set(['buchungstext', 'verwendungszweck', 'empfaenger', 'auftraggeber', 'gegenpartei', 'text', 'description', 'payee', 'counterparty', 'name']);
const normalizeHeader = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');

function parseCsvRows(text, separator) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) { row.push(cell); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw Error('CSV enthält ein nicht geschlossenes Anführungszeichen.');
  row.push(cell);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

function detectSeparator(line) {
  const counts = new Map([[';', 0], [',', 0], ['\t', 0]]);
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && line[i + 1] === '"' && quoted) { i++; continue; }
    if (c === '"') quoted = !quoted;
    else if (!quoted && counts.has(c)) counts.set(c, counts.get(c) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0][1] > 0 ? [...counts].sort((a, b) => b[1] - a[1])[0][0] : null;
}

function parseDate(value) {
  const raw = String(value || '').trim();
  let year, month, day;
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s.*)?$/.exec(raw);
  if (match) [, year, month, day] = match;
  else {
    match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})(?:\s.*)?$/.exec(raw);
    if (!match) return null;
    [, day, month, year] = match;
  }
  year = Number(year); month = Number(month); day = Number(day);
  if (year < 100) year += year >= 70 ? 1900 : 2000;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null;
}

function parseAmount(value) {
  let raw = String(value || '').trim().replace(/[\u00a0\s€]/g, '').replace(/EUR/gi, '');
  if (!raw) return null;
  let negative = false;
  if (/^\(.*\)$/.test(raw)) { negative = true; raw = raw.slice(1, -1); }
  if (raw.startsWith('-')) { negative = true; raw = raw.slice(1); }
  else if (raw.startsWith('+')) raw = raw.slice(1);
  if (!/^\d[\d.,]*$/.test(raw)) return null;
  const comma = raw.lastIndexOf(','), dot = raw.lastIndexOf('.');
  let whole = raw, decimals = '';
  if (comma >= 0 && dot >= 0) {
    const split = Math.max(comma, dot);
    whole = raw.slice(0, split).replace(/[.,]/g, ''); decimals = raw.slice(split + 1);
  } else if (comma >= 0) {
    const pieces = raw.split(',');
    if (pieces.length === 2 && pieces[1].length <= 2) { [whole, decimals] = pieces; }
    else whole = raw.replace(/,/g, '');
  } else if (dot >= 0) {
    const pieces = raw.split('.');
    if (pieces.length === 2 && pieces[1].length <= 2) { [whole, decimals] = pieces; }
    else whole = raw.replace(/\./g, '');
  }
  if (!/^\d+$/.test(whole) || (decimals && !/^\d{1,2}$/.test(decimals))) return null;
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0') || 0);
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 9999999999 ? (negative ? -cents : cents) : null;
}

export function parseBankStatementCsv(text) {
  if (typeof text !== 'string' || text.length < 1 || text.length > 1_000_000) throw Error('Kontoauszug-CSV muss zwischen 1 Byte und 1 MB groß sein.');
  const normalized = text.replace(/^\uFEFF/, '');
  const firstLine = normalized.split(/\r?\n/, 1)[0] || '';
  const separator = detectSeparator(firstLine);
  if (!separator) throw Error('CSV-Trennzeichen nicht erkannt. Bitte Semikolon, Komma oder Tab verwenden.');
  const rows = parseCsvRows(normalized, separator);
  if (rows.length < 2 || rows.length > 2001) throw Error('CSV benötigt eine Kopfzeile und höchstens 2000 Buchungen.');
  const headers = rows[0].map(normalizeHeader);
  const dateIndex = headers.findIndex(header => DATE_HEADERS.has(header));
  const amountIndex = headers.findIndex(header => AMOUNT_HEADERS.has(header));
  const textIndex = headers.findIndex(header => TEXT_HEADERS.has(header));
  if (dateIndex < 0 || amountIndex < 0) throw Error('CSV-Spalten für Buchungsdatum und Betrag wurden nicht gefunden.');
  const transactions = [];
  const rejectedRows = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const bookedOn = parseDate(row[dateIndex]);
    const amountCents = parseAmount(row[amountIndex]);
    if (!bookedOn || amountCents === null) { rejectedRows.push(i + 1); continue; }
    transactions.push(Object.freeze({ rowNumber: i + 1, bookedOn, amountCents, description: textIndex < 0 ? '' : String(row[textIndex] || '').trim().slice(0, 240) }));
  }
  if (!transactions.length) throw Error('Keine gültigen Buchungszeilen gefunden. Datum und Betrag prüfen.');
  return Object.freeze({ separator, transactions: Object.freeze(transactions), rejectedRows: Object.freeze(rejectedRows) });
}
