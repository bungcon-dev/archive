import React,{useEffect,useId,useRef,useState} from 'react';
import {useI18n} from '../i18n/I18n.jsx';
import VinylLabel from './VinylLabel.jsx';
import {DEFAULT_LABEL,LABEL_ENUMS,normalizeLabel,labelValidationKey,labelContrast,imageLayout,validateLabelFile,isLabelColor} from './label.js';
import './label.css';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export default function VinylLabelEditor({record,onChange,file,onFileChange,previewUrl,disabled=false,onBusyChange}){
 const {t}=useI18n(),id=useId(),raw=record?.vinylLabel||{},c=normalizeLabel(raw);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[confirmReset,setConfirmReset]=useState(false),[dimensions,setDimensions]=useState(null);
 const generation=useRef(0),busyCallback=useRef(onBusyChange),drag=useRef(null);
 busyCallback.current=onBusyChange;
 useEffect(()=>()=>{generation.current++;busyCallback.current?.(false);},[]);
 const previewRecord={...record,vinylLabel:{...c,imageUrl:previewUrl||c.imageUrl}};
 const imageUrl=previewUrl||c.imageUrl;
 const currentDimensions=dimensions?.url===imageUrl?dimensions:null;
 const geometry=currentDimensions&&imageLayout(currentDimensions.width,currentDimensions.height,c);
 const validation=labelValidationKey(raw),locked=disabled||busy;
 const patch=values=>onChange(values);
 async function chooseFile(event){
  const next=event.target.files?.[0];event.target.value='';if(!next)return;
  const token=++generation.current;setBusy(true);busyCallback.current?.(true);setError('');
  try{await validateLabelFile(next);if(token!==generation.current)return;onFileChange(next);patch({mode:'IMAGE',imageZoom:1,imageX:0,imageY:0,imageRotation:0});}
  catch(problem){if(token===generation.current)setError(problem.key||'label.fileDecode');}
  finally{if(token===generation.current){setBusy(false);busyCallback.current?.(false);}}
 }
 function removeImage(){onFileChange(null);patch({imageUrl:'',mode:'DEFAULT',imageZoom:1,imageX:0,imageY:0,imageRotation:0});setError('');}
 function resetAll(){onFileChange(null);patch({...DEFAULT_LABEL});setError('');setConfirmReset(false);}
 function pointerDown(event){
  if(locked||c.mode!=='IMAGE'||!geometry||event.button!==0)return;
  event.currentTarget.setPointerCapture(event.pointerId);
  drag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,startX:c.imageX,startY:c.imageY,size:event.currentTarget.getBoundingClientRect().width,geometry};
 }
 function pointerMove(event){
  const start=drag.current;if(!start||locked||start.pointerId!==event.pointerId)return;
  patch({imageX:start.geometry.overflowX?clamp(start.startX-(event.clientX-start.x)/start.size/start.geometry.overflowX,-1,1):0,imageY:start.geometry.overflowY?clamp(start.startY-(event.clientY-start.y)/start.size/start.geometry.overflowY,-1,1):0});
 }
 function cropKey(event){
  if(locked||c.mode!=='IMAGE')return;
  const amount=event.shiftKey?.1:.02;
  const changes={ArrowLeft:{imageX:clamp(c.imageX+amount,-1,1)},ArrowRight:{imageX:clamp(c.imageX-amount,-1,1)},ArrowUp:{imageY:clamp(c.imageY+amount,-1,1)},ArrowDown:{imageY:clamp(c.imageY-amount,-1,1)}};
  if(changes[event.key]){event.preventDefault();patch(changes[event.key]);}
 }
 const select=(field,options=LABEL_ENUMS[field])=><label className="label-field" htmlFor={`${id}-${field}`}><span>{t(`label.${field}`)}</span><select id={`${id}-${field}`} value={c[field]} onChange={event=>patch({[field]:event.target.value})}>{options.map(value=><option key={value} value={value}>{t(`label.${field}.${value}`)}</option>)}</select></label>;
 const text=field=><label className="label-field" htmlFor={`${id}-${field}`}><span>{t(`label.${field}`)}</span><input id={`${id}-${field}`} type="text" value={raw[field]??DEFAULT_LABEL[field]} maxLength={field==='topText'?60:200} onChange={event=>patch({[field]:event.target.value})}/></label>;
 return <fieldset className="label-editor" disabled={locked} aria-busy={busy}>
  <legend>{t('label.title')}</legend><p className="label-help">{t('label.description')}</p>
  {select('mode')}
  {c.mode==='CUSTOM'&&<>
   <div className="label-layouts" role="group" aria-label={t('label.layout')}>
    {LABEL_ENUMS.layout.map(layout=><button type="button" key={layout} aria-pressed={c.layout===layout} onClick={()=>patch({layout})}>{t(`label.layout.${layout}`)}</button>)}
   </div><p className="label-help">{t('label.layoutHint')}</p>
   <div className="label-grid">{select('titleSource')}{c.titleSource==='CUSTOM'&&text('titleText')}{select('artistSource')}{c.artistSource==='CUSTOM'&&text('artistText')}{text('topText')}{select('side')}{select('speed')}</div>
  </>}
  {c.mode!=='DEFAULT'&&<div className="label-grid">
   {(c.mode==='IMAGE'?['backgroundColor']:['backgroundColor','textColor']).map(field=><div className="label-field" key={field}><label htmlFor={`${id}-${field}`}>{t(`label.${field}`)}</label><div className="label-color-row"><input type="color" value={c[field]} aria-label={t(`label.${field}Picker`)} onChange={event=>patch({[field]:event.target.value})}/><input id={`${id}-${field}`} type="text" value={raw[field]??DEFAULT_LABEL[field]} onChange={event=>patch({[field]:event.target.value})} aria-invalid={!isLabelColor(raw[field]??DEFAULT_LABEL[field])} aria-describedby={`${id}-hex-hint`} spellCheck={false} autoComplete="off" placeholder={DEFAULT_LABEL[field]}/></div></div>)}
   <p id={`${id}-hex-hint`} className="label-help">{t('label.hexHint')}</p>
  </div>}
  {c.mode==='CUSTOM'&&labelContrast(c)<4.5&&<p className="label-warning" role="status">{t('label.contrastWarning')}</p>}
  {c.mode==='IMAGE'&&<>
   <label className="label-field" htmlFor={`${id}-file`}><span>{t('label.file')}</span><input id={`${id}-file`} type="file" accept="image/jpeg,image/png" onChange={chooseFile} aria-describedby={`${id}-file-help ${id}-file-status`}/></label>
   <p id={`${id}-file-help`} className="label-help">{t('label.fileHelp')}</p>
   <p id={`${id}-file-status`} className="label-filename">{file?file.name:imageUrl?t('label.savedImage'):t('label.noImage')}</p>
  </>}
  <div className="label-crop-wrap"><p id={`${id}-preview-title`} className="label-help">{t(c.mode==='IMAGE'?'label.crop':'label.preview')}</p>
   <div className={`label-crop${c.mode==='IMAGE'?' label-crop-interactive':''}`} role={c.mode==='IMAGE'?'group':'img'} tabIndex={c.mode==='IMAGE'&&!locked?0:undefined} aria-labelledby={`${id}-preview-title`} aria-describedby={c.mode==='IMAGE'?`${id}-crop-help`:undefined} aria-disabled={locked}
    onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={cropKey}
    onLoadCapture={event=>{if(event.target.tagName==='IMG')setDimensions({url:imageUrl,width:event.target.naturalWidth,height:event.target.naturalHeight});}}>
    <div className="label-crop-paper" aria-hidden="true"><VinylLabel record={previewRecord}/></div>
   </div>
  </div>
  {c.mode==='IMAGE'&&<>
   <p id={`${id}-crop-help`} className="label-help">{t('label.cropHelp')}</p>
   <div className="label-crop-controls">{[['imageZoom',1,4,.01],['imageX',-1,1,.01],['imageY',-1,1,.01]].map(([field,min,max,step])=><div className="label-field" key={field}><label htmlFor={`${id}-${field}-range`}>{t(`label.${field}`)}</label><div className="label-range-row"><input id={`${id}-${field}-range`} type="range" min={min} max={max} step={step} value={c[field]} onChange={event=>patch({[field]:Number(event.target.value)})}/><input type="number" min={min} max={max} step={step} value={Math.round(c[field]*100)/100} aria-label={t(`label.${field}`)} onChange={event=>{if(event.target.value!==''&&Number.isFinite(event.target.valueAsNumber))patch({[field]:clamp(event.target.valueAsNumber,min,max)});}}/></div></div>)}</div>
   <div className="label-actions"><button type="button" onClick={()=>patch({imageX:0,imageY:0})}>{t('label.positionReset')}</button><button type="button" onClick={()=>patch({imageRotation:(c.imageRotation+90)%360})}>{t('label.rotate',{degrees:c.imageRotation})}</button><button type="button" onClick={removeImage}>{t('label.removeImage')}</button></div>
  </>}
  <p className="label-error" role="status" aria-live="polite">{busy?t('label.processing'):error?t(error):validation?t(validation):''}</p>
  {!confirmReset?<button type="button" className="label-reset" onClick={()=>setConfirmReset(true)}>{t('label.reset')}</button>:<div className="label-reset-confirm" role="group" aria-label={t('label.resetConfirm')}><p>{t('label.resetConfirm')}</p><div className="label-actions"><button type="button" onClick={resetAll}>{t('label.resetYes')}</button><button type="button" onClick={()=>setConfirmReset(false)}>{t('label.cancel')}</button></div></div>}
 </fieldset>;
}
