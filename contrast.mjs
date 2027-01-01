// Runs inside the page, so it must stay self-contained. It measures text against the background colours
// behind it. Anything it cannot work out from colours alone is counted as not measured, never as a pass.
export function readContrast(){
 const parse=c=>{const m=/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(c);return m&&[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]];};
 const over=(top,under)=>[0,1,2].map(i=>top[i]*top[3]+under[i]*(1-top[3])).concat(1);
 const light=c=>{const [r,g,b]=c.slice(0,3).map(v=>(v/=255)<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return 0.2126*r+0.7152*g+0.0722*b;};
 function behind(el){
  const layers=[];let floating=false;
  for(let e=el;e;e=e.parentElement){
   const s=getComputedStyle(e);
   if(s.backgroundImage!=='none'||s.opacity!=='1'||s.filter!=='none'||s.mixBlendMode!=='normal'||s.textShadow!=='none')return null;
   const bg=parse(s.backgroundColor);
   if(!bg)return null;
   if(bg[3]>0)layers.push(bg);
   if(bg[3]===1)return layers.reduceRight((under,top)=>over(top,under),bg);
   // A floating box with no solid background of its own may sit on top of anything.
   if(s.position==='absolute'||s.position==='fixed')floating=true;
  }
  if(floating||getComputedStyle(document.documentElement).colorScheme.includes('dark'))return null;
  return layers.reduceRight((under,top)=>over(top,under),[255,255,255,1]);
 }
 const name=e=>e.tagName.toLowerCase()+(e.id?`#${e.id}`:e.classList.length?`.${e.classList[0]}`:'');
 const faint=[];let measured=0,unmeasured=0;
 for(const el of document.body.querySelectorAll('*')){
  if(el.closest('svg,script,style,noscript,select,textarea,:disabled'))continue;
  if(![...el.childNodes].some(n=>n.nodeType===3&&/[\p{L}\p{N}]/u.test(n.data)))continue;
  if(!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
  const box=el.getBoundingClientRect(),s=getComputedStyle(el);
  // Text parked off screen or clipped to a dot is there for screen readers only.
  if(box.width<=1||box.height<=1||box.right+scrollX<=0||box.bottom+scrollY<=0)continue;
  const color=parse(s.webkitTextFillColor),bg=behind(el);
  if(!color||!bg||parseFloat(s.webkitTextStrokeWidth)>0){unmeasured++;continue;}
  measured++;
  const [hi,lo]=[light(over(color,bg)),light(bg)].sort((a,b)=>b-a),ratio=(hi+0.05)/(lo+0.05);
  const size=parseFloat(s.fontSize),needs=size>=24||(size>=18.66&&+s.fontWeight>=700)?3:4.5;
  if(ratio<needs)faint.push({name:name(el),ratio:Math.floor(ratio*100)/100,needs});
 }
 return {measured,unmeasured,faint};
}
// Returns nothing when no text could be measured, so an unreadable result never shows as a pass.
export function describeContrast({measured,unmeasured,faint}){
 if(!measured)return null;
 const named=faint.slice(0,3).map(f=>`${f.name} (${f.ratio}:1, needs ${f.needs}:1)`).join(', ');
 const more=faint.length>3?faint.length-3:0;
 const [en,ar]=faint.length?
  [`Text too faint in ${faint.length} of ${measured} places: ${named}${more?` and ${more} more`:''}.`,`نص باهت في ${faint.length} من ${measured} موضعًا: ${named}${more?`، وغيرها ${more}`:''}.`]:
  [`All ${measured} measured pieces of text meet the WCAG AA contrast ratio.`,`كل مواضع النص المقاسة (${measured}) تحقق نسبة التباين WCAG AA.`];
 return {ok:!faint.length,
  detail:en+(unmeasured?` Not measured (over images, gradients or effects): ${unmeasured}.`:''),
  detailAr:ar+(unmeasured?` لم يُقَس (فوق صور أو تدرجات أو مؤثرات): ${unmeasured}.`:'')};
}
