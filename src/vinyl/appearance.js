export const DEFAULT_VINYL_COLOR='#171815';
export const DEFAULT_VINYL_FINISH='OPAQUE';
export const VINYL_FINISHES=Object.freeze(['OPAQUE','TRANSLUCENT','CLEAR']);
export const APPEARANCE_PRESETS=Object.freeze([
 {id:'black',vinylColor:DEFAULT_VINYL_COLOR,vinylFinish:'OPAQUE'},
 {id:'white',vinylColor:'#F3F1E8',vinylFinish:'OPAQUE'},
 {id:'clear',vinylColor:'#FFFFFF',vinylFinish:'CLEAR'},
 {id:'green',vinylColor:'#00A86B',vinylFinish:'CLEAR'},
 {id:'blue',vinylColor:'#267CD9',vinylFinish:'CLEAR'},
 {id:'red',vinylColor:'#D93649',vinylFinish:'CLEAR'},
 {id:'smoke',vinylColor:'#59615C',vinylFinish:'TRANSLUCENT'},
].map(Object.freeze));
export function isVinylColor(value){return typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value);}
export function normalizeAppearance(record){return {vinylColor:isVinylColor(record?.vinylColor)?record.vinylColor.toUpperCase():DEFAULT_VINYL_COLOR,vinylFinish:VINYL_FINISHES.includes(record?.vinylFinish)?record.vinylFinish:DEFAULT_VINYL_FINISH};}
/** One color-bearing base layer. Alpha describes a CSS material approximation, not measured optical transmission. */
export function appearanceStyle(record){
 const {vinylColor,vinylFinish}=normalizeAppearance(record);
 const rgb=[1,3,5].map(index=>parseInt(vinylColor.slice(index,index+2),16));
 const chroma=(Math.max(...rgb)-Math.min(...rgb))/255;
 const luminance=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)/255;
 const clear=vinylFinish==='CLEAR',translucent=vinylFinish==='TRANSLUCENT';
 const alpha=clear?.20+chroma*.24:translucent?.67:1;
 const edge=rgb.map(channel=>Math.round(channel*.60));
 return {
  '--vinyl-rgb':rgb.join(','),
  '--vinyl-material-alpha':alpha.toFixed(3),
  '--vinyl-edge':`rgba(${edge.join(',')},${clear?.30:.52})`,
  '--vinyl-rim-color':`rgba(${rgb.join(',')},${clear?.28:.56})`,
  '--vinyl-groove-dark':clear?'.030':translucent?'.050':Math.max(.045,.15-Math.max(0,luminance-.12)*.30).toFixed(3),
  '--vinyl-groove-light':clear?'.040':translucent?'.050':luminance>.4?'.045':'.070',
  '--vinyl-groove-sheen':clear?'.030':translucent?'.040':luminance>.5?'.035':'.075',
  '--vinyl-depth-alpha':clear?'.065':translucent?'.045':'.012',
  '--vinyl-shade':clear?'.035':translucent?'.055':'.09',
  '--vinyl-shadow-opacity':clear?'.08':translucent?'.15':'.30',
  '--vinyl-lustre-strength':clear?'.60':translucent?'.52':'.44',
 };
}
