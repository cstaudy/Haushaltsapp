import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { ThemeText, useStyles } from './ThemeProvider';

function amount(value, euro) {
  return euro(Number(value || 0));
}

function MetricRow({ label, value, styles, strong = false, testID }) {
  return <View testID={testID} style={styles.line}>
    <ThemeText style={styles.lineName}>{label}</ThemeText>
    <ThemeText numberOfLines={1} adjustsFontSizeToFit style={[styles.summaryAmount, strong && styles.strong]}>{value}</ThemeText>
  </View>;
}

export default function MonthlyFinanceSummary({
  periodLabel,
  incomeCents,
  expenseCents,
  financeSummary,
  euro,
  showAvailability = false,
  onOpenAnalysis,
}) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const availableAmountStyle = width <= 360 ? { ...styles.tileAmount, fontSize: 22 } : styles.tileAmount;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const differenceCents = Number(incomeCents || 0) - Number(expenseCents || 0);
  const periodTitle = periodLabel === 'Monat' ? 'Monatsbilanz' : `Bilanz · ${periodLabel || 'Zeitraum'}`;

  return <View testID="monthly-finance-summary" style={styles.card}>
    <ThemeText style={styles.heading}>{periodTitle}</ThemeText>
    <MetricRow testID="monthly-flow-income" label="Einnahmen gebucht" value={amount(incomeCents, euro)} styles={styles} />
    <MetricRow testID="monthly-flow-expense" label="Ausgaben gebucht" value={amount(expenseCents, euro)} styles={styles} />
    <MetricRow testID="monthly-flow-difference" label="Differenz aus Buchungen" value={amount(differenceCents, euro)} styles={styles} strong />
    {showAvailability && <View style={styles.infoCard}>
      <ThemeText style={styles.strong}>Jetzt verfügbar</ThemeText>
      {financeSummary?.visibleAccounts?.length
        ? <ThemeText numberOfLines={1} adjustsFontSizeToFit style={availableAmountStyle}>{amount(financeSummary.availableAfterReservesCents, euro)}</ThemeText>
        : <ThemeText style={styles.note}>Noch kein Kontostand erfasst.</ThemeText>}
      <ThemeText style={styles.note}>Nach offenen Zahlungen und geplanten Rücklagen. Getrennt von der Monatsdifferenz.</ThemeText>
    </View>}
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detailsOpen ? 'Prognose und Berechnung ausblenden' : 'Prognose und Berechnung anzeigen'}
      accessibilityState={{ expanded: detailsOpen }}
      aria-expanded={detailsOpen}
      onPress={() => setDetailsOpen(value => !value)}
      style={styles.heroLink}
    >
      <ThemeText style={styles.disclosureLinkText}>{detailsOpen ? 'Weniger Details' : 'Prognose & Berechnung'} {detailsOpen ? '⌃' : '⌄'}</ThemeText>
    </Pressable>
    {detailsOpen && <View style={styles.infoCard}>
      {showAvailability && <>
        {Boolean(financeSummary?.visibleAccounts?.length) && <MetricRow label="Kontostand" value={amount(financeSummary.currentAccountBalanceCents, euro)} styles={styles} />}
        <MetricRow label="Offene Zahlungen" value={amount(financeSummary?.openFixedCostsCents, euro)} styles={styles} />
        <MetricRow label="Noch nicht fällige Rücklagen" value={amount(financeSummary?.plannedOnlyReserveCents, euro)} styles={styles} />
      </>}
      <ThemeText style={styles.strong}>Aktuelle Monatsprognose</ThemeText>
      <MetricRow label="Geplante Einnahmen" value={amount(financeSummary?.plannedIncomeCents, euro)} styles={styles} />
      <MetricRow label="Nach Zahlungen & Rücklagen" value={amount(financeSummary?.projectedMonthlySurplusCents, euro)} styles={styles} />
      <MetricRow label="Mit geplanten Einnahmen" value={amount(financeSummary?.projectedWithPlannedIncomeCents, euro)} styles={styles} />
      <ThemeText style={styles.note}>Gebuchte Werte sind bestätigt. Geplante Einnahmen sind nur eine Prognose und werden nicht automatisch gebucht.</ThemeText>
    </View>}
    {onOpenAnalysis && <Pressable accessibilityRole="button" accessibilityLabel="Buchungen und Kategorien ansehen" onPress={onOpenAnalysis}>
      <ThemeText style={styles.link}>Buchungen und Kategorien ansehen ›</ThemeText>
    </Pressable>}
  </View>;
}
