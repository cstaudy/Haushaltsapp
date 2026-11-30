const USER_KEY = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,159}$/;

export function normalizeModuleUserKey(value) {
  if (value === undefined || value === null || value === '') return 'local-device';
  const key = String(value);
  if (!USER_KEY.test(key)) throw new Error('Ungültige Kennung für persönliche Startseiteneinstellungen');
  return key;
}

export function modulePreferenceScope(householdId, userKey = 'local-device') {
  if (!Number.isSafeInteger(householdId) || householdId <= 0) throw new Error('Haushalt für Startseiteneinstellungen ungültig');
  return Object.freeze({ householdId, userKey: normalizeModuleUserKey(userKey) });
}

export function mergeLegacyModuleRows(personalRows, legacyRows, userKey = 'local-device') {
  const key = normalizeModuleUserKey(userKey);
  if (personalRows.length) return personalRows.slice();
  if (key !== 'local-device') return [];
  return legacyRows.map(row => ({ ...row, user_key: key }));
}
