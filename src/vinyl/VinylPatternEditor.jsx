import React,{useId} from 'react';
import {useI18n} from '../i18n/I18n.jsx';
import {isVinylColor} from './appearance.js';
import {PATTERN_TYPES,MAX_PATTERN_COLORS,PATTERN_PRESETS,normalizePattern,patternValidationKey,nextPatternSeed} from './pattern.js';
import './pattern-editor.css';

// Only patches the parent-owned draft. No requests, generated preview assets or random render-time values.
export default function VinylPatternEditor({record,onChange,disabled=false}){
  const {t}=useI18n();
  const id=useId();
  const safe=normalizePattern(record);
  const colors=Array.isArray(record.vinylPatternColors)?record.vinylPatternColors:[];
  const active=safe.vinylPattern!=='SOLID';
  const error=patternValidationKey(record);
  function changeType(vinylPattern){
    const patch={vinylPattern};
    if(vinylPattern!=='SOLID'&&colors.length===0)patch.vinylPatternColors=['#FFFFFF'];
    onChange(patch);
  }
  function changeColor(index,value){onChange({vinylPatternColors:colors.map((color,i)=>i===index?value:color)});}
  function applyPreset(preset){
    const pattern=normalizePattern(preset);
    onChange({vinylColor:preset.vinylColor,vinylFinish:preset.vinylFinish,...pattern,vinylPatternColors:[...pattern.vinylPatternColors]});
  }
  return <fieldset className="pattern-editor" disabled={disabled} aria-describedby={`${id}-description`}>
    <legend>{t('pattern.title')}</legend>
    <p className="appearance-hint" id={`${id}-description`}>{t('pattern.description')}</p>
    <label className="appearance-field" htmlFor={`${id}-type`}>
      <span>{t('pattern.type')}</span>
      <select id={`${id}-type`} name="vinylPattern" value={safe.vinylPattern} onChange={event=>changeType(event.target.value)}>
        {PATTERN_TYPES.map(type=><option value={type} key={type}>{t(`pattern.type.${type}`)}</option>)}
      </select>
    </label>
    {active&&<>
      <div className="pattern-palette" role="group" aria-labelledby={`${id}-palette`}>
        <p className="appearance-group-label" id={`${id}-palette`}>{t('pattern.palette')}</p>
        <p className="pattern-color-status" role="status">{t(colors.length===1?'pattern.single':'pattern.multi',{count:colors.length})}</p>
        {colors.map((color,index)=><div className="pattern-color-row" key={index}>
          <label className="appearance-field" htmlFor={`${id}-picker-${index}`}>
            <span>{t('pattern.colorPicker',{number:index+1})}</span>
            <input type="color" id={`${id}-picker-${index}`} value={isVinylColor(color)?color:'#FFFFFF'} onChange={event=>changeColor(index,event.target.value.toUpperCase())}/>
          </label>
          <label className="appearance-field" htmlFor={`${id}-hex-${index}`}>
            <span>{t('pattern.colorHex',{number:index+1})}</span>
            <input id={`${id}-hex-${index}`} type="text" value={color??''} onChange={event=>changeColor(index,event.target.value)} placeholder="#FFFFFF" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={!isVinylColor(color)} aria-describedby={`${id}-palette-hint`}/>
          </label>
          <button type="button" className="pattern-remove-color" aria-label={t('pattern.removeColor',{number:index+1})} disabled={colors.length<=1} onClick={()=>onChange({vinylPatternColors:colors.filter((_,i)=>i!==index)})}>{t('pattern.remove')}</button>
        </div>)}
        <p className="appearance-hint" id={`${id}-palette-hint`}>{t('pattern.paletteHint',{max:MAX_PATTERN_COLORS})}</p>
        <button type="button" disabled={colors.length>=MAX_PATTERN_COLORS} onClick={()=>onChange({vinylPatternColors:[...colors,'#FFFFFF']})}>{t('pattern.addColor')}</button>
      </div>
      <label className="appearance-field pattern-range" htmlFor={`${id}-density`}>
        <span>{t('pattern.density')} <output htmlFor={`${id}-density`}>{Math.round(safe.vinylPatternDensity*100)}%</output></span>
        <input id={`${id}-density`} name="vinylPatternDensity" type="range" min="0" max="1" step="0.01" value={safe.vinylPatternDensity} onChange={event=>onChange({vinylPatternDensity:Number(event.target.value)})}/>
      </label>
      <details className="pattern-advanced">
        <summary>{t('pattern.advanced')}</summary>
        <label className="appearance-field pattern-range" htmlFor={`${id}-scale`}>
          <span>{t('pattern.scale')} <output htmlFor={`${id}-scale`}>{safe.vinylPatternScale.toFixed(2)}</output></span>
          <input id={`${id}-scale`} name="vinylPatternScale" type="range" min="0.25" max="2" step="0.01" value={safe.vinylPatternScale} onChange={event=>onChange({vinylPatternScale:Number(event.target.value)})}/>
        </label>
        <label className="appearance-field pattern-range" htmlFor={`${id}-opacity`}>
          <span>{t('pattern.opacity')} <output htmlFor={`${id}-opacity`}>{Math.round(safe.vinylPatternOpacity*100)}%</output></span>
          <input id={`${id}-opacity`} name="vinylPatternOpacity" type="range" min="0" max="1" step="0.01" value={safe.vinylPatternOpacity} onChange={event=>onChange({vinylPatternOpacity:Number(event.target.value)})}/>
        </label>
        <label className="appearance-field" htmlFor={`${id}-seed`}>
          <span>{t('pattern.seed')}</span>
          <input id={`${id}-seed`} name="vinylPatternSeed" type="number" min="0" max="2147483647" step="1" value={record.vinylPatternSeed??''} onChange={event=>onChange({vinylPatternSeed:event.target.value===''?'':Number(event.target.value)})}/>
        </label>
      </details>
      <div className="pattern-actions">
        <button type="button" onClick={()=>onChange({vinylPatternSeed:nextPatternSeed(safe.vinylPatternSeed)})}>{t('pattern.reroll')}</button>
        <button type="button" onClick={()=>onChange({vinylPattern:'SOLID'})}>{t('pattern.removePattern')}</button>
      </div>
      <p className="appearance-hint">{t('pattern.removeHint')}</p>
    </>}
    {error&&<p className="appearance-hint appearance-invalid" role="status">{t(error)}</p>}
    <div className="pattern-presets" role="group" aria-labelledby={`${id}-presets`}>
      <p className="appearance-group-label" id={`${id}-presets`}>{t('pattern.presets')}</p>
      <p className="appearance-hint">{t('pattern.presetsHint')}</p>
      <div className="appearance-preset-buttons">
        {PATTERN_PRESETS.map(preset=><button key={preset.id} type="button" onClick={()=>applyPreset(preset)}>{t(`pattern.preset.${preset.id}`)}</button>)}
      </div>
    </div>
  </fieldset>;
}
