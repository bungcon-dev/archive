export const DEFAULT_LABEL=Object.freeze({mode:'DEFAULT',layout:'MINIMAL',backgroundColor:'#D9D6C3',textColor:'#34372C',titleSource:'RECORD',titleText:'',artistSource:'RECORD',artistText:'',topText:'ARCHIVE',side:'A',speed:'NONE',imageUrl:'',imageZoom:1,imageX:0,imageY:0,imageRotation:0});
export const LABEL_ENUMS=Object.freeze({mode:['DEFAULT','CUSTOM','IMAGE'],layout:['MINIMAL','CLASSIC','TWO_TONE'],titleSource:['RECORD','CUSTOM','HIDDEN'],artistSource:['RECORD','CUSTOM','HIDDEN'],side:['NONE','A','B'],speed:['NONE','33','45','78']});
export const LABEL_FILE_MAX_BYTES=5*1024*1024;
export const LABEL_FILE_MAX_PIXELS=20*1000*1000;
export const isLabelColor=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value);
export const isLabelImageUrl=value=>typeof value==='string'&&(value===''||/^\/api\/labels\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.png$/.test(value));
// Blob URLs exist only in the preview record, never in the persisted configuration.
export const isLabelPreviewUrl=value=>isLabelImageUrl(value)||(typeof value==='string'&&/^blob:(?:https?:\/\/[^\s/]+|null)\/[a-f0-9-]+$/i.test(value));
const numberIn=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
function validField(key,value){
 if(LABEL_ENUMS[key])return LABEL_ENUMS[key].includes(value);
 if(key==='backgroundColor'||key==='textColor')return isLabelColor(value);
 if(['titleText','artistText','topText'].includes(key))return typeof value==='string'&&value.length<=(key==='topText'?60:200);
 if(key==='imageUrl')return isLabelImageUrl(value);
 if(key==='imageZoom')return numberIn(value,1,4);
 if(key==='imageX'||key==='imageY')return numberIn(value,-1,1);
 if(key==='imageRotation')return [0,90,180,270].includes(value);
 return false;
}
export function normalizeLabel(config){
 const result={...DEFAULT_LABEL};
 if(!config||typeof config!=='object'||Array.isArray(config))return result;
 for(const key of Object.keys(DEFAULT_LABEL))if(validField(key,config[key]))result[key]=config[key];
 return result;
}
export function labelValidationKey(config){
 if(config==null)return null;
 if(typeof config!=='object'||Array.isArray(config))return 'label.errorConfig';
 for(const key of Object.keys(DEFAULT_LABEL))if(config[key]!=null&&!validField(key,config[key]))return 'label.error'+key[0].toUpperCase()+key.slice(1);
 return null;
}
/** Unit-square geometry in rotated SCREEN axes, independent of viewport/device pixels. */
export function imageLayout(width,height,config){
 const c=normalizeLabel(config),valid=numberIn(width,Number.MIN_VALUE,Number.MAX_VALUE)&&numberIn(height,Number.MIN_VALUE,Number.MAX_VALUE);
 if(!valid)return null;
 const quarter=c.imageRotation%180!==0,rw=quarter?height:width,rh=quarter?width:height;
 const scale=Math.max(1/rw,1/rh)*c.imageZoom;
 const rotatedWidth=rw*scale,rotatedHeight=rh*scale;
 const overflowX=Math.max(0,(rotatedWidth-1)/2),overflowY=Math.max(0,(rotatedHeight-1)/2);
 const centerX=.5-c.imageX*overflowX,centerY=.5-c.imageY*overflowY;
 return {scale,rotatedWidth,rotatedHeight,overflowX,overflowY,centerX,centerY,width:width*scale,height:height*scale,
  style:{width:`${width*scale*100}%`,height:`${height*scale*100}%`,left:`${centerX*100}%`,top:`${centerY*100}%`,transform:`translate(-50%, -50%) rotate(${c.imageRotation}deg)`}};
}
export function labelText(record,kind){const c=normalizeLabel(record?.vinylLabel),source=c[kind+'Source'];return source==='HIDDEN'?'':source==='CUSTOM'?c[kind+'Text']:String(record?.[kind]??'');}
export function labelContrast(config){
 const c=normalizeLabel(config),luminance=hex=>{const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;};
 const a=luminance(c.backgroundColor),b=luminance(c.textColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
export function labelUploadError(code){
 const raw=typeof code==='object'?(code?.code||code?.message||''):String(code||'');
 if(/SIZE|LARGE|413|5\s?Mi?B/i.test(raw))return 'label.fileTooLarge';
 if(/PIXEL|DIMENSION|20\s?MP/i.test(raw))return 'label.fileTooManyPixels';
 if(/TYPE|FORMAT|JPEG|PNG|UNSUPPORTED/i.test(raw))return 'label.fileType';
 if(/DECODE|CORRUPT|INVALID_IMAGE/i.test(raw))return 'label.fileDecode';
 return 'label.fileUpload';
}
/** Decode once per selected file, never per drag frame. The caller retains the old file on rejection. */
export async function validateLabelFile(file){
 const fail=key=>{throw Object.assign(new Error(key),{key});};
 if(!file||!['image/jpeg','image/png'].includes(file.type))fail('label.fileType');
 if(file.size>LABEL_FILE_MAX_BYTES)fail('label.fileTooLarge');
 const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
 const png=bytes.length===8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n),jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(!(file.type==='image/png'?png:jpeg))fail('label.fileType');
 const url=URL.createObjectURL(file);
 try{
  const dimensions=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve({width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>reject(Object.assign(new Error('label.fileDecode'),{key:'label.fileDecode'}));img.src=url;});
  if(!dimensions.width||!dimensions.height)fail('label.fileDecode');
  if(dimensions.width*dimensions.height>LABEL_FILE_MAX_PIXELS)fail('label.fileTooManyPixels');
  return dimensions;
 }finally{URL.revokeObjectURL(url);}
}
// Parent integration alias. Auth errors should retain their existing main.errorAuth key.
export const labelUploadErrorKey=labelUploadError;
