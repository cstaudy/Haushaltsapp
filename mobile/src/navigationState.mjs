const TAB_BY_PAGE = Object.freeze({
  overview: 'overview',
  finances: 'finances',
  shared: 'finances',
  accounts: 'finances',
  analysis: 'finances',
  fixed: 'finances',
  journal: 'finances',
  budgets: 'finances',
  loans: 'finances',
  savings: 'finances',
  setup: 'finances',
  entry: 'capture',
  documents: 'capture',
  planning: 'planning',
  pets: 'planning',
  shopping: 'planning',
  vehicles: 'planning',
  family: 'planning',
  jointplan: 'planning',
  guide: 'more',
});

export function mainTabForPage(page) {
  return TAB_BY_PAGE[page] || 'more';
}

export function resolveNavigation(next, financeScope) {
  if (next === 'private') return { page: 'overview', financeScope: 'private' };
  if (next === 'shared') return { page: 'shared', financeScope: 'shared' };
  if (next === 'overview') return { page: 'overview', financeScope };
  if (next === 'modules') return { page: 'modules2', financeScope };
  if (next === 'finances') return { page: 'finances', financeScope };
  if (next === 'capture') return { page: 'entry', financeScope };
  if (next === 'planning' || next === 'pets') return { page: 'planning', financeScope };
  if (next === 'subscriptions') return { page: 'fixed', financeScope };
  return { page: next, financeScope };
}

export function resolveScopeSelection(page, nextScope) {
  if (nextScope !== 'private' && nextScope !== 'shared') {
    throw new TypeError('Unbekannter Finanzbereich');
  }
  return { page, financeScope: nextScope };
}
