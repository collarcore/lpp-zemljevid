'use strict';
// povezava do PDF-ja, če je naveden v index.html
const VER=(document.currentScript?.src.match(/\?v=\w+/)||[''])[0];
const get=async(u,k='json')=>{for(let i=0;;i++)try{const r=await fetch(u+VER);if(!r.ok)throw Error(u+' '+r.status);return await r[k]()}catch(e){if(i)throw e;await new Promise(r=>setTimeout(r,600))}};
const TITLE=document.title,SHARE=window.top===window;const TR=s=>I18.on?I18.tr(s):s;
const PDF=document.querySelector('meta[name=nacrt]')?.content||'';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nf=(x,d=1)=>Number(x).toLocaleString('sl',{minimumFractionDigits:d,maximumFractionDigits:d}),n0=x=>Math.round(x).toLocaleString('sl');
const C={deep:'#00463c',yel:'#ffd21f',red:'#ff6f59',ink:'#0d1f1b',pale:'#8fb8ad',grey:'#8a9d96',A:'#00594c',B:'#2b6cb0',C:'#8a3f8f'};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let D,DOC,map,S={},byName={},cur='',timer=0,bus=null,picked=null;
// stanje posameznih pogledov
const st={line:'14',dir:0,per:'pm',h:16,late:'segs',ctr:'stops',scen:0,off:0,turn:'turn',tl:'14',ex:0,xs:50,d6:0,p6:4,met:3,step:0,own:'',mm:-1,doc:'sto-dni',simm:'net',sims:0,simd:0,simh:15,sx:30,my:'',to:'',ps:4};
const H0=5;
/* LPP nekatere postaje piše z velikimi črkami in okrajšavami. Na zaslonu so izpisane berljivo, v podatkih in povezavah ostanejo enake. */
const IM={'BARJE P+R':'Barje P+R','BERIČEVO':'Beričevo','BESNICA obrač.':'Besnica obračališče','BOKALCE':'Bokalce','BRNČIČEVA':'Brnčičeva','BROD':'Brod','BTC-ATLANTIS':'BTC-Atlantis','C. STOŽICE P+R':'Center Stožice P+R','D. MOST P+R':'Dolgi most P+R','DOMŽALE kolodvor':'Domžale kolodvor','DRAGOMELJ':'Dragomelj','Dobrunjska c.':'Dobrunjska cesta','FUŽINE P+R':'Fužine P+R','GAMELJNE':'Gameljne','GLINCE':'Glince','GROSUPLJE':'Grosuplje','IŠKA VAS obrač.':'Iška vas obračališče','JEZERO':'Jezero','JEŽICA':'Ježica','JEŽICA P+R':'Ježica P+R','KAMNA GORICA':'Kamna Gorica','KOLODVOR':'Kolodvor','LETALIŠKA P+R':'Letališka P+R','LITOSTROJ':'Litostroj','LITOSTROJSKA':'Litostrojska','Lutkovno gl.':'Lutkovno gledališče','MALI LIPOGLAV':'Mali Lipoglav','MEDVODE':'Medvode','MEDVODE nas.':'Medvode naselje','MESTNI LOG':'Mestni log','N. STOŽICE P+R':'Nove Stožice P+R','NOT. GORICE':'Notranje Gorice','NOVE JARŠE':'Nove Jarše','NS RUDNIK':'NS Rudnik','PODUTIK':'Podutik','PRŽAN':'Pržan','RUDNIK':'Rudnik','SAVLJE':'Savlje','SORA obrač.':'Sora obračališče','SOSTRO':'Sostro','STANEŽIČE P+R':'Stanežiče P+R','STANEŽIČE nas.':'Stanežiče naselje','TOMAČEVO':'Tomačevo','TRNOVO':'Trnovo','TUJI GRM':'Tuji Grm','VEVČE':'Vevče','ZADOBROVA':'Zadobrova','ZALOG':'Zalog','ZD POLJE':'ZD Polje','ZELENA JAMA':'Zelena jama','ČRNI LOG':'Črni log','ČRNUČE':'Črnuče','ŠKOFLJICA obrač.':'Škofljica obračališče','ŠTEPANJSKO NAS.':'Štepanjsko naselje','ŽELEZNA':'Železna'};
const IMR=new RegExp('(?<![\\p{L}\\d])(?:'+Object.keys(IM).sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.+]/g,'\\$&')).join('|')+')(?![\\p{L}\\d])','gu'),ime=s=>String(s).replace(IMR,m=>IM[m]);

/* ---------- zemljevid ---------- */
const packs={},need=z=>z<=12?'a':z==13?'b':'c';
const pack=n=>packs[n]??=get(`data/tiles-${n}.json`).catch(e=>{delete packs[n];throw e});
async function tile(url){
  const [z,x,y]=url.split('//')[1].split('/').map(Number);
  let b=(await pack(need(z)))[`${z}/${x}/${y}`];
  if(!b)return{data:new ArrayBuffer(0)};
  const bin=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
  return{data:await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
}
const road=(id,cls,col,w,min=10)=>({id,type:'line',source:'base','source-layer':'transportation',minzoom:min,filter:['in',['get','class'],['literal',cls]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':col,'line-width':['interpolate',['exponential',1.6],['zoom'],10,w*.25,13,w,17,w*5]}});
const lw=(k,x=0)=>['interpolate',['exponential',1.4],['zoom'],10,['+',['*',['get',k],.5],x],13,['+',['get',k],x],16,['+',['*',['get',k],1.9],x]];
const off=['interpolate',['linear'],['zoom'],10,['*',['get','o'],.4],13,['get','o'],16,['*',['get','o'],2.2]];
const src=(minzoom,maxzoom,bounds)=>({type:'vector',tiles:['pak://{z}/{x}/{y}'],minzoom,maxzoom,bounds,attribution:'<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, podatki <a href="https://data.lpp.si">LPP</a>'});
const empty={type:'FeatureCollection',features:[]};
/* manjše postaje v treh stopnjah po številu validacij: večje se pokažejo prej */
const TR3=[0,1,2],tier=v=>v>=600?0:v>=200?1:2;
const style=()=>({version:8,sources:{base:src(9,13,[14.17,45.88,14.85,46.25]),core:src(14,14,[14.42,46.01,14.62,46.12]),sel:{type:'geojson',data:empty},bus:{type:'geojson',data:empty},all:{type:'geojson',data:empty},ln:{type:'geojson',data:empty},pt:{type:'geojson',data:empty}},layers:[
  {id:'bg',type:'background',paint:{'background-color':'#f3f5f1'}},
  {id:'wood',type:'fill',source:'base','source-layer':'landcover',paint:{'fill-color':'#e3ebdc'}},
  {id:'park',type:'fill',source:'base','source-layer':'park',paint:{'fill-color':'#e3ebdc','fill-opacity':.6}},
  {id:'water',type:'fill',source:'base','source-layer':'water',paint:{'fill-color':'#c5dae2'}},
  {id:'river',type:'line',source:'base','source-layer':'waterway',paint:{'line-color':'#c5dae2','line-width':['interpolate',['linear'],['zoom'],10,1,15,5]}},
  road('r4',['minor','path'],'#e2e7e2',1,12),
  {...road('r5',['minor','path'],'#e2e7e2',1,14),source:'core'},
  road('r3',['tertiary','secondary'],'#dbe1dc',2.2),road('r2',['primary','trunk'],'#d3dad5',3),road('r1',['motorway'],'#cad3cd',3.4),
  {id:'rail',type:'line',source:'base','source-layer':'transportation',filter:['==',['get','class'],'rail'],paint:{'line-color':'#b4bfba','line-width':1.2,'line-dasharray':[4,2]}},
  {id:'dash',type:'line',source:'ln',filter:['has','d'],layout:{'line-join':'round'},paint:{'line-color':['get','c'],'line-width':lw('w'),'line-dasharray':[2,1]}},
  {id:'case',type:'line',source:'ln',filter:['!',['has','d']],layout:{'line-cap':'round','line-join':'round','line-sort-key':['get','z']},paint:{'line-color':['coalesce',['get','k'],'#ffffff'],'line-width':lw('w',3),'line-offset':off}},
  {id:'line',type:'line',source:'ln',filter:['!',['has','d']],layout:{'line-cap':'round','line-join':'round','line-sort-key':['get','z']},paint:{'line-color':['get','c'],'line-width':lw('w'),'line-offset':off}},
  {id:'sell',type:'line',source:'sel',filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':C.ink,'line-width':['interpolate',['linear'],['zoom'],10,2,14,3.5],'line-gap-width':['interpolate',['linear'],['zoom'],10,6,14,16]}},
  {id:'selp',type:'circle',source:'sel',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':26,'circle-color':C.yel,'circle-opacity':.45,'circle-stroke-color':C.ink,'circle-stroke-width':2.5}},
  ...TR3.map(k=>({id:'sdot'+k,type:'circle',source:'all',minzoom:13,paint:{'circle-color':'#ffffff','circle-radius':['interpolate',['linear'],['zoom'],12,2,15.5,5],'circle-stroke-color':'#5d6e68','circle-stroke-width':['interpolate',['linear'],['zoom'],12,1,15.5,2]}})),
  {id:'dot',type:'circle',source:'pt',layout:{'circle-sort-key':['get','z']},paint:{'circle-color':['get','c'],'circle-radius':['interpolate',['exponential',1.4],['zoom'],10,['*',['get','r'],.55],13,['get','r'],16,['*',['get','r'],1.7]],'circle-stroke-color':['get','s'],'circle-stroke-width':['get','sw'],'circle-opacity':['get','a']}},
  ...TR3.map(k=>({id:'slab'+k,type:'symbol',source:'all',minzoom:13,layout:{'text-field':['get','t'],'text-font':['AlloMap'],'text-size':['interpolate',['linear'],['zoom'],13,11,16,13],'text-variable-anchor':['left','right','bottom','top'],'text-radial-offset':.75,'text-justify':'auto','symbol-sort-key':['-',0,['get','v']],'text-max-width':8,'text-padding':9},paint:{'text-color':'#42524d','text-halo-color':'#ffffff','text-halo-width':1.6}})),
  {id:'busc',type:'circle',source:'bus',layout:{'circle-sort-key':['get','z']},paint:{'circle-color':['get','c'],'circle-radius':['interpolate',['linear'],['zoom'],10,['*',['get','r'],.45],12,['*',['get','r'],.72],14,['*',['get','r'],1.15]],'circle-stroke-color':['coalesce',['get','s'],'#ffffff'],'circle-stroke-width':1.2,'circle-opacity':['coalesce',['get','o'],1],'circle-stroke-opacity':['coalesce',['get','o'],1]}},
  {id:'busn',type:'symbol',source:'bus',filter:['!=',['get','n'],''],minzoom:12.3,layout:{'text-field':['get','n'],'text-font':['AlloMap'],'text-size':['interpolate',['linear'],['zoom'],12,['case',['>',['length',['get','n']],2],6.5,9],14,['case',['>',['length',['get','n']],2],10,13]],'text-allow-overlap':false,'text-padding':0,'symbol-sort-key':['-',0,['get','z']]},paint:{'text-color':'#ffffff','text-opacity':['coalesce',['get','o'],1]}},
  {id:'lab',type:'symbol',source:'pt',filter:['has','t'],layout:{'text-field':['get','t'],'text-font':['AlloMap'],'text-size':['coalesce',['get','ts'],13],'text-variable-anchor':['left','right','bottom','top'],'text-radial-offset':['get','ro'],'text-justify':'auto','symbol-sort-key':['-',0,['get','z']],'text-max-width':9,'text-padding':3},paint:{'text-color':['coalesce',['get','tc'],'#0d1f1b'],'text-halo-color':'#ffffff','text-halo-width':1.8}},
  {id:'labl',type:'symbol',source:'pt',filter:['has','tl'],layout:{'text-field':['get','tl'],'text-font':['AlloMap'],'text-size':13,'text-anchor':'right','text-offset':[-.95,0],'text-padding':3},paint:{'text-color':'#0d1f1b','text-halo-color':'#ffffff','text-halo-width':1.8}},
  {id:'bust',type:'symbol',source:'bus',filter:['has','t'],layout:{'text-field':['get','t'],'text-font':['AlloMap'],'text-size':['case',['==',['get','an'],'center'],13,16],'text-anchor':['get','an'],'text-offset':['case',['==',['get','an'],'center'],['literal',[0,0]],['==',['get','an'],'top'],['literal',[0,.8]],['literal',[0,-.8]]],'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':['case',['==',['get','an'],'center'],'#ffffff',['get','c']],'text-halo-color':['case',['==',['get','an'],'center'],['get','c'],'#ffffff'],'text-halo-width':['case',['==',['get','an'],'center'],0,2.2]}}
]});
const L=(g,c,w,p={})=>({type:'Feature',geometry:{type:'LineString',coordinates:g},properties:{c,w,o:0,z:0,...p}});
const P=(p,c,r,q={})=>({type:'Feature',geometry:{type:'Point',coordinates:p},properties:{c,r,s:'#ffffff',sw:1.5,a:1,z:r,ro:.4+r/13,...q}});
const fc=f=>{f.forEach(x=>{const q=x.properties;if(q.t)q.t=ime(q.t)});if(I18.on)f.forEach(x=>{if(x.properties.t&&!x.properties.tr){x.properties.t=TR(x.properties.t);x.properties.tr=1}});return{type:'FeatureCollection',features:f}};
/* postaje, ki jih pogled sam ne izriše ali ne poimenuje, se pokažejo ob približanju */
let allSet=false;
function small(p){if(!allSet){allSet=true;map.getSource('all').setData({type:'FeatureCollection',features:D.stops.map(s=>({type:'Feature',geometry:{type:'Point',coordinates:[s[1],s[2]]},properties:{t:ime(s[0]),id:s[0],v:s[3],k:tier(s[3])}}))})}
 const f=new Set(),g=new Set();p.forEach(x=>{const q=x.properties,n=byName[q.id||q.t]?.[0];if(n){f.add(n);if(q.t)g.add(n)}});
 const no=a=>['!',['in',['get','id'],['literal',[...a]]]];TR3.forEach(k=>{map.setFilter('sdot'+k,['all',['==',['get','k'],k],no(f)]);map.setFilter('slab'+k,['all',['==',['get','k'],k],no(g)])})}
function draw(l,p,leg){if(map&&map.getSource('ln')){const zel=cur=='ukrepi'&&st.mm==15;map.setPaintProperty('rail','line-color',zel?C.red:'#b4bfba');map.setPaintProperty('rail','line-width',zel?4:1.2);map.setPaintProperty('rail','line-dasharray',zel?[1,0]:[4,2]);map.moveLayer('dash',/^(postaja|ukrepi|izvedba)$/.test(cur)?'sell':'case');map.getSource('ln').setData(fc(l));map.getSource('pt').setData(fc(p));small(p)}
  $('legend').innerHTML=leg?`<b>${leg[0]}</b>`+leg.slice(1).map(([c,t,k])=>`<span><i class="${k||''}" style="${k=='k'?'--c':'background'}:${c}"></i>${t}</span>`).join(''):'';typo($('legend'));map?.resize()}
function fit(cs,max=14.5,crd=0){if(!map||!cs.length)return;const b=new maplibregl.LngLatBounds();cs.forEach(c=>b.extend(c));const s=innerWidth<821;const o={padding:s?{top:cur=='izvedba'?20:66,bottom:crd?Math.max(24,Math.min($('card').offsetHeight+24-$('legend').offsetHeight,$('map').clientHeight-125)):24,left:cur=='ukrepi'?44:30,right:cur=='ukrepi'?72:44}:{top:$('simbar').hidden?80:140,bottom:Math.max(60,$('legend').offsetHeight+36),left:50,right:90},maxZoom:max,duration:still?0:700},z=map.cameraForBounds(b,o)?.zoom??11;
 /* imena manjših postaj: ko uporabnik približa zemljevid, v pogledu ene postaje pa takoj */
 TR3.forEach(k=>{const m=[13,13.9,14.7][k],n=cur=='postaja'?m:Math.min(m+.5,Math.max(m,z+[.6,1.3,2][k]));map.setLayerZoomRange('slab'+k,n,24);map.setLayerZoomRange('sdot'+k,n-.5,24)});map.fitBounds(b,o)}
const city=()=>fit([[14.435,46.012],[14.60,46.112]]);
const all=d=>d.g.flat();

// nedeljivi presledki: enočrkovni predlogi ter števila z enotami
function typo(el){const w=document.createTreeWalker(el,4);for(const e of el.querySelectorAll('[aria-label],[title]'))for(const a of['aria-label','title']){const v=e.getAttribute(a),z=v&&ime(v);if(z!==v)e.setAttribute(a,z)}
 for(let n;n=w.nextNode();){const t=ime(n.data).replace(/(^|[\s(])([vszkoaiuVSZKOAIU]) (?=\S)/g,'$1$2\u00a0').replace(/(\d) (?=(%|€|mio|milijon[a-z]*|min|minut[a-z]*|ur|h|s|m|km|korak|leto|leta|uro|uri|ura)(?![a-zčšž]))/g,'$1\u00a0').replace(/(mio\.) (?=€)/g,'$1\u00a0').replace(/(\d\.) (?=(korak|leto|uro|uri|ura|in|januar|decemb))/g,'$1\u00a0');if(t!=n.data)n.data=t}}
/* ---------- gradniki ---------- */
const sw=(k,o)=>`<div class="sw">${o.map(([v,t])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${st[k]==v}">${t}</button>`).join('')}</div>`;
const row=(t,v,segs,at='',on)=>{const x=at?'button':'div';return`<${x} class="row" ${at} ${at?`aria-pressed="${!!on}"`:''}><span>${t}</span><b>${v}</b><i>${segs.map(([w,c])=>`<u style="width:${Math.max(0,w)}%;background:${c}"></u>`).join('')}</i></${x}>`};
const fig=a=>`<div class="figs">${a.map(([b,t])=>`<div><b>${b}</b>${t}</div>`).join('')}</div>`;
/* barve linij po zgledu LPP, umirjene: src/barve.py */
const LC={'1':['#ae2d32',0],'1B':['#ae2d32',0],'2':['#7a763a',0],'3':['#eb9362',1],'3B':['#eb9362',1],'3G':['#eb9362',1],'5':['#8b4d8f',0],'6':['#747578',0],'6B':['#b9bdbd',1],'7':['#74c6e2',1],'8':['#255d9f',0],'9':['#a6bcda',1],'10':['#dac18f',1],'10S':['#666666',0],'11':['#dfbc58',1],'11B':['#dfbc58',1],'12D':['#294191',0],'13':['#c8cb66',1],'14':['#c24982',0],'15':['#8b2980',0],'16':['#482972',0],'18':['#765033',0],'18L':['#765033',0],'19B':['#d895a9',1],'19I':['#d895a9',1],'20':['#3a794b',0],'20Z':['#3a734b',0],'21D':['#398421',0],'22':['#e2a24f',1],'23':['#3c8331',0],'24':['#a32963',0],'25':['#0f7cb0',0],'26':['#1f1d1d',0],'27':['#418070',0],'28':['#b6b853',1]};
const lsty=l=>{const c=LC[l]||['#66736f',0];return`--lc:${c[0]};--lt:${c[1]?'#0d1f1b':'#fff'}`},chips=a=>a.map(l=>`<span style="${lsty(l)}">${esc(l)}</span>`).join('');
const lines=(k,o)=>`<div class="ln lc">${o.map(l=>`<button style="${lsty(l)}" data-k="${k}" data-v="${l}" aria-pressed="${st[k]==l}" aria-label="Linija ${l}">${l}</button>`).join('')}</div>`;
const lcol=v=>v>=60?C.red:v>=40?'#f2b632':v>=20?'#4f8f81':'#8fb3a8';
const mm=['#4f8f81','#f2b632','#ff8a5c','#d93a2b'],slow=r=>r<1.15?mm[0]:r<1.5?mm[1]:r<2?mm[2]:mm[3];
const LK=()=>Object.keys(D.lines);

/* ---------- pogledi ---------- */
const SF=`<div class="sf"><input id="myq" type="search" placeholder="Ime postaje" aria-label="Ime postaje" autocomplete="off"><ul id="myh" class="hl" aria-label="Zadetki" hidden></ul></div>`;
const V={
pregled:{n:'Pregled',html(){return`<h2>Najprej rumeni pasovi in semaforji</h2>
<p>Avtobusi so popoldne najbolj polni in najbolj zamujajo. Dodatni avtobusi pomagajo le malo, dokler stojijo v isti koloni kot avtomobili. Načrt zato začne z rumenimi pasovi in prednostjo na semaforjih na petih glavnih koridorjih, nato širi omrežje in šele na koncu gradi tramvaj.</p>
<div class="box my"><h3>Kaj bi načrt spremenil na vaši postaji</h3>${SF}<div class="chips">${['Bavarski dvor','Kino Šiška','Rakovnik'].map(n=>`<button data-my="${n}">${n}</button>`).join('')}</div></div>
${fig([['35 %','prihodov med 16. in 17. uro zamuja več kot 5 minut'],['200 ur','na delovnik avtobusi izgubijo v počasni vožnji'],['90 %','validacij je na linijah čez Bavarski dvor ali Ajdovščino'],['35–45 %','potnikov zjutraj verjetno izstopi v širšem centru (ocena)']])}
<h3>Zakaj začnemo z linijo 6</h3><p>Leta 2025 je imela 4,2 milijona validacij, največ med vsemi linijami. Na delovnik izgubi približno 16 ur, od tega 41 % na samo osmih odsekih.</p>
<p><a class="act" href="#simulacija">Poglejte dan na avtobusih</a></p><div class="box"><h3 style="margin-top:0">Kaj mora občina narediti zdaj</h3><ul style="margin:0"><li>Potrditi pet koridorjev in začeti z linijo 6.</li><li>Pred 26. januarjem 2027 preveriti, kateri pripravljeni projekt je primeren za državni razpis.</li><li>Pred začetkom del na Zaloški preveriti, ali projekt omogoča poznejše rumene pasove.</li><li>Od LPP pridobiti podatke o izstopih in prepolnih avtobusih.</li></ul></div>
${PDF?`<div class="box"><b>Celoten načrt na 33 straneh</b><p style="margin:8px 0 0"><a class="act" href="${PDF}" target="_blank" rel="noopener">Odpri PDF</a> <a style="margin-left:12px" href="${PDF}" download="Boljsi avtobusi za Ljubljano.pdf">Prenesi</a></p><p style="margin:10px 0 0"><a href="povzetek.pdf" target="_blank" rel="noopener">Povzetek na eni strani</a></p></div>`:''}<p class="note">Vsak krog je postaja. Dotaknite se ga za podatke. Tri majhne postaje brez znane lege niso prikazane. Zajetih je 36,2 milijona validacij leta 2025, dnevne vrednosti veljajo za delovnike v marcu, oktobru in novembru. Cene so okvirne, izstopi pa ocenjeni. To je predlog in ne uradni dokument občine ali LPP.</p><p class="note">Avtorstvo: <b>Ceris Aria Velcl</b>, <a href="https://github.com/collarcore" target="_blank" rel="noopener">GitHub</a>, <a href="mailto:ceris.velcl@gmail.com">ceris.velcl@gmail.com</a>. Zaradi preglednosti: članstvo v Piratih in Mladih Piratih. Načrt je samostojen predlog in ne uradno stališče stranke. Podžupan za promet je iz iste stranke.</p>`},
 map(){draw([...[0,1].map(k=>L(all(D.lines[6].d[k]),C.yel,k?5:5,{k:C.ink,z:2,o:0})),...D.segs.map(s=>L(s[7],'#b5cbc3',1.6,{z:0}))],D.stops.map(s=>P([s[1],s[2]],C.deep,1.6+Math.sqrt(s[3])/7.5,{a:.85,id:s[0],...(s[3]>1400?{t:s[0]}:{})})),['Validacije na delovnik',[C.deep,'postaja, večji krog pomeni več validacij','d'],[C.yel,'linija 6']])},fit:city},

postaja:{n:'Moja postaja',html(){const s=byName[st.my],pop=['Bavarski dvor','Kino Šiška','Mercator','Klinični center','BTC-Emporium','Dolgi most','Rakovnik','Polje'].filter(n=>byName[n]);
 const f=SF;
 if(!s)return`<h2>Kaj bi načrt spremenil na vaši postaji</h2><p>Poiščite postajo ali se je dotaknite na zemljevidu.</p>${f}<h3>Na primer</h3><div class="chips">${pop.map(n=>`<button data-my="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
 const E=effects(s),w=s[9].map((v,i)=>[v,i]).filter(x=>x[0]!=null).sort((a,b)=>b[0]-a[0])[0];
 return`<h2>${esc(s[0])}</h2>${f}<div class="lt" style="margin:0 0 12px">${chips(s[8])}</div>
${fig([[n0(s[3]),'validacij na delovnik med 6. in 20. uro'],[n0(s[4]),'prihodov avtobusov'],...(w?[[Math.round(w[0])+' %',`prihodov zamuja več kot 5 minut med ${w[1]+H0}. in ${w[1]+H0+1}. uro, ko je najslabše`]]:[]),...(s[5]?[[s[5]+' s','običajen postanek']]:[])])}
<h3>Kaj bi se spremenilo</h3>${sw('per',[['am','zjutraj, 7–9 h'],['pm','popoldne, 14–17 h']])}
${dest(s)}${casX?'<p>Časov potovanja ni bilo mogoče naložiti. Osvežite stran.</p>':''}${CAS&&casOf(s).length?'<p class="note" style="margin:0 0 12px">'+(trip(s)?'Številka pri koraku je prihranek na izbrani poti.':'Številka pri koraku je največji prihranek na poti s te postaje.')+' Pri 1. koraku izhaja iz meritev, pri 2. in 3. pa iz predpostavljene hitrosti novih linij.</p>':''}${E.map(([k,q])=>{const g=gain(s,k);return`<div class="ef"><div class="eh"><b>${k}. korak</b><span>${g[0]}</span></div>${g[1]}${q.length?`<ul>${q.map(x=>`<li>${x}</li>`).join('')}</ul>`:k==4&&g[1]?'':`<p>${zakaj(k,g[0])}</p>`}</div>`}).join('')}
${times(s)}<p class="note">Razdalje so zračne in okvirne, ker poti novih linij še niso določene. Navedeno je, kar je mogoče izpeljati iz načrta, ne pa vse, kar bi se v resnici spremenilo. Novi vozni red današnjih linij še ni znan.</p>`},
 map(){const s=byName[st.my];if(!s)return V.pregled.map();const N=nearPlan(s),bg=D.segs.map(x=>L(x[7],'#cbd8d3',1.4,{z:-1})),ls=LK().filter(l=>s[8].includes(l)),ln_=ls.filter(l=>l!='6'),few=ln_.length<5,l=ls.flatMap(l=>D.lines[l].d.flatMap(d=>d.g).map(g=>L(g,few&&l!='6'?LC[l][0]:'#7fa89d',few?3.5:3,{z:0})));
  if(s[8].includes('6'))l.push(L(D.plan.A,C.yel,6,{z:1,k:C.ink}));const col={A:C.A,B:C.B,C:C.C,T:C.ink};
  N.forEach(n=>n.k.forEach(k=>l.push(n.x?L(D.plan[k],C.red,4,{d:1}):n.n=='A'&&s[8].includes('6')?L(D.plan[k],C.A,2,{z:3}):L(D.plan[k],col[n.n],5,{z:2}))));
  draw([...bg,...l],[P([s[1],s[2]],C.red,13,{t:s[0],ts:17,z:40,sw:3,id:s[0]}),...(byName[st.to]&&byName[st.to]!==s?[P([byName[st.to][1],byName[st.to][2]],C.ink,11,{t:byName[st.to][0],ts:17,z:39,sw:3,id:st.to})]:[]),...D.stops.filter(q=>q!==s&&q!==byName[st.to]&&q[3]>1800).map(q=>P([q[1],q[2]],'#fff',3,{s:C.ink,t:q[0],z:1,id:q[0]}))],[esc(s[0]),...(few?ln_.map(l=>[LC[l][0],'linija '+l]):[['#7fa89d','današnje linije z največ potniki, ki tu ustavijo']]),...(s[8].includes('6')?[[C.yel,'linija 6']]:[]),...N.map(n=>[n.x?C.red:col[n.n],n.t,n.x?'k':''])])},
 fit(){const s=byName[st.my];s?byName[st.to]?fit([[s[1],s[2]],[byName[st.to][1],byName[st.to][2]],[Math.max(s[1],byName[st.to][1])+(innerWidth<821?.022:.008),s[2]]],14):fit([[s[1]-.022,s[2]-.014],[s[1]+.022,s[2]+.014]],14):city()}},

prihranek:{n:'Prihranek',html(){if(!D.pr)return NI('Prihranek');const k=st.ps,R=prih(),V_=R.reduce((a,x)=>a+x.s[3],0),m=R.reduce((a,x)=>a+x.s[3]*x.v,0)/V_,sh=g=>Math.round(R.filter(x=>x.v>=g).reduce((a,x)=>a+x.s[3],0)/V_*100),big=R.filter(x=>x.s[3]>=300).sort((a,b)=>b.v-a.v),mx=big[0].v,it=x=>`<button class="pr" data-my="${esc(x.s[0])}"><span>${esc(x.s[0])}</span><i><u style="width:${x.v/mx*100}%;background:${pcol(x.v)}"></u></i><b>${nf(x.v)}</b></button>`;
 return`<h2>${['','1. korak pospeši pot na petih koridorjih','Linije mimo centra največ prinesejo Šiški in Jaršam','Glavne linije skrajšajo pot skoraj vsem','Trije koraki skupaj skrajšajo povprečno pot za približno '+Math.round(m)+' minut'][k]}</h2>
${sw('ps',[[1,'1. korak'],[2,'2. korak'],[3,'3. korak'],[4,'skupaj']])}${sw('per',[['am','zjutraj, 7–9 h'],['pm','popoldne, 14–17 h']])}
${fig([[nf(m)+' min','povprečni prihranek na pot'],[(st.per=='am'?'26':'29')+' min','traja povprečna pot danes, s čakanjem in prestopom'],[sh(1)+' %','validacij je na postajah s prihrankom vsaj 1 minute'],[sh(5)+' %','validacij je na postajah s prihrankom vsaj 5 minut']])}
${k==1?'<p>Povprečje je majhno, ker zajema poti po vsem mestu, ukrepi pa so na petih koridorjih. Tam je prihranek večji in ga je mogoče hitro izmeriti. Vožnja z linijo 6 proti Črnučam ob 15. uri bi bila krajša za približno 5 minut.</p>':k==2?'<p>Prihranek imajo poti med četrtmi, ki danes vodijo skozi center. Vožnje v center se skoraj ne spremenijo.</p>':'<p>Največ pridobijo postaje na koncih glavnih linij. Najmanj pridobi vzhodni rob centra, kjer nobena nova linija ne vozi mimo.</p>'}
<p class="note">${k==1?'Ocena izhaja iz meritev in 30 % manjše izgube na petih koridorjih.':'Rezultat je odvisen od predpostavke, da nove linije vozijo povprečno 20 km/h skupaj s postanki.'}</p>
<h3>Največ pridobijo, v minutah</h3>${big.slice(0,8).map(it).join('')}<h3>Najmanj pridobijo</h3>${big.slice(-8).reverse().map(it).join('')}
<p class="note">Povprečje poti s postaje do vseh drugih postaj. Postaje z več validacijami štejejo več, ker podatkov o dejanskih ciljih potnikov ni. Na seznamih so postaje z vsaj 300 validacijami na delovnik. Tramvaj iz 4. koraka v izračunu ni hitrejši od glavnih linij, zato ni prikazan.</p>`},
 map(){const R=prih(),p=D.plan,k=st.ps,l=D.segs.map(s=>L(s[7],'#cbd8d3',1.4,{z:-1}));if(k==1)l.push(...[0,1].flatMap(q=>D.lines[6].d[q].g).map(g=>L(g,C.yel,5,{z:1})),...cesta(C.yel,5));if(k==2)['X1','X2','X3','X4'].forEach(x=>l.push(L(p[x],'#8b9b95',2.5,{d:1})));if(k>2)['A','B','C1','C2','C3'].forEach(x=>l.push(L(p[x],'#8b9b95',3,{z:1})));
  draw(l,R.map(x=>P([x.s[1],x.s[2]],pcol(x.v),2.6+Math.sqrt(x.s[3])/9,{a:.95,z:x.v,sw:1,id:x.s[0],...(x.s[3]>900?{t:`${x.s[0]} ${nf(x.v)}`}:{})})),['Povprečni prihranek na pot',...PC.map((c,i)=>[c[1],c[2],'d']),k==1?[C.yel,'pet koridorjev 1. koraka']:['#8b9b95',k==2?'linije mimo centra, okvirno':'glavne linije',k==2?'k':'']])},fit:()=>fit([[14.44,46.02],[14.59,46.11]])},

gneca:{n:'Gneča',html(){const l=D.lines[st.line],d=l.d[st.dir],a=d[st.per],m=Math.max(...a),i=a.indexOf(m),r=d.rt,k=Object.keys(r).map(Number),mx=Math.max(...Object.values(r));
 return`<h2>Popoldne je na avtobusih največ potnikov</h2><p>Izberite eno od 12 linij z največ validacijami. Debelina in barva črte kažeta, koliko ljudi je povprečno na avtobusu.</p>
${lines('line',LK())}${sw('dir',l.d.map((x,j)=>[j,'proti '+esc(x.s.at(-1))]))}${sw('per',[['am','zjutraj, 7–8 h'],['pm','popoldne, 14.30–16 h']])}
${fig([[m,`potnikov na najbolj polnem delu, za postajo ${esc(d.s[i])}`],[nf(l.v/1e6)+' mio.','validacij v letu 2025']])}
<div class="prof">${a.map((v,j)=>`<button class="${/^(Bavarski dvor|Ajdovščina)$/.test(d.s[j])?'c':''}" data-stop="${j}" aria-label="${esc(d.s[j])}: ${v}" title="${esc(d.s[j])}: ${v}"><u style="height:${v/110*100}%;background:${lcol(v)}"></u></button>`).join('')}</div>
<div class="ends"><span>${esc(d.s[0])}</span><span>${esc(d.s.at(-1))}</span></div>
<p style="margin-top:14px"><button class="act" data-play>${timer?'Ustavi':'Zapelji avtobus po liniji'}</button></p>
<h3>Čas vožnje od začetka do konca</h3><div class="hrs" style="height:90px">${k.map(h=>`<u title="${h}. ura: ${nf(r[h])} min" class="${r[h]==mx?'on':''}" style="height:${r[h]/mx*100}%"></u>`).join('')}</div><div class="ends"><span>${k[0]}. ura</span><span>${k.at(-1)}. ura</span></div>
<p style="margin-top:8px">Najdlje traja vožnja z odhodom med ${k.find(h=>r[h]==mx)}. in ${k.find(h=>r[h]==mx)+1}. uro, ${Math.round(mx)} minut. Najkrajša traja ${Math.round(Math.min(...Object.values(r)))} minut.</p>
<p class="note">Vrh grafa je 110 potnikov, približno toliko je mest na zgibnem avtobusu. Podatki beležijo vstope, ne pa izstopov, zato je zasedenost ocenjena. Dejanska gneča je večja, ker potniki brez validacije niso zajeti.</p>`},
 map(){const l=D.lines[st.line],d=l.d[st.dir],a=d[st.per],m=Math.max(...a),im=a.indexOf(m),q=d.s.length;
  draw(d.g.map((g,i)=>L(g,lcol(a[i]),3+a[i]/7.5,{z:a[i]})),d.p.map((p,i)=>P(p,'#fff',4,{s:C.ink,sw:2,id:d.s[i],z:i==0||i==q-1?9:i==im?8:1,...(i==0||i==q-1||i==im||/^(Bavarski dvor|Ajdovščina|Drama)$/.test(d.s[i])||i%4==0?{t:d.s[i]+(i==im?' · '+m:'')}:{})})),['Potniki na avtobusu',[lcol(70),'60 ali več'],[lcol(50),'40–59'],[lcol(30),'20–39'],[lcol(3),'manj kot 20']])},
 fit(){fit(all(D.lines[st.line].d[st.dir]))}},

zamude:{n:'Zamude',html(){const h=D.hour.find(x=>x[0]==st.h),mx=Math.max(...D.hour.map(x=>x[2])),top=D.segs.slice(0,14);
 const SW=sw('late',[['segs','počasni odseki'],['stops','zamude na postajah'],['kor','po cestah']]);
 if(st.late=='kor')return!D.kor?NI('Izguba po cestah',SW):`<h2>Na petih koridorjih nastane več kot polovica izgube</h2>${SW}${koridorji()}`;
 return`<h2>Med 15. in 17. uro zamuja približno vsak tretji prihod</h2><p>Premaknite drsnik in poglejte, kako se mesto čez dan upočasni.</p>
<label for="hr"><b style="font-size:20px">Med ${st.h}. in ${st.h+1}. uro</b><br>${nf(h[2],0)} % prihodov zamuja več kot 5 minut, ${n0(h[1])} validacij</label>
<div class="hrs" style="margin-top:10px">${D.hour.map(x=>`<u class="${x[0]==st.h?'on':''}" style="height:${x[2]/mx*100}%"></u>`).join('')}</div>
<input type="range" id="hr" min="5" max="22" value="${st.h}">
${SW}
<h3>Tu avtobusi izgubijo največ časa</h3><p class="note">Ure, ki jih vsi avtobusi skupaj izgubijo na delovnik v primerjavi z vožnjo po 20. uri. Temno je čas zvečer, rdeče dodatek v počasnejši konici.</p>
${top.map((s,i)=>{const m=Math.max(s[3],s[4]);return row(`${esc(s[0])} → ${esc(s[1])}`,`${s[2]} → ${m} s · ${nf(s[6])} h`,[[s[2]/2.6,C.deep],[(m-s[2])/2.6,C.red]],`data-seg="${i}"`)}).join('')}
<h3>Kaj prinese hitrejša vožnja</h3><p>Avtobusi izgubijo 200 ur na delovnik, 22 % vsega časa med postajami.</p>
${[10,20,30,50,70].map(c=>row(`${c} % manj izgube`,`${Math.round(2*c)} ur, +${Math.round(2.4*c)} voženj`,[[c,C.deep]])).join('')}
<p class="note">Računsko, pri 50 minutah na vožnjo s postankom vred. V praksi je del prihranka porabljen za zanesljivejši vozni red. Leta 2025 je na čas vožnje vplivala tudi gradnja potniškega centra.</p>`},
 map(){const i=st.h-H0;if(st.late=='kor'){if(!D.kor)return V.pregled.map();const K=D.kor.c,mx=K[0].h;draw([...D.segs.map(s=>L(s[7],'#cbd8d3',1.4,{z:-1})),...[0,1].flatMap(k=>D.lines[6].d[k].g).map(g=>L(g,C.yel,6,{z:1,k:C.ink})),...K.flatMap((k,j)=>k.s.map(q=>L(D.segs[q][7],j<4?C.red:'#f0a08f',2.5+k.h/mx*6,{z:9-j,si:q})))],[...K.slice(0,4).map((k,j)=>{const s=D.segs[k.s[[2,0,1,1][j]]],g=s[7][s[7].length>>1];return P(g,'#fff',3,{s:C.red,sw:2,t:`${k.n}, ${nf(k.h,0)} h`,z:30-j})}),...D.stops.filter(s=>s[3]>10000).map(s=>P([s[1],s[2]],'#fff',2.5,{s:C.ink,t:s[0],id:s[0]}))],['Izgubljene ure na delovnik',[C.yel,'pot linije 6'],[C.red,'naslednji štirje koridorji'],['#f0a08f','druge ceste'],['#0000','Debelejša črta: več izgubljenih ur']]);return}
  if(st.late=='segs')draw(D.segs.filter(s=>s[8][i]).map((s,j)=>L(s[7],slow(s[8][i]),1.6+Math.sqrt(Math.max(0,s[6]))*3,{o:2.2,z:s[8][i],si:D.segs.indexOf(s)})),D.stops.filter(s=>s[3]>1900).map(s=>P([s[1],s[2]],'#fff',2.5,{s:C.ink,t:s[0],id:s[0]})),[`Čas vožnje med ${st.h}. in ${st.h+1}. uro`,[mm[0],'skoraj kot zvečer'],[mm[1],'15–50 % daljši'],[mm[2],'50–100 % daljši'],[mm[3],'več kot dvakrat daljši'],['#0000','Debelejša črta: več izgubljenih ur']]);
  else draw([],D.stops.filter(s=>s[9][i]!=null).map(s=>{const v=s[9][i];return P([s[1],s[2]],v<10?mm[0]:v<25?mm[1]:v<40?mm[2]:mm[3],2.5+Math.sqrt(s[10][i])/2.6,{a:.9,z:v,id:s[0],...(s[3]>1700?{t:`${s[0]} ${Math.round(v)} %`}:{})})}),[`Zamuda nad 5 minut, ${st.h}.–${st.h+1}. ura`,[mm[0],'manj kot 10 % prihodov','d'],[mm[1],'10–25 %','d'],[mm[2],'25–40 %','d'],[mm[3],'40 % ali več','d']])},fit:()=>st.late=='kor'?fit([[14.46,46.03],[14.585,46.095]]):fit([[14.462,46.03],[14.55,46.085]])},

center:{n:'Center',html(){const o=D.off,sc=[['Osnovni izračun',20,36],['V centru manjka 15 % validacij več kot drugod',22,40],['V centru jih manjka 30 % več',24,44],['Četrtina se vrača z druge postaje v centru',24,36],['Polovica se vrača z druge postaje v centru',28,36],['Manjka 15 % več, četrtina se vrača drugje',26,40],['Manjka 30 % več, polovica se vrača drugje',34,44]],T=D.stops.slice().sort((a,b)=>b[6]-a[6]).slice(0,12),k=s=>s[7]==1?C.red:s[7]?C.yel:C.deep;
 const h=sw('ctr',[['stops','izstopi v mestu'],['lines','izstopi po linijah']]);
 if(st.ctr=='stops')return`<h2>Na dveh od 468 postaj izstopi približno vsak sedmi potnik</h2>${h}
<div class="big" style="color:#e04a33">14 %</div><p><b>vseh jutranjih izstopov v mestu je po oceni na Bavarskem dvoru in Ajdovščini.</b></p>
<div class="dots">${Array.from({length:100},(_,i)=>`<i style="${i<14?'background:'+C.red:i<29?'background:'+C.yel:''}"></i>`).join('')}</div>
<p class="note">Vsaka pika je 1 % izstopov: 14 % na dveh glavnih postajah (rdeče), 15 % drugje v širšem centru (rumeno) in 71 % drugod (sivo).</p>
${fig([['32-krat','toliko vstopov kot povprečna postaja ima v povprečju vsaka od teh dveh postaj'],['18–25 tisoč','ljudi na delovnik izstopi na teh dveh postajah']])}
<h3>Kje ljudje zjutraj izstopijo</h3>${T.map(s=>row(esc(s[0]),nf(s[6])+' %',[[s[6]/9*100,k(s)]],`data-go="${esc(s[0])}"`)).join('')}
<h3>Vloga centra</h3>${fig([['21 od 32','mestnih linij pelje čez ti postaji'],['80 %','voženj mestnih avtobusov pelje čez ti postaji'],['36 %','potnikov, ki se zjutraj pripeljejo do širšega centra, tam izstopi (ocena)'],['42','novih potnikov na vsakih 100 pripeljanih zjutraj tam vstopi']])}
<p>Center torej ni le cilj, ampak mesto, kjer se velik del potnikov zamenja.</p>
<p class="note">Vsi deleži izstopov so ocene, saj podatki beležijo le vstope. Jutranji izstopi (6–9 h) so ocenjeni iz popoldanskih vstopov (13–18 h). Pri izmerjenih vstopih čez dan je delež dveh postaj 13,5 %, širšega centra pa 26 %.</p>`;
 return`<h2>Avtobus v centru verjetno zapusti 35 do 45 % potnikov</h2>${h}
<div class="big s" style="color:${C.deep}">35–45 %</div><p><b>potnikov na avtobusu verjetno izstopi v širšem centru.</b></p><div class="big s" style="color:#e04a33">20–35 %</div><p><b>jih verjetno izstopi že na Bavarskem dvoru in Ajdovščini.</b></p>
<h3>Po linijah</h3><p class="note">Izberite smer. Rdeče in prva številka: dve glavni postaji. Celoten stolpec in druga številka: širši center. Osnovni izračun.</p>
${o.map((x,i)=>row(`<b>${x[0]}</b> iz smeri ${esc(x[1])}`,`${x[3]} % / ${x[4]} %`,[[x[3]/60*100,C.red],[(x[4]-x[3])/60*100,C.yel]],`data-k="off" data-v="${i}"`,st.off==i)).join('')}
<h3>Zakaj je dejanski delež verjetno višji od izračuna</h3><ul><li><b>Manjkajoče validacije.</b> LPP ocenjuje, da se približno 15 % potnikov ne validira. V gneči v centru je ta delež lahko višji, zato je center v izračunu premalo upoštevan.</li><li><b>Vračanje z druge postaje.</b> Kdor zjutraj izstopi na Ajdovščini, lahko popoldne vstopi na Konzorciju ali Pošti. To poveča delež dveh postaj, širšega centra pa ne.</li></ul>
<h3>Kako se delež spreminja s predpostavkami</h3>${sc.map(x=>row(x[0],`${x[1]} % / ${x[2]} %`,[[x[1]/60*100,C.red],[(x[2]-x[1])/60*100,C.yel]])).join('')}
<p class="note">Pri najvišji predpostavki v najbolj izrazitih smereh na dveh postajah izstopi do 48 % potnikov, v širšem centru pa do 65 %. Odgovor lahko dajo števci na vratih.</p>`},
 map(){if(st.ctr=='stops')return draw(D.segs.map(s=>L(s[7],'#cbd8d3',1.4)),D.stops.map(s=>P([s[1],s[2]],s[7]==1?C.red:s[7]?C.yel:C.deep,1.5+Math.sqrt(s[6])*9,{a:.88,id:s[0],z:s[6],...(s[6]>1.2?{t:`${s[0]} ${nf(s[6])} %`}:{})})),['Delež jutranjih izstopov (ocena)',[C.red,'dve glavni postaji','d'],[C.yel,'širši center','d'],[C.deep,'druge postaje','d']]);
  const x=D.off[st.off],d=D.lines[x[0]].d.find(d=>d.s[0]==x[1])||D.lines[x[0]].d[0],q=d.s.map(n=>byName[n]?.[7]||0),a=q.findIndex(v=>v),b=q.findLastIndex(v=>v);
  draw(d.g.map((g,i)=>L(g,i<a?C.deep:i<b?C.yel:C.pale,i<a?8:i<b?8:Math.max(3,8*(1-x[4]/100)),{z:i<b&&i>=a?2:1})),d.p.map((p,i)=>P(p,q[i]==1?C.red:q[i]?C.yel:'#fff',q[i]==1?9:q[i]?7:3.5,{s:C.ink,sw:2,id:d.s[i],z:q[i]?9:1,...(q[i]||!i||i==d.s.length-1?{t:d.s[i]}:{})})),[`Linija ${x[0]} iz smeri ${esc(x[1])}`,[C.deep,'pot do centra'],[C.yel,`širši center, izstopi ${x[4]} %`],[C.red,`dve glavni postaji, izstopi ${x[3]} %`,'d'],[C.pale,'pot naprej']])},
 fit(){st.ctr=='stops'?fit([[14.485,46.04],[14.53,46.068]]):fit(all(D.lines[D.off[st.off][0]].d[0]))}},

obracanje:{n:'Obračanje',html(){const h=sw('turn',[['turn','obračanje v centru'],['fast','hitra vrnitev']]);
 if(st.turn=='turn')return`<h2>Za poskusno obračanje v centru najbolj kaže linija 14</h2>${h}<p>Obračanje je smiselno, kadar je ista stran linije bolj polna zjutraj in popoldne. Po oceni to jasno velja le za liniji 2 in 14. Na liniji 14 je gneča večja, zato je primernejša za preizkus.</p>
${sw('per',[['am','zjutraj'],['pm','popoldne']])}
<p class="note">Potniki na avtobusu na najbolj polnem delu vsake strani linije, levo in desno od centra. Številka na koncu pove, kolikokrat bolj polna je močnejša stran.</p>
${LK().map(l=>{const a=D.lines[l].arm[st.per=='am'?0:1],[x,y]=a,r=Math.max(x,y)/Math.min(x,y),g=l=='2'||l=='14';return row(`<b>${l}</b> ${esc(D.lines[l].d[0].s[0])} · ${esc(D.lines[l].d[0].s.at(-1))}`,`${Math.round(x)} | ${Math.round(y)} · ${r<1.095?'enako':nf(r)+'×'}`,[[50-x/1.8,'#0000'],[x/1.8,g?C.red:C.deep],[.6,'#fff'],[y/1.8,g?C.red:C.deep]],`data-k="tl" data-v="${l}"`,st.tl==l)}).join('')}
<p class="note">Tudi na liniji 14 je razlika le približno 1,3-kratna, zato bi v centru lahko obrnil le manjši del avtobusov.</p>`;
 const x=D.ex[st.ex],l=x[0],q=st.xs/100,sv=D.ex.filter(e=>e[0]==l).reduce((a,e)=>a+e[3],0)*q,cy=D.lines[l].d[0].rt[7]+D.lines[l].d[1].rt[7]+10;
 return`<h2>Hitra vrnitev iz centra zjutraj prihrani približno 5 minut na vožnjo</h2>${h}<p>Če sta obe strani linije v center polni, iz njega pa prazni, obračanje ne pomaga veliko. Avtobus pa se lahko vrne hitreje, tako da izpusti vmesne postaje.</p>
${fig([['10','vstopov na vožnjo zjutraj na postajah od centra do konca linije'],['45','vstopov na vožnjo popoldne na poti proti centru'],['21 min','vožnje od centra do konca linije zjutraj'],['5 min','največji prihranek brez vmesnih postankov']])}
<div class="box"><label for="xs"><b>Linija ${l}:</b> vsak hitri avtobus proti ${esc(x[1])} prihrani do ${nf(x[3])} min. Če je hitrih <b>${st.xs} %</b> vrnitev, linija z istimi avtobusi zjutraj opravi <b>+${nf((cy/(cy-sv)-1)*100)} %</b> voženj.</label><input type="range" id="xs" min="25" max="75" step="25" value="${st.xs}"></div>
<h3>Vse smeri iz centra</h3><p class="note">Od najmanj do največ vstopov na vožnjo na izpuščenih postajah. Stolpec kaže prihranek.</p>
${D.ex.map((e,i)=>[e,i]).sort((a,b)=>a[0][4]-b[0][4]).map(([e,i])=>row(`<b>${e[0]}</b> proti ${esc(e[1])}`,`${nf(e[4])} vstopov · ${nf(e[3])} min`,[[e[3]*10,C.deep]],`data-k="ex" data-v="${i}"`,st.ex==i)).join('')}
<p>Ukrep je primeren za jutro, ne za popoldne. Takrat na vmesnih postajah proti centru vstopi štirikrat več ljudi. Učinek je zmeren, rumeni pasovi in prednost na semaforjih ostajajo pomembnejši.</p><p class="note">Prihranek je čas na postajah brez približno 7 sekund za vožnjo mimo vsake. Za cel krog je dodanih 10 minut postanka. Ni znano, koliko ljudi na izpuščenih postajah izstopi.</p>`},
 map(){if(st.turn=='turn'){const l=D.lines[st.tl],d=l.d[0],a=l.arm[st.per=='am'?0:1],q=d.s.map(n=>byName[n]?.[7]||0),i0=q.findIndex(v=>v),i1=q.findLastIndex(v=>v),hi=a[0]>a[1]?0:1,eq=Math.max(...a)/Math.min(...a)<1.095;
   return draw(d.g.map((g,i)=>{const k=i<i0?0:i>=i1?1:2;return L(g,k==2?C.yel:eq?C.deep:k==hi?C.red:C.pale,k==2?7:3+a[k]/8,{z:k==2?2:1})}),d.p.map((p,i)=>P(p,'#fff',q[i]==1?7:3.5,{s:C.ink,sw:2,id:d.s[i],z:q[i]==1||!i||i==d.s.length-1?9:1,...(!i?{t:d.s[i]}:i==d.s.length-1?{t:d.s[i]}:q[i]==1?{t:d.s[i]}:{})})),[`Linija ${st.tl}, največ potnikov na avtobusu`,...(eq?[[C.deep,'obe strani sta podobno polni']]:[[C.red,`polnejša stran, ${Math.round(a[hi])}`],[C.pale,`manj polna stran, ${Math.round(a[1-hi])}`]]),[C.yel,'center']])}
  const x=D.ex[st.ex],d=D.lines[x[0]].d.find(d=>d.s.at(-1)==x[1])||D.lines[x[0]].d[0],i0=d.s.indexOf(x[5]),n=d.s.length;
  draw(d.g.map((g,i)=>i<i0?L(g,'#c3cfca',3):L(g,C.deep,7,{z:2})),d.p.map((p,i)=>{const e=i==i0||i==n-1;return P(p,e?C.yel:'#fff',e?8:i>i0?4:2.5,{s:i<i0?'#8a9a94':C.ink,sw:2,id:d.s[i],z:e?9:1,...(e?{t:d.s[i]}:{})})}),[`Linija ${x[0]} proti ${esc(x[1])}`,[C.deep,'hitra vožnja brez postankov'],[C.yel,'postaja, kjer ustavi','d'],['#fff;box-shadow:inset 0 0 0 2px #0d1f1b','izpuščena postaja','d']])},
 fit(){if(st.turn=='turn')return fit(all(D.lines[st.tl].d[0]));const x=D.ex[st.ex],d=D.lines[x[0]].d.find(d=>d.s.at(-1)==x[1])||D.lines[x[0]].d[0];fit(d.g.slice(Math.max(0,d.s.indexOf(x[5]))).flat())}},

linija6:{n:'Linija 6',html(){const a=D.l6[st.d6==0?'b':'a'].filter((x,i,q)=>i<q.length-1);
 return`<h2>Največ časa se izgubi na nekaj kratkih odsekih</h2><p>Izguba je razlika med dejanskim časom vožnje med 6. in 20. uro ter časom po 20. uri. Obe smeri linije 6 skupaj izgubita približno 16 ur na dan. Osem odsekov prispeva 41 % tega.</p>
<h3>Kje začeti</h3>${[['Bavarski dvor–Razstavišče','Proti Črnučam 78 s zvečer in 137 s zjutraj. Nazaj 67 s zvečer in 114 s popoldne.','Preveriti prednost na semaforjih in vpliv gradbišča. Rumeni pasovi na Slovenski in delu Dunajske že obstajajo.','Bavarski dvor|Razstavišče'],['Hajdrihova–Tobačna–Aškerčeva','Proti centru od Tobačne do Aškerčeve 38 s zvečer in 113 s popoldne. V obratni smeri 49 in 94 s.','Preveriti neprekinjen rumeni pas in poseben signal za avtobus pred križiščem.','Hajdrihova|Tobačna|Aškerčeva'],['Ajdovščina–Bavarski dvor','29 s zvečer in 44 s popoldne, avtobus pa na Bavarskem dvoru proti Črnučam običajno stoji 106 s.','Preveriti več prostora za avtobuse na postaji, vstop pri vseh vratih in čitalnike na postajališču.','Ajdovščina|Bavarski dvor'],['AMZS–Smelt–Stožice','Proti centru od Smelta do AMZS 41 s zvečer in 77 s zjutraj.','Preveriti usklajene semaforje v smeri jutranje konice.','AMZS|Smelt|Stožice']].map(x=>`<button class="mm" data-area="${x[3]}"><b>${x[0]}</b>${x[1]}<br><small>${x[2]}</small></button>`).join('')}
<h3>Vsi odseki</h3>${sw('d6',[[0,'proti Črnučam'],[1,'proti Dolgemu mostu']])}${sw('p6',[[3,'zvečer'],[4,'7–9 h'],[5,'14–17 h']])}
<p class="note">Temno: čas zvečer. Rdeče: dodatni čas v izbrani uri. Rumeno: osem odsekov z največ izgube.</p>
${a.map((x,i)=>row(`${esc(x[1])} → ${esc(x[2])}`,`${x[st.p6]} s · ${nf(x[6])} h`,[[Math.min(x[3],x[st.p6])/1.5,C.deep],[(x[st.p6]-x[3])/1.5,C.red]],`data-l6="${i}"`,x[6]>=.56)).join('')}
<p class="note">Časi so mediane vožnje med postajami brez postanka. Predlogi so za ogled na terenu, ne projektna rešitev. Obstoječe rumene pasove navaja <a href="https://www.mojaobcina.si/ljubljana/novice/vizija-je-jasna-sodoben-trajnosten-in-prilagodljiv-javni-promet.html">pogovor z LPP</a>.</p>`},
 map(){const d=D.lines[6].d[st.d6?0:1],a=D.l6[st.d6?'a':'b'];draw(d.g.map((g,i)=>{const x=a[i],r=x[st.p6]/x[3],b=x[6]>=.56;return L(g,slow(r),b?10:5,{z:b?9:r,...(b?{k:C.ink}:{}),l6:i})}),d.p.map((p,i)=>P(p,'#fff',4,{s:C.ink,sw:2,id:d.s[i],t:d.s[i],z:(a[i]?.[6]||0)*10+((a[i-1]?.[6]||0)*10)+(i&&i<d.s.length-1?0:9)})),['Linija 6, čas vožnje',[mm[0],'skoraj kot zvečer'],[mm[1],'15–50 % daljši'],[mm[2],'50–100 % daljši'],[mm[3],'več kot dvakrat daljši'],[C.ink,'črn rob: največ izgube']])},fit(){fit(all(D.lines[6].d[0]))}},

postaje:{n:'Postaje',html(){const s=D.l6.s,k=st.met-2,m=Math.max(...s.map(x=>x[k])),f=x=>k==3?x[k]+' s':k==4?nf(x[k])+' h':n0(x[k]);
 return`<h2>Bavarski dvor je najpomembnejša postaja za hitrejši vstop</h2><p>Dvajset postaj z največ validacijami na mestnih linijah na delovnik med 6. in 20. uro. Tu bi imeli vstop pri vseh vratih in čitalniki na postajališčih največ učinka.</p>
${sw('met',[[3,'validacije'],[4,'prihodi'],[5,'postanek'],[6,'ure na postaji']])}
${s.slice().sort((a,b)=>b[k]-a[k]).map(x=>row(esc(x[0]),f(x),[[x[k]/m*100,/^(Bavarski dvor|Ajdovščina)$/.test(x[0])?C.red:C.deep]],`data-go="${esc(x[0])}"`)).join('')}
<p class="note">Prihodi so prihodi avtobusov, postanek pa mediana. Postaje z enakim imenom so seštete za vse smeri. Postanek vključuje tudi čakanje na odhod, na primer pred semaforjem. Vsaka dodatna validacija ga podaljša za približno 2 sekundi.</p>`},
 map(){const s=D.l6.s,k=st.met-2,m=Math.max(...s.map(x=>x[k])),f=x=>k==3?x[k]+' s':k==4?nf(x[k])+' h':n0(x[k]);draw(D.segs.map(x=>L(x[7],'#cbd8d3',1.4)),s.map(x=>[x,byName[x[0]]]).filter(x=>x[1]).map(([x,b])=>P([b[1],b[2]],/^(Bavarski dvor|Ajdovščina)$/.test(x[0])?C.red:C.deep,4+Math.sqrt(x[k]/m)*24,{a:.88,id:x[0],t:`${x[0]}\n${f(x)}`,z:x[k]/m*30})),['20 najbolj obremenjenih postaj',[C.red,'Bavarski dvor in Ajdovščina','d'],[C.deep,'druge postaje','d']])},fit(){fit(D.l6.s.map(x=>byName[x[0]]).filter(Boolean).map(b=>[b[1],b[2]]))}},

koraki:{n:'Koraki',html(){const s=D.steps[st.step],co=[[5,12],[25,50],[100,220],[260,390]],nm=['Hitri ukrepi','Novo omrežje','Ena glavna linija','Tramvaj'];
 return`<h2>Štirje koraki, vsak omogoči naslednjega</h2>${sw('step',D.steps.map((x,i)=>[i,`${i+1}. ${x.n}`]))}
<p><b>${s.w}.</b> ${s.d}</p><ul>${s.a.map(x=>`<li>${x}</li>`).join('')}</ul><div class="gate">${s.g}</div>
<h3>Okvirna naložba</h3>${co.map(([a,b],i)=>row(`${i+1}. ${nm[i]}`,`${a}–${b} mio. €`,[[a/3.9,i==st.step?C.red:C.deep],[(b-a)/3.9,i==st.step?'#ffc2b7':C.pale]])).join('')}
<p class="note">${s.m} Poti glavnih linij sledijo ulicam, po katerih avtobusi vozijo danes. Črtkane poti linij mimo centra so izrisane po cestah med kraji iz sheme in niso načrtovane trase. Časovnica je ocena, ne uradni načrt.</p>`},
 map(){const p=D.plan,i=st.step,l=[],q=[],X=['X1','X2','X3','X4'],base=['B','C1','C2','C3'];
  if(i<2)base.forEach(k=>l.push(L(p[k],C.grey,4)));
  if(i<2)l.push(...cesta(C.yel,6));
  if(i==0){l.push(L(p.A,C.yel,9,{z:3,k:C.ink}));[0,1].forEach(k=>D.lines[6].d[k].g.forEach((g,j)=>{if(D.l6[k?'b':'a'][j][6]>=.56)l.push(L(g,C.red,9,{z:4,k:C.ink}))}))}
  if(i==1){l.push(L(p.A,C.yel,8,{z:3,k:C.ink}));X.forEach(k=>l.push(L(p[k],C.red,6,{d:1})))}
  if(i>1){X.forEach(k=>l.push(L(p[k],C.red,3,{d:1})));['C1','C2','C3'].forEach(k=>l.push(L(p[k],C.C,8,{z:2})));l.push(L(p.A,C.A,8,{z:3}));l.push(i==2?L(p.B,C.B,8,{z:4}):L(p.T,C.ink,9,{z:5,k:C.yel}))}
  const on=i==0?['Črnuče','Dolgi most','Bavarski dvor','Bežigrad']:i==1?null:null;
  p.nodes.forEach(n=>{const c=n[0]=='Bavarski dvor';if(!on||on.includes(n[0]))q.push(P([n[1],n[2]],c&&i>=2?C.yel:i==1&&['Stanežiče','Fužine','Barje','Dolgi most'].includes(n[0])?C.B:'#fff',c?9:6,{s:C.ink,sw:3,t:n[0],ts:c?16:14,z:c?20:5}))});
  if(i>=2)q.push(P(p.emonika,C.yel,7,{s:C.ink,sw:2.5,t:'Emonika, Kolodvor',z:19}));
  if(i==1)p.pr.filter(x=>x[1]>14.4&&x[1]<14.63&&!/DOLGI|D\. MOST|BARJE|FUŽINE|STANEŽ/.test(x[0])).forEach(x=>q.push(P([x[1],x[2]],C.B,5,{t:x[0],tc:C.B,z:2})));
  draw(l,q,[`${i+1}. korak`,...[[[C.yel,'pasovi in prednost na semaforjih'],[C.red,'odseki linije 6 z največ izgube'],[C.grey,'druge glavne smeri']],[[C.red,'linije mimo centra, okvirno','k'],[C.yel,'urejeni koridorji'],[C.B,'P+R','d'],[C.grey,'druge glavne smeri']],[[C.A,'A: Dolgi most–Črnuče'],[C.B,'B: Stanežiče–Polje'],[C.C,'C: BTC–Barje in Rudnik'],[C.red,'linije mimo centra, okvirno','k'],[C.yel,'nova prestopna postaja','d']],[[C.ink,'T: primer tramvaja'],[C.A,'A: Dolgi most–Črnuče'],[C.C,'C: BTC–Barje in Rudnik'],[C.red,'linije mimo centra, okvirno','k'],[C.yel,'nova prestopna postaja','d']]][i]])},fit(){fit(D.plan.nodes.map(n=>[n[1],n[2]]))}},

simulacija:SIM.view,

ukrepi:{n:'Ukrepi',html(){return`<h2>Veliko ukrepov lahko izpeljeta občina in LPP sama</h2><p>Izberite ukrep in poglejte, kje v mestu bi deloval.</p>${sw('own',[['','vsi'],['Občina','občina'],['LPP','LPP'],['Država','država'],['Drugi','drugi']])}
${D.mm.map((m,i)=>[m,i]).filter(([m])=>!st.own||m[3]==st.own).map(([m,i])=>`<button class="mm" data-k="mm" data-v="${i}" aria-pressed="${st.mm==i}"><b>${m[0]}</b>${m[1]}<br><small>${m[2]}. korak · ${m[3]} · ${MW[i]?MW[i][1]:'velja za celotno mesto'}</small></button>`).join('')}
<p class="note">Navedeno je, kdo ima glavno besedo. Razvrstitev je ocena, saj pri več ukrepih sodelujejo različni organi.</p>`},
 map(){const w=MW[st.mm];if(!w)return draw(D.segs.map(s=>L(s[7],'#9dbab0',2)),D.stops.filter(s=>s[3]>1800).map(s=>P([s[1],s[2]],C.deep,4,{t:s[0],id:s[0]})),[st.mm<0?'Mestno omrežje':D.mm[st.mm][0],[ '#9dbab0','mestne linije']]);const[l,p]=w[0]();draw([...D.segs.map(s=>L(s[7],'#cbd8d3',1.4,{z:-1})),...l],p,[D.mm[st.mm][0],...(Array.isArray(w[2])?w[2]:[[w[2]||C.red,w[1],w[3]]])])},
 fit(){const w=MW[st.mm];if(!w||st.mm==15)return city();if(st.mm==22)return fit(PP().map(f=>f.geometry.coordinates),14.5);const[l,p]=w[0]();fit([...l.flatMap(f=>f.geometry.coordinates),...p.map(f=>f.geometry.coordinates)])}},

izvedba:{n:'Izvedba in denar',html(){const T=[['sto-dni','prvih 100 dni'],['prostor','prostor in cilji'],['ljudje','vozniki in vikendi'],['noc','nočne linije'],['stroski','stroški'],['viri-denarja','denar'],['cene','cene'],['mesta','druga mesta'],['vozila','vozila'],['svet','mestni svet'],['podatki','odprta vprašanja'],['viri','viri']];
 return`<div class="ln" style="grid-template-columns:repeat(auto-fit,minmax(112px,1fr))">${T.map(([k,t])=>`<button style="font-size:14px" data-k="doc" data-v="${k}" aria-pressed="${st.doc==k}">${t}</button>`).join('')}</div><div class="doc">${DOC.getElementById(st.doc)?.outerHTML.replace(/ id="[^"]*"/g,'')||NI('Izvedba in denar')}</div>`},
 map(){const p=D.plan,k=st.doc,bg=D.segs.map(s=>L(s[7],'#cbd8d3',1.4,{z:-1})),nd=n=>p.nodes.filter(x=>n.includes(x[0])).map(x=>P([x[1],x[2]],'#fff',6,{s:C.ink,sw:3,t:x[0],ts:14}));
  if(k=='sto-dni')return draw([...bg,L(p.A,C.yel,8,{k:C.ink,z:3}),L(all(D.lines[14].d[0]),C.deep,5,{z:1}),L(p.zal,C.red,9,{z:4})],nd(['Črnuče','Dolgi most','Bavarski dvor']).concat(P(p.zal[p.zal.length>>1],C.red,1,{t:'Zaloška cesta',z:20})),['Prvih 100 dni',[C.yel,'linija 6: meritev, enakomerni razmiki'],[C.deep,'linija 14: poskusno obračanje'],[C.red,'Zaloška cesta, načrtovana prenova']]);
  if(k=='viri-denarja')return draw([...bg,L(p.zal,C.red,9)],[P(p.zal[p.zal.length>>1],C.red,1,{t:'Zaloška cesta',z:20})],['Primer za cene v načrtu',[C.red,'Zaloška cesta, načrtovana prenova']]);
  if(k=='cene')return draw(bg,p.pr.filter(x=>x[1]>14.35&&x[1]<14.7).map(x=>P([x[1],x[2]],C.B,8,{t:x[0],id:x[0]})),['Prevoz, vključen v ceno P+R',[C.B,'postaja ob parkirišču P+R','d']]);
  if(k=='prostor'){const n=[['Drama','Križanke'],['Križanke','Drama'],['Friškovec','Poliklinika'],['Poliklinika','Friškovec'],['Klinični center','Poliklinika'],['Cukrarna','Klinični center'],...(D.kor?.c.find(c=>c.n.startsWith('Poljanska'))?.s||[]).map(q=>D.segs[q])].map(x=>D.segs.find(s=>s[0]==x[0]&&s[1]==x[1])).filter(Boolean),[l,q]=MW[0][0]();return draw([...bg,...l,...n.map(s=>L(s[7],C.B,6,{z:4}))],q,['Prostor za rumene pasove',...KL,[C.B,'naslednji odseki v 2. koraku']])}
  if(k=='ljudje')return draw([...bg,...pl(['X1','X2','X3','X4'],C.red,6,{d:1})],MW[12][0]()[1],['Linije, za katere so potrebni vozniki',[C.red,'štiri linije mimo centra, okvirno','k']]);
  if(k=='noc'){const[l,q]=MW[18][0]();return draw([...bg,...l],q,['Pet nočnih linij',...MW[18][2]])}
  if(k=='stroski'||k=='vozila')return draw([...bg,...abc(7),L(p.T,C.ink,3,{z:9})],nd(['Črnuče','Dolgi most','Bavarski dvor','Stanežiče','Polje','Fužine','BTC','Rudnik','Barje']),['Kje bi vozila velika vozila',...ABC,[C.ink,'T: primer tramvaja']]);
  V.pregled.map()},fit:city}
};
const wst=n=>D.segs.slice(0,n).map(s=>L(s[7],C.red,8,{z:3})),bs=(n,c=C.red,r=9)=>n.map(x=>byName[x]).filter(Boolean).map(b=>P([b[1],b[2]],c,r,{t:b[0],id:b[0]})),pl=(k,c=C.red,w=8,o={})=>k.map(x=>L(D.plan[x],c,w,o)),top20=n=>D.l6.s.slice(0,n).map(x=>x[0]);
const ends=n=>D.plan.nodes.filter(x=>n.includes(x[0])).map(x=>P([x[1],x[2]],'#fff',6,{s:C.ink,sw:3,t:x[0]}));
const l6=()=>D.lines[6].d.flatMap((d,k)=>d.g.filter((g,j)=>D.l6[k?'b':'a'][j][6]>=.56)).map(g=>L(g,C.red,9,{z:3}));
/* odcepi v stranske ulice, ki niso del vpadnice */
const ODC=['Na jami','IMP','Oval','Savsko naselje','Pokopališka','Trbeže','Šentjakob','Ob sotočju','Poliklinika','Kajuhova','Pod Debnim vrhom','Pot v mejah','Rusjanov trg'];
const prviMm=()=>Math.max(0,D.mm.findIndex(m=>!st.own||m[3]==st.own));
const cesta=(c,w)=>(D.kor?.c||[]).slice(0,4).flatMap(k=>k.s.filter(q=>!D.segs[q].slice(0,2).some(n=>ODC.includes(n))).map(q=>L(D.segs[q][7],c,w,{z:3}))),cestaT=()=>[...(D.kor?.c||[]).slice(0,3).map((k,j)=>{const s=D.segs[k.s[[2,0,1][j]]][7];return P(s[s.length>>1],'#fff',3,{s:C.red,sw:2,t:k.n,z:30-j})}),...ends(['Črnuče','Dolgi most'])];
const abc=(w=8)=>[...pl(['B'],C.B,w,{z:4}),...pl(['C1','C2','C3'],C.C,w,{z:2}),...pl(['A'],C.A,w,{z:3})],abcT=()=>ends(['Črnuče','Dolgi most','Bavarski dvor','Stanežiče','Polje','BTC','Barje','Rudnik']),ABC=[[C.A,'A: Dolgi most–Črnuče'],[C.B,'B: Stanežiče–Polje'],[C.C,'C: BTC–Barje in Rudnik']];
const PP=(r=9)=>[['Bavarski dvor',byName['Bavarski dvor'].slice(1,3)],['Emonika',D.plan.emonika],['Kolodvor',byName['Kolodvor'].slice(1,3)]].map(([t,g])=>P(g,C.yel,r,{s:C.ink,sw:2.5,t,z:25}));
const SK=()=>{const m={};D.uk.so.forEach(([l,n,x,y])=>(m[n]??=[[],x,y])[0].push(l));return Object.entries(m).map(([n,[l,x,y]])=>P([x,y],'#fff',5,{s:C.ink,sw:2.5,t:`${n}\n${l.join(', ')}`,z:9}))};
const KL=[[C.yel,'linija 6, prvi koridor'],[C.red,'Celovška, Zaloška, Šmartinska in Masarykova']];
const NL=()=>{const d=(n,i,a,b)=>{const x=D.lines[n].d[i];return all({...x,g:x.g.slice(a?x.s.indexOf(a):0,b?x.s.indexOf(b):undefined)})};return[[[d(1,0,0,'Ajdovščina'),D.lines[27].d[0].g.slice(0,D.lines[27].d[0].s.indexOf('Bavarski dvor')).flat()],C.B,6],[[d(2,0)],C.C,6],[[d(5,0)],C.red,6],[[d(6,0)],C.yel,8],[[d(11,0,'Bavarski dvor')],C.deep,6]]};
const MW={18:[()=>[NL().flatMap(([g,c,w],i)=>g.map(q=>L(q,c,w,{z:i==3?4:3-i%3,...(i==3?{k:C.ink}:{})}))),[['STANEŽIČE P+R','Stanežiče'],['NS RUDNIK','Rudnik'],['ZELENA JAMA','Zelena jama'],['Nove Jarše','Nove Jarše'],['ŠTEPANJSKO NAS.','Štepanjsko nas.'],['PODUTIK','Podutik'],['ČRNUČE','Črnuče'],['D. MOST P+R','Dolgi most'],['ZALOG','Zalog'],['Bavarski dvor','Bavarski dvor']].filter(x=>byName[x[0]]).map(([n,t])=>P(byName[n].slice(1,3),n=='Bavarski dvor'?C.yel:'#fff',n=='Bavarski dvor'?9:6,{s:C.ink,sw:3,...(/^(Stan|Podu|Dolgi|Bav)/.test(t)?{tl:t}:/^(Zelena|Nove|Štep)/.test(t)&&innerWidth<821?{}:{t}),id:n,z:n=='Bavarski dvor'?30:/^(Čr|Rud|Zalog)/.test(t)?12:9}))],'pet linij, najprej ob petkih in sobotah',[[C.yel,'Črnuče–Dolgi most'],[C.B,'Stanežiče–Rudnik'],[C.C,'Zelena jama–Nove Jarše'],[C.red,'Podutik–Štepanjsko naselje'],[C.deep,'center–Zalog']]],0:[()=>[[...pl(['A'],C.yel,8,{k:C.ink,z:5}),...cesta(C.red,7)],cestaT()],'linija 6, nato Celovška, Zaloška, Šmartinska in Masarykova',KL],1:[()=>MW[0][0](),'skupaj z rumenimi pasovi na petih koridorjih',KL],2:[()=>[[],bs(top20(20))],'20 postaj z največ validacijami',C.red,'d'],3:[()=>[[],bs(['Bavarski dvor','Ajdovščina'],C.red,14)],'Bavarski dvor in Ajdovščina',C.red,'d'],5:[()=>[pl(['A'],C.yel,8,{k:C.ink}),ends(['Črnuče','Dolgi most'])],'linija 6',C.yel],6:[()=>[[L(all(D.lines[14].d[0]),C.deep,7)],bs(['SAVLJE','BOKALCE','Bavarski dvor'],C.red,7)],'linija 14',C.deep],7:[()=>[D.ex.filter(e=>e[4]<8).map(e=>{const d=D.lines[e[0]].d.find(d=>d.s.at(-1)==e[1]);return L(d.g.slice(d.s.indexOf(e[5])).flat(),C.deep,5)}),bs(['Bavarski dvor'],C.red,7)],'zjutraj, smeri z manj kot 8 vstopi na vožnjo',C.deep],
12:[()=>[pl(['X1','X2','X3','X4'],C.red,6,{d:1}),ends(D.plan.nodes.map(n=>n[0]).filter(n=>!['Črnuče','Stanežiče','Polje','Bavarski dvor'].includes(n)))],'štiri linije mimo centra, okvirno',C.red,'k'],14:[()=>[[],D.plan.pr.filter(x=>x[1]>14.35&&x[1]<14.7).map(x=>P([x[1],x[2]],C.B,8,{t:x[0],id:x[0]}))],'postaje ob P+R',C.B,'d'],17:[()=>[[],bs(D.stops.filter(s=>s[7]).map(s=>s[0]),C.yel,8)],'širši center',C.yel,'d'],
9:[()=>[D.uk.zd.map(([a,b])=>L([a,b].map(n=>[byName[n][1],byName[n][2]]),C.red,7,{z:3})),bs([...new Set(D.uk.zd.flatMap(z=>z.slice(0,2)))],C.red,5)],'pari postaj, oddaljeni manj kot 250 m',[[C.red,'postaji, oddaljeni manj kot 250 m zračne razdalje']]],
13:[()=>[[...pl(['A'],C.red,7,{z:5}),...cesta(C.red,7)],cestaT()],'pet koridorjev z rumenimi pasovi',[[C.red,'pet koridorjev 1. koraka']]],
15:[()=>[[],bs(['Kolodvor'],C.ink,6)],'železniške proge',[[C.red,'železniške proge']]],
19:[()=>[D.uk.so.map(x=>L(x[4],C.deep,4,{z:3})),SK()],'devet mestnih linij v sosednje občine',[[C.deep,'mestne linije, ki vozijo v sosednje občine']]],
20:[()=>[abc(),abcT()],'glavne linije A, B in C',ABC],21:[()=>[abc(),abcT()],'glavne linije A, B in C',ABC],
22:[()=>[abc(4),PP()],'Bavarski dvor, Emonika in Kolodvor',[[C.yel,'nova prestopna postaja','d'],...ABC]],
23:[()=>[pl(['T'],C.ink,9,{k:C.yel}),ends(['Stanežiče','Dravlje','Šiška','Bavarski dvor','Fužine'])],'primer Stanežiče–Fužine, koridor še ni izbran',[[C.ink,'T: primer tramvaja']]]};

/* ---------- moja postaja: kaj pomenijo koraki ---------- */
const PN=[{n:'X1',k:['X1'],x:1,t:'Severna tangenta 2, okvirno',f:'Šiška–Bežigrad–Žale–BTC'},{n:'X2',k:['X2'],x:1,t:'Zahodna tangenta, okvirno',f:'Dolgi most–Tehnološki park–Šiška–Litostroj'},{n:'X3',k:['X3'],x:1,t:'Severna tangenta 3, okvirno',f:'Dravlje–Bežigrad–Nove Jarše–BTC–Fužine'},{n:'X4',k:['X4'],x:1,t:'Južna tangenta, okvirno',f:'Dolgi most–Barje–Rakovnik–Rudnik'},{n:'A',k:['A'],t:'glavna linija A',f:'Dolgi most–Črnuče'},{n:'B',k:['B'],t:'glavna linija B',f:'Stanežiče–Polje'},{n:'C',k:['C1','C2','C3'],t:'glavna linija C',f:'BTC–Barje in Rudnik'},{n:'T',k:['T'],t:'primer tramvaja',f:'Stanežiče–Fužine'}];
const dseg=(p,a,b)=>{const X=q=>[(q[0]-p[0])*77200,(q[1]-p[1])*110574],[x1,y1]=X(a),[x2,y2]=X(b),dx=x2-x1,dy=y2-y1,u=Math.max(0,Math.min(1,-(x1*dx+y1*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x1+u*dx,y1+u*dy)};
const dline=(p,g)=>{let m=1e9;for(let i=1;i<g.length;i++)m=Math.min(m,dseg(p,g[i-1],g[i]));return m};
const nearPlan=s=>PN.map(n=>({...n,d:Math.min(...n.k.map(k=>dline([s[1],s[2]],D.plan[k])))})).filter(n=>n.d<=500).sort((a,b)=>a.d-b.d);
const l6s=s=>s[8].includes('6');
const NI=(h,x='')=>`<h2>${h}</h2>${x}<p>Teh podatkov ni bilo mogoče naložiti. Osvežite stran.</p>`;
const PC=[[0,'#c3cfca','manj kot 1 minuta'],[1,'#a5d6c1','1–3 minute'],[3,'#57b092','3–5 minut'],[5,'#12806a','5–10 minut'],[10,'#003c33','10 minut ali več']];
const pcol=v=>PC.filter(c=>v>=c[0]).at(-1)[1];
const prih=()=>!D.pr?[]:D.stops.map((s,i)=>{const q=D.pr[st.per][i];return q&&{s,v:st.ps==4?q[0]+q[1]+q[2]:q[st.ps-1]}}).filter(Boolean);
const koridorji=()=>{const K=D.kor,m=K.l6,b=(n,h,c)=>`<div class="kr"><b>${n}</b><i><u style="width:${h/m*82}%;background:${c}"></u><em>${nf(h,0)} h</em></i>`;return`<p>Izgubljene ure vseh avtobusov na delovnik, od skupno 200. Linija 6 je na vrsti prva, naslednji sta Celovška in Zaloška.</p>
${b('Pot linije 6, vse linije skupaj',K.l6,C.yel)}</div>${K.c.map((k,i)=>b(esc(k.n),k.h,i<4?C.red:'#f0a08f')+`<span>Najslabše ${esc(k.w[0])} → ${esc(k.w[1])}: ${k.w[2]} s zvečer, ${k.w[3]} s ${k.w[4]?'popoldne':'zjutraj'}</span></div>`).join('')}
<div class="box"><b>Kaj to pomeni za načrt</b><ul style="margin:8px 0 0"><li>Celovška in Zaloška sta tudi trasa glavne linije B in prvega predloga za tramvaj. Tam se rumeni pasovi izplačajo dvakrat.</li><li>Prenova Zaloške se že pripravlja, zato je treba možnost za pasove preveriti januarja.</li><li>Ob železniški postaji je bilo leta 2025 gradbišče. Izgubo je treba po koncu del izmeriti znova.</li></ul></div><p class="note">Ulice so določene po poteku vožnje med postajama. Odseki linije 6 so šteti samo pri liniji 6.</p>`};
/* izbrani cilj: cela tabela od-do, [od][do][danes, po 1., 2., 3. koraku] */
const OD={},odP={};
const loadOd=p=>odP[p]??=get(`data/od-do-${p}.json`).then(j=>{OD[p]=Uint8Array.from(atob(j.b),c=>c.charCodeAt(0));again()}).catch(()=>{OD[p]=0;again()});
function trip(s){const d=byName[st.to];if(!s||!d||d===s)return null;const M=OD[st.per];if(M===0)return 0;if(!M){loadOd(st.per);return null}const n=D.stops.length,i=(D.stops.indexOf(s)*n+D.stops.indexOf(d))*4,x=[...M.subarray(i,i+4)];return x.includes(255)?0:x}
/* časi potovanja: src/cas.py, desetinke minute [danes, po 1., 2., 3. koraku] */
let CAS=null,casP=null,casX=false;
function again(){if(cur!='postaja')return;const a=document.activeElement,k=$('view').contains(a)&&/^my[qd]$/.test(a.id)?[a.id,a.value]:null,y=$('view').scrollTop;render(false);$('view').scrollTop=y;if(k){const e=$(k[0]);if(e){e.focus({preventScroll:true});e.value=k[1];if(k[1])e.dispatchEvent(new Event('input',{bubbles:true}))}}}
const loadCas=()=>casP??=get('data/cas.json').then(j=>{CAS=j;again()}).catch(()=>{casX=true;again()});
const casOf=s=>{const r=CAS[st.per][D.stops.indexOf(s)];return CAS.c.map((c,i)=>({n:c[0],own:c[1]==s[0],t:r[i]&&r[i].map(x=>Math.round(x/10)),x:r[i]})).filter(d=>d.t&&!d.own&&d.x[0]>=50)};
function gain(s,k){if(!CAS){loadCas();return['','']}const T=casOf(s);if(!T.length)return['',''];const X=trip(s);if(X===0)return['',''];if(k==4)return['0 min','<p>V izračunu vozi tramvaj enako hitro kot veliki avtobusi iz 3. koraka. Pridobitev je več prostora, ne krajši čas.</p>'];
 if(X){const g=X[k-1]-X[k];return[g<1?'manj kot 1 min':g+' min',g<1?'':`<p class="gn">Do cilja ${X[k-1]} → ${X[k]} min.</p>`]}
 const m=T.map(d=>({...d,g:d.t[k-1]-d.t[k]})).sort((a,b)=>b.g-a.g||(b.x[k-1]-b.x[k])-(a.x[k-1]-a.x[k]))[0],v=(D.pr?.[st.per][D.stops.indexOf(s)]||[0,0,0])[k-1];
 return m.g<1?['manj kot 1 min','']:[`do ${m.g} min`,`<p class="gn">Največ za <b>${esc(m.n)}</b>: ${m.t[k-1]} → ${m.t[k]} min. Povprečje poti do vseh postaj: ${v<.05?'manj kot 0,1':nf(v)} min.</p>`]}
/* postaja, na kateri se nič ne zgradi, ima lahko vseeno krajšo pot */
const zakaj=(k,g)=>!/\d min/.test(g)||/^(0|manj)/.test(g)?'Na sami postaji ni neposrednih sprememb.':['','Na sami postaji se nič ne spremeni. Pot je krajša, ker avtobus naprej po poti vozi po rumenem pasu.','Na sami postaji se nič ne spremeni. Pot je krajša, ker lahko na delu poti uporabite novo linijo mimo centra.','Na sami postaji se nič ne spremeni. Pot je krajša, ker lahko na delu poti uporabite hitro glavno linijo A, B ali C.'][k];
const dest=s=>{const d=byName[st.to],X=trip(s);return`<div class="sf"><input id="myd" type="search" placeholder="${'Kam potujete?'}" aria-label="Cilj" autocomplete="off"><ul id="mye" class="hl" aria-label="Zadetki" hidden></ul></div>${d&&d!==s?`<div class="tr"><div><b>${esc(s[0])} → ${esc(d[0])}</b><span><button data-swap>Obrni</button> <button data-my2="">Počisti</button></span></div>${X?`<div class="tm">${X.map((x,i)=>`<span><b>${x}</b>${i?i+'. korak':'danes'}</span>`).join('')}</div><p class="note" style="margin:6px 0 0">Minute do cilja, s čakanjem in prestopom.${X[0]-X[3]<1?' Ta pot se skoraj ne spremeni.':` Skupaj ${X[0]-X[3]} min manj.`}</p>`:OD[st.per]===0?'<p style="margin:6px 0 0">Teh podatkov ni bilo mogoče naložiti. Osvežite stran.</p>':X===0?'<p style="margin:6px 0 0">Za to pot v izbranem času ni dovolj podatkov.</p>':'<p style="margin:6px 0 0">Računam …</p>'}</div>`:''}`};
function times(s){if(!CAS)return'';const T=casOf(s);if(!T.length)return'<p>Za to postajo v izbranem času ni dovolj podatkov za izračun časa potovanja.</p>';
 return`<h3>Čas potovanja s te postaje, v minutah</h3><table class="ct"><thead><tr><th>Kam</th><th>Danes</th><th>1. korak</th><th>2. korak</th><th>3. korak</th></tr></thead><tbody>${T.map(d=>`<tr><th>${esc(d.n)}</th>${d.t.map((x,i)=>`<td${i&&x<d.t[i-1]?' class="dn"':''}>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="note">Vsak stolpec vključuje tudi prejšnje korake. Čas zajema čakanje, vožnjo, prestop in krajšo hojo med postajami. Čakanje je polovica razmika med avtobusi, na začetku največ 10 minut.</p><p class="note">Današnji časi in pogostost so povprečja 59 delovnikov. Za 1. korak je upoštevano 30 % manj izgube na petih koridorjih. Leta 2025 je vožnjo ob Kolodvoru upočasnjevala tudi gradnja potniškega centra. Za nove linije je privzetih 20 km/h skupaj s postanki, kar ni izmerjeno: linije mimo centra vozijo na 10 minut, glavne linije pa na 3 minute, na krakih linije C na 6. Krajši postanki, bolj enakomerni prihodi, pogostejši avtobusi na današnjih linijah in njihova nova razporeditev niso všteti.</p>`}
/* slika postaje ali poti za objavo, 1080 × 1350 */
function slikaPod(){const s=byName[st.my];if(!s)return null;const d=byName[st.to],per=st.per=='am'?'zjutraj, od 7. do 9. ure':'popoldne, od 14. do 17. ure';
 if(d&&d!==s){const X=trip(s);if(!X||X[0]-X[3]<1)return null;return{s,d,per,b:X[0]-X[3]+' min',l:'manj do cilja po treh korakih',r:X.map((x,i)=>[i?`Po ${i}. koraku`:'Danes',x,x+' min']),n:'S čakanjem in prestopom.'}}
 const q=D.pr?.[st.per][D.stops.indexOf(s)];if(!q)return null;const m=q[0]+q[1]+q[2];return m<1?null:{s,per,b:nf(m)+' min',l:'manj na povprečno pot po treh korakih',r:q.map((x,i)=>[`${i+1}. korak`,x,nf(x)+' min']),n:'Povprečje poti do vseh drugih postaj, zaokroženo.'}}
async function slika(){const q=slikaPod();if(!q)return;await Promise.all(['700 40px Allo','400 30px Allo'].map(f=>document.fonts.load(f,'ČšžaB')));
 const c=document.createElement('canvas'),W=c.width=1080,H=c.height=1350,g=c.getContext('2d'),M=70,t=(x,X,Y,z,w=400,f='#fff',al='left')=>{g.font=`${w} ${z}px Allo, sans-serif`;g.fillStyle=f;g.textAlign=al;g.fillText(x,X,Y);return g.measureText(x).width};
 const size=(x,z,w,mx)=>{for(;z>26;z-=2){g.font=`${w} ${z}px Allo, sans-serif`;if(g.measureText(x).width<=mx)break}return z};
 g.fillStyle=C.deep;g.fillRect(0,0,W,H);
 /* omrežje, glavne linije in izbrani postaji */
 const pt=[q.s,q.d].filter(Boolean).map(s=>[s[1],s[2]]),B=[[14.44,46.022],[14.595,46.108],...pt],x0=Math.min(...B.map(p=>p[0])),x1=Math.max(...B.map(p=>p[0])),y0=Math.min(...B.map(p=>p[1])),y1=Math.max(...B.map(p=>p[1]));
 const k=Math.min((W-2*M)/((x1-x0)*77200),470/((y1-y0)*110574)),ox=(W-(x1-x0)*77200*k)/2,oy=60+(470-(y1-y0)*110574*k)/2,pr=p=>[ox+(p[0]-x0)*77200*k,oy+(y1-p[1])*110574*k];
 g.save();g.beginPath();g.rect(0,0,W,565);g.clip();g.lineCap=g.lineJoin='round';const ln=(a,f,w)=>{g.strokeStyle=f;g.lineWidth=w;g.beginPath();a.forEach((p,i)=>g[i?'lineTo':'moveTo'](...pr(p)));g.stroke()};
 D.segs.forEach(s=>ln(s[7],'#2c6a5e',3));['X1','X2','X3','X4'].forEach(x=>{g.setLineDash([4,12]);ln(D.plan[x],'#ff9c8b',5);g.setLineDash([])});['C1','C2','C3','B','A'].forEach(x=>ln(D.plan[x],x=='A'?C.yel:'#8fd0bd',7));
 pt.forEach((p,i)=>{const[x,y]=pr(p);g.beginPath();g.arc(x,y,19,0,7);g.fillStyle=i?C.ink:C.red;g.fill();g.lineWidth=7;g.strokeStyle='#fff';g.stroke()});g.restore();
 const nm=ime(q.d?`${q.s[0]} → ${q.d[0]}`:q.s[0]);t(nm,M,650,size(nm,72,700,W-2*M),700);t(TR(q.per),M,700,32,400,'#c5ddd5');
 const w=t(TR(q.b),M-6,872,170,700,C.yel);{const L=TR(q.l).split(' '),mx=W-2*M-w-30,o=[''];g.font='700 40px Allo, sans-serif';L.forEach(v=>{const z=(o.at(-1)+' '+v).trim();g.measureText(z).width>mx?o.push(v):o[o.length-1]=z});o.forEach((v,i)=>t(v,M+w+30,872-(o.length-1-i)*46,40,700))}
 const mx=Math.max(...q.r.map(r=>r[1])),R=q.r.length==4?58:72,h=R-16;q.r.forEach(([n,v,l],i)=>{const y=925+i*R;t(TR(n),M,y+h/2+11,32,400);g.fillStyle=i==q.r.length-1&&q.d?C.yel:'#8fd0bd';const u=Math.max(4,v/mx*560);g.fillRect(M+215,y,u,h);t(TR(l),M+215+u+16,y+h/2+12,34,700)});
 const f=[TR(q.n)+' '+TR('Ocena po podatkih LPP za leto 2025.'),TR('Za nove linije je predpostavljenih 20 km/h.')];f.forEach((x,i)=>t(x,M,1198+i*36,size(x,27,400,W-2*M),400,'#c5ddd5'));
 g.fillStyle='#35695f';g.fillRect(M,1252,W-2*M,2);t(location.host+location.pathname.replace(/(index\.html|\/)$/,''),M,1300,32,700,C.yel);t('Ceris Aria Velcl · © OpenStreetMap',W-M,1300,25,400,'#c5ddd5','right');
 const bl=await new Promise(r=>c.toBlob(r,'image/png')),F=new File([bl],slug(q.s[0])+(q.d?'-'+slug(q.d[0]):'')+'.png',{type:'image/png'});saveHash();
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[F]})){try{await navigator.share({files:[F],text:location.href});return}catch(e){if(e.name=='AbortError')throw e}}
 const a=document.createElement('a');a.href=URL.createObjectURL(F);a.download=F.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
let share6=null;
const shares=()=>{if(share6)return share6;const S6=new Set(D.lines[6].d.flatMap(d=>d.s.slice(1).map((n,i)=>d.s[i]+'|'+n)));share6=new Set(LK().filter(l=>l!='6'&&D.lines[l].d.some(d=>d.s.slice(1).filter((n,i)=>S6.has(d.s[i]+'|'+n)).length>=3)));return share6};
let kc6=null;
const KC=()=>kc6??=(D.kor?.c||[]).slice(0,4).map((k,i)=>{const p=new Set(k.s.map(q=>D.segs[q][0]+'|'+D.segs[q][1]));return[['Celovški','Zaloški','Šmartinski','Masarykovi'][i],new Set(LK().filter(l=>l!='6'&&D.lines[l].d.some(d=>d.s.slice(1).filter((n,m)=>p.has(d.s[m]+'|'+n)).length>=2)))]});
function effects(s){const N=nearPlan(s),m=n=>n.d<75?'Tu ali tik ob postaji':`Približno ${Math.round(n.d/50)*50} m stran`,a=[],b=[],c=[],d=[],L_=s[8],j=x=>x.length>1?x.slice(0,-1).join(', ')+' in '+x.at(-1):x[0],top=D.l6.s.findIndex(x=>x[0]==s[0])+1;
 if(l6s(s))a.push('Linija 6 bi izgubila manj časa v koloni. Prihodi bi bili hitrejši in bolj enakomerni.');
 const sh=L_.filter(l=>shares().has(l));if(sh.length)a.push(`${sh.length>1?'Linije':'Linija'} ${j(sh)} ${sh.length>1?'vozijo':'vozi'} po delu poti linije 6, zato bi ${sh.length>1?'jim':'ji'} tamkajšnji rumeni pasovi in semaforji lahko tudi pomagali.`);
 KC().forEach(([n,q])=>{const x=L_.filter(l=>q.has(l));if(x.length)a.push(`${x.length>1?'Linije':'Linija'} ${j(x)} ${x.length>1?'vozijo':'vozi'} po ${n} cesti, kjer bi ${x.length>1?'dobile':'dobila'} rumene pasove in prednost na semaforjih.`)});
 if(s[7]==1)a.push('Čitalniki na postajališču in vstop pri vseh vratih. To je ena od dveh postaj, kjer sta najbolj potrebna.');else if(top)a.push(`Vstop pri vseh vratih bi imel tu velik učinek. Postaja je ${top}. po številu validacij.`);
 if(L_.includes('14'))a.push('Poskusno bi del avtobusov linije 14 obračal v centru.');
 const fx=D.ex.filter(e=>{if(e[4]>=8)return false;const q=D.lines[e[0]].d.find(q=>q.s.at(-1)==e[1]);if(!q)return false;const i0=q.s.indexOf(e[5]),i=q.s.findIndex(n=>byName[n]===s);return i>i0&&i<q.s.length-1});if(fx.length)a.push(`Zjutraj bi del avtobusov ${fx.length>1?'linij':'linije'} ${j(fx.map(e=>`${e[0]} proti ${esc(e[1])}`))} to postajo lahko izpustil, da bi se prej vrnil po potnike.`);
 N.filter(n=>n.x).forEach(n=>b.push(`${m(n)} bi vozila nova linija mimo centra, ${n.t.replace(', okvirno','')} (${n.f}), vsaj na 10 minut.`));if(/P\+R/.test([s[0],...s[11]].join()))b.push('Vozovnica za avtobus bi bila vključena v parkirnino P+R.');
 N.filter(n=>/^[ABC]$/.test(n.n)).forEach(n=>c.push(`${m(n)} bi vozila ${n.t} (${n.f}), približno na 3 minute${n.n=='C'&&dline([s[1],s[2]],D.plan.C1)>500?' na skupnem delu, na posameznem kraku redkeje':''}.`));
 if(/^(Bavarski dvor|Kolodvor)$/.test(s[0]))c.push('Prenovljena prestopna postaja s kratkim in pokritim prestopom.');
 N.filter(n=>n.n=='T').forEach(n=>d.push(`${m(n)} bi vozil tramvaj, če bi izbrali koridor ${n.f}. Koridor še ni določen.`));
 return[[1,a],[2,b],[3,c],[4,d]]}

/* ---------- kartica ---------- */
function mark(g,p){if(!map)return;map.getSource('sel').setData(fc([...(g?[L(g,C.ink,1)]:[]),...(p?[P(p,'#fff',1)]:[])]))}
function closeCard(){$('card').hidden=true;mark()}
function card(h){$('card').innerHTML='<button class="x" aria-label="Zapri" data-x>×</button>'+h;typo($('card'));$('card').hidden=false}
function stopCard(n,go){const s=byName[n];if(!s)return;const mx=Math.max(20,...s[9].map(v=>v||0)),w=s[9].map((v,i)=>[v,i]).filter(x=>x[0]!=null).sort((a,b)=>b[0]-a[0])[0];
 card(`<h3>${esc(n)}</h3><div class="lt">${chips(s[8])}</div><dl><dt>Validacije, 6–20 h</dt><dd>${n0(s[3])}</dd><dt>Prihodi avtobusov</dt><dd>${n0(s[4])}</dd><dt>Običajen postanek</dt><dd>${s[5]?s[5]+' s':'ni podatka'}</dd><dt>Delež jutranjih izstopov (ocena)</dt><dd>${nf(s[6],2)} %</dd></dl>${w?`<div>Zamuda nad 5 minut po urah</div><div class="hrs" style="height:54px;margin:6px 0 2px">${s[9].map((v,i)=>`<u title="${i+H0}. ura" class="${i==w[1]?'on':''}" style="height:${(v||0)/mx*100}%"></u>`).join('')}</div><div class="ends"><span>5. ura</span><span>22. ura</span></div><p style="margin:8px 0 0">Najslabše med ${w[1]+H0}. in ${w[1]+H0+1}. uro, ko zamuja ${Math.round(w[0])} % prihodov.</p>`:''}${cur=='postaja'?'':`<p style="margin:10px 0 0"><button class="act" data-my="${esc(s[0])}">Kaj bi se tu spremenilo</button></p>`}`);
 mark(null,[s[1],s[2]]);if(go&&map)map.easeTo({center:[s[1],s[2]],zoom:Math.max(map.getZoom(),14),offset:innerWidth<821?[0,-60]:[0,0],duration:still?0:600})}
function segCard(i,go){const s=D.segs[i];card(`<h3>${esc(s[0])} → ${esc(s[1])}</h3><dl><dt>Zvečer</dt><dd>${s[2]} s</dd><dt>7–9 h</dt><dd>${s[3]} s</dd><dt>14–17 h</dt><dd>${s[4]} s</dd><dt>Avtobusov na delovnik</dt><dd>${n0(s[5])}</dd><dt>Skupna izguba na delovnik</dt><dd>${nf(Math.max(0,s[6]))} h</dd></dl><div>Čas vožnje po urah glede na večer</div><div class="hrs" style="height:54px;margin:6px 0 2px">${s[8].map((v,k)=>`<u title="${k+H0}. ura" class="${v>=1.5?'on':''}" style="height:${Math.min(100,(v||0)/Math.max(...s[8].map(x=>x||0))*100)}%"></u>`).join('')}</div><div class="ends"><span>5. ura</span><span>22. ura</span></div>`);mark(s[7]);if(go)fit(s[7],15.2,1)}

/* ---------- vožnja avtobusa ---------- */
function stop(){if(timer){cancelAnimationFrame(timer);timer=0}bus?.remove();bus=null}
function play(){const d=D.lines[st.line].d[st.dir],a=d[st.per],el=document.createElement('div');el.className='bus';bus=new maplibregl.Marker({element:el}).setLngLat(d.p[0]).addTo(map);let i=0,t0=performance.now();
 const lens=d.g.map(g=>{let c=[0];for(let j=1;j<g.length;j++)c.push(c[j-1]+Math.hypot((g[j][0]-g[j-1][0])*.69,g[j][1]-g[j-1][1]));return c}),bars=[...document.querySelectorAll('.prof button')];
 const f=t=>{const T=still?900:650;let u=(t-t0)/T;if(u>=1){i++;t0=t;u=0}if(i>=d.g.length){stop();render(0);return}
  const g=d.g[i],c=lens[i],x=(still?0:u)*c.at(-1);let j=1;while(j<c.length-1&&c[j]<x)j++;const r=c[j]>c[j-1]?(x-c[j-1])/(c[j]-c[j-1]):0;bus.setLngLat([g[j-1][0]+(g[j][0]-g[j-1][0])*r,g[j-1][1]+(g[j][1]-g[j-1][1])*r]);el.textContent=`Potniki: ${a[i]}`;bars.forEach((b,k)=>b.classList.toggle('on',k==i));timer=requestAnimationFrame(f)};timer=requestAnimationFrame(f)}

/* ---------- krmiljenje ---------- */
const SK5=[['Pregled',['pregled']],['Moja postaja',['postaja','prihranek']],['Danes',['gneca','zamude','center','obracanje','postaje']],['Načrt',['linija6','koraki','ukrepi','izvedba']],['Simulacija',['simulacija']]];
const keys=SK5.flatMap(g=>g[1]);
/* Povezava do pogleda: #poglavje-vrednost-vrednost, na primer #gneca-14-0-pm ali #postaja-bavarski-dvor */
const NUM=/^(ps|sims|simd|simh|dir|d6|p6|met|step|off|ex|mm|h|xs)$/;
const HS={gneca:()=>['line','dir','per'],zamude:()=>['h','late'],prihranek:()=>['ps','per'],center:()=>st.ctr=='lines'?['ctr','off']:['ctr'],obracanje:()=>st.turn=='turn'?['turn','tl','per']:['turn','ex','xs'],linija6:()=>['d6','p6'],postaje:()=>['met'],koraki:()=>['step'],simulacija:()=>st.simm=='race'?['simm','simd','simh']:['simm','sims'],ukrepi:()=>st.mm<0?[]:['mm'],izvedba:()=>['doc'],postaja:()=>st.my?st.per=='am'?['my','per']:['my']:[]};
const slug=s=>plain(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
let bySlug=null;
const OK={line:v=>Object.hasOwn(D.lines,v),tl:v=>Object.hasOwn(D.lines,v),dir:v=>v==0||v==1,d6:v=>v==0||v==1,simd:v=>v==0||v==1,per:v=>/^(am|pm)$/.test(v),h:v=>v>4&&v<23,late:v=>/^(segs|stops|kor)$/.test(v),ps:v=>v>0&&v<5,ctr:v=>/^(stops|lines)$/.test(v),off:v=>D.off[v],turn:v=>/^(turn|fast)$/.test(v),ex:v=>D.ex[v],xs:v=>v==25||v==50||v==75,p6:v=>v>2&&v<6,met:v=>v>2&&v<7,step:v=>v>=0&&v<4,simm:v=>/^(net|race)$/.test(v),sims:v=>v>=0&&v<5,simh:v=>v>5&&v<20,mm:v=>D.mm[v],doc:v=>/^(sto-dni|prostor|ljudje|noc|stroski|viri-denarja|cene|mesta|vozila|svet|podatki|viri)$/.test(v),my:v=>bySlug[v]};
const hashOf=()=>(I18.on?'en-':'')+(cur=='postaja'&&st.my?'postaja-'+slug(st.my)+(byName[st.to]?'--'+slug(st.to):'')+(st.per=='am'?'-am':''):[cur,...(HS[cur]?.()||[]).map(k=>k=='my'?slug(st.my):st[k])].join('-'));
function readHash(){const h=location.hash.slice(1).toLowerCase().replace(/^en-?/,''),k=keys.find(k=>h==k||h.startsWith(k+'-'))||'pregled',rest=h.slice(k.length+1);let ch=false;
 const set=(q,v)=>{if(NUM.test(q))v=/^\d+$/.test(v)?+v:NaN;if(v!==v||!OK[q](v))return false;if(q=='my')v=bySlug[v];if(st[q]!==v){st[q]=v;ch=true}return true};
 if(rest&&HS[k]){if(k=='postaja'){const am=rest.endsWith('-am')&&!bySlug[rest],[o,d]=(am?rest.slice(0,-3):rest).split('--');if(set('my',o)){set('per',am?'am':'pm');const z=d&&bySlug[d]||'';if(z!=st.to){st.to=z;ch=true}}}else if(k=='izvedba')set('doc',rest);else{const p=rest.split('-');for(let i=0;i<p.length;i++){const q=k=='ukrepi'?'mm':HS[k]()[i];if(!q||!set(q,p[i]))break}}}
 return[k,ch]}
function saveHash(){const h='#'+hashOf();if(location.hash!==h)SHARE?history.replaceState(null,'',h):location.replace(h)}
if(PDF)document.querySelector('h1').insertAdjacentHTML('afterend',`<a id="pdf" href="${PDF}" target="_blank" rel="noopener" aria-label="Odpri celoten načrt v PDF">PDF</a>`);
function render(move=1){const v=V[cur],inV=$('view').contains(document.activeElement)&&document.activeElement!==$('view'),y=$('view').scrollTop,i=keys.indexOf(cur);$('view').innerHTML=v.html()+(SHARE&&HS[cur]?'<p class="cps"><button class="cp" data-copy>Kopiraj povezavo do tega pogleda</button>'+(cur=='postaja'&&slikaPod()?'<button class="cp" data-slika>Shrani sliko za objavo</button>':'')+'</p>':'')+`<div class="pn">${i?`<a href="#${keys[i-1]}">← ${V[keys[i-1]].n}</a>`:'<span></span>'}${i<keys.length-1?`<a href="#${keys[i+1]}">${V[keys[i+1]].n} →</a>`:''}</div>`;$('view').scrollTop=y;$('view').querySelectorAll('.doc table').forEach(t=>{const w=document.createElement('div');w.className='tw';t.replaceWith(w);w.append(t)});typo($('view'));if(inV&&document.activeElement===document.body)$('view').focus({preventScroll:true});
 document.title=cur=='pregled'&&!I18.on?TITLE:(cur=='postaja'&&st.my?ime(st.my):TR(v.n))+' | '+(I18.on?'Better buses for Ljubljana':'Boljši avtobusi za Ljubljano');v.map();if(move)v.fit()}
/* jezik: naslov z #en-… odpre angleško različico */
async function lang(en){if(en==I18.on)return;if(en){try{I18.d??=await get('data/en.json')}catch(e){console.warn(e);const b=$('lang');b.textContent='EN ✕';setTimeout(()=>b.textContent='EN',2500);history.replaceState(null,'',location.hash.replace(/^#en-?/i,'#'));if(bySlug)go();return}I18.start()}else I18.stop();const b=$('lang');b.textContent=en?'SL':'EN';b.setAttribute('aria-label',en?'SL, slovenska različica':'EN, English version');document.querySelector('.maplibregl-ctrl-attrib-button')?.setAttribute('aria-label',en?'Map sources':'Viri zemljevida');b.lang=en?'sl':'en';if(cur){closeCard();stop();if(!en)saveHash();cur='';go();saveHash()}}
function go(){if(/^#en(-|$)/i.test(location.hash)&&!I18.on&&I18.names){lang(true);return}const[k,ch]=readHash();if(I18.on&&!/^#en(-|$)/i.test(location.hash))try{history.replaceState(null,'','#en-'+(location.hash.slice(1)||k))}catch(e){}if(k==cur){if(ch){stop();closeCard();SIM.reset();render()}return}const fa=document.activeElement,fn=fa?.closest?.('#nav .g')?'.g':fa?.closest?.('#nav .s')?'.s':'';stop();SIM.leave();cur=k;closeCard();$('app').classList.toggle('wide',k=='izvedba');$('app').dataset.v=k;const G=SK5.find(g=>g[1].includes(k))[1];$('nav').innerHTML=`<div class="g">${SK5.map(([n,q])=>`<a href="#${q[0]}" ${q==G?`aria-current="${q[1]?'true':'page'}"`:''}>${n}</a>`).join('')}</div>`+(G[1]?`<div class="s">${G.map(x=>`<a href="#${x}" ${x==k?'aria-current="page"':''}>${V[x].n}</a>`).join('')}</div>`:'');$('nav').querySelectorAll('div').forEach(d=>{const a=d.querySelector('[aria-current]');d.scrollLeft=a.offsetLeft-d.offsetLeft-60});if(k=='ukrepi'&&st.mm<0){st.mm=prviMm();saveHash()}$('view').scrollTop=0;map?.resize();render();if(fn)$('nav').querySelector(fn+' [aria-current]')?.focus({preventScroll:true})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('x'in d)closeCard();
 else if(d.k){const v=NUM.test(d.k)?+d.v:d.v,was=document.activeElement===b;stop();if(d.k=='doc')$('view').scrollTop=0;st[d.k]=d.k=='mm'&&st.mm==v?-1:v;if(d.k=='line')st.dir=0;if(d.k=='own'&&st.mm>=0&&v&&D.mm[st.mm][3]!=v||d.k=='own'&&st.mm<0)st.mm=prviMm();if(d.k=='simd'||d.k=='simm'||d.k=='simh')SIM.reset();closeCard();saveHash();render(!['per','p6','met','simd','simh'].includes(d.k));if(was)$('view').querySelector(`[data-k="${d.k}"][data-v="${CSS.escape(d.v)}"]`)?.focus({preventScroll:true})}
 else if(d.seg)segCard(+d.seg,1);
 else if(d.go)stopCard(d.go,1);
 else if(d.stop)stopCard(D.lines[st.line].d[st.dir].s[+d.stop],1);
 else if(d.l6){const x=D.lines[6].d[st.d6?0:1];mark(x.g[+d.l6]);fit(x.g[+d.l6],15.2)}
 else if(d.area){fit(d.area.split('|').map(n=>byName[n]).filter(Boolean).map(s=>[s[1],s[2]]),15)}
 else if('copy'in d){saveHash();navigator.clipboard.writeText(location.href).then(()=>{b.textContent=TR('Povezava je kopirana')},()=>{b.textContent=location.href})}
 else if('slika'in d){b.disabled=true;slika().catch(e=>{if(e.name!='AbortError'){console.warn(e);b.textContent=TR('Slike ni bilo mogoče pripraviti')}}).finally(()=>b.disabled=false)}
 else if('play'in d){if(timer){stop();render(0)}else if(map){V.gneca.fit();play();b.textContent='Ustavi'}}
 else if(d.my){st.my=byName[d.my][0];stop();closeCard();if(cur=='postaja'){saveHash();$('view').scrollTop=0;render()}else location.hash='postaja-'+slug(st.my)+(byName[st.to]?'--'+slug(st.to):'')+(st.per=='am'?'-am':'')}
 else if('my2'in d||'swap'in d){if('swap'in d)[st.my,st.to]=[byName[st.to][0],st.my];else st.to=d.my2?byName[d.my2][0]:'';stop();closeCard();saveHash();render()}
 else if(d.hit){$('hits').hidden=true;$('q').value='';/* v pogledu Moja postaja iskalnik na zemljevidu izbere postajo tudi v levem stolpcu */if(cur=='postaja'){st.my=byName[d.hit][0];if(st.to==st.my)st.to='';closeCard();saveHash();$('view').scrollTop=0;render()}else stopCard(d.hit,1)}});
$('view').addEventListener('input',e=>{const t=e.target;if(t.id=='hr')st.h=+t.value;else if(t.id=='xs')st.xs=+t.value;else{SIM.input(t);return}const d=document.createElement('div');d.innerHTML=V[cur].html();typo(d);
 const old=$('view').querySelector(`label[for=${t.id}]`),nw=d.querySelector(`label[for=${t.id}]`);old.replaceWith(nw);if(t.id=='hr')$('view').querySelector('.hrs').replaceWith(d.querySelector('.hrs'));V[cur].map();saveHash()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('card').hidden)closeCard()});
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const seek=(v,h,k)=>{const q=plain(v.trim()),r=q?D.stops.filter(s=>[s[0],...s[11]].some(n=>plain(n).includes(q)||plain(ime(n)).includes(q))).sort((a,b)=>plain(b[0]).startsWith(q)-plain(a[0]).startsWith(q)||b[3]-a[3]).slice(0,6):[];h.innerHTML=r.map(s=>`<li><button data-${k}="${esc(s[0])}">${esc(ime(s[0]))}</button></li>`).join('')||(q?`<li style="padding:9px 10px">${TR('Te postaje ni v podatkih.')}</li>`:'');h.hidden=!q;$('stat').textContent=q?TR('Zadetki: '+r.length):''};
/* sporočila za bralnike zaslona */
document.body.insertAdjacentHTML('beforeend','<p id="stat" role="status" class="vh"></p>');
$('q').addEventListener('input',()=>seek($('q').value,$('hits'),'hit'));
$('view').addEventListener('input',e=>{if(e.target.id=='myq')seek(e.target.value,$('myh'),'my');if(e.target.id=='myd')seek(e.target.value,$('mye'),'my2')});
const LS={q:'hits',myq:'myh',myd:'mye'};
/* puščici se premikata po zadetkih, Escape vrne v iskalno polje, klik drugam seznam zapre */
document.addEventListener('keydown',e=>{const u=e.target.closest?.('#hits,#myh,#mye'),q=u&&Object.keys(LS).find(k=>LS[k]==u.id);if(u){const b=[...u.querySelectorAll('button')],i=b.indexOf(e.target);if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();(b[i+(e.key=='ArrowDown'?1:-1)]||(e.key=='ArrowUp'?$(q):b[i])).focus()}if(e.key=='Escape'){u.hidden=true;$(q).focus()}return}
 const f=LS[e.target.id];if(f&&e.key=='ArrowDown'&&!$(f).hidden){e.preventDefault();$(f).querySelector('button')?.focus()}});
document.addEventListener('pointerdown',e=>{for(const k in LS){const h=$(LS[k]);if(h&&!h.hidden&&!h.parentElement.contains(e.target))h.hidden=true}});
document.addEventListener('focusin',e=>{for(const k in LS){const h=$(LS[k]);if(h&&!h.hidden&&!h.parentElement.contains(e.target))h.hidden=true;else if(h&&e.target.id==k&&e.target.value&&h.children.length)h.hidden=false}});
document.addEventListener('keydown',e=>{const h=LS[e.target.id];if(!h)return;if(e.key=='Enter')$(h).querySelector('button')?.click();if(e.key=='Escape'){e.target.value='';$(h).hidden=true}});

(async()=>{try{
 window.maplibregl?.addProtocol('pak',(p)=>tile(p.url));
 const nil=e=>(console.warn(e),null),[a,b,,pr,kor]=await Promise.all([get('data/podatki.json'),get('data/more.html','text').catch(nil),document.fonts.load('600 16px AlloMap','ČšžaB').catch(()=>0),get('data/pr.json').catch(nil),get('data/kor.json').catch(nil)]);
 D=a;D.pr=pr;D.kor=kor;DOC=new DOMParser().parseFromString(b||'','text/html');D.stops.forEach(s=>[s[0],...s[11]].forEach(n=>byName[n]=s));I18.setNames([...D.stops.flatMap(s=>[s[0],...s[11]]),...LK().flatMap(l=>D.lines[l].d.flatMap(d=>[d.n,...d.s])),...D.ex.flatMap(e=>[e[1],e[5]]),...D.off.flatMap(o=>[o[1],o[2]]),...D.l6.s.map(s=>s[0]),...Object.values(IM)].filter(x=>typeof x=='string'));
 {const b=document.createElement('button');b.id='lang';b.textContent='EN';b.setAttribute('aria-label','EN, English version');b.lang='en';b.translate=false;b.onclick=()=>lang(!I18.on).catch(e=>console.warn(e));document.querySelector('#panel header').append(b)}
 if(/^#en(-|$)/i.test(location.hash))await lang(true)
 bySlug=Object.create(null);D.stops.slice().reverse().forEach(s=>bySlug[slug(s[0])]=s[0]);
 const noMap=()=>{map=null;$('load').textContent='Vaš brskalnik ne more prikazati zemljevida. Besedila, grafi in številke delujejo tudi brez njega.';$('find').hidden=true;addEventListener('hashchange',go);go()};
 if(innerWidth<821)$('load').dataset.m=1;
 try{map=new maplibregl.Map({container:'map',style:style(),center:[14.51,46.06],zoom:11.6,minZoom:9,maxZoom:17,maxBounds:[[14.2,45.9],[14.82,46.23]],locale:{'NavigationControl.ZoomIn':'Približaj','NavigationControl.ZoomOut':'Oddalji','AttributionControl.ToggleAttribution':'Viri zemljevida','Map.Title':'Zemljevid'},dragRotate:false,pitchWithRotate:false,fadeDuration:0,attributionControl:{compact:true},localIdeographFontFamily:false})}catch(e){console.warn(e);noMap();return}
 map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');window.karta=map;
 await new Promise((r,j)=>{map.once('style.load',r);map.once('error',e=>{if(!map.isStyleLoaded())j(e.error)})});
 $('load').remove();if(innerWidth<821)map.once('idle',()=>{const x=document.querySelector('.maplibregl-ctrl-attrib');x?.classList.remove('maplibregl-compact-show');x?.removeAttribute('open')});
 addEventListener('hashchange',go);go();
 const hit=e=>{const p=e.point,r=9;return map.queryRenderedFeatures([[p.x-r,p.y-r],[p.x+r,p.y+r]],{layers:['dot',...TR3.map(k=>'sdot'+k),'line']}).filter(f=>f.properties.id||f.properties.si!=null).sort((a,b)=>(b.properties.id?1:0)-(a.properties.id?1:0)||Math.hypot(...px(a,p))-Math.hypot(...px(b,p)))[0]};
 const px=(f,p)=>{if(f.geometry.type!='Point')return[0,0];const q=map.project(f.geometry.coordinates);return[q.x-p.x,q.y-p.y]};
 map.on('click',e=>{const f=hit(e);if(!f){closeCard();if(cur=='postaja'&&st.my){/* klik na prazno: izbira se počisti, gumb Nazaj jo vrne */st.my=st.to='';location.hash=(I18.on?'en-':'')+'postaja';$('view').scrollTop=0;render(false)}return}if(cur=='postaja'&&f.properties.id){st.my=byName[f.properties.id][0];saveHash();$('view').scrollTop=0;render();return}f.properties.id?stopCard(f.properties.id):segCard(f.properties.si)});
 map.on('mousemove',e=>{map.getCanvas().style.cursor=hit(e)?'pointer':''});
}catch(e){console.error(e);const l=$('load')||document.body.appendChild(document.createElement('p'));l.textContent='Zemljevida ni bilo mogoče naložiti. Osvežite stran ali poskusite v drugem brskalniku.'}})();
