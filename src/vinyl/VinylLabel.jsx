import React,{useState} from 'react';
import {normalizeLabel,isLabelPreviewUrl,imageLayout,labelText} from './label.js';
import './label.css';
function DefaultLabel({record}){
 return <div className="vinyl-disc-label"><span className="vinyl-label-edition">ARCHIVE / SIDE A</span><strong>{record?.title||'RECORD ARCHIVE'}</strong><span className="vinyl-label-artist">{record?.artist||''}</span><span className="vinyl-label-speed">PERSONAL COLLECTION</span></div>;
}
function ImageLabel({record,config,url}){
 const [dimensions,setDimensions]=useState(null),[failed,setFailed]=useState(false);
 if(failed)return <DefaultLabel record={record}/>;
 const layout=dimensions&&imageLayout(dimensions.width,dimensions.height,config);
 return <div className="vinyl-disc-label vinyl-label-image" style={{background:config.backgroundColor}}>
  <img src={url} alt="" draggable={false} style={layout?layout.style:{visibility:'hidden'}} onLoad={event=>setDimensions({width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight})} onError={()=>setFailed(true)}/>
 </div>;
}
export default function VinylLabel({record}){
 const c=normalizeLabel(record?.vinylLabel),url=record?.vinylLabel?.imageUrl;
 if(c.mode==='IMAGE'&&url&&isLabelPreviewUrl(url))return <ImageLabel key={url} record={record} config={c} url={url}/>;
 if(c.mode!=='CUSTOM')return <DefaultLabel record={record}/>;
 const title=labelText(record,'title'),artist=labelText(record,'artist');
 return <div className={`vinyl-disc-label vinyl-label-custom vinyl-label-${c.layout.toLowerCase().replace('_','-')}`} style={{'--custom-label-paper':c.backgroundColor,'--custom-label-ink':c.textColor}}>
  <span className="vinyl-label-edition">{c.topText}</span>
  {title&&<strong>{title}</strong>}{artist&&<span className="vinyl-label-artist">{artist}</span>}
  {c.side!=='NONE'&&<span className="vinyl-label-side">{c.side}</span>}
  {c.speed!=='NONE'&&<span className="vinyl-label-speed">{c.speed} RPM</span>}
 </div>;
}
