import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useI18n} from '../i18n/I18n.jsx';
import {COLLECTION_VIEW_TTL_MS, discogsErrorKey, discogsReleaseLink, findArchiveCandidates, indexArchiveRecords} from './collection.js';
import './discogs.css';

export default function DiscogsCollection({api, records, matchReady}) {
  const {locale, t} = useI18n();
  const [opened, setOpened] = useState(false);
  const [view, setView] = useState({kind: 'idle'});
  const active = useRef(null);
  const pageStatus = useRef(null);
  const index = useMemo(() => indexArchiveRecords(records), [records]);

  async function load(page = 1, moveFocus = false) {
    if (moveFocus) pageStatus.current?.focus();
    active.current?.abort();
    const request = new AbortController();
    active.current = request;
    const started = Date.now();
    setView({kind: 'loading', page});
    try {
      const result = await api(`/api/admin/discogs/collection?page=${page}`, {signal: request.signal, cache: 'no-store'});
      if (active.current !== request || request.signal.aborted) return;
      if (!result || !Array.isArray(result.items)) throw new Error('discogs.unavailable');
      const expires = started + COLLECTION_VIEW_TTL_MS;
      setView(Date.now() >= expires ? {kind: 'expired', page} : {kind: 'results', result, expires});
    } catch (error) {
      if (active.current === request && !request.signal.aborted) setView({kind: 'error', key: discogsErrorKey(error), page});
    } finally {
      if (active.current === request) active.current = null;
    }
  }

  function toggle() {
    if (opened) {
      active.current?.abort();
      active.current = null;
      setView({kind: 'idle'});
    } else {
      load();
    }
    setOpened(!opened);
  }

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (view.kind !== 'results') return;
    const {expires, result} = view;
    const expire = () => {
      if (Date.now() >= expires) setView(current => current.expires === expires && current.result === result ? {kind: 'expired', page: result.page} : current);
    };
    const timer = setTimeout(expire, Math.max(0, expires - Date.now()));
    document.addEventListener('visibilitychange', expire);
    window.addEventListener('pageshow', expire);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', expire);
      window.removeEventListener('pageshow', expire);
    };
  }, [view]);

  const num = n => n.toLocaleString(locale);
  const result = view.kind === 'results' ? view.result : null;
  return <section className="discogs-panel" aria-labelledby="discogs-heading">
    <div className="discogs-header">
      <div><p className="eyebrow">{t('discogs.readOnly')}</p><h2 id="discogs-heading">{t('discogs.heading')}</h2><p className="discogs-copy">{t('discogs.description')}</p></div>
      <button type="button" className="outline-button" aria-expanded={opened} aria-controls="discogs-content" onClick={toggle}>{opened ? t('discogs.hide') : t('discogs.load')} <span aria-hidden="true">{opened ? '−' : '↓'}</span></button>
    </div>
    <div id="discogs-content" hidden={!opened}>
      {opened && <>
        <p className="discogs-legal" lang="en">This application uses Discogs’ API but is not affiliated with, sponsored or endorsed by Discogs. ‘Discogs’ is a trademark of Zink Media, LLC.</p>
        <p ref={pageStatus} role="status" tabIndex={-1} className="discogs-status">
          {view.kind === 'loading' && t('discogs.loading')}
          {view.kind === 'expired' && t('discogs.expired')}
          {result && (result.total === 0 ? t('discogs.empty') : t('discogs.pageStatus', {page: num(result.page), pages: num(result.pages)}))}
        </p>
        {view.kind === 'error' && <p role="alert" className="form-error">{t(view.key)}</p>}
        {(view.kind === 'error' || view.kind === 'expired') && <button type="button" className="outline-button discogs-retry" onClick={() => load(view.key === 'discogs.invalidPage' ? 1 : view.page)}>{t('discogs.retry')}</button>}
        {result && <>
          {result.pages > 1 && <nav className="discogs-navigation" aria-label={t('discogs.pagination')}>
            <button type="button" className="outline-button" disabled={result.page <= 1} onClick={() => load(result.page - 1, true)}>{t('discogs.previous')}</button>
            <button type="button" className="outline-button" disabled={result.page >= result.pages} onClick={() => load(result.page + 1, true)}>{t('discogs.next')}</button>
          </nav>}
          {result.items.length > 0 && <>
            {matchReady && <p className="discogs-copy discogs-match-note">{t('discogs.matchNote')}</p>}
            <ul className="discogs-items">
              {result.items.map(item => {
                const link = discogsReleaseLink(item.releaseId);
                if (!link) return null;
                const edition = [item.year, item.formats.join(' / '), item.labels.join(' / '), item.catalogNumbers.join(' / ')].filter(Boolean).join(' · ');
                const candidates = matchReady ? findArchiveCandidates(item, index) : null;
                return <li key={`${item.releaseId}:${item.instanceId}`}>
                  <div className="discogs-release"><strong>{item.title}</strong><span>{item.artist}</span>{edition && <small>{edition}</small>}</div>
                  <div className="discogs-meta">
                    <a href={link} target="_blank" rel="noopener noreferrer" lang="en">Data provided by Discogs.</a>
                    {candidates?.catalog > 0 && <span className="discogs-candidate">{t('discogs.catalogCandidates', {count: num(candidates.catalog)})}</span>}
                    {candidates?.basic > 0 && <span className="discogs-candidate">{t('discogs.basicCandidates', {count: num(candidates.basic)})}</span>}
                  </div>
                </li>;
              })}
            </ul>
          </>}
        </>}
      </>}
    </div>
  </section>;
}
