import React,{useId,useState} from 'react';
import {useI18n} from '../i18n/I18n.jsx';
import VinylSurface from './VinylSurface.jsx';
import VinylPatternEditor from './VinylPatternEditor.jsx';
import {normalizePattern} from './pattern.js';
import {APPEARANCE_PRESETS,DEFAULT_VINYL_COLOR,DEFAULT_VINYL_FINISH,appearanceStyle,isVinylColor,normalizeAppearance} from './appearance.js';
import './appearance-editor.css';

const finishes=['OPAQUE','TRANSLUCENT','CLEAR'];
const backgrounds=['light','dark','checker'];

// The draft belongs to Editor, so format and language changes never replace it.
export default function VinylAppearanceEditor({record,onChange,disabled=false}){
  const {t}=useI18n();
  const id=useId();
  const [background,setBackground]=useState('checker');
  const invalid=!isVinylColor(record.vinylColor);
  // Rendering may use a safe fallback; the controlled text input keeps every keystroke.
  const appearance=normalizeAppearance(record);
  const pattern=normalizePattern(record);
  const previewRecord={...record,...appearance};
  return <fieldset className="appearance-editor" disabled={disabled}>
    <legend>{t('appearance.title')}</legend>
    <p className="appearance-description">{t('appearance.description')}</p>
    <div className="appearance-color-fields">
      <label className="appearance-field" htmlFor={`${id}-picker`}>
        <span>{t('appearance.colorPicker')}</span>
        <input id={`${id}-picker`} type="color" value={appearance.vinylColor} onChange={event=>onChange({vinylColor:event.target.value})}/>
      </label>
      <label className="appearance-field appearance-hex" htmlFor={`${id}-hex`}>
        <span>{t('appearance.hex')}</span>
        <input id={`${id}-hex`} name="vinylColor" type="text" value={record.vinylColor??''}
          onChange={event=>onChange({vinylColor:event.target.value})} placeholder={DEFAULT_VINYL_COLOR}
          autoComplete="off" autoCapitalize="off" spellCheck={false}
          aria-invalid={invalid} aria-describedby={`${id}-color-hint`}/>
      </label>
    </div>
    <p id={`${id}-color-hint`} className={`appearance-hint${invalid?' appearance-invalid':''}`} aria-live="polite">
      {t(invalid?'appearance.errorColor':'appearance.hexHint')}
    </p>
    <label className="appearance-field appearance-finish" htmlFor={`${id}-finish`}>
      <span>{t('appearance.finish')}</span>
      <select id={`${id}-finish`} name="vinylFinish" value={appearance.vinylFinish} onChange={event=>onChange({vinylFinish:event.target.value})}>
        {finishes.map(finish=><option value={finish} key={finish}>{t(`appearance.finish.${finish}`)}</option>)}
      </select>
    </label>
    <div className="appearance-presets" role="group" aria-labelledby={`${id}-presets`}>
      <p id={`${id}-presets`} className="appearance-group-label">{t('pattern.basePresets')}</p>
      <div className="appearance-preset-buttons">
        {APPEARANCE_PRESETS.map(preset=><button type="button" key={preset.id}
          aria-pressed={!invalid&&appearance.vinylColor.toLowerCase()===preset.vinylColor.toLowerCase()&&appearance.vinylFinish===preset.vinylFinish}
          onClick={()=>onChange({vinylColor:preset.vinylColor,vinylFinish:preset.vinylFinish})}>
          <span className={`appearance-swatch appearance-swatch-${preset.vinylFinish.toLowerCase()}`} style={{'--swatch-color':preset.vinylColor}} aria-hidden="true"/>
          {t(`appearance.preset.${preset.id}`)}
        </button>)}
      </div>
    </div>
    <VinylPatternEditor record={record} onChange={onChange} disabled={disabled}/>
    <div className="appearance-preview">
      <p className="appearance-group-label">{t('appearance.preview')}</p>
      <div className="appearance-backgrounds" role="group" aria-label={t('appearance.background')}>
        {backgrounds.map(value=><button type="button" key={value} aria-pressed={background===value} onClick={()=>setBackground(value)}>{t(`appearance.background.${value}`)}</button>)}
      </div>
      <div className={`appearance-preview-stage appearance-background-${background}`}>
        <div className="appearance-preview-disc" role="img"
          aria-label={t('pattern.previewAria',{color:appearance.vinylColor,finish:t(`appearance.finish.${appearance.vinylFinish}`),pattern:t(`pattern.type.${pattern.vinylPattern}`),count:pattern.vinylPattern==='SOLID'?0:pattern.vinylPatternColors.length})}
          style={appearanceStyle(previewRecord)}>
          <div aria-hidden="true"><div className="vinyl-disc-shadow"/><VinylSurface record={previewRecord}/></div>
        </div>
      </div>
      <p className="appearance-hint">{t('appearance.previewHint')}</p>
    </div>
    <button type="button" className="appearance-reset" onClick={()=>onChange({vinylColor:DEFAULT_VINYL_COLOR,vinylFinish:DEFAULT_VINYL_FINISH})}>{t('pattern.baseReset')}</button>
  </fieldset>;
}
