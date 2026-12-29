// Puts a stylesheet the user named into the page in place of its <link>. Nothing is fetched: the text is already in hand.
export function inlineStylesheet({name,css}){
 const file=href=>{const last=String(href??'').split(/[?#]/)[0].split('/').pop();try{return decodeURIComponent(last);}catch{return last;}};
 const links=[...document.querySelectorAll('link')].filter(l=>l.relList.contains('stylesheet')&&!l.relList.contains('alternate'));
 const match=name===null?[]:links.filter(l=>file(l.getAttribute('href'))===name);
 const others=links.filter(l=>!match.includes(l)).map(l=>String(l.getAttribute('href')).slice(0,80));
 if(match.length===1){const style=document.createElement('style');style.textContent=css;if(match[0].media)style.media=match[0].media;match[0].replaceWith(style);}
 return {matched:match.length,others};
}
export const reaches=css=>/@import\b|url\(\s*(?!['"]?(?:data:|#))/i.test(css);
