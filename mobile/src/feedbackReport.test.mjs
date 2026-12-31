import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedbackReport, formatFeedbackReport } from './feedbackReport.mjs';

test('creates a bounded report with only supplied test observations and platform metadata', () => {
  const report = createFeedbackReport({
    kind: 'Problem', area: 'Erfassen', title: 'Knopf verdeckt', details: 'Unten abgeschnitten',
    platform: 'android', appVersion: '0.1.0', createdAt: new Date('2026-12-01T10:00:00Z'),
  });
  assert.equal(report.createdAt, '2026-12-01T10:00:00.000Z');
  assert.match(formatFeedbackReport(report), /Keine Finanzdaten, Belege oder Zugangsdaten/);
  assert.equal(Object.hasOwn(report, 'financialData'), false);
});

test('requires a valid feedback kind and the minimum report fields', () => {
  assert.throws(() => createFeedbackReport({ kind: 'Other', area: 'Start', title: 'x', details: 'y' }), /auswählen/);
  assert.throws(() => createFeedbackReport({ kind: 'Frage', area: '', title: 'x', details: 'y' }), /erforderlich/);
});

test('limits user-provided text before sharing', () => {
  const report = createFeedbackReport({ kind: 'Verbesserung', area: 'a'.repeat(100), title: 'b'.repeat(200), details: 'c'.repeat(3000) });
  assert.equal(report.area.length, 80);
  assert.equal(report.title.length, 120);
  assert.equal(report.details.length, 2400);
});
