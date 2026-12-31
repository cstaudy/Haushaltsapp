export const HOME_MODULES = Object.freeze([
  Object.freeze({ key: 'accounts', label: 'Kontostände', description: 'Erfasste Konten und verfügbares Kontogeld', defaultEnabled: true }),
  Object.freeze({ key: 'loans', label: 'Kreditentwicklung', description: 'Restschuld, Tilgung und voraussichtliche Zinskosten', defaultEnabled: false }),
  Object.freeze({ key: 'fixed', label: 'Fällige Zahlungen', description: 'Offene Fixkosten und regelmäßige Abbuchungen', defaultEnabled: true }),
  Object.freeze({ key: 'budgets', label: 'Budgets', description: 'Verbleibende Budgets im gewählten Zeitraum', defaultEnabled: false }),
  Object.freeze({ key: 'goals', label: 'Sparziele und Rücklagen', description: 'Tatsächliche Einzahlungen, getrennt von Ausgaben', defaultEnabled: false }),
  Object.freeze({ key: 'journal', label: 'Letzte Buchungen', description: 'Die zuletzt erfassten Einnahmen und Ausgaben', defaultEnabled: true }),
  Object.freeze({ key: 'analysis', label: 'Finanzverlauf', description: 'Einnahmen, Ausgaben und Kategorien im Zeitraum', defaultEnabled: false }),
  Object.freeze({ key: 'pets', label: 'Haustierplanung', description: 'Monatliche Rücklage aus der Planung', defaultEnabled: false }),
]);

export const DEFAULT_HOME_MODULE_ENABLED = Object.freeze(Object.fromEntries(HOME_MODULES.map(module => [module.key, Number(module.defaultEnabled)])));

const KEYS = HOME_MODULES.map(module => module.key);
const DEFAULT_ORDER = Object.freeze(KEYS.slice());

export function defaultHomeModuleOrder() {
  return DEFAULT_ORDER.slice();
}

export function isHomeModuleEnabledByDefault(key) {
  return Boolean(DEFAULT_HOME_MODULE_ENABLED[key]);
}

export function normalizeHomeModuleOrder(value) {
  const input = Array.isArray(value) ? value : [];
  const valid = input.filter(key => KEYS.includes(key));
  return [...new Set([...valid, ...DEFAULT_ORDER])];
}

export function moveHomeModule(order, key, direction) {
  const normalized = normalizeHomeModuleOrder(order);
  const index = normalized.indexOf(key);
  if (index < 0) return normalized;
  const nextIndex = direction === 'up' ? index - 1 : index + 1;
  if (nextIndex < 0 || nextIndex >= normalized.length) return normalized;
  const next = normalized.slice();
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

export function moveHomeModuleBefore(order, draggedKey, targetKey) {
  const normalized = normalizeHomeModuleOrder(order);
  if (draggedKey === targetKey || !normalized.includes(draggedKey) || !normalized.includes(targetKey)) return normalized;
  const next = normalized.filter(key => key !== draggedKey);
  next.splice(next.indexOf(targetKey), 0, draggedKey);
  return next;
}
