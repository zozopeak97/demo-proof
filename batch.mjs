// Several single pages in one run: one report each, plus an index. Each page is checked by proof.mjs on its own,
// so one bad file does not stop the others and the browser limits are exactly the same.
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {basename,extname,join} from 'node:path';
import {parseArgs} from 'node:util';
import {labels} from './report.mjs';
import {refusal} from './options.mjs';
import {fileURLToPath} from 'node:url';
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stop(message){console.error(`Demo Proof: ${message}`);process.exit(3);}
let values,pages;
try{({values,positionals:pages}=parseArgs({allowPositionals:true,options:{focus:{type:'string'},'next-focus':{type:'string'},motion:{type:'string'},settings:{type:'string'},'out-dir':{type:'string'},'attention-only':{type:'boolean'}}}));}catch(e){stop(e.message);}
if(!values['out-dir']||!pages.length||pages.length>20)stop('give --out-dir and 1 to 20 pages.');
const shared=['focus','next-focus','motion','settings'].flatMap(k=>values[k]===undefined?[]:[`--${k}=${values[k]}`]);
try{mkdirSync(values['out-dir'],{recursive:true});}catch(e){stop(`the output folder could not be made (${e.code}).`);}
const names=pages.map((page,i)=>`${String(i+1).padStart(2,'0')}-${basename(page,extname(page)).replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,40)||'page'}.html`);
// Checked for every file first, so nothing is removed or written when one of them would be lost.
for(const name of ['index.html',...names]){const refused=refusal(join(values['out-dir'],name),[...pages,values.settings]);if(refused)stop(refused);}
const rows=pages.map((page,i)=>{
  const file=names[i];
  rmSync(join(values['out-dir'],file),{force:true});
  const run=spawnSync(process.execPath,[fileURLToPath(new URL('./proof.mjs',import.meta.url)),`--after=${page}`,...shared,`--out=${join(values['out-dir'],file)}`],{encoding:'utf8'});
  const state=run.status===0?'pass':run.status===1?'fail':'error';
  const note=state==='error'?(run.stderr.trim().split('\n').pop()||'the check did not finish').replace(/^Demo Proof: /,''):'';
  let failed=[];
  if(state==='fail')try{const [result]=JSON.parse(run.stdout);failed=Object.keys(labels).filter(k=>result[k]===false);}catch{}
  console.log(`${state.toUpperCase()} ${page}${note?`: ${note}`:failed.length?`: ${failed.map(k=>labels[k][0]).join(', ')}`:''}`);
  return {page:basename(page),file,state,note,failed};
});
const count=s=>rows.filter(r=>r.state===s).length;
const listed=values['attention-only']?rows.filter(r=>r.state!=='pass'):rows;
const words={pass:['All checks pass','كل الفحوصات ناجحة'],fail:['Some checks fail','بعض الفحوصات فاشلة'],error:['Not checked','لم تُفحص']};
try{writeFileSync(join(values['out-dir'],'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demo Proof index</title><style>body{font:16px system-ui;max-width:760px;margin:auto;padding:20px;background:#111a21;color:#f0f6f0;line-height:1.5}a{color:#a8dcff}ul{list-style:none;padding:0}li{border-top:1px solid #405357;padding:12px 0;overflow-wrap:anywhere}.pass{color:#a5edbd}.fail,.error{color:#ffc0b8}</style><h1>Demo Proof</h1><p>${rows.length} pages: ${count('pass')} pass, ${count('fail')} fail, ${count('error')} not checked.</p><p lang="ar" dir="rtl">الصفحات: ${rows.length}، الناجحة ${count('pass')}، الفاشلة ${count('fail')}، غير المفحوصة ${count('error')}.</p>${values['attention-only']?`<p>${listed.length?'Listing only pages that need attention.':'No page needs attention.'} <span lang="ar" dir="rtl">${listed.length?'تُعرض فقط الصفحات التي تحتاج انتباهًا.':'لا توجد صفحة تحتاج انتباهًا.'}</span></p>`:''}<ul>${listed.map(r=>`<li>${r.state==='error'?`<bdi>${h(r.page)}</bdi>`:`<a href="${encodeURIComponent(r.file)}"><bdi>${h(r.page)}</bdi></a>`}<br><strong class="${r.state}">${words[r.state][0]} · <span lang="ar">${words[r.state][1]}</span></strong>${r.note?`<br>${h(r.note)}`:''}${r.failed.map(k=>`<br>${h(labels[k][0])} · <span lang="ar">${h(labels[k][1])}</span>`).join('')}</li>`).join('')}</ul></html>`);}catch(e){stop(`the index could not be written (${e.code}).`);}
process.exitCode=count('error')?3:count('fail')?1:0;
