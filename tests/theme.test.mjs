import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/theme-init.js',import.meta.url),'utf8');
function boot(saved,systemDark=false,blocked=false){
 const listeners={},mediaListeners={},writes=[],meta={},root={dataset:{},style:{}};
 const media={matches:systemDark,addEventListener:(k,f)=>mediaListeners[k]=f};
 const window={matchMedia:()=>media,addEventListener:(k,f)=>listeners[k]=f,dispatchEvent:e=>listeners[e.type]?.(e)};
 const localStorage={getItem:()=>{if(blocked)throw Error('blocked');return saved},setItem:(k,v)=>{if(blocked)throw Error('blocked');writes.push([k,v])}};
 vm.runInNewContext(source,{window,localStorage,document:{documentElement:root,querySelector:()=>meta},Event:class{constructor(type){this.type=type}}});
 return {window,root,meta,writes,system(value){media.matches=value;mediaListeners.change()},storage(value){listeners.storage({key:'record-archive-theme',newValue:value})}};
}
test('first visit follows system appearance before React renders',()=>{assert.equal(boot(null,true).root.dataset.theme,'dark');assert.equal(boot(null,false).root.dataset.theme,'light')});
test('saved preference overrides OS and updates browser theme color',()=>{const b=boot('dark',false);assert.equal(b.root.dataset.theme,'dark');assert.equal(b.meta.content,'#141612');assert.equal(b.root.style.colorScheme,'dark')});
test('explicit changes persist and invalid values are ignored',()=>{const b=boot(null);b.window.archiveTheme.setMode('dark');assert.deepEqual(b.writes,[['record-archive-theme','dark']]);b.window.archiveTheme.setMode('unknown');assert.equal(b.window.archiveTheme.getMode(),'dark')});
test('AUTO reacts to system changes; explicit modes do not',()=>{const b=boot(null);b.system(true);assert.equal(b.root.dataset.theme,'dark');b.window.archiveTheme.setMode('light');b.system(true);assert.equal(b.root.dataset.theme,'light')});
test('preference synchronizes across browser tabs',()=>{const b=boot('light');b.storage('dark');assert.equal(b.root.dataset.theme,'dark');assert.equal(b.window.archiveTheme.getMode(),'dark')});
test('blocked storage still permits switching in memory',()=>{const b=boot(null,false,true);b.window.archiveTheme.setMode('dark');assert.equal(b.root.dataset.theme,'dark')});
test('invalid saved value falls back to OS setting',()=>{const b=boot('invalid',true);assert.equal(b.window.archiveTheme.getMode(),'system');assert.equal(b.root.dataset.theme,'dark')});
