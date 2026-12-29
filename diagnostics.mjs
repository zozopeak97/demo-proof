export function describe({focusCount,focusInvalid,motionCount,motionInvalid,focused,outline,active,width,scroll,culprits=[]}){
 const over=width!==scroll&&culprits.length?culprits:null;
 const named=over?.map(c=>`${c.name} (${c.by}px)`).join(', ');
 const finding=(ok,detail,detailAr)=>({ok,detail,detailAr});
 return {
  keyboard:focusInvalid?finding(false,'Invalid focus selector.','محدّد التركيز غير صالح.'):
   focusCount!==1?finding(false,`${focusCount} focus targets matched; expected 1.`,`عدد العناصر المطابقة: ${focusCount}، والمطلوب 1.`):!focused?finding(false,'The first Tab did not focus the target.','ضغطة Tab الأولى لم تصل إلى العنصر.'):
   !outline?finding(false,'Target focused, but no outline at least 2px wide was found.','وصل التركيز إلى العنصر، لكن لا يوجد إطار بعرض 2px على الأقل.'):finding(true,'First Tab focused the target and its outline is visible.','وصلت ضغطة Tab الأولى إلى العنصر وإطار التركيز ظاهر.'),
  motion:motionInvalid?finding(false,'Invalid motion selector.','محدّد الحركة غير صالح.'):
   !motionCount?finding(false,'No motion target matched.','لا يوجد عنصر يطابق محدّد الحركة.'):active?finding(false,`${active} target(s) still animate under reduced motion.`,`عدد العناصر التي ما زالت تتحرك رغم تقليل الحركة: ${active}.`):finding(true,`${motionCount} target(s) have no active animations under reduced motion.`,`عدد العناصر المفحوصة بلا حركة نشطة عند تقليل الحركة: ${motionCount}.`),
  layout:finding(width===scroll,`${scroll}px content width / ${width}px viewport.`+(over?` Sticking out: ${named}.`:''),`عرض المحتوى ${scroll}px، وعرض الشاشة ${width}px.`+(over?` العناصر الخارجة: ${named}.`:'')),
 };
}
export function describeTabOrder({focused,second,reverse}){
 const ok=Boolean(focused&&second&&reverse);
 const [detail,detailAr]=ok?['Tab reached both targets and Shift+Tab returned to the first.','وصل Tab إلى العنصرين، ورجع Shift+Tab إلى الأول.']:
  !focused?['First Tab missed its target.','ضغطة Tab الأولى لم تصل إلى العنصر المطلوب.']:
  !second?['Second Tab missed its unique target.','ضغطة Tab الثانية لم تصل إلى العنصر المطلوب وحده.']:
  ['Shift+Tab did not return to the first target.','لم يرجع Shift+Tab إلى العنصر الأول.'];
 return {ok,detail,detailAr};
}
// Says whether the phone screenshot carries the frame, so nobody hunts for one that is not there.
export function noteOutline(layout,marked){
 if(!marked.length)return layout;
 const shown=marked.filter(m=>m.outlined).length;
 const [en,ar]=shown===marked.length?['Framed in pink on the phone screenshot.','محاط بإطار وردي على لقطة الهاتف.']:
  shown?[`${shown} of ${marked.length} framed on the phone screenshot; the rest are outside it.`,`المؤطَّر على لقطة الهاتف: ${shown} من ${marked.length}، والباقي خارجها.`]:
  ['Outside the phone screenshot, so not framed.','خارج لقطة الهاتف، لذلك لم يُرسم إطار.'];
 return {...layout,detail:`${layout.detail} ${en}`,detailAr:`${layout.detailAr} ${ar}`};
}
