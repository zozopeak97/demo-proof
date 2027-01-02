// Runs inside the page, so it must stay self-contained. A field passes only when words that can be seen
// are tied to it, by a <label> or aria-labelledby. A placeholder or a hidden name does not count.
export function readLabels(){
 const seen=el=>{
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
   const parent=n.parentElement;
   if(!n.data.trim()||parent.closest('select,textarea,datalist,script,style'))continue;
   if(!parent.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
   const range=document.createRange();range.selectNodeContents(n);
   const box=range.getBoundingClientRect(),holder=parent.getBoundingClientRect();
   // Text clipped to a dot or parked off screen is there for screen readers only.
   if(box.width>1&&holder.width>1&&holder.height>1&&box.right+scrollX>0&&box.bottom+scrollY>0)return true;
  }
  return false;
 };
 const name=e=>`${e.tagName.toLowerCase()}${e.tagName==='INPUT'?`[type=${e.type}]`:''}${e.id?`#${e.id}`:e.name?`[name=${e.name}]`:''}`;
 const missing=[];let fields=0;
 for(const el of document.querySelectorAll('input,select,textarea')){
  if(el.matches('[type=hidden],[type=submit],[type=button],[type=reset],[type=image],:disabled'))continue;
  if(!el.checkVisibility({checkVisibilityCSS:true}))continue;
  fields++;
  const named=(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>id&&document.getElementById(id)).filter(Boolean);
  if([...el.labels,...named].some(seen))continue;
  const only=el.getAttribute('aria-label')?.trim()||el.labels.length||named.length?'hidden':el.placeholder?.trim()?'placeholder':el.title?.trim()?'title':'none';
  missing.push({name:name(el),only});
 }
 return {fields,missing};
}
const reasons={hidden:['name is hidden','اسمه مخفي'],placeholder:['placeholder only','نص مؤقت فقط'],title:['tooltip only','تلميح فقط'],none:['no name at all','بدون أي اسم']};
// Returns nothing for a page with no fields, so it never shows as a pass.
export function describeLabels({fields,missing}){
 if(!fields)return null;
 const named=i=>missing.slice(0,3).map(m=>`${m.name} (${reasons[m.only][i]})`).join(', ');
 const more=Math.max(0,missing.length-3);
 return {ok:!missing.length,
  detail:missing.length?`No visible label on ${missing.length} of ${fields} form fields: ${named(0)}${more?` and ${more} more`:''}.`:`All ${fields} form fields have a visible label.`,
  detailAr:missing.length?`حقول بدون عنوان ظاهر: ${missing.length} من ${fields}: ${named(1)}${more?`، وغيرها ${more}`:''}.`:`كل حقول النموذج (${fields}) لها عنوان ظاهر.`};
}
