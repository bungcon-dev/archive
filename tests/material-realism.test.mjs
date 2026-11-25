import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {appearanceStyle} from '../src/vinyl/appearance.js';
const source=f=>readFileSync(new URL('../src/vinyl/'+f,import.meta.url),'utf8');
test('black groove contrast is half v1 and bright or transparent PVC is subtler',()=>{
 const black=appearanceStyle({vinylColor:'#171815'}),white=appearanceStyle({vinylColor:'#FFFFFF'});
 assert.equal(Number(black['--vinyl-groove-dark']),.30/2);assert.equal(Number(black['--vinyl-groove-light']),.14/2);
 for(const p of [white,appearanceStyle({vinylFinish:'CLEAR'}),appearanceStyle({vinylFinish:'TRANSLUCENT'})])assert.ok(Number(p['--vinyl-groove-dark'])<Number(black['--vinyl-groove-dark']));
 assert.ok(Number(white['--vinyl-groove-light'])<.23/2);
});
test('new depth/sheen stay bounded without changing original material alpha',()=>{
 for(const vinylColor of ['#FFFFFF','#171815','#00A86B','#8D63D9'])for(const vinylFinish of ['OPAQUE','TRANSLUCENT','CLEAR']){
 const s=appearanceStyle({vinylColor,vinylFinish});for(const k of ['--vinyl-depth-alpha','--vinyl-groove-sheen'])assert.ok(+s[k]>0&&+s[k]<.1);
 assert.equal(s.opacity,undefined);assert.equal(s.filter,undefined);assert.equal(s['--label-paper'],undefined);
 }
 assert.equal(appearanceStyle({vinylColor:'#FFFFFF',vinylFinish:'CLEAR'})['--vinyl-material-alpha'],'0.200');
});
test('depth follows the body while directional groove lighting is outside spin',()=>{
 const s=source('VinylSurface.jsx');assert.ok(s.indexOf('vinyl-disc-body')<s.indexOf('vinyl-disc-depth'));
 assert.ok(s.indexOf('vinyl-disc-depth')<s.indexOf('<VinylPattern'));
 assert.ok(s.indexOf('<VinylLabel')<s.indexOf('vinyl-disc-groove-light'));
 assert.match(s,/<\/div>\s*<div className="vinyl-disc-light-shade"/);
});
test('surface enhancement has no external textures, blur filters or frame loops',()=>{
 const css=source('vinyl.css');assert.doesNotMatch(css,/url\(|filter:|backdrop-filter:/);
 assert.match(css,/mask-composite:intersect/);assert.match(css,/prefers-reduced-motion:reduce/);
 assert.doesNotMatch(source('VinylSurface.jsx'),/Math\.random|requestAnimationFrame|setInterval/);
});
