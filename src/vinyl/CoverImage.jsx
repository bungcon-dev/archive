import React,{useEffect,useState} from 'react';
export default function CoverImage({src,fallback,alt,...props}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[src,fallback]);
  return <img {...props} src={failed||!src?fallback:src} alt={alt} draggable="false" onError={failed?undefined:()=>setFailed(true)}/>;
}
