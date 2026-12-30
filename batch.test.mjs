import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,readdir} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('./batch.mjs',import.meta.url));
test('several pages get one report each and an index, and one bad file does not stop the rest',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'batch-')),out=join(dir,'out');
 const page=body=>`<!doctype html><style>a:focus-visible{outline:3px solid}</style><a href="#x">Go</a><div class="m">${body}</div>`;
 await writeFile(join(dir,'ok.html'),page('fine'));await writeFile(join(dir,'wide & long.html'),page('<div style="width:2000px">x</div>'));
 const r=spawnSync(process.execPath,[cli,'--focus=a','--motion=.m',`--out-dir=${out}`,join(dir,'ok.html'),join(dir,'missing.html'),join(dir,'wide & long.html')],{encoding:'utf8'});
 assert.equal(r.status,3);assert.deepEqual((await readdir(out)).sort(),['01-ok.html','03-wide-long.html','index.html']);
 const index=await readFile(join(out,'index.html'),'utf8');assert.match(index,/3 pages: 1 pass, 1 fail, 1 not checked/);assert.match(index,/wide &amp; long\.html/);assert.match(index,/href="03-wide-long\.html"/);assert.doesNotMatch(index,/href="02-/);assert.match(index,/No horizontal overflow · /);assert.equal(index.match(/No horizontal overflow/g).length,1);assert.doesNotMatch(index,/Keyboard focus|Reduced motion/);assert.match(r.stdout,/FAIL .*wide & long\.html: No horizontal overflow/);
 assert.equal(spawnSync(process.execPath,[cli,'--focus=a'],{encoding:'utf8'}).status,3);
});

test('attention-only hides passing pages from the index but keeps them counted',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'attention-')),ex=fileURLToPath(new URL('./examples/',import.meta.url));
 const go=(out,...pages)=>spawnSync(process.execPath,[cli,'--attention-only',`--settings=${join(ex,'checks.json')}`,`--out-dir=${join(dir,out)}`,...pages.map(p=>join(ex,p))],{encoding:'utf8'});
 assert.equal(go('a','page.html','wide.html').status,1);const a=await readFile(join(dir,'a','index.html'),'utf8');assert.match(a,/2 pages: 1 pass, 1 fail, 0 not checked/);assert.match(a,/wide\.html/);assert.doesNotMatch(a,/>page\.html</);
 assert.equal(go('b','page.html').status,0);assert.match(await readFile(join(dir,'b','index.html'),'utf8'),/No page needs attention/);
});
