import {test} from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {readContrast,describeContrast} from './contrast.mjs';
async function measure(body){
 const browser=await chromium.launch();
 try{const page=await browser.newPage({javaScriptEnabled:false});await page.setContent(`<!doctype html><body style="margin:0">${body}`);return await page.evaluate(readContrast);}
 finally{await browser.close();}
}
test('faint text is named with its ratio and large text gets the lower limit',async()=>{
 const found=await measure('<p id="faint" style="color:#999">Faint</p><p style="color:#000">Dark</p><h1 style="color:#888">Large</h1><p class="see" style="color:rgba(0,0,0,.3)">See through</p>');
 assert.equal(found.measured,4);
 assert.deepEqual(found.faint,[{name:'p#faint',ratio:2.84,needs:4.5},{name:'p.see',ratio:2.1,needs:4.5}]);
});
test('the background comes from the nearest solid parent, through tinted layers',async()=>{
 const found=await measure('<div style="background:#000"><div style="background:rgba(255,255,255,.1)"><p style="color:#fff">Light on dark</p></div><p id="x" style="color:#333">Dark on dark</p></div>');
 assert.equal(found.measured,2);assert.deepEqual(found.faint.map(f=>f.name),['p#x']);
});
test('text over pictures or effects is not measured, and hidden text is skipped',async()=>{
 const found=await measure('<div style="background:linear-gradient(#000,#fff)"><p>On a gradient</p></div><p style="opacity:.5">Faded</p><p style="position:absolute;top:40px">Floating</p><p style="display:none;color:#eee">Hidden</p><p style="position:absolute;left:-999px;color:#eee">Off screen</p><p style="visibility:hidden;color:#eee">Invisible</p>');
 assert.deepEqual([found.measured,found.unmeasured,found.faint.length],[0,3,0]);
 assert.equal(describeContrast(found),null);
});
test('the wording counts what failed and what was not measured',()=>{
 const faint=[1,2,3,4].map(i=>({name:`p#${i}`,ratio:2,needs:4.5}));
 const bad=describeContrast({measured:9,unmeasured:2,faint});
 assert.equal(bad.ok,false);assert.match(bad.detail,/4 of 9 places: p#1 \(2:1, needs 4\.5:1\).* and 1 more\. Not measured .*: 2\./);assert.doesNotMatch(bad.detail,/p#4/);
 assert.equal(describeContrast({measured:3,unmeasured:0,faint:[]}).detail,'All 3 measured pieces of text meet the WCAG AA contrast ratio.');
});
