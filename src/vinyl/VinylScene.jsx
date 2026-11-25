import React,{useId,useRef} from 'react';
import AlbumSleeve from './AlbumSleeve.jsx';
import VinylDisc from './VinylDisc.jsx';
import {useVinylMotion} from './useVinylMotion.js';
import {useI18n} from '../i18n/I18n.jsx';
import './vinyl.css';
export default function VinylScene({record,cover,fallback}){
  const {phase,expanded,reducedMotion,toggle,close}=useVinylMotion();
  const {t}=useI18n();
  const sleeveRef=useRef(null),discRef=useRef(null);
  const discId='vinyl-disc-'+useId().replaceAll(':','');
  const moveFocus=()=>{if(document.activeElement===discRef.current)sleeveRef.current?.focus({preventScroll:true})};
  const toggleScene=()=>{if(expanded)moveFocus();toggle()};
  const status=t(`vinyl.status.${phase}`);
  return <figure className="vinyl-scene" data-state={phase} data-open={expanded?'true':'false'} data-reduced-motion={reducedMotion?'true':'false'}
    onKeyDown={e=>{if(e.key==='Escape'&&expanded){e.preventDefault();e.stopPropagation();moveFocus();close()}}}>
    <div className="vinyl-stage"><div className="vinyl-carriage">
      <VinylDisc record={record} expanded={expanded} phase={phase} reducedMotion={reducedMotion} id={discId} hitRef={discRef}/>
      <AlbumSleeve record={record} cover={cover} fallback={fallback} expanded={expanded} phase={phase} reducedMotion={reducedMotion} toggle={toggleScene} discId={discId} buttonRef={sleeveRef}/>
    </div></div>
    <figcaption className="vinyl-caption"><div className="vinyl-actions"><span className="vinyl-edition-note">{t('vinyl.editionNote')}</span><button className="text-button vinyl-toggle" type="button" onClick={toggleScene} aria-expanded={expanded} aria-controls={discId}>{t(expanded?'vinyl.action.insert':'vinyl.action.eject')} <span aria-hidden="true">{expanded?'↙':'↗'}</span></button></div>
      <p className="vinyl-help" role="status" aria-live="polite">{status}</p><p className="vinyl-illustration-note">{t('vinyl.illustrationNote')}{reducedMotion?` ${t('vinyl.reducedMotionNote')}`:''}</p>
    </figcaption>
  </figure>;
}
