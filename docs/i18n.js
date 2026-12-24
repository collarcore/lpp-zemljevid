/* Angleška različica: prevede besedilo tik preden se izriše. Slovenski viri ostanejo nespremenjeni.
   Ključ je slovensko besedilo, v katerem so števila zamenjana z #, imena postaj z @ in oznake HTML z <1>…</1>. */
const I18={on:false,d:null,names:null,miss:new Map(),keep:new Map(),ob:null,
 clean:s=>s.replace(/[\u00a0\u202f\u2009]/g,' ').replace(/[\u2060\u200b\u00ad]/g,'').replace(/\s+/g,' '),
 setNames(a){a=[...new Set(a)].filter(n=>n&&n.length>2&&!/^(Center|Kot)$/.test(n)).sort((x,y)=>y.length-x.length);this.names=new RegExp('(?<![\\p{L}\\d])(?:'+a.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\d])','gu')},
 num:s=>/^\d+(?:[.,]\d+)+$/.test(s)?s.replace(/[.,]/g,c=>c=='.'?',':'.'):s,
 /* besedilo brez oznak -> [ključ, vrednosti] */
 key(s){const nm=[],v=[];s=s.replace(this.names,m=>'\ue000'+(nm.push(m)-1)+'\ue001');
  const N='\ue000\\d+\ue001',D='(?<![\\p{L}\ue000\\d])\\d+(?:[.,]\\d+)*(?:[A-ZŽ](?![\\p{L}]))?',I=`(?:${N}|${D}(?: proti ${N})?)`;
  s=s.replace(new RegExp(`(?:(?<!\\d)(?:19|20)\\d\\d(?=, \\d)|${I}(?:(?:, ${I})+(?: in ${I})?| in ${I})?)(?!\ue001)`,'gu'),m=>{const isN=m[0]=='\ue000';v.push(m.replace(/\ue000(\d+)\ue001/g,(_,i)=>'\ue002'+i+'\ue003').replace(/(?<![\ue002\d])\d+(?:[.,]\d+)*/g,x=>I18.num(x)).replace(/ in /g,' and ').replace(/ proti /g,' towards ').replace(/\ue002(\d+)\ue003/g,(_,i)=>nm[+i]));return isN?'@':'#'});
  return[s,v]},
 tr(s){const lead=/^\s*/.exec(s)[0],tail=/\s*$/.exec(s)[0],c=this.clean(s).trim();if(!c)return s;const[k,v]=this.key(c);
  let e=/\p{L}/u.test(k.replace(/<\/?\d+\/?>/g,''))?this.d[k]:k;if(e===undefined){this.miss.set(k,c);return s}
  let i=0;e=e.replace(/[#@](\d*)/g,(m,n)=>{const x=v[n?+n-1:i];i++;return x===undefined?m:x});
  e=e.replace(/(\d) (min|minutes?|seconds?|hours?|km|m|s|h|million|billion|cm|days?|years?|points?|km\/h)\b/g,'$1\u00a0$2').replace(/(€)(\d)/g,'$1\u2060$2').replace(/(\d)([–-])(\d)/g,'$1$2\u2060$3');
  return lead+e+tail},
 unit(el){const T=[];const ser=n=>[...n.childNodes].map(c=>{if(c.nodeType==3)return c.data.replace(/</g,'‹');if(c.nodeType!=1)return'';const i=T.length+1,h=c.cloneNode(false).outerHTML,cl=`</${c.localName}>`;T.push([h.endsWith(cl)?h.slice(0,-cl.length):h,h.endsWith(cl)?cl:'']);const q=ser(c);return cl&&h.endsWith(cl)?`<${i}>${q}</${i}>`:`<${i}/>`}).join('');
  const src=ser(el);
  /* številke v oznakah zaščiti */
  const P=src.replace(/<(\/?)(\d+)(\/?)>/g,(_,a,b,c)=>'<'+a+String.fromCharCode(0xe100+ +b)+c+'>');
  const un=s=>s.replace(/<(\/?)([\ue100-\ue1ff])(\/?)>/g,(_,a,b,c)=>'<'+a+(b.charCodeAt(0)-0xe100)+c+'>');
  const lead=/^\s*/.exec(P)[0],tail=/\s*$/.exec(P)[0],c=this.clean(P).trim(),[k0,v]=this.key(c),k=un(k0);
  let e=/\p{L}/u.test(k.replace(/<\/?\d+\/?>/g,''))?this.d[k]:k;if(e===undefined){this.miss.set(k,un(c));return}
  e=e.replace(/<(\/?)(\d+)(\/?)>/g,(_,a,b,c)=>'<'+a+String.fromCharCode(0xe100+ +b)+c+'>');let i=0;const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  e=e.replace(/&(?!\w+;)/g,'&amp;').replace(/[#@](\d*)/g,(m,n)=>{const x=v[n?+n-1:i];i++;return x===undefined?m:esc(x)});
  e=e.replace(/(\d) (min|minutes?|seconds?|hours?|km|m|s|h|million|billion|cm|days?|years?|points?)\b/g,'$1\u00a0$2').replace(/(\d)([–-])(\d)/g,'$1$2\u2060$3');
  e=e.replace(/<(\/?)([\ue100-\ue1ff])(\/?)>/g,(_,a,b)=>{const t=T[b.charCodeAt(0)-0xe101];return a?t[1]:t[0]});
  if(!this.keep.has(el))this.keep.set(el,el.innerHTML);el.innerHTML=lead+e+tail},
 walk(el){if(el.nodeType==3){if(el.parentElement)this.walk(el.parentElement);return}if(el.nodeType!=1||el.id=='lang'||/^(SCRIPT|STYLE|NOSCRIPT)$/i.test(el.localName)||el.closest?.('.maplibregl-ctrl-attrib'))return;
  for(const a of['aria-label','placeholder','title','alt']){const v=el.getAttribute(a);if(v){const e=this.tr(v);if(e!==v){if(!this.keep.has(el))this.keep.set(el,null);(el._a??={})[a]??=v;el.setAttribute(a,e)}}}
  if([...el.childNodes].some(n=>n.nodeType==3&&/[\p{L}\d]/u.test(n.data))){el.querySelectorAll('[aria-label],[title],[alt],[placeholder]').forEach(q=>{for(const a of['aria-label','placeholder','title','alt'])if(q.hasAttribute(a))q.setAttribute(a,this.tr(q.getAttribute(a)))});this.unit(el)}
  else[...el.children].forEach(c=>this.walk(c))},
 start(){this.on=true;document.documentElement.lang='en';const f=r=>{const A=new Set();for(const x of r){if(x.type=='attributes'){const v=x.target.getAttribute(x.attributeName);if(v&&v!==x.oldValue)x.target.setAttribute(x.attributeName,this.tr(v))}else x.addedNodes.forEach(n=>{if(n.isConnected)A.add(n.nodeType==3?n.parentElement:n)})}
   /* vsak del strani samo enkrat, sicer bi se prevod prevedel še enkrat */
   for(const n of A){let q=n.parentElement;while(q&&!A.has(q))q=q.parentElement;if(!q)this.walk(n)}this.ob.takeRecords()};
  this.ob=new MutationObserver(f);this.walk(document.body);this.ob.observe(document.body,{childList:true,subtree:true})},
 stop(){this.on=false;document.documentElement.lang='sl';this.ob?.disconnect();for(const[el,h]of this.keep)if(el.isConnected){if(h!==null)el.innerHTML=h;for(const a in el._a||{})el.setAttribute(a,el._a[a]);delete el._a}this.keep.clear()}};
