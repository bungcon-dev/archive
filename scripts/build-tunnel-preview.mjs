import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('..', import.meta.url));
function replaceOnce(input, expected, replacement) {
  const i = input.indexOf(expected);
  if (i < 0 || input.indexOf(expected, i + expected.length) >= 0) {
    throw new Error('Read-only frontend source changed; review the tunnel build before publishing.');
  }
  return input.slice(0, i) + replacement + input.slice(i + expected.length);
}
const publicView = `
const tunnelCopy={
  ko:'공개 포트폴리오 · 공개로 선택된 음반만 표시합니다.',
  ja:'公開ポートフォリオ：公開対象に選ばれたレコードのみ表示します。',
  en:'Public portfolio · Only records selected for publication are shown.',
};
function TunnelPreview(){
  const [selected,setSelected]=useState(null),[records,setRecords]=useState(null),[error,setError]=useState(null),[attempt,retry]=useState(0);
  useEffect(()=>{
    const c=new AbortController(); setRecords(null); setError(null);
    (async()=>{
      try{
        const response=await fetch('/api/records',{credentials:'omit',signal:c.signal});
        if(!response.ok)throw new Error('Public API unavailable');
        const rows=await response.json();
        if(!Array.isArray(rows))throw new Error('Invalid public catalogue');
        if(!c.signal.aborted)setRecords(rows);
      }catch{if(!c.signal.aborted)setError(descriptor('main.errorServer'));}
    })();
    return ()=>c.abort();
  },[attempt]);
  return <div className="app-shell"><Catalogue records={records?.length?records:records?previewRecords:[]} selected={selected} setSelected={setSelected} load={()=>retry(i=>i+1)} loading={!records&&!error} error={error} staticPreview previewMessage={records?.length?tunnelCopy:undefined}/></div>;
}
`;
await build({
  root, configFile:false, mode:'tunnel', base:'/',
  plugins:[{
    name:'portfolio-read-only', enforce:'pre',
    transform(code,id){
      if(resolve(id)!==resolve(root,'src/main.jsx'))return;
      code=replaceOnce(code,'function StaticPreview()',publicView+'\nfunction StaticPreview()');
      code=replaceOnce(code,'setSelected,staticPreview=false})','setSelected,staticPreview=false,previewMessage})');
      code=replaceOnce(code,'{previewCopy[locale]}','{(previewMessage??previewCopy)[locale]}');
      return replaceOnce(code,"import.meta.env.MODE==='pages'?<StaticPreview/>:<App/>",'<TunnelPreview/>');
    },
  },react()],
  build:{outDir:resolve(process.argv[2] ?? resolve(root,'dist-tunnel')),emptyOutDir:false},
});
