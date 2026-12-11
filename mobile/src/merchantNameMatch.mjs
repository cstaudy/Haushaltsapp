const exactName = value => String(value || '').trim().toLocaleLowerCase('de-AT');

export function normalizeMerchantMatchKey(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/ä/gi, 'ae')
    .replace(/ö/gi, 'oe')
    .replace(/ü/gi, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('de-AT')
    .replace(/[^a-z0-9]+/g, '');
}

/** Match only normalized equality. Ambiguous OCR variants stay unlinked. */
export function resolveMerchantNameMatch(name, candidates) {
  const key = normalizeMerchantMatchKey(name);
  if (!key || key.length < 2 || !Array.isArray(candidates)) return null;

  const valid = candidates.filter(row => Number.isSafeInteger(row?.id) && row.id > 0 && typeof row.name === 'string');
  const exact = valid.filter(row => exactName(row.name) === exactName(name));
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;

  const normalized = valid.filter(row => normalizeMerchantMatchKey(row.name) === key);
  return normalized.length === 1 ? normalized[0] : null;
}
