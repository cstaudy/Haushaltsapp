import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable as NativePressable, TextInput, View } from 'react-native';
import { ThemeText as Text, usePanelStyles } from './ThemeProvider';
import { addVehiclePlan, deleteVehiclePlan, listVehiclePlans, updateVehiclePlan } from './database';
import { summarizeVehiclePlans, VEHICLE_TYPES } from './vehicleRules.mjs';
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
const typeLabel = type => VEHICLE_TYPES.find(item => item.id === type)?.label || 'Sonstiges';

function Field({ label, value, onChangeText, placeholder }) {
  const styles = usePanelStyles();
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} maxLength={planningInputLimit(label)} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType="decimal-pad" /></View>;
}

export default function VehiclePlanningPanel({ householdId, financeScope = 'private', ownerUserKey = 'local-device' }) {
  const styles = usePanelStyles();
  const [vehicles, setVehicles] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [vehicleType, setVehicleType] = useState('car');
  const [monthlyFuel, setMonthlyFuel] = useState('');
  const [annualInsurance, setAnnualInsurance] = useState('');
  const [annualTax, setAnnualTax] = useState('');
  const [annualMaintenance, setAnnualMaintenance] = useState('');
  const [issue, setIssue] = useState(null);

  async function refresh() {
    if (!householdId) return;
    try { setVehicles(await listVehiclePlans(householdId, financeScope, ownerUserKey)); setIssue(null); } catch (error) { setIssue(error.message || 'Fahrzeugplanung konnte nicht geladen werden.'); }
  }
  useEffect(() => { refresh(); }, [householdId, financeScope, ownerUserKey]);

  const summary = useMemo(() => summarizeVehiclePlans(vehicles.map(vehicle => ({ name: vehicle.name, vehicleType: vehicle.vehicle_type, monthlyFuelCents: vehicle.monthly_fuel_cents, annualInsuranceCents: vehicle.annual_insurance_cents, annualTaxCents: vehicle.annual_tax_cents, annualMaintenanceCents: vehicle.annual_maintenance_cents }))), [vehicles]);

  function resetForm() { setEditingId(null); setName(''); setVehicleType('car'); setMonthlyFuel(''); setAnnualInsurance(''); setAnnualTax(''); setAnnualMaintenance(''); }
  function edit(vehicle) { setEditingId(vehicle.id); setName(vehicle.name); setVehicleType(vehicle.vehicle_type); setMonthlyFuel((vehicle.monthly_fuel_cents / 100).toFixed(2).replace('.', ',')); setAnnualInsurance((vehicle.annual_insurance_cents / 100).toFixed(2).replace('.', ',')); setAnnualTax((vehicle.annual_tax_cents / 100).toFixed(2).replace('.', ',')); setAnnualMaintenance((vehicle.annual_maintenance_cents / 100).toFixed(2).replace('.', ',')); setIssue(null); }
  async function save() {
    const values = { name, vehicleType, monthlyFuelCents: parseCents(monthlyFuel), annualInsuranceCents: parseCents(annualInsurance), annualTaxCents: parseCents(annualTax), annualMaintenanceCents: parseCents(annualMaintenance) };
    if ([values.monthlyFuelCents, values.annualInsuranceCents, values.annualTaxCents, values.annualMaintenanceCents].some(value => value === null)) return setIssue('Bitte in jedem Kostenfeld einen gültigen Betrag eingeben oder 0 eintragen.');
    try { if (editingId) await updateVehiclePlan(householdId, editingId, { ...values, financeScope, ownerUserKey }); else await addVehiclePlan(householdId, { ...values, financeScope, ownerUserKey }); resetForm(); await refresh(); } catch (error) { setIssue(error.message || 'Fahrzeugplan konnte nicht gespeichert werden.'); }
  }
  function confirmDelete(vehicle) {
    Alert.alert('Fahrzeugplan entfernen', `„${vehicle.name}“ und seine Planwerte entfernen? Bereits erfasste Buchungen bleiben unverändert.`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: async () => { try { await deleteVehiclePlan(householdId, vehicle.id, financeScope, ownerUserKey); if (editingId === vehicle.id) resetForm(); await refresh(); } catch (error) { setIssue(error.message || 'Fahrzeugplan konnte nicht entfernt werden.'); } } },
    ]);
  }

  return <View style={styles.root}>
    <Text style={styles.heading}>Fahrzeugplanung</Text>
    <Text style={styles.note}>Monatliche Kraftstoffkosten und jährliche Versicherung, Steuer sowie Wartung werden zu einer transparenten Rücklage zusammengeführt. Es entstehen keine automatischen Buchungen.</Text>
    {financeScope === 'shared' && <Text style={styles.warning}>Dieser gemeinsame Plan ist lokal sichtbar. Eine automatische Online-Synchronisierung der Fahrzeugplanung ist noch nicht aktiviert.</Text>}
    {issue && <Text style={styles.warning}>{issue}</Text>}
    <View style={styles.info}><Text style={styles.headingSmall}>Gesamtrücklage</Text><Text style={styles.strong}>{euro(summary.monthlyReserveCents)} pro Monat</Text><Text style={styles.note}>{euro(summary.annualCents)} pro Jahr für {vehicles.length} Fahrzeug(e).</Text></View>
    <View style={styles.card}>
      <Text style={styles.headingSmall}>{editingId ? 'Fahrzeugplan bearbeiten' : 'Fahrzeug hinzufügen'}</Text>
      <TextInput accessibilityLabel="Fahrzeugname" style={styles.input} value={name} onChangeText={setName} placeholder="z. B. Familienauto" maxLength={80} />
      <Text style={styles.label}>Fahrzeugart</Text>
      <View style={styles.chips}>{VEHICLE_TYPES.map(item => <Pressable key={item.id} accessibilityLabel={item.label} accessibilityState={{ selected: vehicleType === item.id }} style={[styles.chip, vehicleType === item.id && styles.selected]} onPress={() => setVehicleType(item.id)}><Text style={vehicleType === item.id ? styles.selectedText : undefined}>{item.label}</Text></Pressable>)}</View>
      <Field label="Kraftstoff / laufende Kosten pro Monat (EUR)" value={monthlyFuel} onChangeText={setMonthlyFuel} placeholder="z. B. 180,00" />
      <Field label="Versicherung pro Jahr (EUR)" value={annualInsurance} onChangeText={setAnnualInsurance} placeholder="z. B. 720,00" />
      <Field label="Steuer / Abgaben pro Jahr (EUR)" value={annualTax} onChangeText={setAnnualTax} placeholder="z. B. 180,00" />
      <Field label="Wartung / Reparaturen pro Jahr (EUR)" value={annualMaintenance} onChangeText={setAnnualMaintenance} placeholder="z. B. 600,00" />
      <Pressable accessibilityLabel={editingId ? 'Fahrzeugplan speichern' : 'Fahrzeug hinzufügen'} style={styles.button} onPress={save}><Text style={styles.buttonText}>{editingId ? 'Änderungen speichern' : 'Fahrzeug speichern'}</Text></Pressable>
      {editingId && <Pressable accessibilityLabel="Fahrzeugbearbeitung abbrechen" style={styles.secondary} onPress={resetForm}><Text>Bearbeitung abbrechen</Text></Pressable>}
    </View>
    <View style={styles.card}>
      <Text style={styles.headingSmall}>Gespeicherte Fahrzeuge</Text>
      {vehicles.length ? vehicles.map(vehicle => <View style={styles.card} key={vehicle.id}><View style={styles.row}><Text style={styles.strong}>{vehicle.name}</Text><Text style={styles.note}>{typeLabel(vehicle.vehicle_type)}</Text></View><Text style={styles.note}>Rücklage: {euro(summary.vehicles.find(item => item.name === vehicle.name && item.vehicleType === vehicle.vehicle_type)?.monthlyReserveCents || 0)} / Monat</Text><View style={styles.row}><Pressable accessibilityLabel={`${vehicle.name} bearbeiten`} onPress={() => edit(vehicle)}><Text style={styles.link}>Bearbeiten</Text></Pressable><Pressable accessibilityLabel={`${vehicle.name} entfernen`} onPress={() => confirmDelete(vehicle)}><Text style={styles.link}>Entfernen</Text></Pressable></View></View>) : <Text style={styles.note}>Noch kein Fahrzeugplan gespeichert.</Text>}
    </View>
  </View>;
}
