(function (root) {
  'use strict';
  // Reiner CSV-Vorschauhelfer: kein Netzwerk, kein Speichern und keine automatische Buchung.
  const MAX_BYTES = 1024 * 1024;
  const MAX_ROWS = 3001;
  const MAX_COLUMNS = 40;
  const MAX_FIELD = 500;
  const state = {
    raw: '', bytes: null, table: null, error: '', delimiter: ';', encoding: 'utf-8', mode: 'amount',
    mapping: {date: -1, label: -1, amount: -1, debit: -1, credit: -1},
    accountId: '', month: localMonth(), openingDate: '', data: null,
    journalText: '', journalResult: null, selectedFile: null, categoryOverrides: {}, categoryPage: 0, categoryUnassignedOnly: false, onConfirmFixed: null
  };

  let selectionEpoch = 0;
  function localMonth() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function monthRange(endMonth) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) throw Error('Ungültiger Monat');
    const year = Number(endMonth.slice(0, 4)), month = Number(endMonth.slice(5));
    const start = new Date(Date.UTC(year, month - 3, 1));
    return [start.toISOString().slice(0, 7), endMonth];
  }
  function validDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const d = new Date(date + 'T12:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
  }
  function parseDate(raw) {
    const s = String(raw == null ? '' : raw).trim();
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
    const match = /^(\d{2})[.\/-](\d{2})[.\/-](\d{4})$/.exec(s);
    const value = iso || (match ? match[3] + '-' + match[2] + '-' + match[1] : '');
    return validDate(value) ? value : null;
  }
  function parseAmount(raw) {
    // Währungssymbole nur am Rand erlauben: "12EUR34" darf nicht zu 1234 werden.
    // Tausender-Leerzeichen nur in korrekten Dreiergruppen akzeptieren.
    let s = String(raw == null ? '' : raw).trim().replace(/[\u00a0\u202f]/g, ' ');
    const currencyMatches = s.match(/€|EUR/gi) || [];
    if (currencyMatches.length > 1) return null;
    if (/^(?:€|EUR)/i.test(s)) {
      s = s.replace(/^(?:€|EUR)\s*/i, '').trim();
    } else if (/^[+-]\s*(?:€|EUR)/i.test(s)) {
      s = s.replace(/^([+-])\s*(?:€|EUR)\s*/i, '$1').trim();
    } else if (/(?:€|EUR)$/i.test(s)) {
      s = s.replace(/\s*(?:€|EUR)$/i, '').trim();
    } else if (currencyMatches.length) return null;
    const sign = s[0] === '-' ? -1 : 1;
    if (s[0] === '-' || s[0] === '+') s = s.slice(1).trim();
    if (/\s/.test(s)) {
      if (!/^\d{1,3}(?: \d{3})+(?:[,.]\d{2})?$/.test(s)) return null;
      s = s.replace(/ /g, '');
    }
    if (/^\d{1,3}(?:\.\d{3})+,\d{2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(?:,\d{3})+\.\d{2}$/.test(s)) s = s.replace(/,/g, '');
    else if (/^\d+(?:[,.]\d{2})?$/.test(s)) s = s.replace(',', '.');
    else return null;
    const parts = s.split('.');
    const cents = Number(parts[0]) * 100 + Number(parts[1] || '00');
    return Number.isSafeInteger(cents) && cents <= 100000000000 ? sign * cents : null;
  }
  function decodeCsv(bytes, encoding) {
    if (!['utf-8', 'windows-1252', 'iso-8859-1'].includes(encoding)) throw Error('Nicht unterstützte Zeichenkodierung');
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
      throw Error('CSV ist leer oder zu groß (maximal 1 MB)');
    }
    try {
      return new TextDecoder(encoding, {fatal: true}).decode(bytes);
    } catch {
      throw Error('Dateikodierung ungültig. Bitte die Kodierung ausdrücklich auswählen.');
    }
  }
  function parseCsv(text, delimiter) {
    if (![';', ',', '\t'].includes(delimiter)) throw Error('Unbekanntes Trennzeichen');
    if (typeof text !== 'string' || !text.length || text.length > MAX_BYTES) throw Error('CSV ist leer oder zu groß (maximal 1 MB)');
    if (text.includes('\0')) throw Error('CSV enthält ungültige Nullbytes');
    text = text.replace(/^\uFEFF/, '');
    const rows = []; let row = [], field = '', quoted = false, closed = false;
    const pushField = () => {
      if (field.length > MAX_FIELD) throw Error('CSV-Feld überschreitet 500 Zeichen');
      row.push(field); field = ''; closed = false;
      if (row.length > MAX_COLUMNS) throw Error('Zu viele Spalten (maximal 40)');
    };
    const pushRow = () => {
      pushField();
      if (row.some(v => v.trim() !== '')) rows.push(row);
      if (rows.length > MAX_ROWS) throw Error('Zu viele Datensätze (maximal 3000)');
      row = [];
    };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else { quoted = false; closed = true; }
        } else field += c;
      } else if (c === '"') {
        if (field || closed) throw Error('Ungültige Anführungszeichen in CSV');
        quoted = true;
      } else if (c === delimiter) pushField();
      else if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        pushRow();
      } else if (closed && !/\s/.test(c)) throw Error('Zeichen nach geschlossenem CSV-Feld');
      else if (!closed) field += c;
      if (field.length > MAX_FIELD) throw Error('CSV-Feld überschreitet 500 Zeichen');
    }
    if (quoted) throw Error('Nicht geschlossenes CSV-Textfeld');
    if (field || row.length || closed) pushRow();
    if (rows.length < 2 || rows[0].length < 2) throw Error('CSV benötigt Spaltenüberschriften und mindestens eine Datenzeile');
    const headers = rows.shift().map(v => v.trim());
    return {headers, rows};
  }
  function normalize(value) {
    return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de-AT');
  }
  function reviewRows(table, data, config) {
    const {mapping, mode, accountId, month} = config;
    const account = (data.accounts || []).find(a => String(a.id) === String(accountId));
    if (!account) throw Error('Bitte ein vorhandenes Konto auswählen');
    if (!['amount', 'split'].includes(mode)) throw Error('Ungültiges Betragsformat');
    const keys = mode === 'amount' ? ['date', 'label', 'amount'] : ['date', 'label', 'debit', 'credit'];
    const indices = keys.map(k => Number(mapping[k]));
    if (indices.some(x => !Number.isInteger(x) || x < 0 || x >= table.headers.length) || new Set(indices).size !== indices.length) {
      throw Error('Bitte die benötigten CSV-Spalten eindeutig zuordnen');
    }
    const [start, end] = monthRange(month);
    const openingDate = config.openingDate || '';
    if (openingDate && !validDate(openingDate)) throw Error('Ungültiger Startsaldo-Stichtag');
    // Gleichartige CSV-Zeilen sind ohne bankseitige Umsatz-ID nicht unterscheidbar.
    // Alle Vorkommen sperren, auch das erste; niemals nur das zweite markieren.
    const seenRows = new Set();
    const items = table.rows.map((row, index) => {
      let item = {number: index + 1, date: '', label: '', amount: 0, type: '', status: 'Unklar', reason: ''};
      if (row.length !== table.headers.length) {
        item.reason = 'Abweichende Spaltenanzahl'; return item;
      }
      const date = parseDate(row[mapping.date]);
      const label = String(row[mapping.label] || '').trim();
      let signed;
      if (mode === 'amount') signed = parseAmount(row[mapping.amount]);
      else {
        const debitText = String(row[mapping.debit] || '').trim();
        const creditText = String(row[mapping.credit] || '').trim();
        const debit = debitText ? parseAmount(debitText) : null;
        const credit = creditText ? parseAmount(creditText) : null;
        signed = debitText && !creditText && debit > 0 ? -debit :
          creditText && !debitText && credit > 0 ? credit : null;
      }
      item = {...item, date: date || '', label: label.slice(0, 120),
        amount: signed == null ? 0 : Math.abs(signed),
        type: signed === null || signed === 0 ? '' : signed < 0 ? 'expense' : 'income'};
      if (!date || !label || label.length > 120 || signed === null || signed === 0) {
        item.reason = label.length > 120 ? 'Beschreibung über 120 Zeichen: kein gekürzter Import zulässig' :
          'Datum, Betrag oder Beschreibung ungültig'; return item;
      }
      const fingerprint = JSON.stringify([String(account.id), date, item.type, item.amount, normalize(label)]);
      if (seenRows.has(fingerprint)) {
        item.status = 'Duplikatverdacht'; item.reason = 'Gleicher Umsatz mehrfach in dieser CSV-Datei'; return item;
      }
      seenRows.add(fingerprint);
      if (openingDate && date <= openingDate) {
        item.status = 'Vor Startsaldo'; item.reason = 'Buchung am oder vor dem Startsaldo-Stichtag; niemals zusätzlich aufaddieren'; return item;
      }
      if (date.slice(0, 7) < start || date.slice(0, 7) > end) {
        item.status = 'Außerhalb Zeitraum'; item.reason = 'Nicht im gewählten Dreimonatsfenster'; return item;
      }
      const related = (data.entries || []).filter(e =>
        String(e.accountId) === String(account.id) && e.date === date &&
        e.type === item.type && e.amount === item.amount);
      if (related.some(e => normalize(e.label) === normalize(label))) {
        item.status = 'Duplikatverdacht'; item.reason = 'Gleicher Kontoeintrag bereits vorhanden';
      } else if (related.length) {
        item.reason = 'Betrag und Datum stimmen mit bestehender Buchung überein';
      } else if ((data.transfers || []).some(t => t.date === date && t.amount === item.amount &&
        (item.type === 'expense' ? String(t.fromId) === String(account.id) : String(t.toId) === String(account.id))) ||
        (data.entries || []).some(e => String(e.accountId || '') !== String(account.id) &&
          e.accountId != null && e.date === date && e.amount === item.amount && e.type !== item.type)) {
        item.status = 'Transferverdacht'; item.reason = 'Möglicher interner Kontenübertrag';
      } else if (item.type === 'expense' && (data.fixed || []).some(f =>
        normalize(f.label).length >= 4 && normalize(label).includes(normalize(f.label)))) {
        item.status = 'Planvorschlag'; item.reason = 'Mögliche Fixkostenzuordnung, bitte prüfen';
      } else {
        item.status = 'Neu'; item.reason = 'Noch keine übereinstimmende Buchung gefunden';
      }
      return item;
    });
    const frequencies = new Map();
    for (const item of items) {
      // Ungültige oder abgeschnitten dargestellte Zeilen sind keine verlässliche
      // Vergleichsidentität und dürfen gültige Kandidaten nicht kontaminieren.
      if (item.status === 'Unklar' || !item.date || !item.type || !item.label || !item.amount) continue;
      const key = JSON.stringify([String(account.id), item.date, item.type, item.amount, normalize(item.label)]);
      frequencies.set(key, (frequencies.get(key) || 0) + 1);
    }
    for (const item of items) {
      if (!item.date || !item.type || !item.label || !item.amount ||
          item.status === 'Unklar' || item.status === 'Vor Startsaldo' || item.status === 'Außerhalb Zeitraum') continue;
      const key = JSON.stringify([String(account.id), item.date, item.type, item.amount, normalize(item.label)]);
      if (frequencies.get(key) > 1) {
        item.status = 'Duplikatverdacht';
        item.reason = 'Mehrfach gleicher Umsatz in CSV: alle Vorkommen manuell prüfen';
      }
    }
    const counts = {};
    for (const item of items) counts[item.status] = (counts[item.status] || 0) + 1;
    return {items, counts, start, end};
  }
  // Monatliche Ist-Werte aus validierten CSV-Zeilen, ohne Kontostände zu verändern.
  function summarizeMonths(table, data, config) {
    const review = reviewRows(table, data, config);
    const months = [];
    let current = review.start;
    while (current <= review.end) {
      const rows = review.items.filter(item => item.date.slice(0, 7) === current);
      const eligible = rows.filter(item => ['Neu','Planvorschlag'].includes(item.status));
      const transferRows = rows.filter(item => item.status === 'Transferverdacht');
      const transferIncome = transferRows.filter(item => item.type === 'income').reduce((sum,item) => sum+item.amount,0);
      const transferExpenses = transferRows.filter(item => item.type === 'expense').reduce((sum,item) => sum+item.amount,0);
      const income = eligible.filter(item => item.type === 'income').reduce((sum,item) => sum + item.amount, 0);
      const expenses = eligible.filter(item => item.type === 'expense').reduce((sum,item) => sum + item.amount, 0);
      const excludedRows=rows.filter(item=>!['Neu','Planvorschlag','Transferverdacht'].includes(item.status));
      const duplicateCount=excludedRows.filter(item=>item.status==='Duplikatverdacht').length;
      const unclearCount=excludedRows.filter(item=>item.status==='Unklar').length;
      months.push({month:current,income,expenses,balance:income-expenses,
        reviewed:eligible.length,transferCount:transferRows.length,transferIncome,transferExpenses,
        excluded:excludedRows.length,duplicateCount,unclearCount,
        provisional:true});
      const [year,month] = current.split('-').map(Number);
      current = String(year + (month === 12 ? 1 : 0)) + '-' + String(month === 12 ? 1 : month+1).padStart(2,'0');
    }
    return months;
  }
  // Qualitätsindikator der Vorschau, kein Urteil über die Bankdaten.
  function assessMonthlyCoverage(monthly) {
    return monthly.map(m=>{
      const unresolved=m.excluded+m.transferCount;
      const empty=m.reviewed+m.transferCount+m.excluded===0;
      return {month:m.month,ready:!empty && unresolved===0,
        unresolved,empty,duplicateCount:m.duplicateCount || 0,unclearCount:m.unclearCount || 0,
        transferCount:m.transferCount || 0,
        status:empty?'Keine CSV-Umsätze':unresolved?
          'Prüfung erforderlich':'Ohne offene Prüfposten'};
    });
  }
  function assessUnallocatedCsvRows(review) {
    const unclear=review.items.filter(item=>item.status==='Unklar');
    const undated=unclear.filter(item=>!item.date).length;
    const datedUnclear=unclear.length-undated;
    const reasons=new Map();
    for (const item of unclear) {
      const reason=item.reason || 'Grund nicht angegeben';
      reasons.set(reason,(reasons.get(reason) || 0)+1);
    }
    const reasonCounts=[...reasons.entries()].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0],'de'))
      .map(([reason,count])=>({reason,count}));
    const outside=review.items.filter(item=>item.status==='Außerhalb Zeitraum').length;
    const beforeOpening=review.items.filter(item=>item.status==='Vor Startsaldo').length;
    return {unclarified:unclear.length,undated,datedUnclear,reasonCounts,outside,beforeOpening,
      hasUnclarified:unclear.length>0};
  }
  // Konservative, rein lokale Kategorien-Hinweise. Nicht zuordenbare Zahlungen
  // bleiben ausdrücklich ungeklärt; ein Händlername ist kein Beweis.
  function suggestExpenseCategory(label, categories) {
    const name = normalize(label);
    const rules = [
      {category:'Lebensmittel', words:['spar','billa','hofer','lidl','aldi','rewe','supermarkt','interspar']},
      {category:'Haustiere', words:['fressnapf','tierarzt','zooplus']},
      {category:'Mobilität', words:['tankstelle','omv','shell','bp tank','oebb','öbb','westbahn']},
      {category:'Freizeit', words:['kino','cinema','museum']}
    ];
    for (const rule of rules) {
      if (!(categories || []).includes(rule.category)) continue;
      if (rule.words.some(word => new RegExp('(^|[^\\p{L}])'+word+'(?=$|[^\\p{L}])','u').test(name))) return rule.category;
    }
    return null;
  }
  function summarizeExpenseCategories(table, data, config, overrides = {}) {
    const review = reviewRows(table, data, config);
    const recurring = detectRecurringExpenses(table, data, config);
    const fixedKeys = new Set(recurring.flatMap(candidate => candidate.dates.map(date =>
      JSON.stringify([date,normalize(candidate.label),candidate.amount]))));
    const result = [];
    let current = review.start;
    while (current <= review.end) {
      const categories = new Map();
      let fixedCandidates = 0, unassigned = 0, unassignedCount = 0, transferSuspects = 0, excluded = 0;
      for (const item of review.items.filter(x => x.date.slice(0,7) === current && x.type === 'expense')) {
        if (!['Neu','Planvorschlag','Transferverdacht'].includes(item.status)) { excluded += item.amount; continue; }
        if (item.status === 'Transferverdacht') { transferSuspects += item.amount; continue; }
        if (fixedKeys.has(JSON.stringify([item.date,normalize(item.label),item.amount]))) {
          fixedCandidates += item.amount; continue;
        }
        const chosen = Object.hasOwn(overrides,item.number) ? overrides[item.number] : undefined;
        const category = chosen !== undefined ? ((data.categories || []).includes(chosen) ? chosen : null) : suggestExpenseCategory(item.label,data.categories || []);
        if (category) categories.set(category,(categories.get(category)||0)+item.amount);
        else { unassigned += item.amount; unassignedCount++; }
      }
      result.push({month:current,categories:Object.fromEntries(categories),fixedCandidates,
        unassigned,unassignedCount,transferSuspects,excluded,provisional:true});
      const [year,month] = current.split('-').map(Number);
      current = String(year+(month===12?1:0))+'-'+String(month===12?1:month+1).padStart(2,'0');
    }
    return result;
  }
  // Vergleichswerte sind nur Orientierung; ein fehlender CSV-Monat ist kein Nullmonat.
  function summarizeCategoryTrends(categoryMonths, coverage) {
    const months=categoryMonths.map(x=>x.month);
    const incomplete=coverage.some(x=>x.empty || !x.ready);
    const incompleteMonths=coverage.filter(x=>x.empty || !x.ready).map(x=>x.month);
    const unassignedTotal=categoryMonths.reduce((sum,m)=>sum+(m.unassigned || 0),0);
    const unassignedRowCount=categoryMonths.reduce((sum,m)=>sum+(m.unassignedCount || 0),0);
    const unassignedMonths=categoryMonths.filter(m=>m.unassignedCount>0 || m.unassigned>0)
      .map(m=>({month:m.month,amount:m.unassigned,count:m.unassignedCount || 0}));
    const fixedCandidateTotal=categoryMonths.reduce((sum,m)=>sum+(m.fixedCandidates || 0),0);
    const names=[...new Set(categoryMonths.flatMap(x=>Object.keys(x.categories)))].sort((a,b)=>a.localeCompare(b,'de'));
    return {months,incomplete,incompleteMonths,unassignedTotal,unassignedRowCount,unassignedMonths,fixedCandidateTotal,rows:names.map(category=>{
      const amounts=categoryMonths.map(x=>x.categories[category] || 0);
      const total=amounts.reduce((sum,amount)=>sum+amount,0);
      const minimum=amounts.length ? Math.min(...amounts) : 0;
      const maximum=amounts.length ? Math.max(...amounts) : 0;
      const sorted=[...amounts].sort((a,b)=>a-b);
      const middle=Math.floor(sorted.length/2);
      const median=sorted.length ? (sorted.length%2 ? sorted[middle] :
        Math.round((sorted[middle-1]+sorted[middle])/2)) : 0;
      return {category,amounts,total,minimum,maximum,range:maximum-minimum,median,
        average:categoryMonths.length ? Math.round(total/categoryMonths.length) : 0};
    })};
  }
  // Prüft die vollständige Aufteilung ohne Transfer- oder Sperrposten.
  function reconcileExpenseMonths(monthly,categoryMonths) {
    return monthly.map(month=>{
      const detail=categoryMonths.find(x=>x.month===month.month);
      if (!detail) return {month:month.month,matched:false,difference:month.expenses};
      const variable=Object.values(detail.categories).reduce((sum,amount)=>sum+amount,0);
      const allocated=variable+detail.unassigned+detail.fixedCandidates;
      return {month:month.month,variable,unassigned:detail.unassigned,
        fixedCandidates:detail.fixedCandidates,expenses:month.expenses,
        difference:month.expenses-allocated,matched:month.expenses===allocated};
    });
  }
  function consecutiveMonths(months) {
    const sorted = [...months].sort();
    for (let i=1;i<sorted.length;i++) {
      const [year,month]=sorted[i-1].split('-').map(Number);
      const next=String(year+(month===12?1:0))+'-'+String(month===12?1:month+1).padStart(2,'0');
      if (sorted[i]!==next) return false;
    }
    return true;
  }
  // Buchungstage dürfen sich nur bei plausibler Wochenendverschiebung
  // gegenüber demselben nominellen Kalendertag unterscheiden.
  // Feiertage werden bewusst NICHT geraten.
  function matchesMonthlyBookingDays(dates) {
    const days = dates.map(date=>Number(date.slice(8)));
    if (Math.max(...days)-Math.min(...days)<=1) return true;
    for (let nominal=1;nominal<=31;nominal++) {
      if (dates.every(date=>{
        const [year,month,day]=date.split('-').map(Number);
        const last=new Date(Date.UTC(year,month,0)).getUTCDate();
        if (nominal>last) return false;
        const weekday=new Date(Date.UTC(year,month-1,nominal)).getUTCDay();
        const shifted=weekday===6 ? nominal+2 : weekday===0 ? nominal+1 : nominal;
        return day===nominal || (weekday===6 || weekday===0) &&
          day===shifted && shifted<=last;
      })) return true;
    }
    return false;
  }
  // Häufige variable Einkaufsstellen sind selbst bei drei gleichen Beträgen
  // keine belastbaren Fixkosten-Kandidaten.
  function isLikelyVariableMerchant(label) {
    const name=normalize(label);
    return ['spar','interspar','billa','hofer','lidl','aldi','rewe','supermarkt',
      'dm drogerie','bipa','tankstelle','shell','omv','fressnapf','zooplus']
      .some(word=>new RegExp('(^|[^\\p{L}])'+word+'(?=$|[^\\p{L}])','u').test(name));
  }
  // Nur Hinweise auf mögliche monatliche Fixkosten, niemals automatische Anlage.
  // Mindestens drei unterschiedliche Monate, gleicher Betrag und ähnlicher Buchungstag.
  function detectRecurringExpenses(table, data, config) {
    const review = reviewRows(table, data, config);
    const groups = new Map();
    for (const item of review.items) {
      if (item.type !== 'expense' || !['Neu','Planvorschlag'].includes(item.status) ||
          !item.date || !item.label || !item.amount) continue;
      const key = JSON.stringify([String(config.accountId), normalize(item.label), item.amount]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    const suggestions = [];
    for (const items of groups.values()) {
      const months = new Map();
      for (const item of items) {
        const month = item.date.slice(0, 7);
        if (!months.has(month)) months.set(month, []);
        months.get(month).push(item);
      }
      if (isLikelyVariableMerchant(items[0].label) || months.size !== 3 || !consecutiveMonths([...months.keys()]) || [...months.values()].some(rows => rows.length !== 1)) continue;
      const dates = [...months.values()].map(rows => rows[0].date).sort();
      if (!matchesMonthlyBookingDays(dates)) continue;
      const first = items[0];
      suggestions.push({label:first.label, amount:first.amount, accountId:String(config.accountId),
        months:dates.map(date => date.slice(0, 7)), dates, frequency:'monthly',
        confidence:'Hinweis', status:'Prüfen', createPerformed:false});
    }
    return suggestions.sort((a,b) => a.label.localeCompare(b.label, 'de-AT'));
  }
  // Schwächere Muster nur als Prüfhinweis: zwei oder drei Monate, auch bei
  // schwankendem Betrag. Keine automatische Fixkostenzuordnung.
  function detectIrregularRecurringExpenses(table, data, config) {
    const review = reviewRows(table, data, config);
    const confirmed = new Set(detectRecurringExpenses(table,data,config).map(x=>normalize(x.label)));
    const groups = new Map();
    for (const item of review.items) {
      if (item.type !== 'expense' || !['Neu','Planvorschlag'].includes(item.status)) continue;
      const key = normalize(item.label);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(item);
    }
    const suggestions = [];
    for (const [key,items] of groups) {
      if (confirmed.has(key) || isLikelyVariableMerchant(items[0].label)) continue;
      const byMonth = new Map();
      for (const item of items) {
        const month = item.date.slice(0,7);
        if (!byMonth.has(month)) byMonth.set(month,[]);
        byMonth.get(month).push(item);
      }
      if (byMonth.size < 2 || !consecutiveMonths([...byMonth.keys()]) || [...byMonth.values()].some(rows=>rows.length!==1)) continue;
      const ordered = [...byMonth.values()].map(rows=>rows[0]).sort((a,b)=>a.date.localeCompare(b.date));
      if (!matchesMonthlyBookingDays(ordered.map(x=>x.date))) continue;
      const amounts = ordered.map(x=>x.amount);
      const sameAmount = amounts.every(x=>x===amounts[0]);
      suggestions.push({label:ordered[0].label,months:ordered.map(x=>x.date.slice(0,7)),
        dates:ordered.map(x=>x.date),amounts,reason:byMonth.size===2?'Nur in zwei Monaten erkannt':
          sameAmount?'Nicht als eindeutiges Dreimonatsmuster bestätigt':'Beträge unterscheiden sich',
        status:'Manuell prüfen',createPerformed:false});
    }
    return suggestions.sort((a,b)=>a.label.localeCompare(b.label,'de-AT'));
  }
  // Deterministischer, schreibgeschützter Importplan. Nur eindeutig neue Umsätze
  // sind Kandidaten; kein Persistieren, keine Saldenänderung, keine Freigabe.
  function buildImportPlan(table, data, config) {
    const review = reviewRows(table, data, config);
    const accountId = String(config.accountId);
    const candidates = [];
    const blocked = [];
    for (const item of review.items) {
      if (item.status !== 'Neu') {
        blocked.push({number: item.number, status: item.status, reason: item.reason});
        continue;
      }
      // Fingerprint dient der Vorprüfung, NICHT als Bank-Transaktions-ID:
      // Zwei echte gleichartige Umsätze können identische Felder haben.
      const fingerprint = JSON.stringify([accountId, item.date, item.type, item.amount, normalize(item.label)]);
      candidates.push({number: item.number, accountId, date: item.date,
        label: item.label, type: item.type, amount: item.amount, fingerprint});
    }
    return {candidates, blocked, total: review.items.length, counts: review.counts,
      writable: false, warning: 'Nur Vorschlag. Keine eindeutige Bank-Transaktions-ID und kein sicherer Schreibimport.'};
  }
  // Künftiges Importjournal: rein lesender Abgleich gegen bekannte Schlüssel.
  // Journal wird hier weder erstellt noch gespeichert. Ein Treffer blockiert
  // den Kandidaten; ein fehlender Treffer beweist keine Eindeutigkeit.
  function reviewAgainstJournal(plan, journal) {
    if (!plan || !Array.isArray(plan.candidates) || !Array.isArray(plan.blocked) ||
        plan.writable !== false) throw Error('Ungültiger schreibgeschützter Importplan');
    validateJournal(journal);
    const known = new Set();
    for (const record of journal) {
      if (!record || typeof record.fingerprint !== 'string' ||
          record.fingerprint.length > 1024 || !record.fingerprint.length) {
        throw Error('Ungültiger Journaleintrag');
      }
      known.add(record.fingerprint);
    }
    const candidates = [];
    const blocked = plan.blocked.map(x => ({...x}));
    // Auch doppelte Kandidatenschlüssel in einem fremden Plan nicht freigeben.
    const candidateCounts = new Map();
    for (const item of plan.candidates) {
      if (!item || typeof item.fingerprint !== 'string' || !item.fingerprint.length ||
          item.fingerprint.length > 1024) throw Error('Ungültiger Importkandidat');
      candidateCounts.set(item.fingerprint, (candidateCounts.get(item.fingerprint) || 0) + 1);
    }
    for (const item of plan.candidates) {
      if (candidateCounts.get(item.fingerprint) > 1) {
        blocked.push({number:item.number, status:'Duplikatverdacht',
          reason:'Mehrfach gleicher Schlüssel im Importplan; manuell prüfen'});
      } else if (known.has(item.fingerprint)) {
        blocked.push({number:item.number, status:'Bereits im Journal',
          reason:'Gleicher Vergleichsschlüssel in früherer Prüfung; manuell prüfen'});
      } else {
        candidates.push({...item});
      }
    }
    return {candidates, blocked, total:plan.total, writable:false,
      warning:'Journalabgleich ist nur ein Warnsignal, keine Buchungsfreigabe.'};
  }
  // Striktes, portables Prüfprotokoll: nur technische Metadaten,
  // niemals rohe CSV-Inhalte oder personenbezogene Verwendungszwecke.
  function buildAuditSummary(table, data, config) {
    const plan = buildImportPlan(table, data, config);
    const allowed = ['Neu', 'Duplikatverdacht', 'Transferverdacht',
      'Planvorschlag', 'Unklar', 'Außerhalb Zeitraum', 'Vor Startsaldo'];
    const counts = {};
    for (const status of allowed) counts[status] = plan.counts[status] || 0;
    return {
      schema: 'haushaltsapp.csv-audit.v1',
      mode: config.mode,
      period: monthRange(config.month),
      openingDate: config.openingDate || null,
      rows: plan.total,
      candidateCount: plan.candidates.length,
      blockedCount: plan.blocked.length,
      counts,
      writePerformed: false,
      importAuthorized: false
    };
  }
  // Nur strukturelle Validierung; keine Rohumsätze und kein Journal persistieren.
  function validateJournal(journal) {
    if (!Array.isArray(journal) || journal.length > 10000) throw Error('Ungültiges Importjournal');
    const seen = new Set();
    for (const record of journal) {
      if (!record || typeof record.fingerprint !== 'string' ||
          !record.fingerprint.length || record.fingerprint.length > 1024) {
        throw Error('Ungültiger Journaleintrag');
      }
      if (seen.has(record.fingerprint)) throw Error('Doppelter Journaleintrag');
      seen.add(record.fingerprint);
    }
    return true;
  }
  function previewJournalRestore(json, plan) {
    if (typeof json !== 'string' || json.length > 1024 * 1024) throw Error('Journaldatei zu groß oder ungültig');
    let parsed;
    try { parsed = JSON.parse(json); } catch { throw Error('Journal ist kein gültiges JSON'); }
    if (!parsed || parsed.schema !== 'haushaltsapp.csv-journal.v1' ||
        !Array.isArray(parsed.records) || Object.keys(parsed).some(k => !['schema','records'].includes(k))) {
      throw Error('Unbekanntes Journalformat');
    }
    validateJournal(parsed.records);
    const review = reviewAgainstJournal(plan, parsed.records);
    return {schema:parsed.schema, journalEntries:parsed.records.length,
      candidateCount:review.candidates.length, blockedCount:review.blocked.length,
      writePerformed:false, restorePerformed:false};
  }
  function canExportAudit(table, data, config) {
    try {
      if (!table || !data || !config) return false;
      buildAuditSummary(table, data, config);
      return true;
    } catch {
      return false;
    }
  }
  function exportAuditJson(table, data, config) {
    // Reproduzierbare lokale Zusammenfassung ohne Rohumsätze, IDs oder Beträge.
    return JSON.stringify(buildAuditSummary(table, data, config), null, 2) + '\n';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function selector(key, title) {
    const opts = '<option value="-1">Spalte auswählen</option>' +
      state.table.headers.map((h, i) => '<option value="' + i + '"' + (state.mapping[key] === i ? ' selected' : '') + '>' + esc(h || 'Ohne Überschrift') + ' (Spalte ' + (i + 1) + ')</option>').join('');
    return '<label>' + title + '<select data-csv-map="' + key + '">' + opts + '</select></label>';
  }
  function renderCard() {
    let html = '<section id="csv-preview-root" class="card"><h3>CSV-Kontoauszug lokal prüfen</h3>' +
      '<p class="muted">Nur Vorschau mit erfundenen Testdaten. Keine Bankverbindung, keine Überweisung, kein Upload und keine automatische Buchung. Ein Kontoauszug wird nur nach ausdrücklicher Bestätigung lokal unter Belege gespeichert. Keine echten Bankdaten verwenden. Maximal 1 MB / 3000 Zeilen.</p>' +
      '<label>CSV-Datei auswählen<input id="csv-preview-file" type="file" accept=".csv,text/csv,text/plain"></label>' +
      '<label>Trennzeichen<select id="csv-preview-delimiter">' +
      [[';', 'Semikolon (;)'], [',', 'Komma (,)'], ['\t', 'Tabulator']].map(p => '<option value="' + esc(p[0]) + '"' + (state.delimiter === p[0] ? ' selected' : '') + '>' + p[1] + '</option>').join('') +
      '</select></label>' +
      '<label>Zeichenkodierung<select id="csv-preview-encoding">' +
      [['utf-8','UTF-8'],['windows-1252','Windows-1252 (ältere Bank-CSV)'],['iso-8859-1','ISO-8859-1']].map(p => '<option value="' + p[0] + '"' + (state.encoding === p[0] ? ' selected' : '') + '>' + p[1] + '</option>').join('') +
      '</select></label>' +
      '<label>Endmonat des Dreimonatszeitraums<input id="csv-preview-month" type="month" value="' + esc(state.month) + '"></label>' +
      '<label>Startsaldo-Stichtag (optional; Tag des bereits enthaltenen Kontostands)<input id="csv-preview-opening-date" type="date" value="' + esc(state.openingDate) + '"></label>';
    if (state.table) {
      html += '<div class="card"><p class="muted">Datei erfolgreich als CSV gelesen. Optional kannst du dieses Testdokument auf diesem Gerät unter Belege ablegen. Keine automatische Buchung oder Übernahme in die Finanzzahlen.</p><button type="button" class="btn secondary small" id="csv-preview-save-statement" '+(!state.selectedFile?'disabled':'')+'>In Belege speichern</button></div>';
      html += '<label>Importjournal als JSON prüfen (nur Simulation, maximal 1 MB)<input id="csv-preview-journal-file" type="file" accept=".json,application/json"></label>';
      if (state.journalResult) {
        const j = state.journalResult;
        html += '<p class="muted" role="status">Journalprüfung: ' + esc(j.journalEntries) +
          ' bekannte Schlüssel · ' + esc(j.candidateCount) + ' mögliche Kandidaten · ' +
          esc(j.blockedCount) + ' gesperrt. Keine Wiederherstellung, keine Buchung.</p>';
      }
      let auditReady = false;
      html += '<p class="muted">' + state.table.rows.length + ' CSV-Zeilen eingelesen (nur im Arbeitsspeicher). Spalten bitte ausdrücklich zuordnen.</p>' +
        '<label>Haushaltskonto<select id="csv-preview-account"><option value="">Konto wählen</option>' +
        (state.data.accounts || []).map(a => '<option value="' + esc(a.id) + '"' + (String(state.accountId) === String(a.id) ? ' selected' : '') + '>' + esc(a.name) + ' (' + esc(a.owner || 'Gemeinsam') + ')</option>').join('') +
        '</select></label>' +
        '<label>Betragsformat<select id="csv-preview-mode"><option value="amount"' + (state.mode === 'amount' ? ' selected' : '') + '>Eine Betragsspalte (+ Einnahme / − Ausgabe)</option><option value="split"' + (state.mode === 'split' ? ' selected' : '') + '>Getrennte Soll-/Haben-Spalten</option></select></label>' +
        selector('date', 'Buchungsdatum') + selector('label', 'Verwendungszweck / Beschreibung') +
        (state.mode === 'amount' ? selector('amount', 'Betrag (+/−)') : selector('debit', 'Soll (Ausgaben)') + selector('credit', 'Haben (Einnahmen)'));
      try {
        const result = reviewRows(state.table, state.data, state);
        const plan = buildImportPlan(state.table, state.data, state);
        const audit = buildAuditSummary(state.table, state.data, state);
        auditReady = true;
        const recurring = detectRecurringExpenses(state.table, state.data, state);
        const monthly = summarizeMonths(state.table, state.data, state);
        html += '<h4>Monatsauswertung · getrennte Bankmonate</h4><p class="muted">Vorläufige Ist-Werte aus eindeutig lesbaren CSV-Zeilen. Mögliche interne Umbuchungen werden separat ausgewiesen und nicht als Haushalts-Einnahmen oder -Ausgaben gezählt. Duplikate und unklare Zeilen sind ausgeschlossen. Keine Buchungen.</p>' +
          monthly.map(m => '<div class="transaction-line"><div><strong>' + esc(m.month) + '</strong><div class="muted">Einnahmen ' +
            (m.income/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'}) + ' · Ausgaben ' +
            (m.expenses/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'}) +
            ' · Umbuchungen offen: +' + (m.transferIncome/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'}) +
            ' / −' + (m.transferExpenses/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'}) +
            ' (' + m.transferCount + ') · ' + m.reviewed + ' berücksichtigt / ' + m.excluded + ' ausgeschlossen</div></div><strong>' +
            (m.balance/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'}) + '</strong></div>').join('');

        const unallocated=assessUnallocatedCsvRows(result);
        html += '<h4>CSV-Zeilen mit besonderem Prüfstatus</h4><p class="muted">Zeilen ohne gültiges Datum lassen sich keinem Bankmonat sicher zuordnen. Unklare Zeilen mit gültigem Datum sind dagegen im jeweiligen Monat als offene Prüfposten berücksichtigt.</p>' +
          '<p role="status">Unklare Zeilen: '+unallocated.unclarified+
          ' (ohne gültiges Datum: '+unallocated.undated+', mit Datum: '+unallocated.datedUnclear+')'+
          ' · Außerhalb des Dreimonatsfensters: '+unallocated.outside+
          ' · Vor oder am Startsaldo-Stichtag: '+unallocated.beforeOpening+'</p>' +
          (unallocated.reasonCounts.length ? '<p class="muted">Gründe unklarer Zeilen: '+
            unallocated.reasonCounts.map(item=>esc(item.reason)+' ('+item.count+')').join(' · ')+'</p>' : '');
        const coverage=assessMonthlyCoverage(monthly);
        html += '<h4>Datenqualität · je Bankmonat</h4>' +
          '<p class="muted">Auch bei rechnerisch stimmigen Summen können CSV-Zeilen fehlen, außerhalb des Zeitraums liegen oder ungeklärt sein. Ein leerer Monat bedeutet nicht automatisch null Ausgaben.</p>' +
          coverage.map(m=>'<div class="transaction-line"><span>'+esc(m.month)+
            '</span><strong>'+esc(m.status)+(m.unresolved?' ('+m.unresolved+' Prüfposten: '+m.duplicateCount+' Duplikatverdacht, '+
              m.unclearCount+' unklar, '+m.transferCount+' Umbuchungsverdacht'+
              (m.unresolved-m.duplicateCount-m.unclearCount-m.transferCount?
                ', '+(m.unresolved-m.duplicateCount-m.unclearCount-m.transferCount)+' sonstige': '')+')':'')+
            '</strong></div>').join('');
        const categoryMonths = summarizeExpenseCategories(state.table, state.data, state, state.categoryOverrides);
        html += '<h4>Variable Ausgaben · Kategorienvorschläge</h4><p class="muted">Nur vorsichtige Händler-Hinweise, keine automatische Zuordnung. Fixkosten-Kandidaten, Transferverdacht und unklare Ausgaben bleiben separat; die Summen sind vorläufig.</p>' +
          categoryMonths.map(m => '<div class="card"><h4>'+esc(m.month)+'</h4>'+
            Object.entries(m.categories).map(([category,amount])=>'<div class="transaction-line"><span>'+esc(category)+' (Vorschlag)</span><strong>'+(amount/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+'</strong></div>').join('')+
            [['Nicht zugeordnet',m.unassigned],['Mögliche Fixkosten',m.fixedCandidates],['Mögliche Umbuchungen',m.transferSuspects],['Ausgeschlossene Ausgaben',m.excluded]].map(([label,amount])=>'<div class="transaction-line"><span>'+esc(label)+'</span><strong>'+(amount/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+'</strong></div>').join('')+'</div>').join('');
        const trends=summarizeCategoryTrends(categoryMonths,coverage);
        if (unallocated.undated) trends.incomplete=true;
        html += '<h4>Kategorienvergleich · drei Bankmonate</h4>' +
          '<p class="muted">Monatswerte, rechnerischer Durchschnitt (Ø), Median (mittlerer Monatswert) und Spannweite (niedrigster bis höchster Monatswert) aus vorläufig zugeordneten variablen Ausgaben. Keine Prognose oder automatische Budgetübernahme.'+
          (trends.incomplete?' Achtung: Durchschnitt nicht als verlässlichen Budgetwert verwenden.'+
            (trends.incompleteMonths.length?' Leere oder ungeklärte Bankmonate: '+trends.incompleteMonths.map(esc).join(', ')+'.':'')+
            (unallocated.undated?' Zusätzlich '+unallocated.undated+' unklare CSV-Zeile(n) ohne gültiges Datum, die nicht sicher einem Monat zugeordnet werden können.':'')
            :' Auch ohne offene Prüfposten ist die Vollständigkeit der Bankdatei nicht garantiert.')+
          (trends.unassignedTotal?' Nicht zugeordnet: '+(trends.unassignedTotal/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+
            (trends.unassignedRowCount?' aus '+trends.unassignedRowCount+' CSV-Zeile(n)':'')+
            ' ('+trends.unassignedMonths.map(m=>esc(m.month)+': '+(m.amount/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+
              (m.count?' / '+m.count+' Zeile(n)':'')).join(' · ')+
            ') – Kategorien-Durchschnitte decken nicht alle variablen Ausgaben ab.':'')+
          (trends.fixedCandidateTotal?' Mögliche Fixkosten separat: '+(trends.fixedCandidateTotal/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+'.':'')+'</p>' +
          trends.rows.map(row=>'<div class="transaction-line"><div><strong>'+esc(row.category)+'</strong><div class="muted">'+
            row.amounts.map((amount,index)=>esc(trends.months[index])+': '+(amount/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})).join(' · ')+
            '</div><div class="muted">Spannweite: '+(row.minimum/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+
            ' bis '+(row.maximum/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+
            '</div></div><strong>Ø '+(row.average/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+
            ' · Median '+(row.median/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+'</strong></div>').join('');
        const reconciliation = reconcileExpenseMonths(monthly,categoryMonths);
        html += '<h4>Abgleich · Haushaltsausgaben je Monat</h4>' +
          '<p class="muted">Kategorieausgaben + nicht zugeordnet + mögliche Fixkosten müssen exakt den vorläufigen Haushaltsausgaben entsprechen. Mögliche Umbuchungen und ausgeschlossene Zeilen zählen nicht mit.</p>' +
          reconciliation.map(m=>'<div class="transaction-line"><span>'+esc(m.month)+' · '+
            (m.matched?'Aufteilung vollständig':'Abweichung prüfen')+'</span><strong>'+
            (m.difference/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+
            ' Differenz</strong></div>').join('');
        const assignableRows = result.items.filter(item => item.type === 'expense' && ['Neu','Planvorschlag'].includes(item.status) &&
          !recurring.some(candidate => candidate.dates.includes(item.date) && candidate.amount === item.amount &&
            normalize(candidate.label) === normalize(item.label)));
        const manualCategoryCount=assignableRows.filter(item=>
          Object.hasOwn(state.categoryOverrides,item.number) && !!state.categoryOverrides[item.number]).length;
        const suggestedCategoryCount=assignableRows.filter(item=>
          !Object.hasOwn(state.categoryOverrides,item.number) &&
          !!suggestExpenseCategory(item.label,state.data.categories || [])).length;
        const visibleCategoryRows=state.categoryUnassignedOnly ? assignableRows.filter(item=>{
          const chosen=Object.hasOwn(state.categoryOverrides,item.number) ? state.categoryOverrides[item.number] :
            suggestExpenseCategory(item.label,state.data.categories || []);
          return !chosen;
        }) : assignableRows;
        const visibleUnassignedAmount=visibleCategoryRows.reduce((sum,item)=>sum+item.amount,0);
        const categoryPageCount = Math.max(1,Math.ceil(visibleCategoryRows.length/100));
        state.categoryPage = Math.min(state.categoryPage,categoryPageCount-1);
        html += '<h4>Einzelne Ausgaben zuordnen · nur diese Vorschau</h4><p class="muted">Zuordnungen werden nicht gespeichert und beim Wechsel der CSV-Datei oder CSV-Einstellungen verworfen. Fixkosten-Kandidaten, Umbuchungen und gesperrte Zeilen sind hier nicht zuordenbar.</p>' +
          '<button type="button" class="btn secondary small" data-csv-category-filter="toggle" aria-pressed="'+
            (state.categoryUnassignedOnly?'true':'false')+'">'+
            (state.categoryUnassignedOnly?'Alle Ausgaben zeigen':'Nur nicht zugeordnete zeigen')+'</button>'+
          '<p role="status">'+visibleCategoryRows.length+' von '+assignableRows.length+' zuordenbaren Ausgaben angezeigt. '+
            manualCategoryCount+' manuell zugeordnet, '+suggestedCategoryCount+' mit ungeprüftem Vorschlag.'+
            (state.categoryUnassignedOnly?' Offener Betrag: '+(visibleUnassignedAmount/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+'.':'')+
            (visibleCategoryRows.length>100?' Seite '+(state.categoryPage+1)+' von '+categoryPageCount+'.':'')+
            ' Alle Ausgaben bleiben in der Monatsauswertung enthalten.</p>'+
          (state.categoryUnassignedOnly && !visibleCategoryRows.length ?
            '<p role="status">Alle zuordenbaren Ausgaben haben eine Kategorie. '+
              (suggestedCategoryCount ? suggestedCategoryCount+' Händler-Vorschlag/Vorschläge sind noch ungeprüft.' :
                'Es gibt keine offenen Händler-Vorschläge.')+
              ' Die Vollständigkeit der Bankdatei ist damit nicht bestätigt.</p>' : '')+
          visibleCategoryRows.slice(state.categoryPage*100,(state.categoryPage+1)*100).map(item => {
            const suggestion = suggestExpenseCategory(item.label,state.data.categories || []);
            const chosen = Object.hasOwn(state.categoryOverrides,item.number) ? state.categoryOverrides[item.number] : suggestion || '';
            return '<label>' + esc(item.date) + ' · ' + esc(item.label) + ' · ' +
              (item.amount/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'}) +
              '<select data-csv-category-row="' + item.number + '"><option value="">Nicht zugeordnet</option>' +
              (state.data.categories || []).map(category => '<option value="' + esc(category) + '"' +
                (chosen === category ? ' selected' : '') + '>' + esc(category) + '</option>').join('') +
              '</select></label>';
          }).join('');
        if (categoryPageCount > 1) html += '<div><button type="button" class="btn secondary small" data-csv-category-page="previous"'+(state.categoryPage===0?' disabled':'')+'>Vorherige 100</button> ' +
          '<button type="button" class="btn secondary small" data-csv-category-page="next"'+(state.categoryPage===categoryPageCount-1?' disabled':'')+'>Nächste 100</button></div>';
        html += '<h4>Wiederkehrende Ausgaben · mögliche Fixkosten</h4>' +
          '<p class="muted">Hinweise aus drei aufeinanderfolgenden Monaten mit gleichem Betrag und plausiblen Buchungstagen (Wochenenden berücksichtigt). Typische variable Einkaufsstellen werden ausgeschlossen. Nur Vorschläge, keine automatische Fixkostenanlage.</p>' +
          (recurring.length ? recurring.map(x => '<div class="transaction-line"><div><strong>' + esc(x.label) +
            '</strong><div class="muted">Monatlich · ' + esc(x.dates.join(' · ')) +
            ' · Bitte selbst prüfen</div></div><strong>' + (x.amount / 100).toLocaleString('de-AT', {style:'currency',currency:'EUR'}) +
            '</strong><button type="button" class="btn secondary small" data-csv-confirm-fixed="'+recurring.indexOf(x)+'">Als Fixkosten vorschlagen</button></div>').join('') : '<p class="muted">Noch kein ausreichend eindeutiges monatliches Muster erkannt.</p>');
        const irregular = detectIrregularRecurringExpenses(state.table,state.data,state);
        html += '<h4>Unregelmäßige Wiederholungen · nur Prüfhinweise</h4>' +
          '<p class="muted">Gleiche Beschreibung in mindestens zwei Monaten, höchstens einmal je Monat und ungefähr am gleichen Kalendertag. Schwankende Beträge oder nur zwei Treffer sind kein Nachweis für Fixkosten.</p>' +
          (irregular.length ? irregular.map(x=>'<div class="transaction-line"><div><strong>'+esc(x.label)+
            '</strong><div class="muted">'+esc(x.reason)+' · '+esc(x.dates.join(' · '))+
            ' · Beträge: '+x.amounts.map(a=>(a/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})).join(' / ')+
            '</div></div><strong>Prüfen</strong></div>').join('') :
            '<p class="muted">Keine zusätzlichen unregelmäßigen Muster erkannt.</p>');
        html += '<p class="muted">Zeitraum ' + esc(result.start) + ' bis ' + esc(result.end) + ' · ' +
          Object.entries(result.counts).map(([k, v]) => esc(k) + ': ' + v).join(' · ') +
          '</p><p class="muted">Importplan (nur Vorschlag): ' + plan.candidates.length + ' mögliche neue Umsätze; ' + plan.blocked.length + ' gesperrt / manuell zu prüfen. Kein Schreibimport möglich.</p>' +
          '<p class="muted">Prüfprotokoll: ' + esc(audit.rows) + ' Zeilen · ' + esc(audit.candidateCount) + ' Kandidaten · kein Import ausgeführt. Es werden keine CSV-Zeilen gespeichert.</p>' +
          '<p class="muted">Die ersten 30 Zeilen der Vorschau, auch fehlerhafte. „Neu“ ist kein Freigabevermerk.</p>' +
          result.items.slice(0, 30).map(x => '<div class="transaction-line"><div><strong>' + esc(x.status) + '</strong> · ' +
            esc(x.date || 'Datum ungültig') + ' · ' + esc(x.label || 'Ohne Beschreibung') +
            '<div class="muted">' + esc(x.reason) + '</div></div><strong>' +
            (x.type === 'expense' ? '−' : x.type === 'income' ? '+' : '') +
            (x.amount / 100).toLocaleString('de-AT', {style:'currency', currency:'EUR'}) + '</strong></div>').join('');
      } catch (e) {
        html += '<p class="muted" role="status">' + esc(e.message) + '</p>';
      }
      html += '<button type="button" class="btn secondary small" id="csv-preview-export-audit"' + (auditReady ? '' : ' disabled title="Erst Konto und CSV-Spalten gültig zuordnen"') + '>Prüfprotokoll als JSON speichern</button> ' +
        '<button type="button" class="btn secondary small" id="csv-preview-clear">CSV-Vorschau verwerfen</button>';
    }
    if (state.error) html += '<p role="alert">' + esc(state.error) + '</p>';
    return html + '<p class="muted">Diese Funktion analysiert nur lokale CSV-Dateien. Es gibt keinen Buchungsimport; nur nach ausdrücklicher Bestätigung kann ein Fixkostenplan entstehen. Der optionale Startsaldo-Stichtag wird nur zur Prüfung verwendet und nicht gespeichert. Ungeprüfte und historische Umsätze verändern keine Kontostände.</p></section>';
  }
  function refresh() {
    const slot = root && root.document.getElementById('csv-preview-root');
    if (slot) slot.outerHTML = renderCard();
  }
  const api = {parseCsv, decodeCsv, parseAmount, parseDate, monthRange, reviewRows, summarizeMonths, assessMonthlyCoverage, assessUnallocatedCsvRows, suggestExpenseCategory, summarizeExpenseCategories, summarizeCategoryTrends, reconcileExpenseMonths, isLikelyVariableMerchant, detectRecurringExpenses, detectIrregularRecurringExpenses, buildImportPlan, reviewAgainstJournal, buildAuditSummary, validateJournal, previewJournalRestore, canExportAudit, exportAuditJson,
    view(data, onConfirmFixed) { state.data = data; state.onConfirmFixed = typeof onConfirmFixed === 'function' ? onConfirmFixed : null; return renderCard(); }};
  if (root && root.document) {
    root.document.addEventListener('change', async e => {
      const el = e.target;
      if (el.dataset.csvCategoryRow !== undefined) {
        if (!state.table || !state.data) return;
        const number = Number(el.dataset.csvCategoryRow);
        try {
          const review = reviewRows(state.table,state.data,state);
          const recurring = detectRecurringExpenses(state.table,state.data,state);
          const item = review.items.find(x => x.number === number);
          if (!Number.isSafeInteger(number) || !item || item.type !== 'expense' ||
              !['Neu','Planvorschlag'].includes(item.status) ||
              recurring.some(candidate => candidate.dates.includes(item.date) && candidate.amount === item.amount && normalize(candidate.label) === normalize(item.label)) ||
              (el.value !== '' && !(state.data.categories || []).includes(el.value))) return;
          state.categoryOverrides[number] = el.value;
          refresh();
        } catch (err) { state.error = err.message; refresh(); }
        return;
      }
      if (el.id === 'csv-preview-journal-file') {
        const requestEpoch = ++selectionEpoch;
        const file = el.files && el.files[0]; el.value = '';
        state.error = ''; state.journalResult = null; state.journalText = '';
        if (!file) return;
        if (!state.table || !state.data || file.size <= 0 || file.size > MAX_BYTES ||
            !/\.json$/i.test(file.name)) {
          state.error = 'Erst CSV zuordnen und eine Journal-JSON-Datei bis 1 MB wählen.';
          refresh(); return;
        }
        try {
          const text = await file.text();
          if (requestEpoch !== selectionEpoch) return;
          const plan = buildImportPlan(state.table, state.data, state);
          const result = previewJournalRestore(text, plan);
          state.journalText = text; state.journalResult = result;
        } catch (err) {
          if (requestEpoch !== selectionEpoch) return;
          state.error = err.message;
        }
        refresh(); return;
      }
      if (el.id === 'csv-preview-file') {
        const requestEpoch = ++selectionEpoch;
        const file = el.files && el.files[0]; el.value = '';
        if (!file) return;
        state.error = ''; state.table = null; state.raw = ''; state.bytes = null; state.categoryOverrides = {}; state.categoryPage = 0; state.categoryUnassignedOnly = false;
        state.journalText = ''; state.journalResult = null; state.selectedFile = null;
        if (file.size <= 0 || file.size > MAX_BYTES || !/\.(csv|txt)$/i.test(file.name)) {
          state.error = 'Nur CSV-/Textdateien bis 1 MB wählen.'; refresh(); return;
        }
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (requestEpoch !== selectionEpoch) return;
          const contents = decodeCsv(bytes, state.encoding);
          state.bytes = bytes; state.raw = contents;
          state.table = parseCsv(contents, state.delimiter);
          state.selectedFile = file;
          state.mapping = {date:-1,label:-1,amount:-1,debit:-1,credit:-1};
        } catch (err) {
          if (requestEpoch !== selectionEpoch) return;
          state.error = err.message; state.table = null; state.raw = ''; state.bytes = null; state.selectedFile = null;
        }
        refresh();
        return;
      }
      if (el.id === 'csv-preview-encoding') {
        state.encoding = el.value; state.error = '';
        if (state.bytes) {
          try {
            state.raw = decodeCsv(state.bytes, state.encoding);
            state.table = parseCsv(state.raw, state.delimiter);
          } catch (err) { state.table = null; state.raw = ''; state.error = err.message; }
          state.mapping = {date:-1,label:-1,amount:-1,debit:-1,credit:-1};
        }
      } else if (el.id === 'csv-preview-delimiter') {
        state.delimiter = el.value; state.error = '';
        if (state.raw) {
          try { state.table = parseCsv(state.raw, state.delimiter); }
          catch (err) { state.table = null; state.error = err.message; }
          state.mapping = {date:-1,label:-1,amount:-1,debit:-1,credit:-1};
        }
      } else if (el.id === 'csv-preview-month') state.month = el.value;
      else if (el.id === 'csv-preview-opening-date') state.openingDate = el.value;
      else if (el.id === 'csv-preview-account') state.accountId = el.value;
      else if (el.id === 'csv-preview-mode') state.mode = el.value;
      else if (el.dataset.csvMap) state.mapping[el.dataset.csvMap] = Number(el.value);
      else return;
      ++selectionEpoch;
      state.categoryOverrides = {}; state.categoryPage = 0; state.categoryUnassignedOnly = false;
      state.journalResult = null;
      if (state.journalText && state.table) {
        try { state.journalResult = previewJournalRestore(state.journalText, buildImportPlan(state.table, state.data, state)); }
        catch (err) { state.error = err.message; }
      }
      refresh();
    });
    root.document.addEventListener('click', async e => {
      if(e.target.id==='csv-preview-save-statement'){
        if(!state.table||!state.selectedFile||!root.StatementDocuments)return;
        try{await root.StatementDocuments.save(state.selectedFile,state.month);state.error='Test-Kontoauszug lokal unter Belege gespeichert.';if(typeof root.dispatchEvent==='function')root.dispatchEvent(new Event('statement-documents-updated'))}catch(err){state.error='Speichern fehlgeschlagen: '+err.message}refresh();return;
      }
      const filterButton=e.target.closest('[data-csv-category-filter]');
      if (filterButton) {
        state.categoryUnassignedOnly=!state.categoryUnassignedOnly;
        state.categoryPage=0;
        refresh(); return;
      }
      const pageButton=e.target.closest('[data-csv-category-page]');
      if (pageButton) {
        state.categoryPage=Math.max(0,state.categoryPage+(pageButton.dataset.csvCategoryPage==='next'?1:-1));
        refresh(); return;
      }
      const candidateButton=e.target.closest('[data-csv-confirm-fixed]');
      if(candidateButton){
        if(!state.table||!state.data||!state.onConfirmFixed)return;
        try{
          const suggestions=detectRecurringExpenses(state.table,state.data,state);
          const index=Number(candidateButton.dataset.csvConfirmFixed);
          if(!Number.isSafeInteger(index)||index<0||index>=suggestions.length)return;
          const candidate=suggestions[index];
          if((state.data.fixed||[]).some(x=>normalize(x.label)===normalize(candidate.label)&&x.amount===candidate.amount)){
            state.error='Ein gleichnamiger Fixkostenplan mit diesem Betrag existiert bereits.';refresh();return;
          }
          state.onConfirmFixed(candidate);
        }catch(err){state.error=err.message;refresh()}
        return;
      }
      if (e.target.id === 'csv-preview-export-audit') {
        if (!canExportAudit(state.table, state.data, state)) {
          state.error = 'Prüfprotokoll erst nach gültiger Konto- und Spaltenzuordnung verfügbar.';
          refresh(); return;
        }
        try {
          const json = exportAuditJson(state.table, state.data, state);
          const url = URL.createObjectURL(new Blob([json], {type:'application/json'}));
          const a = root.document.createElement('a');
          a.href = url; a.download = 'csv-pruefprotokoll.json';
          root.document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) { state.error = err.message; refresh(); }
        return;
      }
      if (e.target.id !== 'csv-preview-clear') return;
      ++selectionEpoch;
      state.raw = ''; state.bytes = null; state.table = null; state.selectedFile = null; state.error = ''; state.categoryOverrides = {}; state.categoryPage = 0; state.categoryUnassignedOnly = false;
      state.journalText = ''; state.journalResult = null;
      state.mapping = {date:-1,label:-1,amount:-1,debit:-1,credit:-1};
      refresh();
    });
  }
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HaushaltsCsvImport = api;
})(typeof window !== 'undefined' ? window : null);
