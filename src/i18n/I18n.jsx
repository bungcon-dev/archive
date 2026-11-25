import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {detectLocale,locales,translate,translateMessage} from './core.js';
const Context=createContext(null);
export function I18nProvider({children}){
 const [locale,setCurrent]=useState(()=>typeof window==='undefined'?'en':window.archiveLocale?.getLocale()||detectLocale(navigator.languages||[navigator.language]));
 useEffect(()=>{const sync=()=>setCurrent(window.archiveLocale?.getLocale()||detectLocale(navigator.languages||[navigator.language]));window.addEventListener('archive-locale-change',sync);sync();return()=>window.removeEventListener('archive-locale-change',sync);},[]);
 useEffect(()=>{document.documentElement.lang=locale;document.documentElement.dataset.locale=locale;},[locale]);
 const setLocale=useCallback(value=>{if(!locales.includes(value))return;if(window.archiveLocale)window.archiveLocale.setLocale(value);else{setCurrent(value);try{localStorage.setItem('record-archive-locale',value)}catch{}}},[]);
 const value=useMemo(()=>({locale,setLocale,t:(key,params)=>translate(locale,key,params),message:input=>translateMessage(locale,input)}),[locale,setLocale]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useI18n(){const value=useContext(Context);if(!value)throw new Error('I18nProvider is required');return value;}
export function LanguageControl(){const {locale,setLocale,t}=useI18n();return <label className="language-control" title={t('core.chooseLanguage')}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg><select aria-label={t('core.language')} value={locale} onChange={event=>setLocale(event.target.value)}><option value="ko" lang="ko">한국어</option><option value="ja" lang="ja">日本語</option><option value="en" lang="en">English</option></select></label>}
