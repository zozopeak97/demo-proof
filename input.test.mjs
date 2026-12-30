import {test} from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {mkdtemp,writeFile,access} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('./proof.mjs',import.meta.url));
test('bad input gives one plain line, exit 3 and no report',async()=>{const dir=await mkdtemp(join(tmpdir(),'proof-')),good=join(dir,'good.html'),big=join(dir,'big.html'),out=join(dir,'out.html');await writeFile(good,'<p>ok</p>');await writeFile(big,'x'.repeat(600_000));
 for(const [before,after,expected] of [[join(dir,'none.html'),good,/before file was not found/],[good,big,/after file is 600 KB; the limit is 512 KB/],[dir,good,/before path is not a file/]]){const r=spawnSync(process.execPath,[cli,'--before',before,'--after',after,'--focus','a','--motion','svg','--out',out],{encoding:'utf8'});assert.equal(r.status,3);assert.match(r.stderr,expected);assert.equal(r.stderr.trim().split('\n').length,1);await assert.rejects(access(out));}
 for(const args of [['--before',good],['--nope']]){const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});assert.equal(r.status,3);assert.equal(r.stderr.trim().split('\n').length,1);}});

test('a single page is checked on its own, and its failures set the exit code',async()=>{const {mkdtemp,writeFile,readFile}=await import('node:fs/promises');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {spawnSync}=await import('node:child_process');const {fileURLToPath}=await import('node:url');
 const dir=await mkdtemp(join(tmpdir(),'single-'));await writeFile(join(dir,'p.html'),'<!doctype html><style>a:focus-visible{outline:3px solid}</style><a href="#x">Go</a><div class="m">ok</div>');
 const go=focus=>spawnSync(process.execPath,[fileURLToPath(new URL('./proof.mjs',import.meta.url)),'--after',join(dir,'p.html'),'--focus',focus,'--motion','.m','--out',join(dir,'o.html')],{encoding:'utf8'});
 const ok=go('a');assert.equal(ok.status,0);assert.deepEqual(JSON.parse(ok.stdout).map(r=>r.label),['Page']);const out=await readFile(join(dir,'o.html'),'utf8');assert.match(out,/no earlier version to compare/);assert.doesNotMatch(out,/What changed|id="pair-/);
 assert.equal(go('button').status,1);});

test('an empty or binary page is refused instead of reported as failing', async () => {
  const { mkdtemp, writeFile } = await import('node:fs/promises');
  const { spawnSync } = await import('node:child_process');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const dir = await mkdtemp(join(tmpdir(), 'demo-proof-bad-'));
  for (const [name, body, said] of [['empty.html', ' \n', /file is empty/], ['binary.html', 'PNG\u0000\u0001', /not a text HTML file/]]) {
    await writeFile(join(dir, name), body);
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('./proof.mjs', import.meta.url)), '--after', join(dir, name), '--focus', 'a', '--motion', 'svg', '--out', join(dir, 'out.html')], { encoding: 'utf8' });
    assert.equal(r.status, 3);
    assert.match(r.stderr, said);
  }
});
