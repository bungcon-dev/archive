import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRecordForm, recordPayload, validReleaseDate} from '../src/manual-entry.js';
import {messages} from '../src/i18n/core.js';

test('manual create defaults to owned black vinyl and needs no cover or metadata',()=>{
  const payload=recordPayload({...createRecordForm(),title:'  Blue  ',artist:'Artist'});
  assert.equal(payload.title,'Blue');assert.equal(payload.artist,'Artist');
  assert.equal(payload.format,'VINYL');assert.equal(payload.status,'OWNED');assert.equal(payload.vinylColor,'#171815');
  assert.equal(payload.coverUrl,'');assert.equal(payload.year,null);
});
test('partial dates and real calendar days are accepted without inventing missing parts',()=>{
  for(const date of ['', '1984','1984-06','1984-02-29','2200-12-31']) assert.ok(validReleaseDate(date),date);
  for(const date of ['1799','1984-00','1984-02-30','1983-02-29','1984-13','1984-3','1984-07-00','today']) assert.ok(!validReleaseDate(date),date);
  const form=createRecordForm({year:1984});assert.equal(form.releaseDetails.released,'1984');
  form.releaseDetails.released=' 1984-06 ';const payload=recordPayload(form);
  assert.equal(payload.year,1984);assert.equal(payload.releaseDetails.released,'1984-06');
});
test('editing a legacy release keeps existing art, appearance and collection information',()=>{
  const old={id:89,title:'Album',artist:'Artist',format:'VINYL',status:'WANTED',year:1971,condition:'Other',location:'Crate A',notes:'Keep me',coverUrl:'/api/covers/one.jpg',sourceReleaseId:'legacy',createdAt:'ignored',vinylColor:'#B23333',vinylFinish:'TRANSLUCENT',vinylPattern:'SPLATTER',vinylPatternColors:['#AAAAAA'],vinylPatternDensity:.5,vinylPatternScale:1,vinylPatternOpacity:.5,vinylPatternSeed:12,vinylLabel:{mode:'CUSTOM',titleSource:'CUSTOM',titleText:'Keep label'}};
  const form=createRecordForm(old);form.title='Updated';form.releaseDetails.tracklist='A1 First\nA2 Second';
  const data=recordPayload(form);
  for(const key of ['format','status','year','condition','location','notes','coverUrl','vinylColor','vinylFinish','vinylPattern','vinylPatternDensity','vinylPatternScale','vinylPatternOpacity','vinylPatternSeed']) assert.equal(data[key],old[key],key);
  assert.deepEqual(data.vinylPatternColors,old.vinylPatternColors);assert.equal(data.vinylLabel.titleText,'Keep label');assert.equal(data.releaseDetails.tracklist,'A1 First\nA2 Second');
  for(const key of ['id','sourceReleaseId','createdAt'])assert.ok(!(key in data),key);
});
test('editor has no provider calls and existing archive list search is still present',()=>{
  const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');
  assert.doesNotMatch(main,/musicbrainz|discogs|coverartarchive|\/api\/admin\/catalog|AlbumSearch/i);assert.match(main,/type="search"/);assert.match(main,/\/api\/covers/);
  for(const key of ['tracklist','credits','companies'])for(const locale of ['ko','ja','en'])assert.ok(messages[locale]['main.'+key],key);
});
