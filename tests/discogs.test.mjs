import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locales, translate} from '../src/i18n/core.js';
import {discogsErrorKey, discogsReleaseLink, findArchiveCandidates, indexArchiveRecords, COLLECTION_VIEW_TTL_MS} from '../src/discogs/collection.js';

const record = {title: '夜の音楽', artist: 'Artist', status: 'OWNED', format: 'VINYL', catalogNumber: ' ABC−001 ', year: 1985};
const release = {title: '夜の音楽', artist: 'Artist (2)', formats: ['Vinyl'], catalogNumbers: ['ＡＢＣ-００１'], year: 1985};
const find = (item, records) => findArchiveCandidates(item, indexArchiveRecords(records));

test('read-only matching handles Discogs artist disambiguation and typographic catalogue variants', () => {
  assert.deepEqual(find(release, [record]), {catalog: 1, basic: 0});
  assert.deepEqual(find(release, [record, {...record, catalogNumber: ''}]), {catalog: 1, basic: 1});
  assert.deepEqual(find({...release, catalogNumbers: ['none']}, [record]), {catalog: 0, basic: 1});
});

test('wish-list entries, other formats, and conflicting catalog numbers are not candidates', () => {
  assert.deepEqual(find(release, [
    {...record, status: 'WANTED'}, {...record, format: 'CD'}, {...record, catalogNumber: 'ABC-002'},
    {...record, artist: 'Someone else'}, {...record, title: 'Different Title'},
  ]), {catalog: 0, basic: 0});
  assert.deepEqual(find({...release, formats: ['File']}, [record]), {catalog: 0, basic: 0});
});

test('when there is no catalogue match, different known release years are not basic candidates', () => {
  assert.deepEqual(find({...release, catalogNumbers: []}, [{...record, year: 2021}]), {catalog: 0, basic: 0});
  assert.deepEqual(find({...release, year: null, catalogNumbers: []}, [record]), {catalog: 0, basic: 1});
});

test('links always point to an exact Discogs release and cannot take an API-provided URL', () => {
  assert.equal(discogsReleaseLink(42), 'https://www.discogs.com/release/42');
  for (const value of ['42', -1, 0, Infinity, 'https://example.test', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(discogsReleaseLink(value), null);
  }
});

test('Discogs errors never display server detail or credentials and can be translated in each locale', () => {
  assert.equal(discogsErrorKey(new Error('private provider details')), 'discogs.unavailable');
  for (const key of ['notConfigured', 'credentials', 'rateLimit', 'invalidPage', 'unavailable']) {
    const errorKey = discogsErrorKey(new Error(`discogs.${key}`));
    assert.equal(errorKey, `discogs.${key}`);
    for (const locale of locales) assert.notEqual(translate(locale, errorKey), errorKey);
  }
});

test('the collection screen only makes an admin GET, uses no client storage and has exact source credit', () => {
  const code = readFileSync(new URL('../src/discogs/DiscogsCollection.jsx', import.meta.url), 'utf8');
  assert.match(code, /api\(`\/api\/admin\/discogs\/collection\?page=\$\{page\}`, \{signal: request.signal, cache: 'no-store'\}\)/);
  assert.doesNotMatch(code, /localStorage|sessionStorage|indexedDB|\/api\/records|nofollow/);
  assert.match(code, /Data provided by Discogs\./);
  assert.equal(COLLECTION_VIEW_TTL_MS, 900000);
});
