import {test} from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {readLabels,describeLabels} from './labels.mjs';
async function read(body){
 const browser=await chromium.launch();
 try{const page=await browser.newPage({javaScriptEnabled:false});await page.setContent(`<!doctype html><body>${body}`);return await page.evaluate(readLabels);}
 finally{await browser.close();}
}
test('wrapped, linked and aria-labelledby labels count',async()=>{
 const found=await read('<label>Name <input></label><label for="c">City</label><select id="c"><option>A</option></select><h2 id="h">Comments</h2><textarea aria-labelledby="h"></textarea><label><input type="checkbox" style="opacity:0"> Agree</label>');
 assert.deepEqual(found,{fields:4,missing:[]});
});
test('a placeholder, a tooltip or a hidden name is not a visible label',async()=>{
 const found=await read('<input id="a" placeholder="Email"><input id="b" title="Phone"><input id="c" aria-label="Search" type="search"><label for="d" style="position:absolute;width:1px;height:1px;overflow:hidden">Age</label><input id="d"><input name="e"><label><select id="f"><option>Only options</option></select></label>');
 assert.deepEqual(found.missing.map(m=>[m.name,m.only]),[['input[type=text]#a','placeholder'],['input[type=text]#b','title'],['input[type=search]#c','hidden'],['input[type=text]#d','hidden'],['input[type=text][name=e]','none'],['select#f','hidden']]);
});
test('buttons, hidden and disabled fields are left alone, and no fields means no result',async()=>{
 const found=await read('<input type="hidden"><input type="submit"><input disabled><input style="display:none"><div style="visibility:hidden"><input></div><button>Go</button>');
 assert.deepEqual(found,{fields:0,missing:[]});assert.equal(describeLabels(found),null);
});
test('the wording names three fields and counts the rest',()=>{
 const missing=[1,2,3,4].map(i=>({name:`input#${i}`,only:'none'}));
 const bad=describeLabels({fields:5,missing});
 assert.equal(bad.ok,false);assert.match(bad.detail,/4 of 5 form fields: input#1 \(no name at all\).* and 1 more\./);assert.doesNotMatch(bad.detail,/input#4/);
 assert.equal(describeLabels({fields:2,missing:[]}).detail,'All 2 form fields have a visible label.');
});
