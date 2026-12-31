const LIMITS = Object.freeze({ title: 120, details: 2400, steps: 1200, expected: 800 });

function clean(value, maxLength) {
  return String(value ?? '').replace(/\r\n?/g, '\n').trim().slice(0, maxLength);
}

export function createFeedbackReport({ kind, area, title, details, steps = '', expected = '', platform, appVersion, createdAt = new Date() }) {
  const report = {
    kind: clean(kind, 40),
    area: clean(area, 80),
    title: clean(title, LIMITS.title),
    details: clean(details, LIMITS.details),
    steps: clean(steps, LIMITS.steps),
    expected: clean(expected, LIMITS.expected),
    platform: clean(platform, 24),
    appVersion: clean(appVersion, 40),
    createdAt: createdAt instanceof Date && !Number.isNaN(createdAt.valueOf()) ? createdAt.toISOString() : new Date().toISOString(),
  };
  if (!['Problem', 'Verbesserung', 'Frage'].includes(report.kind)) throw new TypeError('Bitte Problem, Verbesserung oder Frage auswählen.');
  if (!report.area || !report.title || !report.details) throw new TypeError('Bereich, Kurztitel und Beschreibung sind erforderlich.');
  return report;
}

export function formatFeedbackReport(report) {
  return [
    'Haushaltsapp – Testfeedback',
    `Art: ${report.kind}`,
    `Bereich: ${report.area}`,
    `Titel: ${report.title}`,
    `Beschreibung:\n${report.details}`,
    report.steps ? `Schritte:\n${report.steps}` : null,
    report.expected ? `Erwartet:\n${report.expected}` : null,
    `Plattform: ${report.platform || 'nicht angegeben'}`,
    `App-Version: ${report.appVersion || 'nicht angegeben'}`,
    `Erstellt: ${report.createdAt}`,
    '',
    'Manuell erstellter Testbericht. Keine Finanzdaten, Belege oder Zugangsdaten anhängen.',
  ].filter(Boolean).join('\n\n');
}
