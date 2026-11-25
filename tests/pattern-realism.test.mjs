import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createPatternGeometry as geometry,PATTERN_GEOMETRY_VERSION,PATTERN_GEOMETRY_VERSIONS,MAX_PATTERN_PATHS} from '../src/vinyl/pattern-geometry.js';

const seeds=[0,1,17,123,65537,2147483647];
const types=['SPLATTER','MARBLE'];
// Contour endpoints measure actual geometry, not just its descriptive metadata.
function points(path){return [...path.d.matchAll(/C(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map(m=>[+m[5],+m[6]]);}
function area(path){const p=points(path);return Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2);}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const kinds=paths=>[...new Set(paths.map(p=>p.kind))].sort();

test('hybrid geometry is deterministic, fresh, and responds to each geometry setting',()=>{
 assert.equal(PATTERN_GEOMETRY_VERSION,2);
 for(const type of types)for(const seed of seeds){
  const a=geometry(type,.55,1,seed),b=geometry(type,.55,1,seed);
  assert.deepEqual(a,b);assert.notEqual(a,b);assert.notEqual(a[0],b[0]);
  for(const args of [[type,.75,1,seed],[type,.55,.25,seed],[type,.55,2,seed],[type,.55,1,(seed+1)%2147483648]])assert.notDeepEqual(a,geometry(...args));
  a[0].d='mutated';assert.deepEqual(geometry(type,.55,1,seed),b);
 }
});

test('marble has broad masses, medium flows and fine veins with a real area hierarchy',()=>{
 for(const seed of seeds)for(const scale of [.25,1,2]){
  const paths=geometry('MARBLE',.7,scale,seed);
  assert.deepEqual(kinds(paths),['boundary','flow','region','vein']);
  const regions=paths.filter(p=>p.kind==='region'),flows=paths.filter(p=>p.kind==='flow'),veins=paths.filter(p=>p.kind==='vein');
  const masses=regions.map(area);
  assert.ok(mean(masses)>mean(flows.map(area))*4,'broad folded PVC, not equally weighted ribbons');
  assert.ok(mean(flows.map(area))>mean(veins.map(area))*4,'multiple spatial scales must be visible');
  assert.ok(Math.max(...masses)>Math.min(...masses)*1.3,'regions must be irregularly sized');
  assert.ok(Math.min(...masses)>1500*scale,'major regions must remain broad');
  for(const region of regions){const edges=paths.filter(p=>p.kind==='boundary'&&p.slot===region.slot);assert.equal(edges.length,2);assert.ok(edges.every(p=>p.opacity<region.opacity&&area(p)<area(region)*.2));assert.notEqual(edges[0].d,edges[1].d);assert.notEqual(edges[0].opacity,edges[1].opacity);}
 }
});

test('density monotonically adds detail and all supported palettes retain coverage',()=>{
 for(const type of types)for(const seed of seeds){
  let prior=0;
  for(const density of [.01,.1,.25,.5,.75,1]){const paths=geometry(type,density,1,seed);assert.ok(paths.length>prior);prior=paths.length;
   for(const size of [1,2,3,4])assert.equal(new Set(paths.map(p=>p.slot%size)).size,size);
  }
 }
});

test('maximum detail is bounded across a seed sweep and extreme scales',()=>{
 const sweep=[...seeds,...Array.from({length:26},(_,i)=>(i*73856093)%2147483648)];
 for(const type of types)for(const seed of sweep)for(const scale of [.25,1,2]){
  const paths=geometry(type,1,scale,seed);
  assert.ok(paths.length<=MAX_PATTERN_PATHS,`${type} ${seed}: path budget`);
  assert.ok(JSON.stringify(paths).length<700000,`${type} ${seed}: serialization budget`);
  for(const p of paths){assert.match(p.d,/^M.*C.*Z$/);assert.ok(p.opacity>0&&p.opacity<=1);assert.ok(Number.isInteger(p.slot)&&p.slot>=0);assert.doesNotMatch(p.d,/NaN|Infinity/);assert.ok(p.d.match(/-?\d+(?:\.\d+)?/g).every(n=>Math.abs(Number(n))<2048));}
 }
});

test('soft boundaries use bounded transparent contours without filters or uniform strokes',()=>{
 const renderer=readFileSync(new URL('../src/vinyl/VinylPattern.jsx',import.meta.url),'utf8');
 assert.match(renderer,/fillOpacity=\{p.opacity\}/);
 assert.match(renderer,/\[type,density,scale,seed\]/);
 assert.doesNotMatch(renderer,/<filter|<image|strokeWidth|strokeOpacity/);
 const generator=readFileSync(new URL('../src/vinyl/pattern-geometry.js',import.meta.url),'utf8');
 assert.doesNotMatch(generator,/Math\.random|fetch\(/);
});

test('marble region coverage and seeded spatial transparency preserve the base PVC',()=>{
 for(const seed of [...seeds,7301]){
  const paths=geometry('MARBLE',1,1.15,seed),regions=paths.filter(p=>p.kind==='region');
  assert.ok(regions.length<=10,'avoid stacking excessive broad pale masses');
  for(const region of regions){
   assert.ok(region.opacity>=.3&&region.opacity<=.53,'broad regions must remain translucent');
   assert.ok(region.fade);
   const {x1,y1,x2,y2,middle,start,end}=region.fade;
   assert.ok([x1,y1,x2,y2].every(n=>Number.isFinite(n)&&Math.abs(n)<2048));
   assert.ok(Math.hypot(x2-x1,y2-y1)>1);
   assert.ok(middle>=.35&&middle<=.65);
   assert.ok(start>0&&start<.45&&end>0&&end<.45,'end alpha must be softer than the interior');
  }
  assert.ok(paths.filter(p=>p.kind!=='region').every(p=>!p.fade));
 }
 const source=readFileSync(new URL('../src/vinyl/VinylPattern.jsx',import.meta.url),'utf8');
 assert.match(source,/gradientUnits="userSpaceOnUse"/);
 assert.equal((source.match(/<stop /g)||[]).length,3);
 assert.match(source,/id=\{`\$\{id\}-fade-\$\{index\}`\}/);
 assert.match(source,/useId\(\)/);
 assert.match(source,/const PatternPaths=memo/);
});

test('splatter rollback exactly matches 54 frozen v1 geometry, opacity and slot fingerprints',()=>{
 const cases=JSON.parse(readFileSync(new URL('./fixtures/splatter-v1.json',import.meta.url),'utf8'));
 assert.equal(cases.length,54);
 for(const {seed,density,scale,sha256} of cases)assert.equal(createHash('sha256').update(JSON.stringify(geometry('SPLATTER',density,scale,seed))).digest('hex'),sha256);
});
test('renderer identifies retained splatter v1 and improved marble v2 separately',()=>{
 assert.deepEqual(PATTERN_GEOMETRY_VERSIONS,{SOLID:1,SPLATTER:1,MARBLE:2});
 assert.match(readFileSync(new URL('../src/vinyl/VinylPattern.jsx',import.meta.url),'utf8'),/data-pattern-version=\{PATTERN_GEOMETRY_VERSIONS\[type\]\}/);
});
