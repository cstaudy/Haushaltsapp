import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable as NativePressable, TextInput, View } from 'react-native';
import { ThemeText as Text, usePanelStyles } from './ThemeProvider';
import { addRecurringIncomePlan, addRecurringPlan, createFutureScenario, createPet, deletePet, listFutureScenarios, listPets, listPlanningEntries, listRecurringIncomePlans, listRecurringPlans, updatePet } from './database';
import { calculateSettlement, forecastScenario, reconcileRecurringPlanActuals, summarizeMonthlyTrends, summarizePetPlans, summarizePlanActual, summarizeRecurringIncomes, summarizeRecurringPlans } from './phase4Planning.mjs';
import { recurringPlanDueInMonth } from './financeContext.mjs';
import { accessibleText } from './accessibilityText.mjs';

const euro = cents => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const stableId = value => String(value || 'action').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'action';
const childLabel = accessibleText;
const planningInputLimit = value => { const label = String(value || '').toLocaleLowerCase('de-AT'); if (label.includes('jjjj-mm-tt') || label.includes('datum')) return 10; if (label.includes('monate')) return 3; if (label.includes('betrag') || label.includes('kosten') || label.includes('rücklage') || label.includes('anteil') || label.includes('eur') || label.includes('euro')) return 12; if (label.includes('szenario')) return 100; return 80; };
const Pressable = ({ testID, accessibilityLabel, children, ...props }) => <NativePressable {...props} testID={testID || `planning-action-${stableId(accessibilityLabel || childLabel(children))}`} accessibilityRole={props.accessibilityRole || 'button'} accessibilityLabel={accessibilityLabel || childLabel(children)}>{children}</NativePressable>;
const cents = value => {
  const normalized = String(value || '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return 0;
  const [whole, decimals = ''] = normalized.split('.');
  const result = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  return Number.isSafeInteger(result) ? result : 0;
};
const intervalLabel = value => ({ 1: 'monatlich', 3: 'vierteljährlich', 12: 'jährlich' }[value] || 'unbekannt');

function Field({ label, value, onChangeText, placeholder }) {
  const styles = usePanelStyles();
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput testID={`planning-input-${stableId(label)}`} accessibilityLabel={label} maxLength={planningInputLimit(label)} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType="decimal-pad" /></View>;
}
function Chips({ values, value, onChange }) {
  const styles = usePanelStyles();
  return <View style={styles.chips}>{values.map(([id, label]) => <Pressable key={String(id)} testID={`planning-chip-${stableId(id)}`} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: value === id }} onPress={() => onChange(id)} style={[styles.chip, value === id && styles.selected]}><Text style={value === id ? styles.selectedText : undefined}>{label}</Text></Pressable>)}</View>;
}

export default function PlanningPanel({ householdId, financeScope = 'private', ownerUserKey = 'local-device' }) {
  const styles = usePanelStyles();
  const [plans, setPlans] = useState([]);
  const [incomePlans, setIncomePlans] = useState([]);
  const [pets, setPets] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [entries, setEntries] = useState([]);
  const [planName, setPlanName] = useState('');
  const [planAmount, setPlanAmount] = useState('');
  const [planExtra, setPlanExtra] = useState('');
  const [planFirstDueOn, setPlanFirstDueOn] = useState('');
  const [planInterval, setPlanInterval] = useState(1);
  const [incomeName, setIncomeName] = useState('');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeExtra, setIncomeExtra] = useState('');
  const [incomeFirstDueOn, setIncomeFirstDueOn] = useState('');
  const [incomeInterval, setIncomeInterval] = useState(1);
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
  const [openForm, setOpenForm] = useState(null);
  const [planningToolsOpen, setPlanningToolsOpen] = useState(false);
  const [planningDetailsOpen, setPlanningDetailsOpen] = useState(false);
  const [editingPet, setEditingPet] = useState(null);

  async function refresh() {
    if (!householdId) return;
    try {
      const [nextPlans, nextIncomePlans, nextPets, nextScenarios, nextEntries] = await Promise.all([listRecurringPlans(householdId, financeScope, ownerUserKey), listRecurringIncomePlans(householdId, financeScope, ownerUserKey), listPets(householdId, financeScope, ownerUserKey), listFutureScenarios(householdId, financeScope, ownerUserKey), listPlanningEntries(householdId, financeScope, ownerUserKey)]);
      const visible = row => {
        const rowScope = row?.finance_scope || row?.scope || null;
        if (financeScope === 'shared') return rowScope === 'shared' || rowScope === 'private_shared_funds';
        return rowScope === 'private' && (!row?.owner_user_key || row.owner_user_key === ownerUserKey || row.owner_user_key === 'local-device');
      };
      setPlans(nextPlans.filter(visible)); setIncomePlans(nextIncomePlans.filter(visible)); setPets(nextPets.filter(visible)); setScenarios(nextScenarios.filter(visible)); setEntries(nextEntries.filter(visible));
    } catch (error) { Alert.alert('Planung', error.message || 'Planungsdaten konnten nicht geladen werden.'); }
  }
  useEffect(() => { refresh(); }, [householdId, financeScope, ownerUserKey]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const currentEntries = useMemo(() => entries.filter(entry => entry.booked_on?.slice(0, 7) === currentMonth), [entries, currentMonth]);
  const planSummary = useMemo(() => summarizeRecurringPlans(plans.map(plan => ({ name: plan.name, amountCents: plan.amount_cents, intervalMonths: plan.interval_months || 1, annualExtraCents: plan.annual_extra_cents || 0, categoryId: plan.category_id, dayOfMonth: plan.day_of_month }))), [plans]);
  const incomeSummary = useMemo(() => summarizeRecurringIncomes(incomePlans.map(plan => ({ name: plan.name, amountCents: plan.amount_cents, intervalMonths: plan.interval_months || 1, annualExtraCents: plan.annual_extra_cents || 0, dayOfMonth: plan.day_of_month }))), [incomePlans]);
  const petSummary = useMemo(() => summarizePetPlans(pets.map(pet => ({ name: pet.name, monthlyCents: pet.monthly_cents, quarterlyCents: pet.quarterly_cents, yearlyCents: pet.yearly_cents, annualExtraCents: pet.annual_extra_cents }))), [pets]);
  const petMonthlyReserveById = useMemo(() => new Map(pets.map(pet => [pet.id, summarizePetPlans([{ name: pet.name, monthlyCents: pet.monthly_cents, quarterlyCents: pet.quarterly_cents, yearlyCents: pet.yearly_cents, annualExtraCents: pet.annual_extra_cents }]).monthlyReserveCents])), [pets]);
  const planReconciliation = useMemo(() => reconcileRecurringPlanActuals({ plans: plans.filter(plan => recurringPlanDueInMonth({ intervalMonths: plan.interval_months || 1, firstDueOn: plan.first_due_on }, currentMonth)).map(plan => ({ id: plan.id, name: plan.name, amountCents: plan.amount_cents, intervalMonths: plan.interval_months || 1, annualExtraCents: plan.annual_extra_cents || 0, categoryId: plan.category_id, dayOfMonth: plan.day_of_month, firstDueOn: plan.first_due_on })), entries: currentEntries, month: currentMonth }), [plans, currentEntries, currentMonth]);
  const trends = useMemo(() => summarizeMonthlyTrends(entries), [entries]);
  const actualIncomeCents = useMemo(() => currentEntries.filter(entry => entry.kind === 'income').reduce((sum, entry) => sum + entry.amount_cents, 0), [currentEntries]);
  const actualExpenseCents = useMemo(() => currentEntries.filter(entry => entry.kind === 'expense').reduce((sum, entry) => sum + entry.amount_cents, 0), [currentEntries]);
  const planActual = useMemo(() => summarizePlanActual({ actualIncomeCents, actualExpenseCents, plannedOnlyCents: planReconciliation.plannedOnlyCents + petSummary.monthlyReserveCents }), [actualIncomeCents, actualExpenseCents, planReconciliation.plannedOnlyCents, petSummary.monthlyReserveCents]);
  const activeScenario = scenarios[0];
  const scenarioForecast = activeScenario ? forecastScenario({ startingBalanceCents: 0, monthlyIncomeCents: activeScenario.monthly_income_cents, monthlyExpenseCents: activeScenario.monthly_expense_cents, monthlyReserveCents: activeScenario.monthly_reserve_cents, months: activeScenario.months, annualGrowthBps: activeScenario.annual_growth_bps }) : null;
  let settlement = null;
  try { if (settlementAmount && cents(settlementAmount)) settlement = calculateSettlement({ amountCents: cents(settlementAmount), payerId: settlementPayer, memberIds: ['Ich', 'Partner'], mode: settlementMode, shares: settlementMode === 'percentage' ? { Ich: Number(settlementMine), Partner: Number(settlementPartner) } : settlementMode === 'amounts' ? { Ich: cents(settlementMine), Partner: cents(settlementPartner) } : null }); } catch (_) { settlement = null; }

  async function savePlan() {
    try { await addRecurringPlan(householdId, { name: planName, amountCents: cents(planAmount), intervalMonths: planInterval, annualExtraCents: cents(planExtra), firstDueOn: planFirstDueOn.trim() || null, financeScope, ownerUserKey }); setPlanName(''); setPlanAmount(''); setPlanExtra(''); setPlanFirstDueOn(''); await refresh(); } catch (error) { Alert.alert('Kostenplan', error.message); }
  }
  async function saveIncomePlan() {
    try { await addRecurringIncomePlan(householdId, { name: incomeName, amountCents: cents(incomeAmount), intervalMonths: incomeInterval, annualExtraCents: cents(incomeExtra), firstDueOn: incomeFirstDueOn.trim() || null, financeScope, ownerUserKey }); setIncomeName(''); setIncomeAmount(''); setIncomeExtra(''); setIncomeFirstDueOn(''); await refresh(); } catch (error) { Alert.alert('Einnahmenplan', error.message); }
  }
  async function savePet() {
    try { const values = { name: petName, monthlyCents: cents(petMonthly), quarterlyCents: cents(petQuarterly), yearlyCents: cents(petYearly), annualExtraCents: cents(petExtra), financeScope, ownerUserKey }; if (editingPet) await updatePet(householdId, editingPet.id, values); else await createPet(householdId, values); setEditingPet(null); setPetName(''); setPetMonthly(''); setPetQuarterly(''); setPetYearly(''); setPetExtra(''); await refresh(); } catch (error) { Alert.alert('Haustierplanung', error.message); }
  }
  function beginEditPet(pet) { setEditingPet(pet); setPetName(pet.name || ''); setPetMonthly(String((pet.monthly_cents || 0) / 100).replace('.', ',')); setPetQuarterly(String((pet.quarterly_cents || 0) / 100).replace('.', ',')); setPetYearly(String((pet.yearly_cents || 0) / 100).replace('.', ',')); setPetExtra(String((pet.annual_extra_cents || 0) / 100).replace('.', ',')); setOpenForm('pet'); }
  function cancelEditPet() { setEditingPet(null); setPetName(''); setPetMonthly(''); setPetQuarterly(''); setPetYearly(''); setPetExtra(''); setOpenForm(null); }
  function confirmDeletePet(pet) { Alert.alert('Haustierplan entfernen?', `Der Plan für „${pet.name}“ wird lokal aus diesem Finanzbereich entfernt.`, [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Entfernen', style: 'destructive', onPress: async () => { try { await deletePet(householdId, pet.id, financeScope, ownerUserKey); if (editingPet?.id === pet.id) cancelEditPet(); await refresh(); } catch (error) { Alert.alert('Haustierplanung', error.message); } } }]); }
  async function saveScenario() {
    try { await createFutureScenario(householdId, { name: scenarioName, monthlyIncomeCents: cents(scenarioIncome), monthlyExpenseCents: cents(scenarioExpense), monthlyReserveCents: cents(scenarioReserve), months: Number(scenarioMonths) || 0, financeScope, ownerUserKey }); setScenarioName(''); await refresh(); } catch (error) { Alert.alert('Zukunftsrechner', error.message); }
  }

  return <View style={styles.root}>
    <View style={styles.info}>
      <Text style={styles.headingSmall}>Monatsplanung</Text>
      <Text style={styles.strong}>Nach Planungen verfügbar: {euro(planActual.availableCents)}</Text>
      <Pressable testID="planning-tools-toggle" accessibilityLabel={planningToolsOpen ? 'Planungsfunktionen schließen' : 'Planungsfunktionen anzeigen'} accessibilityState={{ expanded: planningToolsOpen }} style={styles.secondary} onPress={() => setPlanningToolsOpen(value => !value)}>
        <Text>{planningToolsOpen ? 'Planungsfunktionen schließen' : 'Weitere Planungsfunktionen anzeigen'}</Text>
      </Pressable>
    </View>
    {planningToolsOpen && <>
    <View style={styles.card}><Text style={styles.headingSmall}>Wiederkehrende Einnahmen</Text>{incomePlans.length ? incomePlans.map(plan => <View style={styles.row} key={plan.id}><Text style={styles.flex}>{plan.name} · {intervalLabel(plan.interval_months || 1)}{plan.first_due_on ? ` · ab ${plan.first_due_on}` : ''}</Text><Text>{euro(incomeSummary.plans.find(item => item.name === plan.name && item.amountCents === plan.amount_cents)?.monthlyExpectedCents || 0)} / Monat</Text></View>) : <Text style={styles.note}>Noch kein Einnahmenplan gespeichert.</Text>}<Text style={styles.strong}>Erwartet: {euro(incomeSummary.monthlyExpectedCents)} pro Monat · {euro(incomeSummary.annualCents)} pro Jahr</Text><Text style={styles.note}>Vorschau, keine Buchung.</Text><Pressable style={styles.secondary} accessibilityLabel="Einnahmenplan bearbeiten" onPress={() => setOpenForm(openForm === 'income' ? null : 'income')}><Text>{openForm === 'income' ? 'Einnahmenplan schließen' : 'Einnahmenplan hinzufügen'}</Text></Pressable>{openForm === 'income' && <View style={styles.card}><Field label="Name der Einnahme" value={incomeName} onChangeText={setIncomeName} placeholder="Gehalt" /><Field label="Betrag pro Intervall (EUR)" value={incomeAmount} onChangeText={setIncomeAmount} placeholder="2500,00" /><Text style={styles.label}>Intervall</Text><Chips values={[[1, 'Monatlich'], [3, 'Vierteljährlich'], [12, 'Jährlich']]} value={incomeInterval} onChange={setIncomeInterval} /><Field label="Zusätzlich pro Jahr (EUR, optional)" value={incomeExtra} onChangeText={setIncomeExtra} placeholder="0,00" /><Field label="Erste Fälligkeit (JJJJ-MM-TT, optional)" value={incomeFirstDueOn} onChangeText={setIncomeFirstDueOn} placeholder="2026-11-01" /><Pressable style={styles.button} onPress={saveIncomePlan}><Text style={styles.buttonText}>Einnahmenplan speichern</Text></Pressable></View>}</View>
    <Text style={styles.heading}>Auswertung & Rechner</Text>
    <View style={styles.info}>
      <Text style={styles.headingSmall}>Ist und Plan getrennt</Text>
      <Text style={styles.strong}>Verfügbar nach Planungen: {euro(planActual.availableCents)}</Text>
      <Pressable accessibilityLabel={planningDetailsOpen ? 'Planungsdetails ausblenden' : 'Planungsdetails anzeigen'} accessibilityState={{ expanded: planningDetailsOpen }} style={styles.secondary} onPress={() => setPlanningDetailsOpen(value => !value)}>
        <Text>{planningDetailsOpen ? 'Details ausblenden' : 'Details anzeigen'}</Text>
      </Pressable>
      {planningDetailsOpen && <>
        <Text style={styles.note}>Gespeichert: Einnahmen {euro(planActual.actualIncomeCents)} · Ausgaben {euro(planActual.actualExpenseCents)}</Text>
        <Text style={styles.note}>Noch nicht gebuchte Monatsrücklagen: {euro(planActual.plannedOnlyCents)}</Text>
        <Text style={styles.note}>Bereits abgeglichen: {euro(planReconciliation.matchedReserveCents)}.</Text>
        {planReconciliation.possibleDuplicates.length > 0 && <Text style={styles.warning}>Prüfung nötig: {planReconciliation.possibleDuplicates.length} Buchung(en) passen möglicherweise zu einem Kostenplan.</Text>}
      </>}
    </View>
    <View style={styles.card}><Text style={styles.headingSmall}>Periodische Kosten und Monatsrücklagen</Text>{plans.length ? plans.map(plan => <View style={styles.row} key={plan.id}><Text style={styles.flex}>{plan.name} · {intervalLabel(plan.interval_months || 1)}{plan.first_due_on ? ` · ab ${plan.first_due_on}` : ''}</Text><Text>{euro(planSummary.plans.find(item => item.name === plan.name && item.amountCents === plan.amount_cents)?.monthlyReserveCents || 0)} / Monat</Text></View>) : <Text style={styles.note}>Noch kein Kostenplan gespeichert.</Text>}<Text style={styles.strong}>Gesamt: {euro(planSummary.monthlyReserveCents)} monatliche Rücklage · {euro(planSummary.annualCents)} pro Jahr</Text><Pressable style={styles.secondary} accessibilityLabel="Kostenplan bearbeiten" onPress={() => setOpenForm(openForm === 'plan' ? null : 'plan')}><Text>{openForm === 'plan' ? 'Kostenplan schließen' : 'Kostenplan hinzufügen'}</Text></Pressable>{openForm === 'plan' && <View style={styles.card}><Field label="Name" value={planName} onChangeText={setPlanName} placeholder="Versicherung" /><Field label="Betrag pro Intervall (EUR)" value={planAmount} onChangeText={setPlanAmount} placeholder="120,00" /><Text style={styles.label}>Intervall</Text><Chips values={[[1, 'Monatlich'], [3, 'Vierteljährlich'], [12, 'Jährlich']]} value={planInterval} onChange={setPlanInterval} /><Field label="Zusätzlich pro Jahr (EUR, optional)" value={planExtra} onChangeText={setPlanExtra} placeholder="0,00" /><Field label="Erste Fälligkeit (JJJJ-MM-TT, optional)" value={planFirstDueOn} onChangeText={setPlanFirstDueOn} placeholder="2026-11-15" /><Pressable style={styles.button} onPress={savePlan}><Text style={styles.buttonText}>Kostenplan speichern</Text></Pressable></View>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Haustierplanung</Text>{pets.length ? pets.map(pet => <View style={styles.row} key={pet.id}><Text style={styles.flex}>{pet.name}: {euro(petMonthlyReserveById.get(pet.id) || 0)} / Monat</Text><Pressable accessibilityLabel={`${pet.name} bearbeiten`} onPress={() => beginEditPet(pet)}><Text style={styles.link}>Bearbeiten</Text></Pressable><Pressable accessibilityLabel={`${pet.name} entfernen`} onPress={() => confirmDeletePet(pet)}><Text style={styles.link}>Entfernen</Text></Pressable></View>) : <Text style={styles.note}>Noch kein Haustierplan gespeichert.</Text>}<Text style={styles.strong}>Gesamt: {euro(petSummary.monthlyReserveCents)} monatliche Rücklage</Text><Pressable style={styles.secondary} accessibilityLabel="Haustierplan bearbeiten" onPress={() => setOpenForm(openForm === 'pet' ? null : 'pet')}><Text>{openForm === 'pet' ? 'Haustierplanung schließen' : 'Haustierplanung hinzufügen'}</Text></Pressable>{openForm === 'pet' && <View style={styles.card}><Field label="Tiername" value={petName} onChangeText={setPetName} placeholder="Milo" /><Field label="Monatliche Kosten (EUR)" value={petMonthly} onChangeText={setPetMonthly} placeholder="50,00" /><Field label="Vierteljährliche Kosten (EUR)" value={petQuarterly} onChangeText={setPetQuarterly} placeholder="0,00" /><Field label="Jährliche Kosten (EUR)" value={petYearly} onChangeText={setPetYearly} placeholder="120,00" /><Field label="Zusätzlich pro Jahr (EUR)" value={petExtra} onChangeText={setPetExtra} placeholder="0,00" /><Pressable style={styles.button} onPress={savePet}><Text style={styles.buttonText}>{editingPet ? 'Änderungen speichern' : 'Haustier speichern'}</Text></Pressable>{editingPet && <Pressable style={styles.secondary} accessibilityLabel="Haustierbearbeitung abbrechen" onPress={cancelEditPet}><Text>Bearbeitung abbrechen</Text></Pressable>}</View>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Zukunftsrechner</Text>{activeScenario && scenarioForecast ? <View style={styles.info}><Text style={styles.strong}>{activeScenario.name}: nach {activeScenario.months} Monaten {euro(scenarioForecast.endingBalanceCents)} Veränderung</Text><Text style={styles.note}>Gespeicherte Szenarien starten mit 0 EUR; sie lösen keine Zahlungen aus.</Text></View> : <Text style={styles.note}>Noch kein Szenario gespeichert.</Text>}<Pressable style={styles.secondary} accessibilityLabel="Zukunftsrechner bearbeiten" onPress={() => setOpenForm(openForm === 'scenario' ? null : 'scenario')}><Text>{openForm === 'scenario' ? 'Zukunftsrechner schließen' : 'Szenario hinzufügen'}</Text></Pressable>{openForm === 'scenario' && <View style={styles.card}><Field label="Szenarioname" value={scenarioName} onChangeText={setScenarioName} placeholder="Umzug" /><Field label="Monatliche Einnahmen (EUR)" value={scenarioIncome} onChangeText={setScenarioIncome} placeholder="2500,00" /><Field label="Monatliche Ausgaben (EUR)" value={scenarioExpense} onChangeText={setScenarioExpense} placeholder="1800,00" /><Field label="Monatliche Rücklagen (EUR)" value={scenarioReserve} onChangeText={setScenarioReserve} placeholder="200,00" /><Text style={styles.label}>Monate (1-600)</Text><TextInput accessibilityLabel="Anzahl Monate im Szenario" maxLength={3} style={styles.input} value={scenarioMonths} onChangeText={setScenarioMonths} keyboardType="number-pad" /><Pressable style={styles.button} onPress={saveScenario}><Text style={styles.buttonText}>Szenario speichern</Text></Pressable></View>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Monatliche Auswertungen und Trends</Text>{trends.length ? trends.slice(-12).map(row => <View style={styles.row} key={row.month}><Text style={styles.flex}>{row.month}</Text><Text>{euro(row.incomeCents - row.expenseCents)} · Ausgaben {euro(row.expenseCents)}</Text></View>) : <Text style={styles.note}>Noch keine Buchungen für Trends vorhanden.</Text>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Optionaler Kostenausgleich</Text><Text style={styles.note}>Nur ein lokaler Rechenvorschlag; es wird keine Zahlung ausgelöst.</Text><Pressable style={styles.secondary} accessibilityLabel="Kostenausgleich bearbeiten" onPress={() => setOpenForm(openForm === 'settlement' ? null : 'settlement')}><Text>{openForm === 'settlement' ? 'Kostenausgleich schließen' : 'Kostenausgleich berechnen'}</Text></Pressable>{openForm === 'settlement' && <View style={styles.card}><Field label="Gemeinsame Ausgabe (EUR)" value={settlementAmount} onChangeText={setSettlementAmount} placeholder="100,00" /><Text style={styles.label}>Zahlende Person</Text><Chips values={[['Ich', 'Ich'], ['Partner', 'Partner']]} value={settlementPayer} onChange={setSettlementPayer} /><Text style={styles.label}>Aufteilung</Text><Chips values={[['equal', '50/50'], ['percentage', 'Prozent'], ['amounts', 'Individuelle Beträge']]} value={settlementMode} onChange={setSettlementMode} />{settlementMode !== 'equal' && <><Field label="Anteil Ich" value={settlementMine} onChangeText={setSettlementMine} placeholder={settlementMode === 'percentage' ? '50' : '50,00'} /><Field label="Anteil Partner" value={settlementPartner} onChangeText={setSettlementPartner} placeholder={settlementMode === 'percentage' ? '50' : '50,00'} /></>}{settlement && <View style={styles.info}><Text style={styles.strong}>Vorschlag</Text>{settlement.transfers.length ? settlement.transfers.map(transfer => <Text style={styles.note} key={`${transfer.from}-${transfer.to}`}>{transfer.from} überweist {euro(transfer.cents)} an {transfer.to}.</Text>) : <Text style={styles.note}>Keine Überweisung erforderlich.</Text>}</View>}</View>}</View>
    </>}
  </View>;
  /*
    <Text style={styles.heading}>Planung & Rechner</Text>
    <Text style={styles.note}>Periodische Kosten, Tierplanung und Szenarien bleiben lokal im gewählten Haushalt. Es werden keine automatischen Buchungen erzeugt.</Text>
    <View style={styles.info}><Text style={styles.headingSmall}>Ist und Plan getrennt</Text><Text style={styles.note}>Gespeicherte Ist-Werte: Einnahmen {euro(planActual.actualIncomeCents)} · Ausgaben {euro(planActual.actualExpenseCents)}</Text><Text style={styles.note}>Noch nicht gebuchte Monatsrücklagen: {euro(planActual.plannedOnlyCents)}</Text><Text style={styles.strong}>Verfügbar nach diesen Planwerten: {euro(planActual.availableCents)}</Text><Text style={styles.note}>Automatisch erkannt und nicht doppelt verplant: {euro(planReconciliation.matchedReserveCents)}.</Text>{planReconciliation.possibleDuplicates.length > 0 && <Text style={styles.warning}>Prüfung nötig: {planReconciliation.possibleDuplicates.length} Buchung(en) passen möglicherweise zu einem Kostenplan. Bitte Buchung und Plan eindeutig benennen oder zuordnen.</Text>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Periodische Kosten und Monatsrücklagen</Text><Field label="Name" value={planName} onChangeText={setPlanName} placeholder="Versicherung" /><Field label="Betrag pro Intervall (EUR)" value={planAmount} onChangeText={setPlanAmount} placeholder="120,00" /><Text style={styles.label}>Intervall</Text><Chips values={[[1, 'Monatlich'], [3, 'Vierteljährlich'], [12, 'Jährlich']]} value={planInterval} onChange={setPlanInterval} /><Field label="Zusätzlich pro Jahr (EUR, optional)" value={planExtra} onChangeText={setPlanExtra} placeholder="0,00" /><Field label="Erste Fälligkeit (JJJJ-MM-TT, optional)" value={planFirstDueOn} onChangeText={setPlanFirstDueOn} placeholder="2026-11-15" /><Pressable style={styles.button} onPress={savePlan}><Text style={styles.buttonText}>Kostenplan speichern</Text></Pressable>{plans.map(plan => <View style={styles.row} key={plan.id}><Text style={styles.flex}>{plan.name} · {intervalLabel(plan.interval_months || 1)}{plan.first_due_on ? ` · ab ${plan.first_due_on}` : ''}</Text><Text>{euro(planSummary.plans.find(item => item.name === plan.name && item.amountCents === plan.amount_cents)?.monthlyReserveCents || 0)} / Monat</Text></View>)}<Text style={styles.strong}>Gesamt: {euro(planSummary.monthlyReserveCents)} monatliche Rücklage · {euro(planSummary.annualCents)} pro Jahr</Text></View>
    <View style={styles.card}><Text style={styles.headingSmall}>Haustierplanung</Text><Text style={styles.note}>Regelmäßige Tierkosten werden zu einer transparenten Jahres- und Monatsrücklage zusammengefasst.</Text><Field label="Tiername" value={petName} onChangeText={setPetName} placeholder="Milo" /><Field label="Monatliche Kosten (EUR)" value={petMonthly} onChangeText={setPetMonthly} placeholder="50,00" /><Field label="Vierteljährliche Kosten (EUR)" value={petQuarterly} onChangeText={setPetQuarterly} placeholder="0,00" /><Field label="Jährliche Kosten (EUR)" value={petYearly} onChangeText={setPetYearly} placeholder="120,00" /><Field label="Zusätzlich pro Jahr (EUR)" value={petExtra} onChangeText={setPetExtra} placeholder="0,00" /><Pressable style={styles.button} onPress={savePet}><Text style={styles.buttonText}>Haustier speichern</Text></Pressable>{pets.map(pet => <View style={styles.row} key={pet.id}><Text style={styles.flex}>{pet.name}: {euro(petSummary.pets.find(item => item.name === pet.name)?.monthlyReserveCents || 0)} / Monat</Text><Pressable onPress={() => deletePet(householdId, pet.id).then(refresh).catch(error => Alert.alert('Haustierplanung', error.message))}><Text style={styles.link}>Entfernen</Text></Pressable></View>)}<Text style={styles.strong}>Gesamt: {euro(petSummary.monthlyReserveCents)} monatliche Rücklage</Text></View>
    <View style={styles.card}><Text style={styles.headingSmall}>Zukunftsrechner</Text><Text style={styles.note}>Ein Szenario zeigt die Entwicklung eines Startguthabens ohne Bankverbindung oder automatische Ausführung. Positive Werte sind keine Garantie.</Text><Field label="Szenarioname" value={scenarioName} onChangeText={setScenarioName} placeholder="Umzug" /><Field label="Monatliche Einnahmen (EUR)" value={scenarioIncome} onChangeText={setScenarioIncome} placeholder="2500,00" /><Field label="Monatliche Ausgaben (EUR)" value={scenarioExpense} onChangeText={setScenarioExpense} placeholder="1800,00" /><Field label="Monatliche Rücklagen (EUR)" value={scenarioReserve} onChangeText={setScenarioReserve} placeholder="200,00" /><Text style={styles.label}>Monate (1-600)</Text><TextInput accessibilityLabel="Anzahl Monate im Szenario" style={styles.input} value={scenarioMonths} onChangeText={setScenarioMonths} keyboardType="number-pad" /><Pressable style={styles.button} onPress={saveScenario}><Text style={styles.buttonText}>Szenario speichern</Text></Pressable>{activeScenario && scenarioForecast && <View style={styles.info}><Text style={styles.strong}>{activeScenario.name}: nach {activeScenario.months} Monaten {euro(scenarioForecast.endingBalanceCents)} Veränderung</Text><Text style={styles.note}>Gespeicherte Szenarien starten mit 0 EUR; die konkrete Startsumme kann später aus einem Konto übernommen werden.</Text></View>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Monatliche Auswertungen und Trends</Text>{trends.length ? trends.slice(-12).map(row => <View style={styles.row} key={row.month}><Text style={styles.flex}>{row.month}</Text><Text>{euro(row.incomeCents - row.expenseCents)} · Ausgaben {euro(row.expenseCents)}</Text></View>) : <Text style={styles.note}>Noch keine Buchungen für Trends vorhanden.</Text>}</View>
    <View style={styles.card}><Text style={styles.headingSmall}>Optionaler Kostenausgleich</Text><Text style={styles.note}>Nur ein lokaler Rechenvorschlag; es wird keine Zahlung ausgelöst und kein gemeinsames Konto verändert.</Text><Field label="Gemeinsame Ausgabe (EUR)" value={settlementAmount} onChangeText={setSettlementAmount} placeholder="100,00" /><Text style={styles.label}>Zahlende Person</Text><Chips values={[['Ich', 'Ich'], ['Partner', 'Partner']]} value={settlementPayer} onChange={setSettlementPayer} /><Text style={styles.label}>Aufteilung</Text><Chips values={[['equal', '50/50'], ['percentage', 'Prozent'], ['amounts', 'Individuelle Beträge']]} value={settlementMode} onChange={setSettlementMode} />{settlementMode !== 'equal' && <><Field label="Anteil Ich" value={settlementMine} onChangeText={setSettlementMine} placeholder={settlementMode === 'percentage' ? '50' : '50,00'} /><Field label="Anteil Partner" value={settlementPartner} onChangeText={setSettlementPartner} placeholder={settlementMode === 'percentage' ? '50' : '50,00'} /></>}{settlement && <View style={styles.info}><Text style={styles.strong}>Vorschlag</Text>{settlement.transfers.length ? settlement.transfers.map(transfer => <Text style={styles.note} key={`${transfer.from}-${transfer.to}`}>{transfer.from} überweist {euro(transfer.cents)} an {transfer.to}.</Text>) : <Text style={styles.note}>Keine Überweisung erforderlich.</Text>}</View>}</View>
  </View>;
  */
}
