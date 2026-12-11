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
