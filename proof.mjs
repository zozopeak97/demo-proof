import { chromium } from 'playwright';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { fixture } from './fixture.mjs';
import { report, changesText } from './report.mjs';
import { options, refusal } from './options.mjs';
import { culprits } from './overflow.mjs';
import { inlineStylesheet, reaches } from './styles.mjs';
import { basename } from 'node:path';
import { readContrast, describeContrast } from './contrast.mjs';
import { readLabels, describeLabels } from './labels.mjs';
import { explain } from './failures.mjs';
import { describe, describeTabOrder, noteOutline } from './diagnostics.mjs';
// Exit 1 means a check failed; exit 3 means the input could not be used and no report was written.
function stop(message){console.error(`Demo Proof: ${message}`);process.exit(3);}
let config;try{config=options(process.argv.slice(2));}catch(e){stop(e.message);}
const refused=refusal(config.out,['before','after','before-style','after-style','settings'].map(k=>config[k]));
if(refused)stop(refused);
const rows=[], warnings=new Set();
// Playwright's screenshot of a right-to-left page that overflows is taken from the wrong offset. Chromium's own is not.
async function capture(page){
 if(!await page.evaluate(()=>getComputedStyle(document.documentElement).direction==='rtl'&&document.documentElement.scrollWidth>innerWidth))
  return (await page.screenshot({animations:'disabled',timeout:5000})).toString('base64');
 const session=await page.context().newCDPSession(page);
 return (await session.send('Page.captureScreenshot',{format:'png'})).data;
}
async function approvedHTML(path,label){
 let s;try{s=await stat(path);}catch(e){stop(e.code==='ENOENT'?`the ${label} file was not found: ${path}`:`the ${label} file could not be opened (${e.code}): ${path}`);}
 if(!s.isFile())stop(`the ${label} path is not a file: ${path}`);
 if(s.size>512_000)stop(`the ${label} file is ${Math.ceil(s.size/1000)} KB; the limit is 512 KB: ${path}`);
 let body;try{body=await readFile(path,'utf8');}catch(e){stop(`the ${label} file could not be read (${e.code}): ${path}`);}
 if(!label.endsWith('stylesheet')){
  if(!body.trim())stop(`the ${label} file is empty: ${path}`);
  if(body.includes('\0'))stop(`the ${label} file is not a text HTML file: ${path}`);
 }
 return body;
}
const nextFocus=config.sample?'a[href="#notes"]':config['next-focus'];
const variants=config.sample?[fixture(false),fixture(true)]:[...(config.before===undefined?[]:[await approvedHTML(config.before,'before')]),await approvedHTML(config.after,config.before===undefined?'page':'after')];
const sides=variants.length===1?['after']:['before','after'];
const styles=[];
for(const side of sides){
 const path=config[`${side}-style`];
 if(path===undefined){styles.push({name:null,css:''});continue;}
 const css=await approvedHTML(path,`${side} stylesheet`);
 if(reaches(css))warnings.add(`${path} uses @import or url() for other files. They are not loaded, so the ${side} page may look different.`);
 styles.push({name:basename(path),css,path});
}
let browser;
try{browser=await chromium.launch();}catch(e){stop(explain(e));}
try{
 for(const [index,html] of variants.entries()){
  const captures={}, detail={}, checks={keyboard:true,motion:true,layout:true};
  for(const [view,width,height] of [['desktop',1024,470],['mobile',375,655]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',javaScriptEnabled:false,serviceWorkers:'block',acceptDownloads:false});
   try{
    await page.route('**/*',route=>route.abort());
    await page.setContent(`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">${html.replace(/^\s*<!doctype html\s*>/i,'')}`,{timeout:5000});
    const style=styles[index], linked=await page.evaluate(inlineStylesheet,{name:style.name,css:style.css});
    if(style.name!==null&&linked.matched!==1)throw Error(`the ${sides[index]} page has ${linked.matched} stylesheet links named ${style.name}; it needs exactly one.`);
    if(linked.others.length)warnings.add(`the ${sides[index]==='after'&&variants.length===1?'page':`${sides[index]} page`} links stylesheets that were not loaded: ${linked.others.join(', ')}. Name one with --${sides[index]}-style.`);
    await page.evaluate(()=>document.fonts.ready);
    const focus=config.focus||'a[href="#specimen"]', motion=config.motion||'svg';
    // Measured before any key press, so a focus style does not stand in for the resting colours.
    const contrast=describeContrast(await page.evaluate(readContrast));
    if(!contrast)warnings.add(`text contrast was not checked on the ${variants.length===1?'page':`${sides[index]} page`} at ${width}px: no text could be measured.`);
    const fieldLabels=describeLabels(await page.evaluate(readLabels));
    await page.keyboard.press('Tab');
    const raw=await page.evaluate(({focus,motion})=>{
      function select(s){try{return {items:[...document.querySelectorAll(s)],invalid:false};}catch{return {items:[],invalid:true};}}
      const links=select(focus), moving=select(motion), el=links.items[0], css=el&&getComputedStyle(el);
      return {focusCount:links.items.length,focusInvalid:links.invalid,motionCount:moving.items.length,motionInvalid:moving.invalid,
        focused:document.activeElement===el,outline:Boolean(css&&css.outlineStyle!=='none'&&parseFloat(css.outlineWidth)>=2),
        active:moving.items.filter(e=>e.getAnimations({subtree:true}).length>0).length,width:innerWidth,scroll:document.documentElement.scrollWidth};
    },{focus,motion});
    detail[view]=describe({...raw,culprits:raw.scroll===raw.width?[]:await page.evaluate(culprits)});
    if(contrast)detail[view].contrast=contrast;
    if(fieldLabels)detail[view].labels=fieldLabels;
    if(nextFocus){
     await page.keyboard.press('Tab');
     const second=await page.evaluate(selector=>{try{const targets=document.querySelectorAll(selector);return targets.length===1&&targets[0]===document.activeElement;}catch{return false;}},nextFocus);
     await page.keyboard.press('Shift+Tab');
     const reverse=await page.evaluate(selector=>{try{const targets=document.querySelectorAll(selector);return targets.length===1&&targets[0]===document.activeElement;}catch{return false;}},focus);
     detail[view].tabOrder=describeTabOrder({focused:raw.focused,second,reverse});
    }
    for(const [key,value] of Object.entries(detail[view]))checks[key]=(checks[key]??true)&&value.ok;
    if(view==='mobile'&&raw.scroll!==raw.width)detail[view].layout=noteOutline(detail[view].layout,await page.evaluate(culprits,true));
    captures[view]=await capture(page);
   }finally{await page.close();}
  }
  rows.push({label:variants.length===1?'Page':index?'After':'Before',checks,detail,...captures});
 }
}catch(e){await browser.close().catch(()=>{});stop(explain(e));}
await browser.close();
try{await writeFile(config.out,report(rows));}catch(e){stop(explain(e));}
for(const w of warnings)console.error(`Demo Proof: warning: ${w}`);
console.error(changesText(rows));
console.log(JSON.stringify(rows.map(x=>({label:x.label,...x.checks}))));
if((config.sample&&(rows[0].checks.keyboard||rows[0].checks.motion||!rows[0].checks.layout))||Object.values(rows.at(-1).checks).some(x=>!x))process.exitCode=1;
