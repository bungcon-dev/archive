const normalized = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const artistKey = (value, fromDiscogs = false) => {
  const key = normalized(value);
  return fromDiscogs ? key.replace(/\s+\(\d+\)(?=\s*(?:,|$))/g, '') : key;
};
const recordKey = (title, artist) => title && artist ? JSON.stringify([title, artist]) : '';
const catalogKey = value => {
  const key = normalized(value).replace(/[^\p{L}\p{N}]/gu, '');
  return key === 'none' ? '' : key;
};
const archiveFormats = new Map([['vinyl', 'VINYL'], ['cd', 'CD'], ['cassette', 'CASSETTE']]);

export function indexArchiveRecords(records) {
  const index = new Map();
  for (const record of records) {
    if (record.status !== 'OWNED') continue;
    const key = recordKey(normalized(record.title), artistKey(record.artist));
    if (!key) continue;
    const group = index.get(key) ?? [];
    group.push({format: record.format, catalog: catalogKey(record.catalogNumber), year: Number(record.year) || null});
    index.set(key, group);
  }
  return index;
}

export function findArchiveCandidates(item, index) {
  const key = recordKey(normalized(item.title), artistKey(item.artist, true));
  const group = index.get(key) ?? [];
  const formats = new Set(item.formats.map(value => archiveFormats.get(normalized(value))).filter(Boolean));
  const catalogs = new Set(item.catalogNumbers.map(catalogKey).filter(Boolean));
  const year = Number(item.year) || null;
  let catalog = 0;
  let basic = 0;
  for (const record of group) {
    if (!formats.has(record.format)) continue;
    if (catalogs.size && record.catalog) {
      if (catalogs.has(record.catalog)) catalog++;
      continue;
    }
    if (!record.year || !year || record.year === year) basic++;
  }
  return {catalog, basic};
}

export function discogsReleaseLink(releaseId) {
  return Number.isSafeInteger(releaseId) && releaseId > 0 ? `https://www.discogs.com/release/${releaseId}` : null;
}

const errorKeys = new Set(['discogs.notConfigured', 'discogs.credentials', 'discogs.rateLimit', 'discogs.unavailable', 'discogs.invalidPage']);
export function discogsErrorKey(error) {
  return errorKeys.has(error?.message) ? error.message : 'discogs.unavailable';
}

// Retain a fetched page only while the admin has it open, for at most 15 minutes.
export const COLLECTION_VIEW_TTL_MS = 15 * 60 * 1000;
