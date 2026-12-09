const collectText = value => {
  if (value === null || value === undefined || typeof value === 'boolean') return [];
  if (typeof value === 'string' || typeof value === 'number') return [String(value)];
  if (Array.isArray(value)) return value.flatMap(collectText);
  return value?.props?.children ? collectText(value.props.children) : [];
};

export function accessibleText(children, fallback = 'action') {
  const label = collectText(children).join(' ').replace(/\s+/g, ' ').trim();
  return label || fallback;
}
