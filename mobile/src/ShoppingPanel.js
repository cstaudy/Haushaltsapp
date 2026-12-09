import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable as NativePressable, TextInput, View } from 'react-native';
import { ThemeText as Text, usePanelStyles } from './ThemeProvider';
import { addShoppingItem, deleteShoppingItem, listShoppingItems, toggleShoppingItem } from './database';
import { accessibleText } from './accessibilityText.mjs';

const euro = cents => Number(cents || 0).toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });
const parseCents = value => {
  const normalized = String(value || '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, decimals = ''] = normalized.split('.');
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
};
const childLabel = accessibleText;
const Pressable = ({ accessibilityLabel, children, ...props }) => <NativePressable {...props} accessibilityRole="button" accessibilityLabel={accessibilityLabel || childLabel(children)}>{children}</NativePressable>;

export default function ShoppingPanel({ householdId }) {
  const styles = usePanelStyles();
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [estimated, setEstimated] = useState('');
  const [issue, setIssue] = useState(null);

  async function refresh() {
    if (!householdId) return;
    try { setItems(await listShoppingItems(householdId)); setIssue(null); } catch (error) { setIssue(error.message || 'Einkaufsliste konnte nicht geladen werden.'); }
  }
  useEffect(() => { refresh(); }, [householdId]);

  const openItems = useMemo(() => items.filter(item => !item.purchased), [items]);
  const openEstimate = useMemo(() => openItems.reduce((sum, item) => sum + Number(item.estimated_cents || 0), 0), [openItems]);

  async function save() {
    const cents = parseCents(estimated);
    if (!name.trim() || name.trim().length > 120) return setIssue('Bitte einen Artikelnamen mit höchstens 120 Zeichen eingeben.');
    if (cents === null) return setIssue('Bitte einen gültigen Schätzwert in Euro eingeben oder das Feld leer lassen.');
    try { await addShoppingItem(householdId, { name, quantity, estimatedCents: cents }); setName(''); setQuantity(''); setEstimated(''); await refresh(); } catch (error) { setIssue(error.message || 'Artikel konnte nicht gespeichert werden.'); }
  }
  function confirmDelete(item) {
    Alert.alert('Artikel entfernen', `„${item.name}“ dauerhaft aus der Einkaufsliste entfernen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: async () => { try { await deleteShoppingItem(householdId, item.id); await refresh(); } catch (error) { setIssue(error.message || 'Artikel konnte nicht entfernt werden.'); } } },
    ]);
  }
  async function setPurchased(item, value) {
    try { await toggleShoppingItem(householdId, item.id, value); await refresh(); } catch (error) { setIssue(error.message || 'Artikelstatus konnte nicht gespeichert werden.'); }
  }

  return <View style={styles.root}>
    <Text style={styles.heading}>Einkaufsliste</Text>
    <Text style={styles.note}>Artikel, Mengen und optionale Schätzwerte bleiben im gewählten Haushalt lokal gespeichert. Sie erzeugen keine Buchung und sind noch nicht Teil der gemeinsamen Online-Synchronisierung.</Text>
    {issue && <Text style={styles.warning}>{issue}</Text>}
    <View style={styles.info}><Text style={styles.headingSmall}>Offen: {openItems.length} Artikel</Text><Text style={styles.strong}>Geschätzter Rest: {euro(openEstimate)}</Text><Text style={styles.note}>Der Schätzwert dient nur der Planung und wird nicht vom Kontostand abgezogen.</Text></View>
    <View style={styles.card}>
      <Text style={styles.headingSmall}>Artikel hinzufügen</Text>
      <TextInput testID="shopping-input-name" accessibilityLabel="Artikelname" style={styles.input} value={name} onChangeText={setName} placeholder="z. B. Hafermilch" maxLength={120} />
      <TextInput testID="shopping-input-quantity" accessibilityLabel="Menge des Einkaufsartikels" style={styles.input} value={quantity} onChangeText={setQuantity} placeholder="z. B. 2 Packungen" maxLength={60} />
      <TextInput testID="shopping-input-estimated" accessibilityLabel="Geschätzter Artikelpreis in Euro" style={styles.input} value={estimated} onChangeText={setEstimated} placeholder="Schätzwert (optional)" keyboardType="decimal-pad" />
      <Pressable testID="shopping-action-add" accessibilityLabel="Einkaufsartikel hinzufügen" style={styles.button} onPress={save}><Text style={styles.buttonText}>Artikel hinzufügen</Text></Pressable>
    </View>
    <View style={styles.card}>
      <Text style={styles.headingSmall}>Offene Artikel</Text>
      {openItems.length ? openItems.map(item => <View style={styles.line} key={item.id}>
        <Pressable accessibilityLabel={`${item.name} als erledigt markieren`} onPress={() => setPurchased(item, true)} style={{ flex: 1 }}><Text style={styles.strong}>{item.name}</Text><Text style={styles.note}>{item.quantity || 'Menge nicht angegeben'}{item.estimated_cents ? ` · ${euro(item.estimated_cents)}` : ''}</Text></Pressable>
        <Pressable accessibilityLabel={`${item.name} entfernen`} onPress={() => confirmDelete(item)}><Text style={styles.link}>Entfernen</Text></Pressable>
      </View>) : <Text style={styles.note}>Keine offenen Artikel. Füge oben den nächsten Einkauf hinzu.</Text>}
      <Text style={styles.headingSmall}>Erledigt</Text>
      {items.filter(item => item.purchased).length ? items.filter(item => item.purchased).map(item => <View style={styles.line} key={item.id}>
        <Pressable accessibilityLabel={`${item.name} wieder als offen markieren`} onPress={() => setPurchased(item, false)} style={{ flex: 1 }}><Text style={[styles.strong, { textDecorationLine: 'line-through' }]}>{item.name}</Text><Text style={styles.note}>{item.quantity || 'Menge nicht angegeben'}</Text></Pressable>
        <Pressable accessibilityLabel={`${item.name} entfernen`} onPress={() => confirmDelete(item)}><Text style={styles.link}>Entfernen</Text></Pressable>
      </View>) : <Text style={styles.note}>Noch keine erledigten Artikel.</Text>}
    </View>
  </View>;
}
