import {test} from 'node:test';import assert from 'node:assert/strict';import {options} from './options.mjs';
test('sample is default, custom mode requires two files and two selectors',()=>{assert.equal(options([]).sample,true);assert.equal(options(['sample.html']).out,'sample.html');assert.throws(()=>options(['--before=a']),/together/);assert.equal(options(['--before=a','--after=b','--focus=button','--motion=.hero','--out=c']).sample,false);});
test('wrong or conflicting arguments fail before browser launch',()=>{assert.throws(()=>options(['--bogus']),/Unknown option/);assert.throws(()=>options(['--out=a','b']),/one output path/);});

test('optional second focus target is accepted only for custom comparisons',()=>{assert.throws(()=>options(['--next-focus=a']),/only for local/);const o=options(['--before=a','--after=b','--focus=#a','--next-focus=#b','--motion=.hero']);assert.equal(o['next-focus'],'#b');});

test('a single page needs no before, but a before alone is refused',()=>{const o=options(['--after=a','--focus=#a','--motion=.hero']);assert.equal(o.sample,false);assert.equal(o.before,undefined);assert.throws(()=>options(['--before=a','--focus=#a','--motion=.hero']),/provide --after/);assert.throws(()=>options(['--after=a']),/together/);});

test('selectors can come from a settings file, flags win, and nothing else is accepted',async()=>{const {mkdtemp,writeFile}=await import('node:fs/promises');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const dir=await mkdtemp(join(tmpdir(),'settings-')),file=join(dir,'checks.json'),put=v=>writeFile(file,typeof v==='string'?v:JSON.stringify(v));
 await put({focus:'#a','next-focus':'#b',motion:'.m'});const o=options(['--after=p.html',`--settings=${file}`]);assert.deepEqual([o.focus,o['next-focus'],o.motion],['#a','#b','.m']);assert.equal(options(['--after=p.html',`--settings=${file}`,'--focus=#z']).focus,'#z');
 assert.throws(()=>options([`--settings=${file}`]),/give --after/);
 for(const bad of [{focus:'a',motion:'b',out:'x'},{focus:'a',motion:'b',after:'x'},{focus:1},[],'{',' '.repeat(10_001)]){await put(bad);assert.throws(()=>options(['--after=p.html',`--settings=${file}`]),/settings file/);}
 assert.throws(()=>options(['--after=p.html',`--settings=${join(dir,'none.json')}`]),/not found/);});
