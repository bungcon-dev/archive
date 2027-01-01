import React, {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import {loadPagesRecords, previewRecords, previewCopy} from './pages-preview.js';
import publishedRecords from './published-catalogue.js';
import {loadDetailCover} from './published-detail-covers.js';
import {catalogueUrl, catalogueView} from './catalogue-navigation.js';
import {I18nProvider, useI18n, LanguageControl} from './i18n/I18n.jsx';
const descriptor=(key,params={})=>({key,params});
import VinylScene from './vinyl/VinylScene.jsx';
import CoverImage from './vinyl/CoverImage.jsx';
import {createRecordForm,recordPayload,releaseFields,validReleaseDate} from './manual-entry.js';
const VinylAppearanceEditor=lazy(()=>import('./vinyl/VinylAppearanceEditor.jsx'));
const VinylLabelEditor=lazy(()=>import('./vinyl/VinylLabelEditor.jsx'));
import {labelValidationKey,labelUploadErrorKey} from './vinyl/label.js';
import {APPEARANCE_PRESETS,DEFAULT_VINYL_COLOR,isVinylColor} from './vinyl/appearance.js';
import {patternValidationKey} from './vinyl/pattern.js';
const formats=['VINYL','CD','CASSETTE'];
const isPages=import.meta.env.MODE==='pages';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function artwork(record){if(record.coverUrl)return record.coverUrl;const n=Number(record.id)||0;const colors=[['#e2dece','#213e42','#be684e'],['#c5cdd0','#2d4055','#bca87b'],['#dcd2bc','#bb4939','#2e392b'],['#292e30','#d2c8ab','#82958f'],['#c2cbbb','#536952','#e3d8b8']];const [a,b,c]=colors[n%colors.length];return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><rect width="500" height="500" fill="${a}"/><circle cx="250" cy="245" r="165" fill="${b}"/><path d="M0 400L500 175V500H0Z" fill="${c}"/><text x="28" y="39" font-family="monospace" font-size="12" fill="${b}">RECORD ARCHIVE</text><text x="28" y="475" font-family="monospace" font-size="10" fill="${a}">${esc((record.artist||'').slice(0,35).toUpperCase())}</text></svg>`);}
function Icon({name,...props}){const paths={plus:<path d="M12 4v16M4 12h16"/>,search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,close:<path d="m5 5 14 14M19 5 5 19"/>,arrow:<path d="M20 12H4m7-7-7 7 7 7"/>,upload:<><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/></>,menu:<path d="M4 8h16M4 16h16"/>,lock:<><rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></>,edit:<><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6Z"/></>,trash:<><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>};return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>}
function ThemeControl(){const {t,message,locale}=useI18n();
  const [mode,setMode]=useState(()=>window.archiveTheme?.getMode()||'system');
  const [dark,setDark]=useState(()=>document.documentElement.dataset.theme==='dark');
  useEffect(()=>{const sync=()=>{setMode(window.archiveTheme?.getMode()||'system');setDark(document.documentElement.dataset.theme==='dark')};addEventListener('archive-theme-change',sync);return()=>removeEventListener('archive-theme-change',sync)},[]);
  return <label className="theme-control" title={t('main.themeSelect')}>
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">{dark?<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>}</svg>
    <select aria-label={t('main.theme')} value={mode} onChange={e=>window.archiveTheme?.setMode(e.target.value)}><option value="system">{t('main.themeAuto')}</option><option value="light">{t('main.themeLight')}</option><option value="dark">{t('main.themeDark')}</option></select>
  </label>
}

function App(){const {t,message,locale}=useI18n();const [route,setRoute]=useState(location.pathname),[records,setRecords]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[auth,setAuth]=useState(''),[notice,setNotice]=useState('');const timer=useRef();
useEffect(()=>{const f=()=>setRoute(location.pathname);addEventListener('popstate',f);return()=>removeEventListener('popstate',f)},[]);
function navigate(to){history.pushState({},'',to);setRoute(to);window.scrollTo(0,0)}
function toast(msg){setNotice(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>setNotice(''),4000)}
async function api(url,options={},token=auth){const response=await fetch(url,{...options,headers:{...(options.body instanceof FormData?{}:options.body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Basic '+token}:{}),...options.headers}});if(!response.ok){let body={};try{body=await response.json()}catch{}if(response.status===401&&token)setAuth('');throw response.status===401?Object.assign(new Error(''),descriptor('main.errorAuth')):body.message?new Error(body.message):Object.assign(new Error(''),descriptor('main.errorRequest',{status:response.status}))}return response.status===204?null:response.json()}
async function load(){setLoading(true);setError('');try{setRecords(await api('/api/records',{},''))}catch(e){setError(descriptor('main.errorServer'))}finally{setLoading(false)}}
useEffect(()=>{load();return()=>clearTimeout(timer.current)},[]);
const admin=route.startsWith('/admin');return <><div className="app-shell">{admin?<Admin records={records} loading={loading} error={error} load={load} api={api} auth={auth} setAuth={setAuth} navigate={navigate} toast={toast}/>:<Catalogue records={records} loading={loading} error={error} load={load}/>}</div>{notice&&<div className="toast" role="status">{message(notice)}</div>}</>}
function PagesCatalogue(){
  const endpoint=import.meta.env.PAGES_RECORDS_ENDPOINT;
  const hasPublished=publishedRecords.length>0;
  const [catalogue,setCatalogue]=useState(()=>hasPublished?{status:'live',records:publishedRecords.map(({coverJpeg,...record})=>coverJpeg?{...record,coverUrl:'data:image/jpeg;base64,'+coverJpeg.replaceAll('-','+').replaceAll('_','/')}:record)}:{status:endpoint?'loading':'unconfigured',records:previewRecords});
  useEffect(()=>{
    if(hasPublished||!endpoint)return;
    const request=new AbortController();
    loadPagesRecords(endpoint,{signal:request.signal}).then(result=>{
      if(request.signal.aborted)return;
      setCatalogue(result);
    });
    return()=>request.abort();
  },[endpoint,hasPublished]);
  return <div className="app-shell"><Catalogue records={catalogue.records} pagesStatus={catalogue.status}/></div>;
}
function useCatalogueHistory(){
  const [view,setView]=useState(()=>catalogueView(location.href));
  useEffect(()=>{
    const sync=()=>setView(catalogueView(location.href));
    window.addEventListener('popstate',sync);
    return()=>window.removeEventListener('popstate',sync);
  },[]);
  function visit(next,{replace=false}={}){
    const url=catalogueUrl(location.href,next);
    if(url.href===location.href)return;
    const previous=catalogueView(location.href);
    const returnTo=!replace&&(next.menu||next.record)?previous:null;
    history[replace?'replaceState':'pushState']({archiveCatalogue:{returnTo}},'',url);
    setView(catalogueView(url));
    window.scrollTo(0,0);
  }
  function close({listOnly=false}={}){
    const current=catalogueView(location.href);
    if(!current.menu&&!current.record)return;
    const to=history.state?.archiveCatalogue?.returnTo;
    if(to&&(!listOnly||(!to.menu&&!to.record&&to.status===current.status)))history.back();
    else visit({status:current.status},{replace:true});
  }
  return {view,visit,close};
}
function Catalogue({records,loading,error,load,pagesStatus}){const {t,message,locale}=useI18n();
const {view,visit,close}=useCatalogueHistory();
const {status,menu,record}=view;
const keyFor=r=>isPages&&pagesStatus!=='live'?'sample-'+r.id:String(r.id);
const selected=menu?null:records.find(r=>r.status===status&&keyFor(r)===record);
const [query,setQuery]=useState(''),[format,setFormat]=useState('ALL'),[sort,setSort]=useState('newest');const list=records.filter(r=>r.status===status&&(format==='ALL'||r.format===format)&&[r.title,r.artist,r.genre,r.catalogNumber].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='artist'?a.artist.localeCompare(b.artist,locale):sort==='year'?(b.year||0)-(a.year||0):new Date(b.createdAt)-new Date(a.createdAt));
useEffect(()=>{const key=e=>{if(e.key==='Escape'&&!e.defaultPrevented&&(menu||record))close();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[menu,record,status]);
function selectShelf(next){if(next!==status)visit({status:next});else close({listOnly:true});}
return <><header className="catalogue-header"><button className="icon-button" aria-label={menu?t('main.menuClose'):t('main.menuOpen')} aria-expanded={menu} onClick={()=>menu?close():visit({status,menu:true})}><Icon name={menu?'close':'menu'}/></button><div className="collection-tabs"><button className={status==='OWNED'?'active':''} onClick={()=>selectShelf('OWNED')}>{t('main.collection')}</button><button className={status==='WANTED'?'active':''} onClick={()=>selectShelf('WANTED')}>{t('main.wishlist')}</button></div><div className="header-actions"><LanguageControl/><ThemeControl/></div></header>
{isPages&&<p className="pages-preview-banner" role="status">{previewCopy[locale][pagesStatus]}{pagesStatus==='live'&&publishedRecords.length>0&&<> · {({ko:'자켓',ja:'ジャケット',en:'Covers'})[locale]} {publishedRecords.filter(r=>r.coverJpeg).length}/{publishedRecords.length} · <a href="https://covers.musichoarders.xyz/" target="_blank" rel="noopener noreferrer">COV</a> (covers.musichoarders.xyz)</>}</p>}
{menu?<section className="catalogue-menu"><div><p className="eyebrow">{t('main.browse')}</p>{['ALL',...formats].map(f=><button key={f} className={format===f?'active':''} onClick={()=>{setFormat(f);close({listOnly:true});}}>{f==='ALL'?t('main.allRecords'):t('main.format'+f)}</button>)}</div><div><label className="eyebrow" htmlFor="catalogueSearch">{t('main.findRecord')}</label><input id="catalogueSearch" className="line-input" placeholder={t('main.searchPlaceholder')} value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label={t('main.sort')} className="line-input" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">{t('main.recent')}</option><option value="artist">{t('main.artistSort')}</option><option value="year">{t('main.yearSort')}</option></select><button className="text-button" onClick={()=>close({listOnly:true})}>{t('main.viewResults')}</button><p className="menu-foot">{t('main.quietPlace')}<br/>{t('main.musicTogether')}</p></div></section>:error?<ErrorState text={error} retry={load}/>:loading?<div className="empty-state">{t('main.loadingRecords')}</div>:selected?<RecordDetail record={selected} close={()=>close()}/>:<main className="catalogue-main">{(query||format!=='ALL')&&<div className="active-filters"><span>{format==='ALL'?t('main.allFormats'):t('main.format'+format)} {query&&`/ ${query}`} · {list.length.toLocaleString(locale)}</span><button onClick={()=>{setQuery('');setFormat('ALL')}}>{t('main.reset')}</button></div>}{list.length?<div className="record-grid">{list.map(r=><button className="record-tile" key={r.id} onClick={()=>visit({status,record:keyFor(r)})} aria-label={`${r.title}, ${r.artist}`}><img src={artwork(r)} alt={t('main.coverAlt',{title:r.title})} loading="lazy"/><span className="record-title">{r.title}</span><span className="record-artist">{r.artist}</span></button>)}</div>:<div className="empty-state"><div className="empty-vinyl"><i/></div><p className="eyebrow">{t('main.yourRhythm')}</p><h1>{query||format!=='ALL'?t('main.noMatch'):status==='WANTED'?t('main.wishlistEmpty'):t('main.collectionEmpty')}</h1></div>}</main>}
<footer className="catalogue-footer"><span>RECORD ARCHIVE</span><span>{t('main.recordCount',{count:list.length.toLocaleString(locale,{minimumIntegerDigits:3})})}</span></footer></>}
function RecordDetail({record:r,close}){const {t,locale}=useI18n();const release=r.releaseDetails??{};const thumb=artwork(r);const [detail,setDetail]=useState(null);const viewer=useRef(null);
useEffect(()=>{if(!isPages)return;let active=true;loadDetailCover(r.id).then(src=>{if(!src||!active)return;const image=new Image();image.src=src;return image.decode().then(()=>{if(active)setDetail({id:r.id,src});});}).catch(()=>{});return()=>{active=false;};},[r.id]);
const cover=detail?.id===r.id?detail.src:thumb;const viewLabel=({ko:'자켓 크게 보기',ja:'ジャケットを拡大',en:'View larger cover'})[locale];return <main className="record-detail"><button className="detail-back text-button" onClick={close}>{t('main.backCollection')}</button>{r.format==='VINYL'?<VinylScene key={r.id} record={r} cover={cover} fallback={detail?.id===r.id?thumb:artwork({...r,coverUrl:''})}/>:<div className="detail-cover"><CoverImage src={cover} fallback={thumb} alt={t('main.coverAlt',{title:r.title})}/></div>}<section className="detail-info"><p className="eyebrow">{t('main.format'+r.format)} / {String(r.id).padStart(3,'0')}</p><h1>{r.title}</h1><p className="detail-artist">{r.artist}</p>{r.coverUrl&&<button className="text-button cover-zoom-button" type="button" onClick={()=>viewer.current?.showModal()}>{viewLabel}</button>}<dialog ref={viewer} className="cover-zoom-dialog" aria-label={viewLabel} onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation();}}><form method="dialog"><button className="icon-button cover-zoom-close" aria-label={t('main.close')}><Icon name="close"/></button></form><CoverImage src={cover} fallback={thumb} alt={t('main.coverAlt',{title:r.title})}/></dialog><p className="status-dot">{r.status==='OWNED'?t('main.owned'):t('main.wanted')}</p><dl>{[[t('main.releaseDate'),release.released||r.year],[t('main.genre'),r.genre],[t('main.label'),r.label],[t('main.catalogueShort'),r.catalogNumber],[t('main.condition'),r.condition],[t('main.location'),r.location],[t('main.country'),r.country],[t('main.barcode'),r.barcode],...['style','formatDetails','matrixRunout','tracklist','credits','companies'].filter(key=>release[key]).map(key=>[t(key==='style'?'main.releaseStyle':'main.'+key),release[key]])].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'–'}</dd></div>)}</dl>{r.notes&&<p className="detail-notes">{r.notes}</p>}</section></main>}
function ErrorState({text,retry}){const {t,message,locale}=useI18n();return <div className="error-state" role="alert"><p>{message(text)}</p><button className="text-button" onClick={retry}>{t('main.retry')}</button></div>}
function Admin({records,loading,error,load,api,auth,setAuth,navigate,toast}){const {t,message,locale}=useI18n();const [password,setPassword]=useState(''),[loginError,setLoginError]=useState(''),[loggingIn,setLoggingIn]=useState(false),[editing,setEditing]=useState(null),[deleting,setDeleting]=useState(null),[busy,setBusy]=useState(false),[deleteError,setDeleteError]=useState(''),[query,setQuery]=useState(''),[format,setFormat]=useState('ALL');const draft=useRef(null);
function openEditor(record={}){draft.current=null;setEditing(record)}
function closeEditor(){draft.current=null;setEditing(null)}
async function login(e){e.preventDefault();setLoggingIn(true);setLoginError('');try{const bytes=new TextEncoder().encode('admin:'+password);const token=btoa(Array.from(bytes,c=>String.fromCharCode(c)).join(''));await api('/api/admin/session',{},token);setAuth(token);setPassword('');load()}catch(e){setLoginError(e)}finally{setLoggingIn(false)}}
async function remove(){setBusy(true);setDeleteError('');try{await api('/api/records/'+deleting.id,{method:'DELETE'});setDeleting(null);await load();toast(descriptor('main.deleted'))}catch(e){setDeleteError(e)}finally{setBusy(false)}}
const list=records.filter(r=>(format==='ALL'||r.format===format)&&[r.title,r.artist,r.genre,r.catalogNumber].join(' ').toLowerCase().includes(query.toLowerCase()));
return <><header className="admin-header"><button className="text-button" onClick={()=>navigate('/')}><Icon name="arrow"/> {t('main.collection')}</button><div className="admin-brand">RECORD ARCHIVE <span>/ {t('main.admin')}</span></div><div className="header-actions"><LanguageControl/><ThemeControl/>{auth?<button className="text-button" onClick={()=>{setAuth('');closeEditor()}}>{t('main.logout')} <Icon name="lock"/></button>:<span className="secure-label"><Icon name="lock"/> {t('main.privateAccess')}</span>}</div></header>{!auth?<main className="login-layout"><div className="login-art"><div className="large-vinyl"><div><span>RECORD<br/>ARCHIVE</span><i/></div></div><span className="login-art-caption">{t('main.sideA')}</span></div><section className="login-panel"><p className="eyebrow">{t('main.archiveManagement')}</p><h1>{t('main.forRecord')}</h1><p className="login-copy">{t('main.loginCopy')}<br/>{t('main.loginStart')}</p>{editing&&<p className="form-error" role="status">{t('main.resumeAfterLogin')}</p>}<form onSubmit={login}><label className="field">{t('main.username')}<input value="admin" autoComplete="username" readOnly/></label><label className="field">{t('main.password')}<input type="password" autoComplete="current-password" placeholder={t('main.passwordPlaceholder')} value={password} onChange={e=>setPassword(e.target.value)} required/></label>{loginError&&<p className="form-error" role="alert">{message(loginError)}</p>}<button className="black-button login-submit" disabled={loggingIn}>{loggingIn?t('main.connecting'):t('main.enterArchive')} <span>→</span></button></form><p className="login-hint">{t('main.passwordHint')}<br/>{t('main.passwordPrivacy')}</p></section></main>:<main className="admin-main"><section className="admin-heading"><div><p className="eyebrow">{t('main.inventoryEyebrow')}</p><h1>{t('main.yourRecords')}<span>.</span></h1><p>{t('main.manageHelp')}</p></div><button className="black-button" onClick={()=>openEditor()}><Icon name="plus"/> {t('main.addRecord')}</button></section><section className="stats" aria-label={t('main.stats')}>{[[t('main.totalRecords'),records.length],[t('main.formatVINYL'),records.filter(r=>r.format==='VINYL').length],[t('main.cdCassette'),records.filter(r=>r.format!=='VINYL').length],[t('main.wishlist'),records.filter(r=>r.status==='WANTED').length]].map(([label,count])=><div key={label}><span>{label}</span><strong>{count.toLocaleString(locale,{minimumIntegerDigits:2})}</strong></div>)}</section><section className="inventory"><div className="inventory-toolbar"><label className="search-box"><Icon name="search"/><input type="search" aria-label={t('main.searchRecords')} placeholder={t('main.searchPlaceholder')} value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="toolbar-right"><span>{t('main.recordCount',{count:list.length.toLocaleString(locale)})}</span><select aria-label={t('main.formatFilter')} value={format} onChange={e=>setFormat(e.target.value)}><option value="ALL">{t('main.allFormats')}</option>{formats.map(f=><option key={f} value={f}>{t('main.format'+f)}</option>)}</select></div></div>{error?<ErrorState text={error} retry={load}/>:loading?<p className="table-loading">{t('main.loading')}</p>:<div className="table-scroll"><table><thead><tr><th>{t('main.recordArtist')}</th><th>{t('main.format')}</th><th>{t('main.year')}</th><th>{t('main.status')}</th><th>{t('main.location')}</th><th className="align-right">{t('main.manage')}</th></tr></thead><tbody>{list.map(r=><tr key={r.id}><td><button className="table-record" onClick={()=>openEditor(r)}><img src={artwork(r)} alt=""/><span><strong>{r.title}</strong><small>{r.artist}</small></span></button></td><td className="mono">{t('main.format'+r.format)}</td><td className="muted mono">{r.year||'–'}</td><td><span className={'status-badge '+(r.status==='WANTED'?'wanted':'')}>{r.status==='OWNED'?t('main.collection'):t('main.wishlist')}</span></td><td className="muted mono">{r.location||'–'}</td><td><div className="row-actions"><button className="icon-button" aria-label={t('main.editRecordLabel',{title:r.title})} onClick={()=>openEditor(r)}><Icon name="edit"/></button><button className="icon-button" aria-label={t('main.deleteRecordLabel',{title:r.title})} onClick={()=>{setDeleting(r);setDeleteError('')}}><Icon name="trash"/></button></div></td></tr>)}</tbody></table>{!list.length&&<div className="table-empty"><div className="mini-record"/><h2>{query||format!=='ALL'?t('main.noResults'):t('main.noRecords')}</h2><p>{query||format!=='ALL'?t('main.differentSearch'):t('main.startSimple')}</p><button className="text-button" onClick={()=>query||format!=='ALL'?(setQuery(''),setFormat('ALL')):openEditor()}>{query||format!=='ALL'?t('main.resetFilters'):t('main.addFirst')}</button></div>}</div>}</section><footer className="admin-footer"><span>RECORD ARCHIVE / {t('main.personalEdition')}</span><span>{t('main.localDatabase')}</span></footer></main>}{auth&&editing&&<Editor record={editing} draft={draft} close={closeEditor} api={api} saved={async()=>{closeEditor();await load();toast(descriptor(editing.id?'main.updated':'main.added'))}}/>}{auth&&deleting&&<Modal title={t('main.deleteRecord')} close={()=>!busy&&setDeleting(null)}><h2 className="confirm-title">{t('main.confirmDelete')}</h2><p className="confirm-copy">{deleting.title} / {deleting.artist}<br/>{t('main.deleteWarning')}</p>{deleteError&&<p role="alert" className="form-error">{message(deleteError)}</p>}<div className="confirm-actions"><button className="outline-button" onClick={()=>setDeleting(null)} disabled={busy}>{t('main.cancel')}</button><button className="black-button" onClick={remove} disabled={busy}>{busy?t('main.deleting'):t('main.deleteRecord')}</button></div></Modal>}</>}
function Modal({title,close,children,drawer=false}){const {t,message,locale}=useI18n();const ref=useRef();useEffect(()=>{const el=ref.current;el.showModal();if(drawer)el.querySelector('input[name=title]')?.focus({preventScroll:true});return()=>el.close()},[drawer]);return <dialog ref={ref} aria-label={title} className={drawer?'editor-dialog':'confirm-dialog'} onCancel={e=>{e.preventDefault();close()}}><div className="modal-header"><span>{title}</span><div className="modal-header-actions"><LanguageControl/><button className="icon-button" aria-label={t('main.close')} onClick={close}><Icon name="close"/></button></div></div>{children}</dialog>}
function Editor({record,close,api,saved,draft}) {
  const {t,message}=useI18n();
  const [form,setForm]=useState(()=>draft.current?.form??createRecordForm(record));
  const [file,setFile]=useState(()=>draft.current?.file??null);
  const [labelFile,setLabelFile]=useState(()=>draft.current?.labelFile??null);
  const [busy,setBusy]=useState(false),[labelBusy,setLabelBusy]=useState(false),[error,setError]=useState('');
  const [showDesign,setShowDesign]=useState(false);
  const coverInput=useRef(null);
  const preview=useObjectUrl(file),labelPreview=useObjectUrl(labelFile);
  const locked=busy||labelBusy;
  useEffect(()=>{draft.current={form,file,labelFile}},[draft,form,file,labelFile]);
  function update(e){const {name,value}=e.currentTarget; setForm(old=>({...old,[name]:value}));}
  function updateRelease(e){const {name,value}=e.currentTarget; setForm(old=>({...old,releaseDetails:{...old.releaseDetails,[name]:value}}));}
  function selectCover(e){
    const chosen=e.currentTarget.files?.[0]; e.currentTarget.value='';
    if(!chosen)return;
    if(!['image/jpeg','image/png'].includes(chosen.type)||chosen.size>5*1024*1024){setError(descriptor('main.fileError'));return;}
    setFile(chosen);setError('');
  }
  function removeCover(){setFile(null);setForm(old=>({...old,coverUrl:''}));setError('');}
  function chooseColor(color){setForm(old=>({...old,vinylColor:color.toUpperCase()}));setError('');}
  async function submit(e){
    e.preventDefault();if(locked)return;
    if(!form.title.trim()||!form.artist.trim()){setError(descriptor('main.requiredFields'));return;}
    if(!validReleaseDate(form.releaseDetails.released.trim())){setError(descriptor('main.releaseDateError'));return;}
    if(form.format==='VINYL'){
      if(!isVinylColor(form.vinylColor)){setError(descriptor('appearance.errorColor'));return;}
      const patternError=patternValidationKey(form);
      if(patternError){setError(descriptor(patternError));return;}
    }
    const labelError=labelValidationKey(form.vinylLabel);
    if(labelError){setError(descriptor(labelError));return;}
    setBusy(true);setError('');
    let next={form,file,labelFile};
    function remember(change){next={...next,...change};draft.current=next;setForm(next.form);setFile(next.file);setLabelFile(next.labelFile);}
    try{
      if(next.labelFile){
        const body=new FormData();body.append('file',next.labelFile);
        let uploaded;try{uploaded=await api('/api/labels',{method:'POST',body});}catch(error){throw error?.key?error:descriptor(labelUploadErrorKey(error));}
        remember({form:{...next.form,vinylLabel:{...next.form.vinylLabel,imageUrl:uploaded.url}},labelFile:null});
      }
      if(next.file){
        const body=new FormData();body.append('file',next.file);
        const uploaded=await api('/api/covers',{method:'POST',body});
        remember({form:{...next.form,coverUrl:uploaded.url},file:null});
      }
      await api('/api/records'+(form.id?'/'+form.id:''),{method:form.id?'PUT':'POST',body:JSON.stringify(recordPayload(next.form))});
      await saved();
    }catch(error){setError(error);}finally{setBusy(false);}
  }
  const previewForm=labelPreview?{...form,vinylLabel:{...form.vinylLabel,imageUrl:labelPreview}}:form;
  const color=(isVinylColor(form.vinylColor)?form.vinylColor:DEFAULT_VINYL_COLOR).toUpperCase();
  const coverFallback=artwork({...form,coverUrl:''});
  return <Modal title={form.id?t('main.editRecord',{id:String(form.id).padStart(3,'0')}):t('main.newRecord')} close={()=>!locked&&close()} drawer>
    <form onSubmit={submit} className="editor-form manual-entry">
      <fieldset disabled={locked} className="manual-fields">
        <legend>{t('main.recordDetails')}</legend>
        <p className="manual-hint">{t('main.requiredHelp')}</p>
        <div className="editor-fields">
          <Field label={t('main.titleRequired')} name="title" value={form.title} onChange={update} required maxLength={200} wide/>
          <Field label={t('main.artistRequired')} name="artist" value={form.artist} onChange={update} required maxLength={200} wide/>
          <Field label={t('main.format')} name="format" value={form.format} onChange={update} options={formats.map(f=>[f,t('main.format'+f)])}/>
          <Field label={t('main.releaseDate')} name="released" value={form.releaseDetails.released} onChange={updateRelease} placeholder="1984 / 1984-06-01" maxLength={releaseFields.released}/>
          <Field label={t('main.label')} name="label" value={form.label} onChange={update} maxLength={200}/>
          <Field label={t('main.catalogue')} name="catalogNumber" value={form.catalogNumber} onChange={update} placeholder="CAT-001" maxLength={100}/>
          <Field label={t('main.countryRegion')} name="country" value={form.country} onChange={update} maxLength={100}/>
          <Field label={t('main.genre')} name="genre" value={form.genre} onChange={update} maxLength={120}/>
          <Field label={t('main.releaseStyle')} name="style" value={form.releaseDetails.style} onChange={updateRelease} maxLength={releaseFields.style} wide/>
        </div>
      </fieldset>
      <fieldset disabled={locked} className="manual-fields">
        <legend>{t('main.coverSection')}</legend>
        <div className="cover-upload"><CoverImage src={preview||form.coverUrl||coverFallback} fallback={coverFallback} alt={t('main.coverPreview')}/>
          <div><input ref={coverInput} hidden type="file" accept="image/jpeg,image/png" onChange={selectCover}/>
            <button type="button" className="upload-label" onClick={()=>coverInput.current?.click()}><Icon name="upload"/> {file||form.coverUrl?t('main.changeCover'):t('main.uploadCover')}</button>
            {file&&<p className="selected-file" aria-live="polite">{file.name}</p>}
            <p>{t('main.fileLimit')}</p>
            {(file||form.coverUrl)&&<button className="text-button" type="button" onClick={removeCover}>{t('main.removeCover')}</button>}
          </div>
        </div>
      </fieldset>
      {form.format==='VINYL'&&<fieldset disabled={locked} className="manual-fields">
        <legend>{t('main.vinylColor')}</legend>
        <div className="quick-colors">
          {APPEARANCE_PRESETS.filter(p=>p.id!=='clear').map(p=><button type="button" className="color-swatch" key={p.id} aria-pressed={color===p.vinylColor.toUpperCase()} aria-label={t(`main.color.${p.id}`)} title={t(`main.color.${p.id}`)} style={{'--swatch':p.vinylColor}} onClick={()=>chooseColor(p.vinylColor)}/>)}
          <label className="custom-color"><span>{t('main.customVinylColor')}</span><input type="color" value={color} onChange={e=>chooseColor(e.currentTarget.value)}/></label>
        </div>
      </fieldset>}
      <details className="manual-options"><summary>{t('main.optionalDetails')}</summary>
        <fieldset disabled={locked} className="manual-fields editor-fields">
          <Field label={t('main.formatDetails')} name="formatDetails" value={form.releaseDetails.formatDetails} onChange={updateRelease} placeholder={'2LP, 12\", 33⅓ RPM, Stereo'} maxLength={releaseFields.formatDetails} wide/>
          <Field label={t('main.barcode')} name="barcode" value={form.barcode} onChange={update} maxLength={100}/>
          <Field label={t('main.matrixRunout')} name="matrixRunout" value={form.releaseDetails.matrixRunout} onChange={updateRelease} maxLength={releaseFields.matrixRunout}/>
          {['tracklist','credits','companies'].map(field=><label className="field wide" key={field}>{t(`main.${field}`)}<textarea name={field} value={form.releaseDetails[field]} onChange={updateRelease} maxLength={releaseFields[field]}/></label>)}
          <label className="field wide">{t('main.notes')}<textarea name="notes" value={form.notes} onChange={update} maxLength={5000}/></label>
          <Field label={t('main.status')} name="status" value={form.status} onChange={update} options={[['OWNED',t('main.collection')],['WANTED',t('main.wishlist')]]}/>
          <Field label={t('main.condition')} name="condition" value={form.condition} onChange={update} options={['','NM','M','VG+','VG','G','F','P',...[form.condition].filter(v=>v&&!['NM','M','VG+','VG','G','F','P'].includes(v))]}/>
          <Field label={t('main.location')} name="location" value={form.location} onChange={update} maxLength={200}/>
        </fieldset>
      </details>
      {form.id&&form.format==='VINYL'&&<details className="manual-options" onToggle={e=>{if(e.currentTarget.open)setShowDesign(true);}}><summary>{t('main.existingVinylDesign')}</summary>
        {showDesign&&<Suspense fallback={<p className="manual-hint">{t('main.loading')}</p>}>
          <VinylAppearanceEditor record={previewForm} onChange={patch=>{setForm(old=>({...old,...patch}));setError('');}} disabled={locked}/>
          <VinylLabelEditor record={form} onChange={patch=>{setForm(old=>({...old,vinylLabel:{...old.vinylLabel,...patch}}));setError('');}} file={labelFile} onFileChange={chosen=>{setLabelFile(chosen);setError('');}} previewUrl={labelPreview} disabled={busy} onBusyChange={setLabelBusy}/>
        </Suspense>}
      </details>}
      {error&&<p className="form-error" role="alert">{message(error)}</p>}
      <div className="editor-actions"><button type="button" className="outline-button" disabled={locked} onClick={close}>{t('main.cancel')}</button><button type="submit" className="black-button" disabled={locked}>{busy?t('main.saving'):form.id?t('main.saveChanges'):t('main.addRecord')}</button></div>
    </form>
  </Modal>;
}
function useObjectUrl(file){
  const [preview,setPreview]=useState(null);
  useEffect(()=>{if(!file){setPreview(null);return;}const url=URL.createObjectURL(file);setPreview({file,url});return()=>URL.revokeObjectURL(url);},[file]);
  return preview?.file===file ? preview.url : '';
}

function Field({label,options,wide,...props}){return <label className={'field'+(wide?' wide':'')}>{label}{options?<select {...props}>{options.map(o=>Array.isArray(o)?<option key={o[0]} value={o[0]}>{o[1]}</option>:<option key={o}>{o}</option>)}</select>:<input {...props}/>}</label>}
createRoot(document.getElementById('root')).render(<I18nProvider>{isPages?<PagesCatalogue/>:<App/>}</I18nProvider>);
