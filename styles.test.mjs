import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright';import {reaches} from './styles.mjs';
const cli=fileURLToPath(new URL('./proof.mjs',import.meta.url));
const run=(args,nodeArgs=[])=>new Promise(done=>{const p=spawn(process.execPath,[...nodeArgs,cli,...args]);let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.on('close',status=>done({status,out,err}));});
async function pixel(report,x,y){const shot=report.match(/href="data:image\/png;base64,([^"]+)"/)[1];const b=await chromium.launch();try{const p=await b.newPage();return await p.evaluate(async([d,x,y])=>{const i=new Image();i.src='data:image/png;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return [...g.getImageData(x,y,1,1).data].slice(0,3);},[shot,x,y]);}finally{await b.close();}}
test('a named stylesheet is applied with no request and no other file read',async()=>{
 const hits=[];const server=createServer((q,r)=>{hits.push(q.url);r.end();});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const root=await mkdtemp(join(tmpdir(),'style-')),dir=join(root,'site');await mkdir(dir);const web=`http://127.0.0.1:${server.address().port}`;
  await writeFile(join(dir,'secret.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90" fill="#f0f"/></svg>');
  await writeFile(join(dir,'other.css'),'body{background:#f0f !important}');
  const near=pathToFileURL(join(dir,'secret.svg'));
  await writeFile(join(dir,'site.css'),`@import "other.css";@import url(${web}/import.css);body{margin:0;background:#0a0}a{color:#000}a:focus-visible{outline:3px solid}.box{width:90px;height:90px;background-image:url(secret.svg),url(${near}),url(${web}/bg.png)}@font-face{font-family:x;src:url(${web}/f.woff2)}.box{font-family:x}`);
  await writeFile(join(dir,'p.html'),`<!doctype html><link rel="stylesheet" href="./site.css?v=2"><link rel="stylesheet" href="${web}/remote.css"><body><div class="box">a</div><a href="#x">Go</a><img src="secret.svg"><img src="${web}/i.png"></body>`);
  const log=join(root,'reads.log'),spy=join(root,'spy.mjs');
  await writeFile(spy,`import fs from 'node:fs';import {syncBuiltinESMExports} from 'node:module';const add=fs.appendFileSync;
for(const [api,names] of [[fs,['readFile','readFileSync','open','openSync','createReadStream','readdir','readdirSync']],[fs.promises,['readFile','open','readdir']]])for(const n of names){const real=api[n];api[n]=function(p,...a){if(String(p).startsWith(${JSON.stringify(dir)}))add(${JSON.stringify(log)},String(p)+'\\n');return real.call(this,p,...a);};}
syncBuiltinESMExports();`);
  const out=join(root,'o.html');
  const r=await run(['--after',join(dir,'p.html'),'--after-style',join(dir,'site.css'),'--focus','a','--motion','.box','--out',out],['--import',pathToFileURL(spy).href]);
  assert.equal(r.status,0,r.err);assert.deepEqual(hits,[]);
  assert.deepEqual([...new Set((await readFile(log,'utf8')).trim().split('\n'))].sort(),[join(dir,'p.html'),join(dir,'site.css')]);
  assert.match(r.err,/uses @import or url\(\)/);assert.match(r.err,/not loaded: http:\/\/127/);
  const report=await readFile(out,'utf8');assert.deepEqual(await pixel(report,600,300),[0,170,0]);assert.deepEqual(await pixel(report,45,45),[0,170,0]);
 }finally{server.close();}
});
test('a stylesheet the page does not link is refused and no report is written',async()=>{const dir=await mkdtemp(join(tmpdir(),'style-'));
 await writeFile(join(dir,'p.html'),'<!doctype html><link rel="stylesheet" href="a.css"><a href="#x">Go</a>');await writeFile(join(dir,'b.css'),'a{color:red}');
 const r=await run(['--after',join(dir,'p.html'),'--after-style',join(dir,'b.css'),'--focus','a','--motion','a','--out',join(dir,'o.html')]);
 assert.equal(r.status,3);assert.match(r.err,/0 stylesheet links named b\.css/);await assert.rejects(readFile(join(dir,'o.html')));});
test('only references to other files count as reaching out',()=>{assert.equal(reaches('a{background:url(data:image/png;base64,AA)}b{fill:url("#g")}'),false);assert.equal(reaches('a{background:url( "x.png")}'),true);assert.equal(reaches('@import "x.css";'),true);});
