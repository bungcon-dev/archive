/** Geometry v2. Palette, opacity, viewport and theme are deliberately NOT inputs.
 * Pure bounded SVG contours: no assets, filters, textures or animation loop.
 * MARBLE uses v2; SPLATTER intentionally retains exact v1 geometry and seed output.
 */
export const PATTERN_GEOMETRY_VERSION=2;
export const PATTERN_GEOMETRY_VERSIONS=Object.freeze({SOLID:1,SPLATTER:1,MARBLE:2});
export const MAX_PATTERN_PATHS=224;
export function seededRandom(seed){let n=seed>>>0;return()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
const f=n=>Number(n.toFixed(2));
const pt=p=>`${f(p[0])} ${f(p[1])}`;
const TAU=Math.PI*2;
// Closed Catmull-Rom contours, including rounded and blunt tips rather than lines.
function contour(points){let d='M'+pt(points[0]);for(let i=0;i<points.length;i++){const a=points[(i-1+points.length)%points.length],b=points[i],c=points[(i+1)%points.length],e=points[(i+2)%points.length];d+=`C${pt([b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6])} ${pt([c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6])} ${pt(c)}`;}return d+'Z';}
function add(paths,points,kind,slot,opacity){paths.push({d:contour(points),kind,slot,opacity:f(opacity)});}
function splatter(rnd,density,scale){
 const paths=[],count=32+Math.round(density*128),clusters=Array.from({length:7},()=>rnd()*TAU);
 for(let i=0;i<count;i++){
  const angle=rnd()<.24?clusters[Math.floor(rnd()*clusters.length)]+(rnd()-.5)*.28:rnd()*TAU;
  const long=rnd()<.74,start=long?65+rnd()*80:130+rnd()*105;
  const end=Math.min(282,start+(long?75+rnd()*120:12+rnd()*58));
  const ox=(rnd()-.5)*28,oy=(rnd()-.5)*28,width=(1.4+Math.pow(rnd(),1.4)*10)*scale;
  const bend=(rnd()-.5)*.11,phase=rnd()*TAU,upper=[],lower=[];
  for(let k=0;k<=8;k++){
   const t=k/8,r=start+(end-start)*t,a=angle+bend*Math.sin(t*Math.PI)+Math.sin(t*8+phase)*.006;
   const x=256+ox+Math.cos(a)*r,y=256+oy+Math.sin(a)*r;
   const taper=k===0?.14:k===8?.03:(.40+Math.sin(t*Math.PI)*.60);
   const w=width*taper*(.7+rnd()*.6)/2;
   upper.push([x-Math.sin(a)*w,y+Math.cos(a)*w]);lower.push([x+Math.sin(a)*w,y-Math.cos(a)*w]);
  }
  paths.push({d:contour([...upper,...lower.reverse()]),opacity:f(.55+rnd()*.45),slot:i});
 }
 // Non-circular flecks and a few stretched clusters, not a uniform polka-dot field.
 const flecks=6+Math.round(density*54);
 for(let j=0;j<flecks;j++){
  const a=rnd()*TAU,r=90+Math.sqrt(rnd())*163,cx=256+Math.cos(a)*r,cy=256+Math.sin(a)*r;
  const large=j%9===0,rx=(large?3+rnd()*5:.5+rnd()*2)*scale,ry=rx*(1.5+rnd()*2.5),points=[];
  for(let k=0;k<9;k++){const t=k/9*TAU,jitter=.65+rnd()*.7,x=Math.cos(t)*rx*jitter,y=Math.sin(t)*ry*jitter;points.push([cx+x*Math.sin(a)+y*Math.cos(a),cy-x*Math.cos(a)+y*Math.sin(a)]);}
  paths.push({d:contour(points),opacity:f(.45+rnd()*.5),slot:paths.length});
 }
 return paths;
}
function marble(rnd,density,scale){
 const paths=[],phase=rnd()*TAU,rotation=rnd()*TAU;
 // One coherent deformation field folds all regions AND their veins together.
 const vortices=Array.from({length:3},()=>({x:(rnd()-.5)*300,y:(rnd()-.5)*300,r:125+rnd()*95,turn:(rnd()<.5?-1:1)*(1.25+rnd()*1.4)}));
 function flow(x,y){
  let px=x+28*Math.sin(y*.009+phase),py=y+32*Math.sin(x*.011+phase);
  for(const v of vortices){const dx=px-v.x,dy=py-v.y,a=v.turn*Math.exp(-(dx*dx+dy*dy)/(v.r*v.r)),c=Math.cos(a),s=Math.sin(a);px=v.x+dx*c-dy*s;py=v.y+dx*s+dy*c;}
  return[256+px*Math.cos(rotation)-py*Math.sin(rotation),256+px*Math.sin(rotation)+py*Math.cos(rotation)];
 }
 const regions=[];
 for(let i=0;i<4+Math.round(density*6);i++){
  const a=i*2.399963+(rnd()-.5)*.9,r=60+Math.sqrt(rnd())*150;
  const region={x:Math.cos(a)*r,y:Math.sin(a)*r,rx:(70+rnd()*74)*Math.sqrt(scale),ry:(40+rnd()*58)*Math.sqrt(scale),angle:rnd()*TAU,phase:rnd()*TAU,slot:i};regions.push(region);
 }
 // Lobed, unequal PVC masses, not parallel sinusoidal stripes. Angular sampling
 // is dense enough to preserve the broad lobes through the shared folding field.
 function local(region,t,offset=0){const lobe=1+.17*Math.sin(t*3+region.phase)+.12*Math.cos(t*2-region.phase)+.055*Math.sin(t*5+phase),x=Math.cos(t)*(region.rx*lobe+offset),y=Math.sin(t)*(region.ry*lobe+offset),c=Math.cos(region.angle),s=Math.sin(region.angle);return flow(region.x+x*c-y*s,region.y+x*s+y*c);}
 function arc(region,start,length,width,drift,phase2,offset=0){const a=[],b=[];for(let k=0;k<=32;k++){const u=k/32,t=start+length*u,w=width*(.15+.85*Math.pow(Math.sin(u*Math.PI),.7))*(.7+.3*Math.sin(t*3+phase2)),o=offset+drift*Math.sin(u*Math.PI+phase2);a.push(local(region,t,o+w));b.push(local(region,t,o-w));}return[...a,...b.reverse()];}
 for(const region of regions){
  // Only portions of each edge diffuse. Two low-alpha contour bands replace a
  // uniformly hard outline or an expensive SVG blur; they share the region slot.
  const start=rnd()*TAU,length=1.2+rnd()*2.4;
  add(paths,arc(region,start,length,3.5*scale,0,phase,6*scale),'boundary',region.slot,.075+rnd()*.045);
  add(paths,arc(region,start+.08,length*.94,2.5*scale,0,phase,2.5*scale),'boundary',region.slot,.15+rnd()*.07);
  const points=Array.from({length:64},(_,k)=>local(region,k/64*TAU));
  add(paths,points,'region',region.slot,.3+rnd()*.23);
  // Spatial alpha is geometry-seeded, never derived from palette/material.
  // Three stops keep the body softly varied without textures or SVG filters.
  paths[paths.length-1].fade={x1:f(points[0][0]),y1:f(points[0][1]),x2:f(points[32][0]),y2:f(points[32][1]),middle:f(.35+rnd()*.3),start:f(.23+rnd()*.2),end:f(.18+rnd()*.24)};
 }
 // Medium folded tongues and fine interrupted veins follow different portions
 // of the masses, with unequal spans and offsets instead of repeated full bands.
 const flows=8+Math.round(density*20),veins=12+Math.round(density*42);
 for(let i=0;i<flows+veins;i++){
  const fine=i>=flows,region=regions[Math.floor(rnd()*regions.length)],start=rnd()*TAU,length=(fine?.35:.7)+rnd()*(fine?3:3.8);
  const width=(fine?.35+rnd()*1.25:4+rnd()*13)*scale,drift=(rnd()-.5)*(fine?35:64),offset=(rnd()-.5)*region.ry*.9;
  add(paths,arc(region,start,length,width,drift,rnd()*TAU,offset),fine?'vein':'flow',i+regions.length,fine?.22+rnd()*.4:.3+rnd()*.4);
 }
 return paths;
}
export function createPatternGeometry(type,density,scale,seed){
 if(type==='SOLID'||!['MARBLE','SPLATTER'].includes(type)||!Number.isFinite(density)||density<=0||density>1||!Number.isFinite(scale)||scale<.25||scale>2||!Number.isInteger(seed)||seed<0||seed>2147483647)return [];
 const rnd=seededRandom(seed),paths=(type==='MARBLE'?marble:splatter)(rnd,density,scale);
 if(paths.length>MAX_PATTERN_PATHS)throw new Error('Pattern geometry budget exceeded');
 return paths;
}
