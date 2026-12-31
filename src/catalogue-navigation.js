const recordKey = /^(?:sample-)?[1-9]\d{0,15}$/;

export function catalogueView(url) {
  const {searchParams} = new URL(url);
  const status = searchParams.get('shelf') === 'wanted' ? 'WANTED' : 'OWNED';
  const menu = searchParams.get('menu') === '1';
  const record = searchParams.get('record');
  return {status, menu, record: !menu && recordKey.test(record ?? '') ? record : null};
}

export function catalogueUrl(current, {status, menu, record}) {
  const url = new URL(current);
  for (const key of ['shelf', 'menu', 'record']) url.searchParams.delete(key);
  if (status === 'WANTED') url.searchParams.set('shelf', 'wanted');
  if (menu) url.searchParams.set('menu', '1');
  else if (recordKey.test(record ?? '')) url.searchParams.set('record', record);
  return url;
}
