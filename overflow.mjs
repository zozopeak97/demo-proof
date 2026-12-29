// Runs inside the page. Returns up to three innermost elements that reach past the screen edge.
// With mark, also draws a dashed frame over the visible part of each one. Call it only after all checks.
export function culprits(mark){
 const width=innerWidth,root=document.documentElement,rtl=getComputedStyle(root).direction==='rtl';
 const past=box=>box.width>0?Math.ceil(rtl?-box.left-scrollX:box.right+scrollX-width):0;
 const clipped=el=>{for(let a=el.parentElement;a&&a!==document.body&&a!==root;a=a.parentElement)if(getComputedStyle(a).overflowX!=='visible')return true;return false;};
 const found=[];
 for(const el of document.body.querySelectorAll('*')){
  if(clipped(el))continue;
  let by=past(el.getBoundingClientRect());
  for(const node of el.childNodes)if(node.nodeType===3&&getComputedStyle(el).overflowX==='visible'){const range=document.createRange();range.selectNodeContents(node);for(const box of range.getClientRects())by=Math.max(by,past(box));}
  if(by>0)found.push({el,by});
 }
 const name=el=>(el.localName+(el.id?'#'+el.id:[...el.classList].slice(0,2).map(c=>'.'+c).join(''))).slice(0,60);
 return found.filter(f=>!found.some(o=>o!==f&&f.el.contains(o.el))).sort((a,b)=>b.by-a.by).slice(0,3).map(f=>{
  const out={name:name(f.el),by:f.by};
  if(!mark)return out;
  const box=f.el.getBoundingClientRect(),left=Math.max(box.left,0),right=Math.min(box.right,width),top=Math.max(box.top,0),bottom=Math.min(box.bottom,innerHeight);
  out.outlined=right-left>=6&&bottom-top>=6;
  if(out.outlined){
   const frame=document.createElement('demo-proof-mark');
   frame.style.cssText=`all:initial;position:fixed;box-sizing:border-box;z-index:2147483647;pointer-events:none;border:3px dashed #e0006c;box-shadow:0 0 0 1px #fff;left:${left}px;top:${top}px;width:${right-left}px;height:${bottom-top}px;display:block`;
   for(const [prop,value] of [['display','block'],['width',`${right-left}px`],['height',`${bottom-top}px`]])frame.style.setProperty(prop,value,'important');
   root.append(frame);
  }
  return out;
 });
}
