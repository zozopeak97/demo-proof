import {test} from 'node:test';import assert from 'node:assert/strict';import {report,changesText} from './report.mjs';
const row=(label,checks)=>({label,checks,detail:{desktop:{},mobile:{}},desktop:'',mobile:''});
const summary=(before,after)=>report([row('Before',before),row('After',after)]).match(/<section class="changes"[\s\S]*?<\/section>/)[0];
test('changed checks list new failures first and keep unchanged passes out',()=>{const s=summary({keyboard:false,motion:true,layout:true,tabOrder:false},{keyboard:true,motion:false,layout:true,tabOrder:false});assert.ok(s.indexOf('Newly failing (1)')<s.indexOf('Fixed (1)'));assert.match(s,/group-broke[\s\S]*Reduced motion[\s\S]*group-fixed[\s\S]*Keyboard focus[\s\S]*Failing in both \(1\)[\s\S]*Forward and reverse Tab/);assert.doesNotMatch(s,/horizontal overflow/);});
test('says so when no check changed result',()=>{const same={keyboard:true,motion:true,layout:true};const s=summary(same,same);assert.match(s,/No check changed result/);assert.doesNotMatch(s,/<ul>/);});
test('command-line summary lists the same groups in the same order as the report',()=>{const rows=[row('Before',{keyboard:false,motion:true,layout:true,tabOrder:false}),row('After',{keyboard:true,motion:false,layout:true,tabOrder:false})];assert.equal(changesText(rows),'What changed\nNewly failing (1):\n  - Reduced motion\nFixed (1):\n  - Keyboard focus\nFailing in both (1):\n  - Forward and reverse Tab');assert.equal(changesText([row('Before',{layout:true}),row('After',{layout:true})]),'What changed\nNo check changed result.');});

test('the first line says how the newest version did, in both languages',async()=>{const {verdict}=await import('./report.mjs');
 const before={label:'Before',checks:{keyboard:false,motion:true,layout:false}},after={label:'After',checks:{keyboard:true,motion:false,layout:false}};
 const v=verdict([before,after]);assert.equal(v.ok,false);assert.equal(v.en,'After: 2 of 3 checks fail: Reduced motion, No horizontal overflow. Since before: 1 fixed, 1 newly failing.');assert.match(v.ar,/الفحوصات الفاشلة 2 من 3/);
 const one=verdict([{label:'Page',checks:{keyboard:true,motion:true,layout:true}}]);assert.equal(one.ok,true);assert.equal(one.en,'This page: all 3 checks pass.');assert.doesNotMatch(one.ar,/قبل/);});

test('the table has one cell per check, version and width, and marks the failing one', async () => {
 const { matrix } = await import('./report.mjs');
 const cell = ok => ({ ok, detail: '', detailAr: '' });
 const side = (label, phone) => ({ label, checks: {}, detail: { desktop: { layout: cell(true) }, mobile: { layout: cell(phone) } } });
 const table = matrix([side('Before', false), side('After', true)]);
 assert.match(table, /<td class="pass">PASS<\/td><td class="fail">FAIL<\/td><td class="pass">PASS<\/td><td class="pass">PASS<\/td>/);
 assert.equal(matrix([row('Page', {})]), '');
});

test('the bug text lists only failures, merges identical widths and stays out of passing reports', async () => {
 const { bugText } = await import('./report.mjs');
 const cell = (ok, detail) => ({ ok, detail, detailAr: detail });
 const r = { label: 'Page', checks: {}, desktop: '', mobile: '', detail: {
  desktop: { keyboard: cell(false, 'no outline'), motion: cell(true, 'still'), layout: cell(true, 'fits') },
  mobile: { keyboard: cell(false, 'no outline'), motion: cell(true, 'still'), layout: cell(false, '</textarea><b>wide') } } };
 const text = bugText(r);
 assert.match(text, /^Bug report\n1\. Keyboard focus\n   Screen: Desktop 1024px and Phone 375px\n   Expected: .+\n   Happened: no outline\n2\. No horizontal overflow\n   Screen: Phone 375px\n/);
 assert.doesNotMatch(text, /Reduced motion|still/);
 assert.match(text, /تقرير خلل/);
 assert.doesNotMatch(report([r]), /<b>wide/);
 const fine = { ...r, detail: { desktop: { motion: cell(true, 'still') }, mobile: {} } };
 assert.equal(bugText(fine), '');
 assert.doesNotMatch(report([fine]), /class="bug"/);
});

test('a check that only one version has is listed, not silently dropped', () => {
 const rows = [row('Before', { layout: true, labels: false }), row('After', { layout: true })];
 assert.match(changesText(rows), /Checked in only one version \(1\):\n  - Form field labels/);
 assert.doesNotMatch(changesText(rows), /No check changed/);
});
