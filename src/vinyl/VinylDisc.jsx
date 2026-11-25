import React,{useRef} from 'react';
import {usePointerTilt} from './usePointerTilt.js';
import VinylSurface from './VinylSurface.jsx';
import {appearanceStyle} from './appearance.js';
import {useI18n} from '../i18n/I18n.jsx';
export default function VinylDisc({record,expanded,phase,reducedMotion,id,hitRef}){
  const tiltRef=useRef(null);
  const {t}=useI18n();
  const handlers=usePointerTilt({targetRef:tiltRef,boundsRef:hitRef,enabled:phase==='open',reducedMotion});
  return <div className="vinyl-disc-travel" id={id} aria-hidden={phase==='closed'}>
    <div className="vinyl-disc-perspective" aria-hidden="true"><div className="vinyl-disc-tilt" ref={tiltRef} style={appearanceStyle(record)}>
      <div className="vinyl-disc-shadow"/>
      <VinylSurface record={record}/>
    </div></div>
    <div className="vinyl-disc-hit" ref={hitRef} {...handlers} tabIndex={phase==='open'?0:-1} role="img"
      aria-label={t('vinyl.discAria',{title:record.title})}/>
  </div>;
}
