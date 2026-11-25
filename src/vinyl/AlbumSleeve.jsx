import React,{useRef} from 'react';
import CoverImage from './CoverImage.jsx';
import {usePointerTilt} from './usePointerTilt.js';
import {useI18n} from '../i18n/I18n.jsx';
export default function AlbumSleeve({record,cover,fallback,expanded,phase,reducedMotion,toggle,discId,buttonRef}){
  const tiltRef=useRef(null);
  const {t}=useI18n();
  const handlers=usePointerTilt({targetRef:tiltRef,boundsRef:buttonRef,enabled:phase==='closed'||phase==='open',reducedMotion});
  return <>
    <div className="vinyl-sleeve-pose"><div className="vinyl-sleeve-tilt" ref={tiltRef} aria-hidden="true">
      <div className="vinyl-sleeve-edge"/>
      <div className="vinyl-sleeve-front"><CoverImage className="vinyl-cover-image" src={cover} fallback={fallback} alt=""/>
        <div className="vinyl-sleeve-shade"/><div className="vinyl-sleeve-glare"/><div className="vinyl-sleeve-rim"/>
      </div>
      <div className="vinyl-sleeve-mouth"/>
    </div>
    <button type="button" ref={buttonRef} className="vinyl-sleeve-hit" {...handlers} onClick={toggle}
      aria-label={t('vinyl.sleeveAria',{title:record.title,action:t(expanded?'vinyl.action.insert':'vinyl.action.eject')})} aria-expanded={expanded} aria-controls={discId}>
      <span className="vinyl-sr-only">{record.title} · {record.artist}</span>
    </button></div>
  </>;
}
