import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable as NativePressable, TextInput, View } from 'react-native';
import { ThemeText as Text, usePanelStyles } from './ThemeProvider';
import { addFamilyPlan, deleteFamilyPlan, listFamilyPlans, updateFamilyPlan } from './database';
import { FAMILY_MEMBER_TYPES, summarizeFamilyPlans } from './familyRules.mjs';
import { accessibleText } from './accessibilityText.mjs';

const euro = cents => Number(cents || 0).toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });
const parseCents = value => {
  const normalized = String(value || '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, decimals = ''] = normalized.split('.');
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
};
const childLabel = accessibleText;
const planningInputLimit = value => { const label = String(value || '').toLocaleLowerCase('de-AT'); return label.includes('kosten') || label.includes('betrag') || label.includes('eur') || label.includes('euro') ? 12 : 80; };
const Pressable = ({ accessibilityLabel, children, ...props }) => <NativePressable {...props} accessibilityRole="button" accessibilityLabel={accessibilityLabel || childLabel(children)}>{children}</NativePressable>;
const typeLabel = type => FAMILY_MEMBER_TYPES.find(item => item.id === type)?.label || 'Sonstige Person';

function Field({ label, value, onChangeText, placeholder }) {
  const styles = usePanelStyles();
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} maxLength={planningInputLimit(label)} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType="decimal-pad" /></View>;
}

export default function FamilyPlanningPanel({ householdId, financeScope = 'private', ownerUserKey = 'local-device' }) {
  const styles = usePanelStyles();
  const [members, setMembers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [memberType, setMemberType] = useState('child');
  const [monthlyFood, setMonthlyFood] = useState('');
  const [monthlyCare, setMonthlyCare] = useState('');
  const [annualEducation, setAnnualEducation] = useState('');
  const [annualHealth, setAnnualHealth] = useState('');
  const [annualActivities, setAnnualActivities] = useState('');
  const [issue, setIssue] = useState(null);

  async function refresh() {
    if (!householdId) return;
    try { setMembers(await listFamilyPlans(householdId, financeScope, ownerUserKey)); setIssue(null); } catch (error) { setIssue(error.message || 'Familienplanung konnte nicht geladen werden.'); }
  }
  useEffect(() => { refresh(); }, [householdId, financeScope, ownerUserKey]);

  const summary = useMemo(() => summarizeFamilyPlans(members.map(member => ({ name: member.name, memberType: member.member_type, monthlyFoodCents: member.monthly_food_cents, monthlyCareCents: member.monthly_care_cents, annualEducationCents: member.annual_education_cents, annualHealthCents: member.annual_health_cents, annualActivitiesCents: member.annual_activities_cents }))), [members]);
  function resetForm() { setEditingId(null); setName(''); setMemberType('child'); setMonthlyFood(''); setMonthlyCare(''); setAnnualEducation(''); setAnnualHealth(''); setAnnualActivities(''); }
  function edit(member) { setEditingId(member.id); setName(member.name); setMemberType(member.member_type); setMonthlyFood((member.monthly_food_cents / 100).toFixed(2).replace('.', ',')); setMonthlyCare((member.monthly_care_cents / 100).toFixed(2).replace('.', ',')); setAnnualEducation((member.annual_education_cents / 100).toFixed(2).replace('.', ',')); setAnnualHealth((member.annual_health_cents / 100).toFixed(2).replace('.', ',')); setAnnualActivities((member.annual_activities_cents / 100).toFixed(2).replace('.', ',')); setIssue(null); }
  async function save() {
    const values = { name, memberType, monthlyFoodCents: parseCents(monthlyFood), monthlyCareCents: parseCents(monthlyCare), annualEducationCents: parseCents(annualEducation), annualHealthCents: parseCents(annualHealth), annualActivitiesCents: parseCents(annualActivities) };
    if ([values.monthlyFoodCents, values.monthlyCareCents, values.annualEducationCents, values.annualHealthCents, values.annualActivitiesCents].some(value => value === null)) return setIssue('Bitte in jedem Kostenfeld einen gültigen Betrag eingeben oder 0 eintragen.');
    try { if (editingId) await updateFamilyPlan(householdId, editingId, { ...values, financeScope, ownerUserKey }); else await addFamilyPlan(householdId, { ...values, financeScope, ownerUserKey }); resetForm(); await refresh(); } catch (error) { setIssue(error.message || 'Familienplan konnte nicht gespeichert werden.'); }
  }
  function confirmDelete(member) {
    Alert.alert('Familienplan entfernen', `„${member.name}“ und seine Planwerte entfernen? Bereits erfasste Buchungen bleiben unverändert.`, [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Entfernen', style: 'destructive', onPress: async () => { try { await deleteFamilyPlan(householdId, member.id, financeScope, ownerUserKey); if (editingId === member.id) resetForm(); await refresh(); } catch (error) { setIssue(error.message || 'Familienplan konnte nicht entfernt werden.'); } } }]);
  }

  return <View style={styles.root}>
    <Text style={styles.heading}>Familienkostenplanung</Text>
    <Text style={styles.note}>Monatliche Lebensmittel- und Betreuungskosten sowie jährliche Bildung, Gesundheit und Aktivitäten werden als Planrücklage zusammengeführt. Es entstehen keine automatischen Buchungen und keine persönlichen Profile.</Text>
    {financeScope === 'shared' && <Text style={styles.warning}>Dieser gemeinsame Plan ist lokal sichtbar. Eine automatische Online-Synchronisierung der Familienplanung ist noch nicht aktiviert.</Text>}
    {issue && <Text style={styles.warning}>{issue}</Text>}
    <View style={styles.info}><Text style={styles.headingSmall}>Gesamtrücklage</Text><Text style={styles.strong}>{euro(summary.monthlyReserveCents)} pro Monat</Text><Text style={styles.note}>{euro(summary.annualCents)} pro Jahr für {members.length} Planung(en).</Text></View>
    <View style={styles.card}>
      <Text style={styles.headingSmall}>{editingId ? 'Familienplan bearbeiten' : 'Familienplan hinzufügen'}</Text>
      <TextInput accessibilityLabel="Familienbezeichnung" style={styles.input} value={name} onChangeText={setName} placeholder="z. B. Kind 1" maxLength={80} />
      <Text style={styles.label}>Personengruppe</Text>
      <View style={styles.chips}>{FAMILY_MEMBER_TYPES.map(item => <Pressable key={item.id} accessibilityLabel={item.label} accessibilityState={{ selected: memberType === item.id }} style={[styles.chip, memberType === item.id && styles.selected]} onPress={() => setMemberType(item.id)}><Text style={memberType === item.id ? styles.selectedText : undefined}>{item.label}</Text></Pressable>)}</View>
      <Field label="Lebensmittel pro Monat (EUR)" value={monthlyFood} onChangeText={setMonthlyFood} placeholder="z. B. 150,00" />
      <Field label="Betreuung / Alltag pro Monat (EUR)" value={monthlyCare} onChangeText={setMonthlyCare} placeholder="z. B. 50,00" />
      <Field label="Bildung / Schule pro Jahr (EUR)" value={annualEducation} onChangeText={setAnnualEducation} placeholder="z. B. 240,00" />
      <Field label="Gesundheit pro Jahr (EUR)" value={annualHealth} onChangeText={setAnnualHealth} placeholder="z. B. 120,00" />
      <Field label="Aktivitäten / Kleidung pro Jahr (EUR)" value={annualActivities} onChangeText={setAnnualActivities} placeholder="z. B. 360,00" />
      <Pressable accessibilityLabel={editingId ? 'Familienplan speichern' : 'Familienplan hinzufügen'} style={styles.button} onPress={save}><Text style={styles.buttonText}>{editingId ? 'Änderungen speichern' : 'Familienplan speichern'}</Text></Pressable>
      {editingId && <Pressable accessibilityLabel="Familienplanbearbeitung abbrechen" style={styles.secondary} onPress={resetForm}><Text>Bearbeitung abbrechen</Text></Pressable>}
    </View>
    <View style={styles.card}><Text style={styles.headingSmall}>Gespeicherte Pläne</Text>{members.length ? members.map(member => <View style={styles.card} key={member.id}><View style={styles.row}><Text style={styles.strong}>{member.name}</Text><Text style={styles.note}>{typeLabel(member.member_type)}</Text></View><Text style={styles.note}>Rücklage: {euro(summary.members.find(item => item.name === member.name && item.memberType === member.member_type)?.monthlyReserveCents || 0)} / Monat</Text><View style={styles.row}><Pressable accessibilityLabel={`${member.name} bearbeiten`} onPress={() => edit(member)}><Text style={styles.link}>Bearbeiten</Text></Pressable><Pressable accessibilityLabel={`${member.name} entfernen`} onPress={() => confirmDelete(member)}><Text style={styles.link}>Entfernen</Text></Pressable></View></View>) : <Text style={styles.note}>Noch kein Familienplan gespeichert.</Text>}</View>
  </View>;
}
