import {DEFAULT_VINYL_COLOR, DEFAULT_VINYL_FINISH, normalizeAppearance} from './vinyl/appearance.js';
import {DEFAULT_PATTERN, normalizePattern} from './vinyl/pattern.js';
import {DEFAULT_LABEL, normalizeLabel} from './vinyl/label.js';

export const releaseFields = Object.freeze({released:10, style:200, formatDetails:250, matrixRunout:1000, tracklist:5000, credits:5000, companies:2000});
export const recordDefaults = Object.freeze({
  title:'', artist:'', format:'VINYL', status:'OWNED', genre:'', label:'', catalogNumber:'',
  condition:'', location:'', notes:'', coverUrl:'', country:'', barcode:'',
  vinylColor:DEFAULT_VINYL_COLOR, vinylFinish:DEFAULT_VINYL_FINISH, ...DEFAULT_PATTERN, vinylLabel:DEFAULT_LABEL,
});

export function validReleaseDate(value) {
  if (!value) return true;
  const parts = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (!parts) return false;
  const year = Number(parts[1]), month = Number(parts[2] ?? 1), day = Number(parts[3] ?? 1);
  return year >= 1800 && year <= 2200 && month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function createRecordForm(record = {}) {
  const fields = Object.fromEntries(Object.entries(recordDefaults).map(([key,value])=>[key,record[key] ?? value]));
  const releaseDetails = Object.fromEntries(Object.keys(releaseFields).map(key=>[key,record.releaseDetails?.[key] ?? '']));
  if (!releaseDetails.released && record.year) releaseDetails.released = String(record.year);
  return {...fields, id:record.id, ...normalizeAppearance(record), ...normalizePattern(record), vinylLabel:normalizeLabel(record.vinylLabel), releaseDetails};
}

export function recordPayload(form, {coverUrl = form.coverUrl, vinylLabel = form.vinylLabel} = {}) {
  const trim = value => typeof value === 'string' ? value.trim() : value;
  const releaseDetails = Object.fromEntries(Object.keys(releaseFields).map(key=>[key,trim(form.releaseDetails[key])]));
  const values = Object.fromEntries(Object.keys(recordDefaults).map(key=>[key,trim(form[key])]));
  return {...values,...normalizeAppearance(form),...normalizePattern(form),coverUrl,vinylLabel:normalizeLabel(vinylLabel),releaseDetails,
    year:releaseDetails.released ? Number(releaseDetails.released.slice(0,4)) : null};
}
