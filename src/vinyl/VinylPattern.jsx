import React,{memo,useId,useMemo} from 'react';
import {normalizePattern} from './pattern.js';
import {createPatternGeometry,PATTERN_GEOMETRY_VERSIONS} from './pattern-geometry.js';
const colorPaths=(paths,colors,id)=>paths.map((p,index)=><path key={index} d={p.d} fill={p.fade?`url(#${id}-fade-${index})`:colors[p.slot%colors.length]} fillOpacity={p.opacity} data-pattern-kind={p.kind}/>);
const PatternPaths=memo(function PatternPaths({paths,palette,id}){
 const colors=palette.split(',');
 return <><defs>{paths.map((p,index)=>p.fade?<linearGradient key={index} id={`${id}-fade-${index}`} gradientUnits="userSpaceOnUse" x1={p.fade.x1} y1={p.fade.y1} x2={p.fade.x2} y2={p.fade.y2}>
  <stop offset="0" stopColor={colors[p.slot%colors.length]} stopOpacity={p.fade.start}/>
  <stop offset={p.fade.middle} stopColor={colors[p.slot%colors.length]} stopOpacity="1"/>
  <stop offset="1" stopColor={colors[p.slot%colors.length]} stopOpacity={p.fade.end}/>
 </linearGradient>:null)}</defs>{colorPaths(paths,colors,id)}</>;
});
export default function VinylPattern({record}){
 const config=normalizePattern(record),{vinylPattern:type,vinylPatternDensity:density,vinylPatternScale:scale,vinylPatternSeed:seed,vinylPatternOpacity:opacity}=config;
 const id='vinyl-pattern-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const paths=useMemo(()=>createPatternGeometry(type,density,scale,seed),[type,density,scale,seed]);
 if(type==='SOLID'||!config.vinylPatternColors.length)return null;
 return <svg className="vinyl-pattern" viewBox="0 0 512 512" aria-hidden="true" focusable="false" data-pattern={type} data-pattern-seed={seed} data-pattern-version={PATTERN_GEOMETRY_VERSIONS[type]}>
  <defs><clipPath id={id}><path clipRule="evenodd" fillRule="evenodd" d="M256 4a252 252 0 1 0 0 504a252 252 0 1 0 0-504Z M256 173a83 83 0 1 1 0 166a83 83 0 1 1 0-166Z"/></clipPath></defs>
  <g clipPath={`url(#${id})`} opacity={opacity}><PatternPaths paths={paths} palette={config.vinylPatternColors.join(',')} id={id}/></g>
 </svg>;
}
