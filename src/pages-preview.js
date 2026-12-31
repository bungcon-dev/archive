import {normalizeAppearance} from './vinyl/appearance.js';
import {normalizePattern} from './vinyl/pattern.js';

// Fictional examples for GitHub Pages. Never copy the live archive here.
export const previewRecords = [
  {
    id:1,title:'Paper Lantern Sessions',artist:'Example Quartet',format:'VINYL',status:'OWNED',year:1985,
    genre:'Jazz',label:'Example Records',catalogNumber:'DEMO-001',country:'Japan',vinylColor:'#936c46',
    releaseDetails:{
      released:'1985-10-18',style:'Modal Jazz',formatDetails:'12″, 33⅓ RPM, Stereo',
      matrixRunout:'DEMO-001 A / DEMO-001 B',tracklist:'A1. Lantern Light\nB1. After the Rain',
      credits:'Performed by Example Quartet',companies:'Example Records',
    },
  },
  {id:2,title:'Blue Hour Studies',artist:'Example Ensemble',format:'VINYL',status:'OWNED',year:1992,vinylColor:'#324d6b'},
  {id:3,title:'Window Seat Tapes',artist:'Example Trio',format:'CD',status:'WANTED',year:2001},
];

// Navigation only: this URL goes to the current computer, never to a public admin API.
export const hostEditor = {
  href:'http://127.0.0.1:8181/admin',
  label:{ko:'음반 등록 (서버를 실행 중인 Mac에서만)',ja:'レコードを登録（サーバーを実行中のMacのみ）',en:'Add records (on the Mac running the server only)'},
};

export const previewCopy = {
  ko:{unconfigured:'공개 미리보기 · 예시 음반만 표시됩니다.',loading:'공개 목록을 불러오는 중 · 지금은 예시 음반만 표시됩니다.',unavailable:'공개 목록을 불러올 수 없어 예시 음반만 표시합니다.',empty:'공개 목록이 비어 있어 예시 음반만 표시합니다.',live:'공개 음반 목록 · 읽기 전용'},
  ja:{unconfigured:'公開プレビュー：サンプルのみ表示しています。',loading:'公開リストを取得中です。現在はサンプルのみ表示しています。',unavailable:'公開リストを取得できないため、サンプルのみ表示しています。',empty:'公開リストが空のため、サンプルのみ表示しています。',live:'公開レコード一覧（閲覧専用）'},
  en:{unconfigured:'Public preview: sample records only.',loading:'Loading the public catalogue. For now, only sample records are shown.',unavailable:'The public catalogue is unavailable. Only sample records are shown.',empty:'The public catalogue is empty. Only sample records are shown.',live:'Public record catalogue (read only).'},
};

const demo = status => ({status, records: previewRecords});

function publicRecord(raw) {
  if (!raw || !Number.isSafeInteger(raw.id) || raw.id < 1 ||
      typeof raw.title !== 'string' || typeof raw.artist !== 'string' ||
      !['VINYL','CD','CASSETTE'].includes(raw.format) || !['OWNED','WANTED'].includes(raw.status)) {
    throw new TypeError('Invalid public record');
  }
  const {id,title,artist,format,status} = raw;
  const record = {id,title,artist,format,status};
  if (Number.isInteger(raw.year)) record.year = raw.year;
  // Allow public display metadata and artwork settings, but no private fields or image URLs.
  for (const key of ['genre','label','catalogNumber','condition','country','createdAt']) {
    if (typeof raw[key] === 'string') record[key] = raw[key];
  }
  return {...record, ...normalizeAppearance(raw), ...normalizePattern(raw)};
}

export async function loadPagesRecords(endpoint, {signal, fetchRecords = globalThis.fetch, timeoutMs = 5000} = {}) {
  if (!endpoint) return demo('unconfigured');
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), timeoutMs);
  try {
    const requestSignal = signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal;
    const response = await fetchRecords(endpoint, {method:'GET', mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', signal:requestSignal});
    if (!response.ok) return demo('unavailable');
    const payload = await response.json();
    if (!Array.isArray(payload)) return demo('unavailable');
    if (!payload.length) return demo('empty');
    return {status:'live', records:payload.map(publicRecord)};
  } catch {
    return demo('unavailable');
  } finally {
    clearTimeout(timer);
  }
}
