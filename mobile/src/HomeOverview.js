import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { ThemeText, useStyles } from './ThemeProvider';
import { HOME_MODULES } from './homeModuleLayout.mjs';
import { forecastLoanRepayment } from './phase4Planning.mjs';
import UiIcon from './UiIcon';

const moduleEnabled = (enabled, key) => enabled[key] ?? HOME_MODULES.find(module => module.key === key)?.defaultEnabled ?? false;
const ratio = (spent, total) => total > 0 ? Math.min(1, Math.max(0, spent / total)) : 0;
const dateAt = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return 'ohne Datum';
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('de-AT');
};

export default function HomeOverview({ order, enabled, accounts, costs, loans, savingsGoals, savingsHistory, bookingJournal, report, financeSummary, period, periods, onPeriodChange, euro, onNavigate }) {
  const styles = useStyles();
  const { width: windowWidth } = useWindowDimensions();
  const summaryMetricAmount = windowWidth <= 420
    ? { ...styles.summaryAmount, fontSize: 15, letterSpacing: -0.2 }
    : styles.summaryAmount;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [optionalOpen, setOptionalOpen] = useState(false);
  const visible = order.filter(key => moduleEnabled(enabled, key));
  const primaryVisible = visible.filter(key => ['accounts', 'fixed', 'journal'].includes(key));
  const optionalVisible = visible.filter(key => !['accounts', 'fixed', 'journal'].includes(key));
  const savingsTotal = savingsGoals.reduce((sum, goal) => sum + goal.opening_cents + goal.deposited_cents, 0);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlySavings = savingsHistory.filter(item => item.booked_on.slice(0, 7) === currentMonth).reduce((sum, item) => sum + item.amount_cents, 0);
  const summary = financeSummary || {
    currentAccountBalanceCents: accounts.reduce((sum, account) => sum + account.balance_cents, 0),
    availableAccountCents: 0,
    availableAfterReservesCents: 0,
    monthlySurplusCents: 0,
    projectedMonthlySurplusCents: 0,
    openFixedCostsCents: 0,
    plannedReserveCents: 0,
    plannedOnlyReserveCents: 0,
    reservedMoneyCents: 0,
    actualIncomeCents: 0,
    actualExpenseCents: 0,
    plannedIncomeCents: 0,
    projectedWithPlannedIncomeCents: 0,
    duePayments: [],
    missingDueDates: [],
  };
  const loanProjections = loans.slice(0, 3).map(loan => {
    if (loan.term_months == null || loan.annual_interest_percent == null) return { loan, forecast: null, error: null };
    try {
      return { loan, forecast: forecastLoanRepayment({ remainingCents: loan.remaining_cents, monthlyPaymentCents: loan.monthly_payment_cents, annualInterestPercent: loan.annual_interest_percent, termMonths: loan.term_months }), error: null };
    } catch (error) {
      return { loan, forecast: null, error: error.message };
    }
  });
  const render = key => {
    if (key === 'accounts') return <View key={key} style={styles.card}>
      <ThemeText style={styles.heading}>Deine Konten</ThemeText>
      {accounts.slice(0, 3).map(account => <View key={account.id} style={styles.line}><ThemeText style={styles.lineName}>{account.name}</ThemeText><ThemeText style={styles.strong}>{euro(account.balance_cents)}</ThemeText></View>)}
      {!accounts.length && <ThemeText style={styles.note}>Noch kein Konto erfasst.</ThemeText>}
      <ThemeText style={styles.note}>Erfasste manuelle Salden · kein Live-Bankzugriff</ThemeText>
      <Pressable accessibilityRole="button" accessibilityLabel="Konten ansehen" onPress={() => onNavigate('accounts')}><ThemeText style={styles.link}>Konten ansehen ›</ThemeText></Pressable>
    </View>;
    if (key === 'loans') return <View key={key} style={styles.card}>
      <ThemeText style={styles.heading}>Kreditentwicklung</ThemeText>
      <ThemeText style={styles.note}>Die Prognose trennt voraussichtliche Zinsen und Tilgung. Sie ist nur verfügbar, wenn Laufzeit und Zinssatz erfasst sind.</ThemeText>
      {loans.length === 0 && <ThemeText style={styles.note}>Noch kein Kredit erfasst.</ThemeText>}
      {loanProjections.map(({ loan, forecast, error }) => <View style={styles.categoryRow} key={loan.id}>
        <View style={styles.line}><ThemeText style={styles.lineName}>{loan.name}</ThemeText><ThemeText style={styles.strong}>{euro(loan.remaining_cents)}</ThemeText></View>
        {forecast && <ThemeText style={styles.note}>{forecast.fullyRepaid ? `Abbezahlt nach ${forecast.months} Monaten` : `Nach ${forecast.months} Monaten verbleiben ${euro(forecast.remainingCents)}`} · Zinskosten ca. {euro(forecast.totalInterestCents)}</ThemeText>}
        {!forecast && error && <ThemeText style={styles.warning}>Prognose nicht verfügbar: {error}</ThemeText>}
        {!forecast && !error && <ThemeText style={styles.note}>Laufzeit und Zinssatz ergänzen, um die Entwicklung zu berechnen.</ThemeText>}
      </View>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Kredite ansehen" onPress={() => onNavigate('loans')}><ThemeText style={styles.link}>Kredite ansehen ›</ThemeText></Pressable>
    </View>;
    if (key === 'fixed') return <View key={key} style={styles.card}>
      <ThemeText style={styles.heading}>Offene fällige Zahlungen</ThemeText>
      <ThemeText style={styles.tileAmount}>{euro(summary.openFixedCostsCents)}</ThemeText>
      {(summary.duePayments || []).slice(0, 3).map(item => <View key={String(item.id)} style={styles.line}><ThemeText style={styles.lineName}>{item.name} · {dateAt(item.dueOn)}</ThemeText><ThemeText style={styles.strong}>{item.paid ? 'bezahlt' : euro(item.amountCents)}</ThemeText></View>)}
      {(summary.missingDueDates || []).length > 0 && <ThemeText style={styles.warning}>Bei {summary.missingDueDates.length} Kostenplan(en) fehlt die erste Fälligkeit. Sie werden nicht automatisch eingerechnet.</ThemeText>}
      <ThemeText style={styles.note}>Bereits gebuchte Fixkosten werden nicht nochmals abgezogen.</ThemeText>
      <Pressable accessibilityRole="button" accessibilityLabel="Fixkosten ansehen" onPress={() => onNavigate('fixed')}><ThemeText style={styles.link}>Fixkosten ansehen ›</ThemeText></Pressable>
    </View>;
    if (key === 'budgets') return <View key={key} style={styles.card}>
      <ThemeText style={styles.heading}>Budgets</ThemeText>
      {report?.budgets?.length ? report.budgets.slice(0, 3).map(item => <View style={styles.categoryRow} key={item.id}><View style={styles.line}><ThemeText style={styles.lineName}>{item.category_name}</ThemeText><ThemeText style={styles.strong}>{euro(Math.max(0, item.amount_cents - item.spent_cents))} übrig</ThemeText></View><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${ratio(item.spent_cents, item.amount_cents) * 100}%` }]} /></View></View>) : <ThemeText style={styles.note}>Noch keine Budgets für diesen Zeitraum erfasst.</ThemeText>}
      <Pressable accessibilityRole="button" accessibilityLabel="Budgets verwalten" onPress={() => onNavigate('budgets')}><ThemeText style={styles.link}>Budgets verwalten ›</ThemeText></Pressable>
    </View>;
    if (key === 'goals') return <Pressable key={key} accessibilityRole="button" accessibilityLabel="Sparziele und Rücklagen" style={styles.card} onPress={() => onNavigate('savings')}>
      <ThemeText style={styles.heading}>Sparziele und Rücklagen</ThemeText>
      <View style={styles.line}><ThemeText>Erfasst</ThemeText><ThemeText style={styles.strong}>{euro(savingsTotal)}</ThemeText></View>
      <View style={styles.line}><ThemeText>Einzahlungen diesen Monat</ThemeText><ThemeText style={styles.strong}>{euro(monthlySavings)}</ThemeText></View>
      {savingsGoals.slice(0, 3).map(goal => <View style={styles.categoryRow} key={goal.id}><View style={styles.line}><ThemeText style={styles.lineName}>{goal.name}</ThemeText><ThemeText style={styles.strong}>{euro(goal.opening_cents + goal.deposited_cents)}</ThemeText></View><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${ratio(goal.opening_cents + goal.deposited_cents, goal.target_cents) * 100}%` }]} /></View></View>)}
      <ThemeText style={styles.note}>Rücklagen bleiben getrennt von Konsumausgaben und Kontostand.</ThemeText>
    </Pressable>;
    if (key === 'journal') return <View key={key} style={styles.card}>
      <ThemeText style={styles.heading}>Letzte Buchungen</ThemeText>
      {bookingJournal.length ? bookingJournal.slice(0, 5).map(item => <View style={styles.line} key={item.id}><ThemeText style={styles.lineName}>{item.description || item.category_names || (item.kind === 'income' ? 'Einnahme' : 'Ausgabe')}</ThemeText><ThemeText style={styles.strong}>{item.kind === 'income' ? '+' : '-'}{euro(item.amount_cents)}</ThemeText></View>) : <ThemeText style={styles.note}>Noch keine Buchungen erfasst.</ThemeText>}
      <Pressable accessibilityRole="button" accessibilityLabel="Buchungsjournal öffnen" onPress={() => onNavigate('journal')}><ThemeText style={styles.link}>Buchungsjournal öffnen ›</ThemeText></Pressable>
    </View>;
    if (key === 'analysis') return <View key={key} style={styles.card}>
      <ThemeText style={styles.heading}>Finanzverlauf</ThemeText>
      <View style={styles.line}><ThemeText>Gebuchte Einnahmen</ThemeText><ThemeText style={styles.strong}>{euro(summary.actualIncomeCents)}</ThemeText></View>
      <View style={styles.line}><ThemeText>Geplante Einnahmen (Forecast)</ThemeText><ThemeText style={styles.strong}>{euro(summary.plannedIncomeCents)}</ThemeText></View>
      <View style={styles.line}><ThemeText>Gebuchte Ausgaben</ThemeText><ThemeText style={styles.strong}>{euro(summary.actualExpenseCents)}</ThemeText></View>
      <View style={styles.line}><ThemeText>Monatlicher Ist-Überschuss</ThemeText><ThemeText style={styles.strong}>{euro(summary.monthlySurplusCents)}</ThemeText></View>
      <View style={styles.line}><ThemeText>Prognostizierter Überschuss</ThemeText><ThemeText style={styles.strong}>{euro(summary.projectedMonthlySurplusCents)}</ThemeText></View>
      <View style={styles.line}><ThemeText>Prognose inkl. Einnahmenplänen</ThemeText><ThemeText style={styles.strong}>{euro(summary.projectedWithPlannedIncomeCents)}</ThemeText></View>
      <ThemeText style={styles.note}>Gebuchte Werte stammen aus Buchungen. Einnahmenpläne sind nur Forecasts und erzeugen keine automatische Buchung.</ThemeText>
      {report?.categories?.slice(0, 3).map(item => <View style={styles.line} key={item.id}><ThemeText style={styles.lineName}>{item.name}</ThemeText><ThemeText style={styles.strong}>{euro(item.cents)}</ThemeText></View>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Alle Ausgaben analysieren" onPress={() => onNavigate('analysis')}><ThemeText style={styles.link}>Alle Ausgaben analysieren ›</ThemeText></Pressable>
    </View>;
    if (key === 'pets') return <View key={key} style={styles.card}><ThemeText style={styles.heading}>Haustierplanung</ThemeText><ThemeText style={styles.note}>Monatliche Rücklagen und Tierkosten werden in Planung & Rechner geführt.</ThemeText><Pressable accessibilityRole="button" accessibilityLabel="Haustierplanung öffnen" onPress={() => onNavigate('planning')}><ThemeText style={styles.link}>Haustierplanung öffnen ›</ThemeText></Pressable></View>;
    return null;
  };
  return <View style={{ gap: 13 }}>
    <View style={styles.hero}>
      <ThemeText style={styles.heroEyebrow}>Verfügbar nach Zahlungen & Rücklagen</ThemeText>
      <ThemeText style={styles.heroAmount}>{euro(summary.availableAfterReservesCents)}</ThemeText>
      <Pressable accessibilityRole="button" accessibilityLabel={detailsOpen ? 'Berechnung ausblenden' : 'Berechnung anzeigen'} accessibilityState={{ expanded: detailsOpen }} onPress={() => setDetailsOpen(value => !value)} style={styles.heroLink}><ThemeText style={styles.heroLinkText}>{detailsOpen ? 'Berechnung ausblenden' : 'Berechnung anzeigen'} ›</ThemeText></Pressable>
      {detailsOpen && <View style={styles.infoCard}><ThemeText style={styles.note}>Verfügbares Kontogeld: {euro(summary.availableAccountCents)} nach offenen Zahlungen. Davon bleiben {euro(summary.plannedOnlyReserveCents)} für noch nicht fällige Rücklagen reserviert; verfügbar nach Zahlungen und Rücklagen: {euro(summary.availableAfterReservesCents)}. Bereits bezahlte Verpflichtungen reduzieren diese Rücklagen nicht.</ThemeText></View>}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={summaryOpen ? 'Weitere Kennzahlen ausblenden' : 'Weitere Kennzahlen anzeigen'} accessibilityState={{ expanded: summaryOpen }} onPress={() => setSummaryOpen(value => !value)} style={styles.heroLink}><ThemeText style={styles.disclosureLinkText}>{summaryOpen ? 'Weniger Kennzahlen' : 'Weitere Kennzahlen'} {summaryOpen ? '⌃' : '⌄'}</ThemeText></Pressable>
    {summaryOpen && <View style={styles.summaryRow}>
      <View style={styles.summaryTile}><ThemeText style={styles.tileLabel}>Kontostand</ThemeText><ThemeText numberOfLines={1} adjustsFontSizeToFit style={summaryMetricAmount}>{euro(summary.currentAccountBalanceCents)}</ThemeText></View>
      <View style={styles.summaryTile}><ThemeText style={styles.tileLabel}>Offene Zahlungen</ThemeText><ThemeText numberOfLines={1} adjustsFontSizeToFit style={summaryMetricAmount}>{euro(summary.openFixedCostsCents)}</ThemeText></View>
      <View style={styles.summaryTile}><ThemeText style={styles.tileLabel}>Reserviert</ThemeText><ThemeText numberOfLines={1} adjustsFontSizeToFit style={summaryMetricAmount}>{euro(summary.reservedMoneyCents)}</ThemeText></View>
    </View>}
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Buchung erfassen" style={[styles.button, { flex: 1, minWidth: 150, flexDirection: 'row', gap: 8 }]} onPress={() => onNavigate('entry')}><UiIcon name="plus" size={18} color={styles.buttonText.color} /><ThemeText style={styles.buttonText}>Erfassen</ThemeText></Pressable>
    </View>
    {primaryVisible.map(render)}
    {optionalVisible.length > 0 && <>
      <Pressable accessibilityRole="button" accessibilityLabel={optionalOpen ? 'Weitere Startseitenbereiche ausblenden' : `Weitere Startseitenbereiche anzeigen, ${optionalVisible.length}`} accessibilityState={{ expanded: optionalOpen }} onPress={() => setOptionalOpen(value => !value)} style={styles.heroLink}><ThemeText style={styles.disclosureLinkText}>{optionalOpen ? 'Weitere Bereiche ausblenden' : `Weitere Bereiche (${optionalVisible.length})`} {optionalOpen ? '⌃' : '⌄'}</ThemeText></Pressable>
      {optionalOpen && optionalVisible.map(render)}
    </>}
    <View style={styles.card}><ThemeText style={styles.heading}>Zeitraum</ThemeText><View style={styles.row}>{periods.map(([id, label]) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: period === id }} onPress={() => onPeriodChange(id)} style={[styles.chip, period === id && styles.active]}><ThemeText style={[styles.chipText, period === id && styles.activeText]}>{label}</ThemeText></Pressable>)}</View></View>
  </View>;
}
