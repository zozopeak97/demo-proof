import {parseArgs} from 'node:util';
import {readFileSync,statSync} from 'node:fs';
// A report may replace an earlier Demo Proof report, never an input or anyone's own file.
export function refusal(out,inputs=[]){
 const info=path=>{try{return statSync(path);}catch{return null;}};
 const target=info(out);
 if(!target?.isFile())return null;
 if(inputs.some(path=>{const s=path===undefined?null:info(path);return s&&s.dev===target.dev&&s.ino===target.ino;}))return `the report would overwrite one of your input files: ${out}. Choose another output name.`;
 if(!target.size)return null;
 let head;try{head=readFileSync(out,'utf8').slice(0,400);}catch{head='';}
 return /<title>Demo Proof( index)?<\/title>/.test(head)?null:`not overwriting a file that is not a Demo Proof report: ${out}. Choose another output name.`;
}
// The file holds the check selectors only. It cannot name pages, stylesheets or outputs, and a flag wins over it.
function fromSettings(path){
 let text;try{const s=statSync(path);if(!s.isFile()||s.size>10_000)throw Error('size');text=readFileSync(path,'utf8');}
 catch(e){throw Error(e.code==='ENOENT'?`the settings file was not found: ${path}`:`the settings file must be a readable file of at most 10 KB: ${path}`);}
 let data;try{data=JSON.parse(text);}catch{throw Error(`the settings file is not valid JSON: ${path}`);}
 const allowed=['focus','next-focus','motion'];
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.entries(data).some(([k,v])=>!allowed.includes(k)||typeof v!=='string'||!v.trim()))throw Error(`the settings file may only hold text values for: ${allowed.join(', ')}.`);
 return data;
}
export function options(args){
 const {values,positionals}=parseArgs({args,allowPositionals:true,options:{before:{type:'string'},after:{type:'string'},focus:{type:'string'},'next-focus':{type:'string'},motion:{type:'string'},settings:{type:'string'},'before-style':{type:'string'},'after-style':{type:'string'},out:{type:'string'}}});
 if(values.settings!==undefined){
  if(values.after===undefined)throw Error('--settings is only for local files, so give --after too.');
  for(const [k,v] of Object.entries(fromSettings(values.settings)))values[k]??=v;
 }
 const supplied=['before','after','focus','motion'].filter(k=>values[k]!==undefined);
 if(supplied.length&&['after','focus','motion'].some(k=>values[k]===undefined))throw Error('For local files, provide --after, --focus and --motion together. Add --before to compare two versions.');
 if(values['next-focus']!==undefined&&(!supplied.length||!values['next-focus'].trim()))throw Error('A nonempty --next-focus is only for local files.');
 for(const side of ['before','after'])if(values[`${side}-style`]!==undefined&&(values[side]===undefined||!values[`${side}-style`].trim()))throw Error(`--${side}-style names the stylesheet of the --${side} page, so give both.`);
 if(supplied.some(k=>!values[k].trim())||positionals.length>1||(values.out&&positionals.length))throw Error('Use nonempty options and one output path.');
 return {...values,sample:!supplied.length,out:values.out||positionals[0]||'report.html'};
}
