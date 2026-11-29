import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable as NativePressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { addRecurringPlan, createFutureScenario, createPet, deletePet, listFutureScenarios, listPets, listPlanningEntries, listRecurringPlans } from './database';
import { calculateSettlement, forecastScenario, reconcileRecurringPlanActuals, summarizeMonthlyTrends, summarizePetPlans, summarizePlanActual, summarizeRecurringPlans } from './phase4Planning.mjs';

const euro = cents => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const stableId = value => String(value || 'action').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'action';
const Pressable = ({ testID, accessibilityLabel, children, ...props }) => <NativePressable {...props} testID={testID || `planning-action-${stableId(accessibilityLabel || (typeof children?.props?.children === 'string' ? children.props.children : 'action'))}`} accessibilityRole={props.accessibilityRole || 'button'} accessibilityLabel={accessibilityLabel || (typeof children?.props?.children === 'string' ? children.props.children : undefined)}>{children}</NativePressable>;
const cents = value => {
  const normalized = String(value || '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return 0;
  const [whole, decimals = ''] = normalized.split('.');
  const result = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  return Number.isSafeInteger(result) ? result : 0;
};
const intervalLabel = value => ({ 1: 'monatlich', 3: 'vierteljährlich', 12: 'jährlich' }[value] || 'unbekannt');

function Field({ label, value, onChangeText, placeholder }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput testID={`planning-input-${stableId(label)}`} accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType="decimal-pad" /></View>;
}

function Chips({ values, value, onChange }) {
  return <View style={styles.chips}>{values.map(([id, label]) => <Pressable key={String(id)} testID={`planning-chip-${stableId(id)}`} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: value === id }} onPress={() => onChange(id)} style={[styles.chip, value === id && styles.selected]}><Text>{label}</Text></Pressable>)}</View>;
}

export default function PlanningPanel({ householdId }) {
  const [plans, setPlans] = useState([]);
  const [pets, setPets] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [entries, setEntries] = useState([]);
  const [planName, setPlanName] = useState('');
  const [planAmount, setPlanAmount] = useState('');
  const [planExtra, setPlanExtra] = useState('');
  const [planInterval, setPlanInterval] = useState(1);
  const [petName, setPetName] = useState('');
  const [petMonthly, setPetMonthly] = useState('');
  const [petQuarterly, setPetQuarterly] = useState('');
  const [petYearly, setPetYearly] = useState('');
  const [petExtra, setPetExtra] = useState('');
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioIncome, setScenarioIncome] = useState('');
  const [scenarioExpense, setScenarioExpense] = useState('');
  const [scenarioReserve, setScenarioReserve] = useState('');
  const [scenarioMonths, setScenarioMonths] = useState('12');
  const [settlementAmount, setSettlementAmount] = useState('');
  const [settlementMode, setSettlementMode] = useState('equal');
  const [settlementPayer, setSettlementPayer] = useState('Ich');
  const [settlementMine, setSettlementMine] = useState('50');
  const [settlementPartner, setSettlementPartner] = useState('50');

  async function refresh() {
    if (!householdId) return;
    try {
      const [nextPlans, nextPets, nextScenarios, nextEntries] = await Promise.all([listRecurringPlans(householdId), listPets(householdId), listFutureScenarios(householdId), listPlanningEntries(householdId)]);
      setPlans(nextPlans); setPets(nextPets); setScenarios(nextScenarios); setEntries(nextEntries);
    } catch (error) { Alert.alert('Planung', error.message || 'Planungsdaten konnten nicht geladen werden.'); }
  }
  useEffect(() => { refresh(); }, [householdId]);

  const planSummary = useMemo(() => summarizeRecurringPlans(plans.map(plan => ({ name: plan.name, amountCents: plan.amount_cents, intervalMonths: plan.interval_months || 1, annualExtraCents: plan.annual_extra_cents || 0, categoryId: plan.category_id, dayOfMonth: plan.day_of_month }))), [plans]);
  const petSummary = useMemo(() => summarizePetPlans(pets.map(pet => ({ name: pet.name, monthlyCents: pet.monthly_cents, quarterlyCents: pet.quarterly_cents, yearlyCents: pet.yearly_cents, annualExtraCents: pet.annual_extra_cents }))), [pets]);
  const planReconciliation = useMemo(() => reconcileRecurringPlanActuals({ plans: plans.map(plan => ({ id: plan.id, name: plan.name, amountCents: plan.amount_cents, intervalMonths: plan.interval_months || 1, annualExtraCents: plan.annual_extra_cents || 0, categoryId: plan.category_id, dayOfMonth: plan.day_of_month })), entries }), [plans, entries]);
  const trends = useMemo(() => summarizeMonthlyTrends(entries), [entries]);
  const actualIncomeCents = useMemo(() => entries.filter(entry => entry.kind === 'income').reduce((sum, entry) => sum + entry.amount_cents, 0), [entries]);
  const actualExpenseCents = useMemo(() => entries.filter(entry => entry.kind === 'expense').reduce((sum, entry) => sum + entry.amount_cents, 0), [entries]);
  const planActual = useMemo(() => summarizePlanActual({ actualIncomeCents, actualExpenseCents, plannedOnlyCents: planReconciliation.plannedOnlyCents + petSummary.monthlyReserveCents }), [actualIncomeCents, actualExpenseCents, planReconciliation.plannedOnlyCents, petSummary.monthlyReserveCents]);
  const activeScenario = scenarios[0];
  const scenarioForecast = activeScenario ? forecastScenario({ startingBalanceCents: 0, monthlyIncomeCents: activeScenario.monthly_income_cents, monthlyExpenseCents: activeScenario.monthly_expense_cents, monthlyReserveCents: activeScenario.monthly_reserve_cents, months: activeScenario.months, annualGrowthBps: activeScenario.annual_growth_bps }) : null;
  let settlement = null;
  try { if (settlementAmount && cents(settlementAmount)) settlement = calculateSettlement({ amountCents: cents(settlementAmount), payerId: settlementPayer, memberIds: ['Ich', 'Partner'], mode: settlementMode, shares: settlementMode === 'percentage' ? { Ich: Number(settlementMine), Partner: Number(settlementPartner) } : settlementMode === 'amounts' ? { Ich: cents(settlementMine), Partner: cents(settlementPartner) } : null }); } catch (_) { settlement = null; }

  async function savePlan() {
    try { await addRecurringPlan(householdId, { name: planName, amountCents: cents(planAmount), intervalMonths: planInterval, annualExtraCents: cents(planExtra) }); setPlanName(''); setPlanAmount(''); setPlanExtra(''); await refresh(); } catch (error) { Alert.alert('Kostenplan', error.message); }
  }
  async function savePet() {
    try { await createPet(householdId, { name: petName, monthlyCents: cents(petMonthly), quarterlyCents: cents(petQuarterly), yearlyCents: cents(petYearly), annualExtraCents: cents(petExtra) }); setPetName(''); setPetMonthly(''); setPetQuarterly(''); setPetYearly(''); setPetExtra(''); await refresh(); } catch (error) { Alert.alert('Haustierplanung', error.message); }
  }
  async function saveScenario() {
    try { await createFutureScenario(householdId, { name: scenarioName, monthlyIncomeCents: cents(scenarioIncome), monthlyExpenseCents: cents(scenarioExpense), monthlyReserveCents: cents(scenarioReserve), months: Number(scenarioMonths) || 0 }); setScenarioName(''); await refresh(); } catch (error) { Alert.alert('Zukunftsrechner', error.message); }
  }

  return <View style={styles.root}>
    <Text style={styles.heading}>Planung & Rechner</Text>
    <Text style={styles.note}>Periodische Kosten, Tierplanung und Szenarien bleiben lokal im gewählten Haushalt. Es werden keine automatischen Buchungen erzeugt.</Text>
    <View style={styles.info}><Text style={styles.headingSmall}>Ist und Plan getrennt</Text><Text style={styles.note}>Gespeicherte Ist-Werte: Einnahmen {euro(planActual.actualIncomeCents)} · Ausgaben {euro(planActual.actualExpenseCents)}</Text><Text style={styles.note}>Noch nicht gebuchte Monatsrücklagen: {euro(planActual.plannedOnlyCents)}</Text><Text style={styles.strong}>Verfügbar nach diesen Planwerten: {euro(planActual.availableCents)}</Text><Text style={styles.note}>Automatisch erkannt und nicht doppelt verplant: {euro(planReconciliation.matchedReserveCents)}.</Text>{planReconciliation.possibleDuplicates.length > 0 && <Text style={styles.warning}>Prüfung nötig: {planReconciliation.possibleDuplicates.length} Buchung(en) passen möglicherweise zu einem Kostenplan. Bitte Buchung und Plan eindeutig benennen oder zuordnen.</Text>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Periodische Kosten und Monatsrücklagen</Text><Field label="Name" value={planName} onChangeText={setPlanName} placeholder="Versicherung" /><Field label="Betrag pro Intervall (EUR)" value={planAmount} onChangeText={setPlanAmount} placeholder="120,00" /><Text style={styles.label}>Intervall</Text><Chips values={[[1, 'Monatlich'], [3, 'Vierteljährlich'], [12, 'Jährlich']]} value={planInterval} onChange={setPlanInterval} /><Field label="Zusätzlich pro Jahr (EUR, optional)" value={planExtra} onChangeText={setPlanExtra} placeholder="0,00" /><Pressable style={styles.button} onPress={savePlan}><Text style={styles.buttonText}>Kostenplan speichern</Text></Pressable>{plans.map(plan => <View style={styles.row} key={plan.id}><Text style={styles.flex}>{plan.name} · {intervalLabel(plan.interval_months || 1)}</Text><Text>{euro(planSummary.plans.find(item => item.name === plan.name && item.amountCents === plan.amount_cents)?.monthlyReserveCents || 0)} / Monat</Text></View>)}<Text style={styles.strong}>Gesamt: {euro(planSummary.monthlyReserveCents)} monatliche Rücklage · {euro(planSummary.annualCents)} pro Jahr</Text></View>
    <View style={styles.card}><Text style={styles.headingSmall}>Haustierplanung</Text><Text style={styles.note}>Regelmäßige Tierkosten werden zu einer transparenten Jahres- und Monatsrücklage zusammengefasst.</Text><Field label="Tiername" value={petName} onChangeText={setPetName} placeholder="Milo" /><Field label="Monatliche Kosten (EUR)" value={petMonthly} onChangeText={setPetMonthly} placeholder="50,00" /><Field label="Vierteljährliche Kosten (EUR)" value={petQuarterly} onChangeText={setPetQuarterly} placeholder="0,00" /><Field label="Jährliche Kosten (EUR)" value={petYearly} onChangeText={setPetYearly} placeholder="120,00" /><Field label="Zusätzlich pro Jahr (EUR)" value={petExtra} onChangeText={setPetExtra} placeholder="0,00" /><Pressable style={styles.button} onPress={savePet}><Text style={styles.buttonText}>Haustier speichern</Text></Pressable>{pets.map(pet => <View style={styles.row} key={pet.id}><Text style={styles.flex}>{pet.name}: {euro(petSummary.pets.find(item => item.name === pet.name)?.monthlyReserveCents || 0)} / Monat</Text><Pressable onPress={() => deletePet(householdId, pet.id).then(refresh).catch(error => Alert.alert('Haustierplanung', error.message))}><Text style={styles.link}>Entfernen</Text></Pressable></View>)}<Text style={styles.strong}>Gesamt: {euro(petSummary.monthlyReserveCents)} monatliche Rücklage</Text></View>
    <View style={styles.card}><Text style={styles.headingSmall}>Zukunftsrechner</Text><Text style={styles.note}>Ein Szenario zeigt die Entwicklung eines Startguthabens ohne Bankverbindung oder automatische Ausführung. Positive Werte sind keine Garantie.</Text><Field label="Szenarioname" value={scenarioName} onChangeText={setScenarioName} placeholder="Umzug" /><Field label="Monatliche Einnahmen (EUR)" value={scenarioIncome} onChangeText={setScenarioIncome} placeholder="2500,00" /><Field label="Monatliche Ausgaben (EUR)" value={scenarioExpense} onChangeText={setScenarioExpense} placeholder="1800,00" /><Field label="Monatliche Rücklagen (EUR)" value={scenarioReserve} onChangeText={setScenarioReserve} placeholder="200,00" /><Text style={styles.label}>Monate (1-600)</Text><TextInput style={styles.input} value={scenarioMonths} onChangeText={setScenarioMonths} keyboardType="number-pad" /><Pressable style={styles.button} onPress={saveScenario}><Text style={styles.buttonText}>Szenario speichern</Text></Pressable>{activeScenario && scenarioForecast && <View style={styles.info}><Text style={styles.strong}>{activeScenario.name}: nach {activeScenario.months} Monaten {euro(scenarioForecast.endingBalanceCents)} Veränderung</Text><Text style={styles.note}>Gespeicherte Szenarien starten mit 0 EUR; die konkrete Startsumme kann später aus einem Konto übernommen werden.</Text></View>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Monatliche Auswertungen und Trends</Text>{trends.length ? trends.slice(-12).map(row => <View style={styles.row} key={row.month}><Text style={styles.flex}>{row.month}</Text><Text>{euro(row.incomeCents - row.expenseCents)} · Ausgaben {euro(row.expenseCents)}</Text></View>) : <Text style={styles.note}>Noch keine Buchungen für Trends vorhanden.</Text>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Optionaler Kostenausgleich</Text><Text style={styles.note}>Nur ein lokaler Rechenvorschlag; es wird keine Zahlung ausgelöst und kein gemeinsames Konto verändert.</Text><Field label="Gemeinsame Ausgabe (EUR)" value={settlementAmount} onChangeText={setSettlementAmount} placeholder="100,00" /><Text style={styles.label}>Zahlende Person</Text><Chips values={[['Ich', 'Ich'], ['Partner', 'Partner']]} value={settlementPayer} onChange={setSettlementPayer} /><Text style={styles.label}>Aufteilung</Text><Chips values={[['equal', '50/50'], ['percentage', 'Prozent'], ['amounts', 'Individuelle Beträge']]} value={settlementMode} onChange={setSettlementMode} />{settlementMode !== 'equal' && <><Field label="Anteil Ich" value={settlementMine} onChangeText={setSettlementMine} placeholder={settlementMode === 'percentage' ? '50' : '50,00'} /><Field label="Anteil Partner" value={settlementPartner} onChangeText={setSettlementPartner} placeholder={settlementMode === 'percentage' ? '50' : '50,00'} /></>}{settlement && <View style={styles.info}><Text style={styles.strong}>Vorschlag</Text>{settlement.transfers.length ? settlement.transfers.map(transfer => <Text style={styles.note} key={`${transfer.from}-${transfer.to}`}>{transfer.from} überweist {euro(transfer.cents)} an {transfer.to}.</Text>) : <Text style={styles.note}>Keine Überweisung erforderlich.</Text>}</View>}</View>
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: 13 }, heading: { fontSize: 20, fontWeight: '700', marginTop: 8 }, headingSmall: { fontSize: 17, fontWeight: '700' }, note: { color: '#667', lineHeight: 20, fontSize: 13 }, warning: { color: '#8a4b08', lineHeight: 20, fontSize: 13, fontWeight: '600' }, card: { backgroundColor: '#f4f6f5', padding: 16, borderRadius: 12, gap: 8 }, field: { gap: 4 }, label: { fontWeight: '600', fontSize: 14, color: '#314a3d' }, input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, backgroundColor: '#fff' }, button: { backgroundColor: '#176b51', padding: 14, borderRadius: 10, alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700' }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: '#e9edeb' }, selected: { backgroundColor: '#bce8d6' }, row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderColor: '#e5e5e5' }, flex: { flex: 1 }, strong: { fontWeight: '700' }, link: { color: '#176b51', paddingVertical: 3 }, info: { backgroundColor: '#edf5f0', padding: 12, borderRadius: 10, gap: 5 },
});
