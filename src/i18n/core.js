import {discogsMessages} from './discogs-messages.js';
import {labelMessages} from './label-messages.js';
import {patternMessages} from './pattern-messages.js';
import {appearanceMessages} from './appearance-messages.js';
import {mainMessages} from './main-messages.js';
import {vinylMessages} from './vinyl-messages.js';
import {serverMessages,serverMessageKeys} from './server-messages.js';
export const locales=['ko','ja','en'];
const coreMessages={
 ko:{'core.language':'언어','core.chooseLanguage':'화면 언어 선택'},
 ja:{'core.language':'言語','core.chooseLanguage':'表示言語を選択'},
 en:{'core.language':'Language','core.chooseLanguage':'Choose display language'}
};
export const messages=Object.fromEntries(locales.map(locale=>[locale,{...coreMessages[locale],...labelMessages[locale],...appearanceMessages[locale],...patternMessages[locale],...mainMessages[locale],...discogsMessages[locale],...vinylMessages[locale],...serverMessages[locale]}]));
export function normalizeLocale(value){const code=String(value||'').toLowerCase().split(/[-_]/)[0];return locales.includes(code)?code:null;}
export function detectLocale(languages=[]){return languages.map(normalizeLocale).find(Boolean)||'en';}
export function translate(locale,key,params={}){
 const language=normalizeLocale(locale)||'en';
 const template=messages[language][key]??messages.en[key]??String(key);
 return template.replace(/\{(\w+)\}/g,(whole,name)=>Object.prototype.hasOwnProperty.call(params,name)?String(params[name]):whole);
}
export function translateMessage(locale,value){
 if(value==null||value===false)return '';
 if(Array.isArray(value))return value.map(item=>translateMessage(locale,item)).filter(Boolean).join(' ');
 if(typeof value==='object'&&value.key)return translate(locale,value.key,value.params);
 const raw=typeof value==='object'&&typeof value.message==='string'?value.message:String(value);
 const labelErrors={'Invalid vinyl label settings':'label.errorConfig','Label image not found; upload it again':'label.fileMissing','Label image not found':'label.fileMissing','Label image must be at most 5 MB':'label.fileTooLarge','Choose a valid JPEG or PNG label image':'label.fileType','Label image dimensions exceed the 20 megapixel limit':'label.fileTooManyPixels'};
 return labelErrors[raw]?translate(locale,labelErrors[raw]):serverMessageKeys[raw]?translate(locale,serverMessageKeys[raw]):raw;
}
