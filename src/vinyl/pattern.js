import {isVinylColor} from './appearance.js';
export const PATTERN_TYPES=Object.freeze(['SOLID','MARBLE','SPLATTER']);
export const MAX_PATTERN_COLORS=4;
export const DEFAULT_PATTERN=Object.freeze({vinylPattern:'SOLID',vinylPatternColors:Object.freeze([]),vinylPatternDensity:.45,vinylPatternScale:1,vinylPatternOpacity:.85,vinylPatternSeed:1});
const finiteRange=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
export function patternValidationKey(record={}){
 const p=record?.vinylPattern??'SOLID',colors=record?.vinylPatternColors??[];
 if(!PATTERN_TYPES.includes(p))return 'pattern.errorType';
 if(!Array.isArray(colors)||colors.length>MAX_PATTERN_COLORS||colors.some(c=>!isVinylColor(c))||(p!=='SOLID'&&colors.length<1))return 'pattern.errorColors';
 for(const [field,min,max,key] of [['vinylPatternDensity',0,1,'Density'],['vinylPatternScale',.25,2,'Scale'],['vinylPatternOpacity',0,1,'Opacity'],['vinylPatternSeed',0,2147483647,'Seed']]){
  const value=record?.[field]??DEFAULT_PATTERN[field];
  if(!finiteRange(value,min,max)||(field==='vinylPatternSeed'&&!Number.isInteger(value)))return 'pattern.error'+key;
 }
 return null;
}
// Safe rendering fallback only. Never writes over an invalid controlled text input.
export function normalizePattern(record){
 const out={...DEFAULT_PATTERN,vinylPattern:PATTERN_TYPES.includes(record?.vinylPattern)?record.vinylPattern:'SOLID',vinylPatternColors:Array.isArray(record?.vinylPatternColors)?record.vinylPatternColors.slice(0,MAX_PATTERN_COLORS).map(c=>isVinylColor(c)?c.toUpperCase():'#FFFFFF'):[]};
 for(const [field,min,max] of [['vinylPatternDensity',0,1],['vinylPatternScale',.25,2],['vinylPatternOpacity',0,1],['vinylPatternSeed',0,2147483647]]){
  const v=record?.[field];if(finiteRange(v,min,max)&&(field!=='vinylPatternSeed'||Number.isInteger(v)))out[field]=v;
 }
 return out;
}
export function nextPatternSeed(current=1){
 const next=globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]&2147483647:(Number(current)+1)%2147483648;
 return next===current?(next+1)%2147483648:next;
}
const preset=(id,base,finish,type,colors,density,scale,opacity,seed)=>Object.freeze({id,vinylColor:base,vinylFinish:finish,vinylPattern:type,vinylPatternColors:Object.freeze(colors),vinylPatternDensity:density,vinylPatternScale:scale,vinylPatternOpacity:opacity,vinylPatternSeed:seed});
export const PATTERN_PRESETS=Object.freeze([
 preset('pastelSplatter','#FFF1CE','OPAQUE','SPLATTER',['#3F92C5','#E79AB3','#E6A13D','#78A86C'],.68,.85,.95,1729),
 preset('clearBlue','#FFFFFF','CLEAR','SPLATTER',['#2779C8'],.52,1,.95,9137),
 preset('blackWhite','#171815','OPAQUE','MARBLE',['#F3F1E8'],.55,1,.85,4182),
 preset('purpleWhite','#8D63D9','OPAQUE','MARBLE',['#F0E8FF'],.48,1.15,.8,7301),
]);
