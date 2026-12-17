import assert from 'node:assert/strict';
import test from 'node:test';
import {pagesContentSecurityPolicy, pagesRecordsEndpoint} from '../scripts/pages-policy.mjs';
import {verifyPagesFiles} from '../scripts/verify-pages.mjs';
import {loadPagesRecords, previewCopy, previewRecords} from '../src/pages-preview.js';

const origin = 'https://some-tunnel-123.trycloudflare.com';
const endpoint = `${origin}/api/records`;
const response = payload => Response.json(payload);

async function expectDemo(fetchRecords, status) {
  const result = await loadPagesRecords(endpoint, {fetchRecords});
  assert.equal(result.status, status);
  assert.equal(result.records, previewRecords);
}

test('Pages accepts only the complete lowercase HTTPS tunnel origin', () => {
  assert.equal(pagesRecordsEndpoint(origin), endpoint);
  for (const bad of [undefined, null, 123, '', 'https://localhost', 'https://127.0.0.1', '/api/records', '//some-tunnel-123.trycloudflare.com',
    'http://some-tunnel-123.trycloudflare.com', 'https://Some-tunnel-123.trycloudflare.com', 'https://trycloudflare.com',
    'https://sub.some-tunnel-123.trycloudflare.com', 'https://.trycloudflare.com', 'https://some_tunnel.trycloudflare.com',
    'https://user:password@some-tunnel-123.trycloudflare.com', 'https://%73ome-tunnel-123.trycloudflare.com',
    `${origin}:443`, `${origin}/`, `${origin}/api/records`, `${origin}?q=x`, `${origin}#hash`, `${origin}.`, `${origin}.example.com`,
    ` ${origin}`, `${origin}\n`, `${origin}\r\n`, `${origin}\t`, `${origin}\\evil`, `${origin}; https://example.com`]) {
    assert.equal(pagesRecordsEndpoint(bad), '', JSON.stringify(bad));
  }
});

test('an unset or invalid origin shows demos and does not fetch', async () => {
  let calls = 0;
  for (const value of [undefined, 'https://localhost:8080', `${origin}/`]) {
    assert.deepEqual(await loadPagesRecords(pagesRecordsEndpoint(value), {fetchRecords:() => {calls++;}}), {status:'unconfigured', records:previewRecords});
  }
  assert.equal(calls, 0);
});

test('Pages fetches only the exact records URL, once, with no credentials or redirect', async () => {
  let calls = 0;
  const fixture = {id:42, title:'A public record', artist:'A public artist', format:'VINYL', status:'OWNED', year:1999, genre:'Jazz', vinylColor:'#112233',
    notes:'private', location:'private shelf', coverUrl:'/api/covers/fixture', sourceUrl:'https://example.com', vinylLabel:{mode:'IMAGE', imageUrl:'/api/labels/fixture'}};
  const result = await loadPagesRecords(endpoint, {fetchRecords:async (url, options) => {
    calls++;
    assert.equal(url, endpoint);
    const {signal, ...policy} = options;
    assert.equal(signal.aborted, false);
    assert.deepEqual(policy, {method:'GET', mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'});
    return response([fixture]);
  }});
  assert.equal(calls, 1);
  assert.equal(result.status, 'live');
  assert.equal(result.records[0].title, fixture.title);
  assert.equal(result.records[0].genre, 'Jazz');
  assert.equal(result.records[0].vinylColor, '#112233');
  for (const field of ['notes','location','coverUrl','sourceUrl','vinylLabel']) assert.equal(field in result.records[0], false);
  assert.notEqual(result.records, previewRecords);
});

test('Pages distinguishes an empty catalogue from transport errors and invalid records', async () => {
  await expectDemo(async () => response([]), 'empty');
  for (const fetch of [async () => new Response(null,{status:502}), async () => {throw new TypeError('CORS/network');},
    async () => new Response('not JSON'), async () => response(null), async () => response({records:[]}), async () => response([{id:1}])]) {
    await expectDemo(fetch, 'unavailable');
  }
});

function waitForAbort(signal) {
  return new Promise((resolve,reject) => {
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener('abort', () => reject(signal.reason), {once:true});
  });
}

test('the deadline covers both the request and a stalled JSON body', async () => {
  for (const fetchRecords of [(_url,{signal}) => waitForAbort(signal), async (_url,{signal}) => ({ok:true,json:() => waitForAbort(signal)})]) {
    const result = await loadPagesRecords(endpoint, {timeoutMs:10, fetchRecords});
    assert.deepEqual(result, {status:'unavailable',records:previewRecords});
  }
});

test('unmount cancellation aborts the public request', async () => {
  const request = new AbortController();
  const pending = loadPagesRecords(endpoint, {signal:request.signal, fetchRecords:(_url,{signal}) => waitForAbort(signal)});
  request.abort();
  assert.deepEqual(await pending, {status:'unavailable',records:previewRecords});
});

test('all three translations distinguish demo states from the read-only public catalogue', () => {
  for (const locale of ['ko','ja','en']) {
    const copy = previewCopy[locale];
    assert.deepEqual(Object.keys(copy), ['unconfigured','loading','unavailable','empty','live']);
    assert.equal(new Set(Object.values(copy)).size, 5);
    for (const key of ['unconfigured','loading','unavailable','empty']) assert.match(copy[key], /예시|サンプル|sample/);
    assert.doesNotMatch(copy.live, /예시|サンプル|sample/);
  }
});

function artifact(api, bundle = api ? `fetch(${JSON.stringify(api)})` : '') {
  const policy = pagesContentSecurityPolicy(api).replaceAll("'", '&#39;');
  return new Map([['index.html',`<meta http-equiv="Content-Security-Policy" content="${policy}"><script src="/archive/assets/app.js"></script>`],['assets/app.js',bundle]]);
}

test('artifact checks allow one literal public endpoint only with its exact CSP', () => {
  assert.doesNotThrow(() => verifyPagesFiles(artifact(''), ''));
  assert.doesNotThrow(() => verifyPagesFiles(artifact(endpoint), endpoint));
  assert.throws(() => verifyPagesFiles(artifact(''), endpoint), /CSP/);
  assert.throws(() => verifyPagesFiles(artifact(origin), endpoint), /CSP/);
  assert.throws(() => verifyPagesFiles(artifact(endpoint, ''), endpoint), /only the configured/);
  assert.throws(() => verifyPagesFiles(artifact(endpoint, `fetch("${endpoint}");fetch("${endpoint}")`), endpoint), /only the configured/);
  for (const code of [`fetch("${endpoint}/nested")`, `fetch("${endpoint}?extra=value")`, `fetch("/api/records")`, `fetch("/api/admin/session")`,
    `fetch("/api/covers/a.jpg")`, `fetch("https://another.trycloudflare.com/api/records")`, '"/admin"', 'ARCHIVE_DISCOGS_TOKEN', 'ARCHIVE_ADMIN_PASSWORD', 'headers={Authorization:token}']) {
    assert.throws(() => verifyPagesFiles(artifact(endpoint, code), endpoint), /Unexpected API/, code);
  }
  const withPrivateData = artifact(endpoint).set('data/archive.mv.db', 'fixture');
  assert.throws(() => verifyPagesFiles(withPrivateData, endpoint), /allowlist/);
});
