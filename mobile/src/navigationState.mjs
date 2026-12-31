const MAIN_TABS = Object.freeze({
  overview: 'overview',
  finances: 'finances',
  shared: 'finances',
  entry: 'capture',
  planning: 'planning',
  pets: 'planning',
});

export function mainTabForPage(page) {
  if (typeof page !== 'string' || !page) return 'overview';
  return MAIN_TABS[page] ?? 'more';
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
