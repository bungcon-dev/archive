import React from 'react';
import VinylPattern from './VinylPattern.jsx';
import VinylLabel from './VinylLabel.jsx';
import {appearanceStyle,normalizeAppearance} from './appearance.js';
/** Shared by the editor and the interactive record. Only the body has tint alpha. */
export default function VinylSurface({record}){
 const material=normalizeAppearance(record);
 return <div className="vinyl-disc-surface" style={appearanceStyle(material)} data-vinyl-color={material.vinylColor} data-vinyl-finish={material.vinylFinish} aria-hidden="true">
   <div className="vinyl-disc-spin">
     <div className="vinyl-disc-body"/>
     <div className="vinyl-disc-depth"/>
     <VinylPattern record={record}/>
     <div className="vinyl-disc-grooves"/>
     <VinylLabel record={record}/>
   </div>
   <div className="vinyl-disc-light-shade"/><div className="vinyl-disc-groove-light"/><div className="vinyl-disc-lustre"/><div className="vinyl-disc-glare"/><div className="vinyl-disc-rings"/>
 </div>;
}
