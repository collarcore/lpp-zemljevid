'use strict';
/* Simulacija: posnetek resničnega dne in prikaz korakov načrta.
   Podatki: data/sim.json  { dan, g: poti med postajami, p: vzorci [linija, postaje, indeksi poti, nemoteni čas], r: vožnje [vzorec, prva postaja, začetek v s, [vožnja, postanek, …], [zamuda v min], naslednja vožnja istega vozila ali -1] }
   Funkcije iz app.js ($, D, st, map, draw, L, P, C, nf, sw …) se kličejo šele med delovanjem. */
const SIM=(()=>{
const tr=[[],[]]; // izračunano gibanje vsake vožnje, danes in po 1. koraku
const NET=.83; // delež izmerjenih presežkov, ki ostane po izločitvi naključnih nihanj (isti obračun kot v načrtu)
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const V20=20/3.6,A0=5*3600,A1=23*3600,KX=77200,KY=110574;
let S=null,loading=null,T0,T1,ev,evs,geo,syn=[],t=15.2*3600,on=false,raf=0,last=0,shown=0,spN=30,spR=120,race=null,rt=0;
const hm=s=>Math.floor(s/3600)+(I18.on?':':'.')+String(Math.floor(s%3600/60)).padStart(2,'0'),ms=s=>{s=Math.round(s);return s<60?s+' s':Math.floor(s/60)+' min '+(s%60?s%60+' s':'')};
const mk=g=>{const c=[0];for(let i=1;i<g.length;i++)c.push(c[i-1]+Math.hypot((g[i][0]-g[i-1][0])*KX,(g[i][1]-g[i-1][1])*KY));return{g,c,n:c.at(-1)}};
const at=(m,f)=>{const x=f*m.n,c=m.c;let a=0,b=c.length-1;while(b-a>1){const q=a+b>>1;c[q]<=x?a=q:b=q}const r=c[b]>c[a]?(x-c[a])/(c[b]-c[a]):0,u=m.g[a],v=m.g[b]||u;return[u[0]+(v[0]-u[0])*r,u[1]+(v[1]-u[1])*r]};
const run=(r,x)=>{const p=S.p[r[0]],o=new Float64Array(r[3].length+1);o[0]=r[2];for(let k=0;k<r[3].length;k++){let d=r[3][k];if(x&&!(k&1)){const f=p[3][r[1]+(k>>1)];if(f&&d>f&&d<600)d-=(d-f)*NET*x}o[k+1]=o[k]+d}return o};
function calc(){const x=st.sx/100;T1=S.r.map(r=>run(r,x));tr[1]=[];const e=[],li={};let six=0;S.r.forEach((r,i)=>{const p=S.p[r[0]];for(let k=0;k<r[3].length;k+=2){const f=p[3][r[1]+(k>>1)],d=r[3][k];if(f&&d>f&&d<600){const z=(d-f)*NET*x;e.push([T1[i][k+1],z]);li[p[0]]=(li[p[0]]||0)+z;if(p[0]=='6')six+=z}}});e.sort((a,b)=>a[0]-b[0]);let q=0;ev=e.map(v=>v[0]);evs=e.map(v=>q+=v[1]);calc.six=six/3600;calc.all=q/3600;calc.li=Object.entries(li).map(([n,z])=>[n,z/3600]).sort((a,b)=>b[1]-a[1])}
const saved=s=>{let a=0,b=ev.length;while(a<b){const q=a+b>>1;ev[q]<=s?a=q+1:b=q}return a?evs[a-1]/3600:0};
function load(){return loading??=get('data/sim.json').then(j=>{S=j;geo=S.g.map(g=>g&&mk(g));T0=S.r.map(r=>run(r,0));prev=S.r.map(()=>-1);S.r.forEach((r,i)=>{if(r[5]>=0)prev[r[5]]=i});calc();
  const p=D.plan,X=['X1','X2','X3','X4'].map(k=>({g:mk(p[k]),h:600,c:C.red,n:'',s:[2,3,4]}));
  syn=[...X,{g:mk(p.A),h:180,c:C.A,n:'A',s:[3,4]},{g:mk(p.B),h:180,c:C.B,n:'B',s:[3]},{g:mk(p.C1.concat(p.C2)),h:360,c:C.C,n:'C',s:[3,4]},{g:mk(p.C1.concat(p.C3)),h:360,o:180,c:C.C,n:'C',s:[3,4]},{g:mk(p.T),h:180,c:C.ink,n:'T',s:[4]}]}).catch(e=>{loading=null;throw e})}
/* zamudo kažeta barva in velikost, pri največji še temen rob */
const drad=m=>7.5+3*ease((m-5.02)*1.5)+3*ease((m-10.02)*1.5); // velikost in barva se spremenita postopoma, ne v skoku
const DC=[[0,89,76],[224,154,0],[217,58,43]],mixc=(a,b,f)=>a.map((v,k)=>v+(b[k]-v)*f),rgb=c=>`rgb(${c.map(Math.round)})`,dmix=m=>m<7?mixc(DC[0],DC[1],ease((m-5.02)*5)):mixc(DC[1],DC[2],ease((m-10.02)*5)),dcol=m=>m<=5?'#00594c':m<=10?'#e09a00':'#d93a2b';
/* cela pot vzorca in razdalje do postaj; kjer pot manjka, postaji poveže ravna črta */
let path=[];
function way(q){if(path[q])return path[q];const G=S.p[q][2].map(k=>S.g[k]),pts=[],ends=[];G.forEach((g,k)=>{if(!g){const a=pts.at(-1)||G.slice(k).find(Boolean)?.[0],b=G.slice(k+1).find(Boolean)?.[0]||a;g=[a,b]}pts.push(...g);ends.push(pts.length-1)});const m=mk(pts);return path[q]={m,pos:[0,...ends.map(e=>m.c[e])]}}
/* Prevožena pot vsake vožnje, vzorčena približno na 15 s. Zapisani prihodi so ponekod nekaj sekund napačni, zato bi avtobus na kratkem odseku
   vozil tudi več sto km/h. Pot je zglajena, hitrost pa omejena: v mestu na 50 km/h, na odsekih nad 1,5 km na 90 km/h. Začetek in konec vožnje ostaneta točna. */
const GW=[.0545,.2442,.4026,.2442,.0545];
function track(i,g){const K=tr[g];if(K[i])return K[i];const o=(g?T1:T0)[i],r=S.r[i],pos=way(r[0]).pos,k0=r[1],N=Math.max(2,Math.ceil((o[o.length-1]-o[0])/15)),DS=(o[o.length-1]-o[0])/N,raw=new Float64Array(N+1),cap=new Float64Array(N+1);let a=0;
 for(let j=0;j<=N;j++){const s=Math.min(o[o.length-1],o[0]+j*DS);while(a<o.length-2&&o[a+1]<=s)a++;const k=k0+(a>>1),L_=pos[k+1]-pos[k];raw[j]=a&1?pos[k+1]:pos[k]+L_*Math.min(1,(s-o[a])/Math.max(1,o[a+1]-o[a]));cap[j]=(L_>1500?25:13.9)*DS}
 let c=raw;for(let n=0;n<4;n++){const m=c,A=m[0],B_=m[N];c=m.map((_,j)=>{let v=0;for(let q=-2;q<=2;q++){const x=j+q;v+=GW[q+2]*(x<0?2*A-m[Math.min(N,-x)]:x>N?2*B_-m[Math.max(0,2*N-x)]:m[x])}return v})}
 const f=c.slice(),b=c.slice();for(let j=1;j<=N;j++)f[j]=Math.min(c[j],f[j-1]+cap[j]);for(let j=N-1;j>=0;j--)b[j]=Math.max(c[j],b[j+1]-cap[j]);
 return K[i]=f.map((v,j)=>v+(b[j]-v)*j/N)}
const km_=(i,g,s)=>{const K=track(i,g),o=(g?T1:T0)[i],Z=o[o.length-1]-o[0],x=Math.max(0,Math.min(Z,s-o[0])),y=x/(Z||1)*(K.length-1),j=Math.min(K.length-2,Math.floor(y));return K[j]+(K[j+1]-K[j])*(y-j)};
/* Avtobusi v nasprotnih smereh se ne peljejo drug čez drugega: vsak se drži desne strani ceste. Proti koncu poti se pika vrne na sredino. */
let side=0;
function lane(m,x,rev){const n=m.n,f=q=>at(m,Math.max(0,Math.min(1,q/n))),p=f(x);if(!side)return p;const a=f(x-90),b=f(x+90),k=side*ease(Math.min(x,n-x)/300)*(rev?-1:1)/180,dx=(b[0]-a[0])*KX*k,dy=(b[1]-a[1])*KY*k;return[p[0]+dy/KX,p[1]-dx/KY]}
const spot=(i,g,s)=>lane(way(S.r[i][0]).m,km_(i,g,s));
/* Prazna vožnja (S.c: odseki med postajami): do naslednje vožnje istega vozila, v remizo ali iz nje. Kje je avtobus takrat vozil, ni zabeleženo. */
const VP=7,CP={};
const endOf=(i,g)=>{const K=track(i,g),m=way(S.r[i][0]).m;return at(m,Math.min(1,K[K.length-1]/m.n))},begOf=(i,g)=>{const m=way(S.r[i][0]).m;return at(m,Math.min(1,track(i,g)[0]/m.n))};
function empty_(key,c,a,b){if(CP[key])return CP[key];const pts=[a,...(c>=0?S.c[c]:[]).flatMap(k=>S.g[k]||[]),b];return CP[key]=mk(pts)}
const toNext=(i,n)=>empty_('n'+i,S.r[i][6],endOf(i,0),begOf(n,0)),toDepot=i=>empty_('d'+i,S.r[i][6],endOf(i,0),S.rem),fromDepot=i=>empty_('z'+i,S.r[i][7],S.rem,begOf(i,0));
const go_=(m,x)=>m.n<1?at(m,0):lane(m,Math.max(0,Math.min(m.n,x)));
const PAUSE=120,LEAD=3600;
/* Vožnja v času s: s potniki, prazna do naslednje vožnje ali v remizo, oziroma čaka. Avtobus se prikaže in izgine le v remizi. */
function where(i,g,s,F,skip){const T=g?T1:T0,o=T[i],r=S.r[i],e=o[o.length-1],nx=r[5]>=0&&!skip(r[5])?r[5]:-1,pv=prev[i]>=0&&!skip(prev[i])?prev[i]:-1;
 if(s<o[0]){if(pv>=0||prev[i]>=0&&s<o[0]-F)return null;if(prev[i]>=0)return{p:spot(i,g,s),o:ease((s-o[0]+F)/F),wait:1};
  const m=fromDepot(i),a=o[0]-60-m.n/VP;return s<a-F?null:{p:go_(m,(s-a)*VP),o:ease((s-a+F)/F),wait:Math.min(1,ease((o[0]-s)/F))}}
 if(s<=e)return{p:spot(i,g,s),o:1,wait:0,go:1};
 if(nx<0){if(r[5]>=0)return s>e+F?null:{p:spot(i,g,s),o:1-ease((s-e)/F),wait:ease((s-e)/F)};const m=toDepot(i),b=e+PAUSE+m.n/VP;return s>b+F?null:{p:go_(m,(s-e-PAUSE)*VP),o:1-ease((s-b)/F),wait:ease((s-e)/F)}}
 const z=T[nx][0];if(s>=z)return null;const m=toNext(i,nx),w=z-e,d=m.n/VP,q=w>=d+60?(s-z+60+d)*VP:m.n*(s-e)/Math.max(1,w);return{p:go_(m,q),o:1,wait:Math.min(ease((s-e)/F),ease((z-s)/F))}}
let prev=[];
const put=f=>map?.getSource('bus')?.setData(fc(f)),B=(p,c,r,n,q={})=>({type:'Feature',geometry:{type:'Point',coordinates:p},properties:{c,r,n,z:0,...q}});
const txt=(i,v)=>{const e=$(i);if(e&&e.textContent!==v)e.textContent=v};
const GREY=[139,155,149],BACK=[147,163,157];
/* videz ene vožnje v koraku g */
function look(i,g,s,F){const h=g?1:0,T=h?T1:T0,skip=j=>g>2&&S.p[S.r[j][0]][0]=='6',o=T[i],r=S.r[i];if(skip(i)||o[0]-LEAD>s||o[o.length-1]+LEAD+F<s&&r[5]<0)return null;const w=where(i,h,s,F,skip);if(!w)return null;
 let a=0;if(w.go){let b=o.length-1;while(b-a>1){const q=a+b>>1;o[q]<=s?a=q:b=q}}else if(s>o[0])a=o.length-1;
 const k=Math.min(a+1>>1,r[4].length-1),d0=r[4][k],d1=a&1||!w.go?d0:r[4][Math.min(k+1,r[4].length-1)],sv=(T0[i][a]-o[a])/60,d=d0-sv,ds=d0+(d1-d0)*Math.min(1,Math.max(0,(s-o[a])/Math.max(1,(o[a+1]||s+1)-o[a])))-sv,op=w.o*(1-.35*w.wait);
 return g>1?{p:w.p,c:BACK,r:4.5-1.5*w.wait,n:'',z:0,o:op}:{p:w.p,c:mixc(dmix(ds),GREY,w.wait),r:drad(ds)+(6-drad(ds))*w.wait,n:w.wait>.4?'':S.p[r[0]][0],z:w.wait>.5?0:ds>5?2:1,o:op,go:w.go,d,k:w.wait<.5&&ds>10}}
/* ob zamenjavi koraka se vsaka pika v dobri sekundi preseli in prebarva iz prejšnjega v novi prikaz */
let fx=null,shownG=null,fxT=0;
function swap(g){if(shownG!=null&&shownG!=g&&!still){fx={a:shownG,t:performance.now()};const go=()=>{if(!fx)return;if(performance.now()-fx.t>=1100)fx=null;if(!on||!fx)frame();if(fx)fxR=requestAnimationFrame(go)};cancelAnimationFrame(fxR);fxR=requestAnimationFrame(go)}shownG=g}
let fxR=0;
function frame(){if(!S)return;
 if(st.simm=='race')return frameRace();
 const g=st.sims,f=[],u=fx?ease((performance.now()-fx.t)/1100):1,F=Math.max(15,spN*1.4);let n=0,l=0;side=map?4.6*54330/2**map.getZoom():0;
 for(let i=0;i<S.r.length;i++){if(S.r[i][2]-LEAD>t)break;const b=look(i,g,t,F),a=fx?look(i,fx.a,t,F):null;if(b?.go){n++;if(b.d>5)l++}let q=b;
  if(fx){if(a&&b)q={p:[a.p[0]+(b.p[0]-a.p[0])*u,a.p[1]+(b.p[1]-a.p[1])*u],c:mixc(a.c,b.c,u),r:a.r+(b.r-a.r)*u,n:u<.5?a.n:b.n,z:b.z,o:a.o+(b.o-a.o)*u,k:u<.5?a.k:b.k};else if(a)q={...a,o:a.o*(1-u)};else if(b)q={...b,o:b.o*u}}
  if(q)f.push(B(q.p,rgb(q.c),q.r,q.n,{z:q.z,o:q.o,...(q.k?{s:C.ink}:{})}))}
 let q=0;for(const y of syn){const v=(y.s.includes(g)?u:0)+(fx&&y.s.includes(fx.a)?1-u:0);if(!v)continue;const D_=y.g.n/V20;for(const rev of[0,1])for(let w=((t-(y.o||0)-rev*y.h/2)%y.h+y.h)%y.h;w<D_;w+=y.h){if(t-w<A0)break;if(y.s.includes(g))q++;const x=w/D_*y.g.n;f.push(B(lane(y.g,rev?y.g.n-x:x,rev),y.c,y.n?10:8,y.n,{z:5,o:v*Math.min(ease(w/F),ease((D_-w)/F))}))}}
 put(f);txt('simt',hm(t));const s=$('simr');if(s&&(document.activeElement!==s||on))s.value=t;
 txt('s_n',n0(g>1?q:n));txt('s_l',n?Math.round(l/n*100)+' %':'–');if(g==1)txt('s_s',nf(saved(t))+' h');if(!g)txt('s_z',nf(saved(t)*100/st.sx)+' h')}
/* črte zemljevida ob zamenjavi koraka zbledijo in se prikažejo na novo */
function veil(v,d){if(!map)return;for(const[l,p]of[['case','line-opacity'],['line','line-opacity'],['dash','line-opacity'],['dot','circle-opacity'],['dot','circle-stroke-opacity'],['lab','text-opacity']]){map.setPaintProperty(l,p+'-transition',{duration:d});map.setPaintProperty(l,p,l=='dot'&&p=='circle-opacity'&&d==0?['get','a']:v)}}
function redraw(f){clearTimeout(fxT);if(!fx){veil(1,0);f();return}veil(0,200);fxT=setTimeout(()=>{f();veil(1,450);fxT=setTimeout(()=>veil(1,0),500)},220)}

/* ---- dirka: ista vožnja linije 6 danes in po 1. koraku ---- */
function pick(H=st.simh){const pi=S.p.findIndex(p=>p[0]=='6'&&p[1][0]==(st.simd?'ČRNUČE':'D. MOST P+R')&&p[1].at(-1)==(st.simd?'D. MOST P+R':'ČRNUČE')),n=S.p[pi][1].length,want=S.rt[st.simd?0:1][H]*60,h=S.r.map((r,i)=>[r,i]).filter(([r])=>r[0]==pi&&r[1]<=1&&r[1]+r[4].length==n&&Math.floor(r[2]/3600)==H).map(([r,i])=>[i,T0[i].at(-1)-r[2]]).sort((a,b)=>Math.abs(a[1]-want)-Math.abs(b[1]-want))[0];
 if(!h)return race=null;const i=h[0],r=S.r[i],p=S.p[pi],a=T0[i],b=T1[i];let q=0;const pos=[0];for(let k=r[1];k<n-1;k++)pos.push(q+=geo[p[2][k]].n);return race={i,p,r,a,b,A:a.at(-1)-a[0],B:b.at(-1)-b[0],pos,L:q,C:q*.18}}
const CA='#0f9d83'; /* linija A: 20 km/h skupaj s postanki, torej 0,18 s na meter */
/* Zglajeno gibanje za dirko: Gaussovo povprečje prevožene poti. Začetek, cilj in oba časa ostanejo natančni. */
const SG=80,DT=5;
function curve(o,Z){const N=Math.ceil(Z/DT),raw=new Float64Array(N+1);let a=0;for(let i=0;i<=N;i++){const s=o[0]+Math.min(Z,i*DT);while(a<o.length-2&&o[a+1]<=s)a++;const k=a>>1,f=a&1?1:Math.min(1,(s-o[a])/Math.max(1,o[a+1]-o[a]));raw[i]=race.pos[k]+(race.pos[k+1]-race.pos[k])*f}
 const m=Math.ceil(3*SG/DT),w=[];let q=0;for(let j=-m;j<=m;j++)q+=w[j+m]=Math.exp(-((j*DT/SG)**2)/2);const L_=raw[N],g=i=>i<0?-raw[-i]:i>N?2*L_-raw[2*N-i]:raw[i];
 return Float64Array.from(raw,(_,i)=>{let v=0;for(let j=-m;j<=m;j++)v+=w[j+m]*g(Math.max(-N,Math.min(2*N,i+j)));return v/q})}
const along=(c,Z,s)=>{if(s>=Z)return race.L;const x=s/DT,i=Math.min(c.length-2,Math.floor(x));return Math.max(0,Math.min(race.L,c[i]+(c[i+1]-c[i])*(x-i)))};
const byHour=()=>{const o=[];for(let h=6;h<20;h++){const q=pick(h);o.push([h,q?q.A-q.B:null])}pick();return o};
const hours=()=>{const o=byHour(),m=Math.max(...o.map(x=>x[1]||0));return o.map(([h,v])=>`<button data-k="simh" data-v="${h}" aria-label="${h}. ura: ${v==null?'ni podatka':ms(v)}" title="${h}. ura: ${v==null?'ni podatka':ms(v)}" class="${h==st.simh?'on':''}"><span>${v==null?'':nf(v/60)}</span><u style="height:${Math.round((v||0)/m*78)}px"></u><em>${h}</em></button>`).join('')};
function raceAt(j,s){race.cv??=[curve(race.a,race.A),curve(race.b,race.B)];race.path??=mk(race.p[2].slice(race.r[1]).flatMap(k=>S.g[k]));const km=j==2?Math.min(race.L,s/.18):along(race.cv[j],j?race.B:race.A,s);return{km,xy:at(race.path,km/race.L)}}
function frameRace(){if(!race){put([]);return}const F=[];
 const X=[race.A,race.B,race.C].map((Z,j)=>[Z,raceAt(j,rt)]);X.forEach(([Z,{km,xy}],j)=>{F.push(B(xy,[C.ink,C.red,CA][j],[12,14,15][j],'',{z:j,...(j?{t:j==1?'1':'3',tr:1,an:'center'}:{})}));
  const e=$('rb'+j);if(e)e.style.width=km/race.L*100+'%';const v=(km-X[0][1].km)/1000;txt('rs'+j,rt>=Z?'na cilju po '+ms(Z):!j?`še ${nf(Math.max(0,race.L-km)/1000)} km`:v<.05?'vzporedno':`${nf(v)} km pred današnjim`)});
 put(F.reverse());txt('simt',Math.floor(rt/60)+':'+String(Math.floor(rt%60)).padStart(2,'0'));const z=$('simr');if(z&&(document.activeElement!==z||on))z.value=rt;
 const q=[[race.C,'linija A'],[race.B,'avtobus po 1. koraku']].filter(x=>rt>=x[0]).sort((a,b)=>a[0]-b[0]);
 txt('rd',rt>=race.A?`Prihod pred današnjim avtobusom: po 1. koraku ${ms(race.A-race.B)}, po 3. koraku ${ms(race.A-race.C)}.`:q.length?`Na cilju: ${q.map(x=>x[1]).join(', ')}. Današnji potrebuje še ${ms(race.A-rt)}.`:'Vsi trije so na poti.')}

function tick(n){if(!on)return;const d=Math.max(0,Math.min(100,n-last));last=n;if(st.simm=='race'){rt+=d/1000*spR;if(race&&rt>=race.A+20){rt=race.A+20;pause()}}else{t+=d/1000*spN;if(t>=A1)t=A0}
 if(n-shown>(st.simm=='race'?12:30)){shown=n;frame()}raf=requestAnimationFrame(tick)}
function pause(){on=false;cancelAnimationFrame(raf);const b=$('simp');if(b){b.textContent='Predvajaj';b.setAttribute('aria-pressed',false)}frame()}
function play(){if(!S)return;if(st.simm=='race'&&race&&rt>=race.A)rt=0;on=true;last=performance.now();const b=$('simp');b.textContent='Ustavi';b.setAttribute('aria-pressed',true);cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
const sp=()=>String((st.simm=='race'?spR:spN)/60).replace('.',',');
function bar(){const b=$('simbar'),r=st.simm=='race';b.hidden=false;b.innerHTML=`<button id="simp" class="act" aria-pressed="${on}">${on?'Ustavi':'Predvajaj'}</button><b id="simt"></b><input id="simr" type="range" aria-label="${r?'Čas od odhoda':'Ura dneva'}" min="${r?0:A0}" max="${r?Math.ceil((race?.A||3600)+20):A1}" step="${r?1:60}" value="${r?rt:t}"><button id="simv" aria-label="Hitrost predvajanja: ${sp()} min/s">${sp()} min/s</button>`;
 $('simp').onclick=()=>on?pause():play();$('simr').oninput=e=>{r?rt=+e.target.value:t=+e.target.value;frame()};$('simv').onclick=()=>{if(st.simm=='race')spR={60:120,120:300,300:60}[spR];else spN={30:60,60:120,120:300,300:30}[spN];const v=$('simv');v.textContent=sp()+' min/s';v.setAttribute('aria-label',TR('Hitrost predvajanja: '+sp()+' min/s'))}}
const tag=(x,c)=>`<p><span class="tag" style="background:${c}">${x}</span></p>`;
const TB=29,cum=()=>{const q=[0,0,0];let v=0;D.pr?.pm.forEach((p,i)=>{if(p){v+=D.stops[i][3];p.forEach((x,k)=>q[k]+=x*D.stops[i][3])}});let a=0;return[0,...q.map(x=>a+=x/(v||1))]};
/* prihranek na povprečni poti, isti izračun kot v pogledu Prihranek */
const sav=g=>{if(!D.pr)return'';const c=cum(),k=Math.min(g,3);return`<h3>Povprečna pot po mestu popoldne</h3>${c.map((x,i)=>row(i?`Po ${i}. koraku`:'Danes',i?`${nf(x)} min manj`:TB+' min',[[(TB-x)/TB*100,i==k?C.deep:'#c4d2cd'],[x/TB*100,i&&i==k?C.yel:'#edf1ef']])).join('')}<p class="note">Vsak korak vključuje prejšnje. Upoštevani so čakanje, vožnja in prestop, za 1. korak pa 30 % manjša izguba časa.${g==4?' Tramvaj v izračunu ni hitrejši od velikih avtobusov iz 3. koraka, pelje pa več ljudi.':''} <a href="#prihranek-${Math.max(1,k)}-pm">Prihranek po postajah</a></p>${g>1&&g<4?win(g):''}`};
const win=g=>`<h3>Kje ta korak prihrani največ, v minutah</h3>${D.pr.pm.map((p,i)=>[D.stops[i],p?.[g-1]||0]).filter(x=>x[0][3]>=300).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([s,v],_,a)=>`<button class="pr" data-my="${esc(s[0])}"><span>${esc(s[0])}</span><i><u style="width:${v/a[0][1]*100}%;background:${C.deep}"></u></i><b>${nf(v)}</b></button>`).join('')}`;
const lin=()=>calc.li.slice(0,6).map(([n,z],_,a)=>row('Linija '+n,nf(z)+' h',[[z/a[0][1]*100,n=='6'?C.yel:C.deep]])).join('')+'<p class="note">Seštevek vseh voženj 6. marca 2025 pri izbranem deležu.</p>'
const html=()=>{const g=st.sims,h=sw('simm',[['net','ves dan'],['race','dirka na liniji 6']]);
 if(!S)return`<h2>Simulacija</h2>${h}<p id="siml">Nalagam vožnje …</p>`;
 const sl=`<label for="sx">Za koliko se zmanjša izguba časa: <b id="sxv">${st.sx} %</b></label><input type="range" id="sx" min="10" max="70" step="5" value="${st.sx}">`;
 if(st.simm=='race')return`<h2>Ista pot danes, po 1. in po 3. koraku</h2>${h}<p>Vsi trije odpeljejo hkrati. Prvi vozi, kot je bilo zabeleženo v četrtek, 6. marca 2025. Drugi na vsakem odseku izgubi manj časa. Tretji je 24-metrski avtobus linije A, ki nadomesti linijo 6.</p><p><span class="tag" style="background:${C.yel}">1. korak: ocena na podlagi meritev</span> <span class="tag" style="background:#ffc2b7">3. korak: predpostavka</span></p>
${sw('simd',[[0,'proti Črnučam'],[1,'proti Dolgemu mostu']])}<label for="sh">Odhod med <b id="shv">${st.simh}. in ${st.simh+1}. uro</b></label><input type="range" id="sh" min="6" max="19" value="${st.simh}">
${race?`<div class="race"><div><b>Danes</b><span id="rs0"></span></div><i><u id="rb0" style="background:${C.ink}"></u></i><div><b>Po 1. koraku</b><span id="rs1"></span></div><i><u id="rb1" style="background:${C.red}"></u></i><div><b>Po 3. koraku, linija A</b><span id="rs2"></span></div><i><u id="rb2" style="background:${CA}"></u></i></div><p id="rd" style="font-weight:600;font-size:18px" aria-live="polite"></p><h3>Koliko časa prihrani ena vožnja</h3>${fig([['<span id="r_s">'+ms(race.A-race.B)+'</span>','po 1. koraku, vožnja traja <span id="r_b">'+ms(race.B)+'</span>'],[ms(race.A-race.C),'po 3. koraku, vožnja traja '+ms(race.C)+' pri 20 km/h skupaj s postanki']])}<p class="note">Današnja vožnja traja ${ms(race.A)}, od postaje ${esc(race.p[1][race.r[1]])} do konca linije.</p>`:'<p>V tej uri ni popolnega posnetka vožnje. Izberite drugo uro.</p>'}<div class="box">${sl}</div>
<div class="box"><b>Kaj pa tramvaj?</b><p style="margin:8px 0">Na isti poti bi bil približno enako hiter kot linija A, zato v dirki nima svoje pike. V Nantesu imajo oboje: tramvaji s postanki vozijo <a href="https://www.observatoire-transports.pays-de-la-loire.developpement-durable.gouv.fr/IMG/pdf/2_-_nantes_metropole.pdf" target="_blank" rel="noopener">od 18 do 21 km/h</a>, veliki avtobusi na lastnih pasovih pa 20 km/h.</p>${fig([['150','mest na 24-metrskem avtobusu v Nantesu'],['250','mest na 40-metrskem tramvaju v Nantesu']])}<p style="margin:8px 0 0">Prednost tramvaja je torej prostor, ne hitrost. Prva proga bi verjetno vozila na drugem koridorju, na primer Stanežiče–Fužine.</p></div>
<h3>Prihranek 1. koraka po urah odhoda, v minutah</h3><div class="hb" id="hb">${hours()}</div><p>Pri 30 % manjši izgubi bi avtobus proti Črnučam z odhodom med 14. in 16. uro prihranil približno 5 minut, ob večini drugih ur pa eno do dve. Prihranek se ponovi na vsaki vožnji.</p>
<p class="note">2. korak te poti ne spremeni, ker dodaja linije mimo centra. Linija A vozi enakomerno, njena hitrost pa ni izmerjena. Čakanje na postaji ni všteto. Za vsako uro je prikazana vožnja tega dne, ki je najbližje mediani 59 delovnikov. Zmanjša se le izguba med postajami. Gibanje je zaradi preglednosti zglajeno, čas današnjega avtobusa in izračun 1. koraka pa se na cilju ne spremenita. Krajši postanki zaradi vstopa pri vseh vratih niso všteti, prav tako ne možnost, da bi avtobus moral čakati na vozni red. Za koliko bi se izguba v resnici zmanjšala, pokaže šele izvedba.</p>`;
 const sg=sw('sims',[[0,'danes'],[1,'1. korak'],[2,'2. korak'],[3,'3. korak'],[4,'4. korak']]),live=(a,b)=>fig([['<span id="s_n">–</span>',a],b]);
 const late=['<span id="s_l">–</span>','jih ta trenutek zamuja več kot 5 minut'];
 const H=[
 `<h2>En dan na ljubljanskih avtobusih</h2>${h}${sg}${tag('Izmerjeno','#cfe3dc')}<p>Vsaka pika je avtobus na mestu, kjer je po podatkih LPP v resnici bil. To je četrtek, 6. marec 2025. Med 59 proučenimi delovniki so bile zamude ta dan po urah najbližje povprečju.</p>${live('avtobusov je na poti',late)}${fig([['<span id="s_z">–</span>','izgubljenega časa na petih koridorjih do te ure']])}<p>Premaknite čas na popoldansko konico in primerjajte barve z dopoldnevom.</p>${sav(0)}<p class="note">Prikazanih je 2517 od 2574 zabeleženih voženj na mestnih linijah. Preostale imajo prekratek ali prekinjen zapis. Lega med postajama je ocenjena, gibanje pa zglajeno. Kjer bi avtobus zaradi napačno zapisanega časa vozil nemogoče hitro, je hitrost omejena. Pike so zaradi preglednosti zamaknjene na desno stran ceste. Manjša siva pika je avtobus brez potnikov: čaka na končni postaji, vozi do začetka naslednje vožnje ali v remizo na Celovški in iz nje. Teh praznih voženj podatki ne beležijo, zato so predpostavljene. Nekateri od teh avtobusov so v resnici odpeljali na medkrajevne linije.</p>`,
 `<h2>Isti dan po 1. koraku</h2>${h}${sg}${tag('Ocena na podlagi meritev',C.yel)}<p>Isti avtobusi in isti potek dneva, le da na petih koridorjih izgubijo manj časa. Predpostavka je, da rumeni pasovi in semaforji tam pomagajo vsem avtobusom.</p><div class="box">${sl}<p style="margin:6px 0 0">V celem dnevu to pomeni <b id="s_all">${nf(calc.all)}</b> prihranjenih ur, od tega <b id="s_6">${nf(calc.six)}</b> na liniji 6. V povprečju vseh proučenih dni bi bilo na liniji 6 <b id="s_a">${nf(15.53*st.sx/100)}</b> ure.</p></div>${live('avtobusov je na poti',late)}${fig([['<span id="s_s">–</span>','prihranjenega časa vožnje do te ure']])}<h3>Katere linije prihranijo največ</h3><div id="s_ln">${lin()}</div>${sav(1)}<p class="note">Odhodi z začetne postaje so enaki kot v resnici. Krajši postanki zaradi vstopa pri vseh vratih niso všteti. Koliko izgube bi ukrepi v resnici odpravili, pokaže šele izvedba.</p>`,
 `<h2>Linije mimo centra</h2>${h}${sg}${tag('Prikaz, ne napoved','#ffc2b7')}<p>Štirim linijam iz predloga ZMAJ dodamo avtobus na 10 minut v vsako smer. Današnji avtobusi ostanejo v ozadju, z učinkom 1. koraka.</p>${live('avtobusov linij mimo centra je hkrati na poti',['10 min','med avtobusi v isti smeri'])}${sav(2)}`,
 `<h2>Tri glavne linije</h2>${h}${sg}${tag('Prikaz, ne napoved','#ffc2b7')}<p>Na linijah A, B in C vozi 24-metrski avtobus vsake 3 minute. Linijo 6 nadomesti linija A. Linija C se izmenično konča na Barju in Rudniku, zato je na vsakem kraku na 6 minut.</p>${live('vozil glavnih linij in linij mimo centra je hkrati na poti',['3 min','med vozili na glavni liniji'])}${sav(3)}`,
 `<h2>Tramvaj na najbolj obremenjeni smeri</h2>${h}${sg}${tag('Prikaz, ne napoved','#ffc2b7')}<p>Na primeru proge Stanežiče–Fužine tramvaj nadomesti linijo B. Prikazan je na 3 minute, enako kot glavne linije. Koridor in pogostost še nista izbrana.</p>${live('vozil novih linij je hkrati na poti',['3 min','med tramvaji, predpostavka'])}${sav(4)}`];
 const more=`<p class="note">Sive pike so današnji avtobusi. Njihov novi razpored še ni določen, zato jih prikaz ne spreminja. Nova vozila vozijo s povprečno 20 km/h skupaj s postanki, kar je predpostavka načrta. Poti so okvirne. Prikaz ne pove, koliko ljudi bi presedlo, kako polna bi bila vozila ali kako bi se odzval preostali promet, ker za to ni podatkov.</p>`;
 return H[g]+(g>1?more:'')};
function mapv(){$('simbar').hidden=false;
 if(!S){draw([],[],null);load().then(()=>{if(cur=='simulacija'){pick();render();if(!still)play()}}).catch(()=>{const e=$('siml');if(e)e.textContent='Voženj ni bilo mogoče naložiti. Osvežite stran.'});return}
 const g=st.sims,p=D.plan;
 if(st.simm=='race'){fx=null;shownG=null;clearTimeout(fxT);veil(1,0);pick();const d=D.lines[6].d[st.simd?0:1];draw([L(d.g.flat(),'#b9c7c2',5)],d.p.map((q,i)=>P(q,'#fff',3.5,{s:'#6d7d77',sw:1.5,z:i&&i<d.p.length-1?1:9,...(!i||i==d.p.length-1||d.s[i]=='Bavarski dvor'?{t:d.s[i]=='D. MOST P+R'?'Dolgi most':d.s[i],ro:1.15}:{})})),['Ista vožnja linije 6',[C.ink,'danes','d'],[C.red,'1: po 1. koraku','d'],[CA,'3: po 3. koraku, linija A','d']])}
 else{swap(g);redraw(()=>net(g,p))}
 bar();frame()}
function net(g,p){
 if(g<2){const s6=g?[0,1].flatMap(k=>D.lines[6].d[k].g).map(x=>L(x,C.yel,6,{z:1})).concat(cesta(C.yel,6)):[];draw([...D.segs.map(s=>L(s[7],'#cbd8d3',1.6)),...s6],[],['Avtobusi',[dcol(0)+';transform:scale(.7)','zamuja do 5 minut','d'],[dcol(8),'5–10 minut','d'],[dcol(20)+';transform:scale(1.3);box-shadow:0 0 0 1.5px #0d1f1b','več kot 10 minut','d'],['#8b9b95','čaka ali vozi prazen','d'],...(g?[[C.yel,'pet koridorjev 1. koraka']]:[])])}
 else{const X=['X1','X2','X3','X4'],l=X.map(k=>L(p[k],C.red,g==2?4:2.5,{d:1}));if(g>2){['C1','C2','C3'].forEach(k=>l.push(L(p[k],'#cfb0d1',6,{z:1})));l.push(L(p.A,'#8fbbb2',6,{z:2}));l.push(g==3?L(p.B,'#a3c0de',6,{z:3}):L(p.T,'#7d8783',7,{z:3}))}
  draw(l,p.nodes.map(n=>P([n[1],n[2]],'#fff',4,{s:C.ink,sw:2,...(n[0]=='Tehnološki park'&&innerWidth<821?{}:{t:n[0]}),z:n[0]=='Bavarski dvor'?20:5})),[`${g}. korak, prikaz`,...(g>2?[[C.A,'A','d'],...(g==3?[[C.B,'B','d']]:[[C.ink,'T, tramvaj','d']]),[C.C,'C','d']]:[]),[C.red,'linije mimo centra','d'],['#93a39d','današnji avtobusi','d']])}}
return{raceAt,view:{n:'Simulacija',html(){if(S&&st.simm=='race')pick();return html()},map:mapv,fit(){st.simm=='race'?fit([...all(D.lines[6].d[0]),[14.48,innerWidth<821?46.02:46.027],...(innerWidth<821?[[14.51,46.119],[14.557,46.1]]:[])]):st.sims>1?fit([...D.plan.nodes.map(n=>[n[1],n[2]]),...(innerWidth<821?[[14.594,46.06]]:[])]):fit([[14.45,46.022],[14.575,46.098]])}},
 leave(){on=false;fx=null;shownG=null;clearTimeout(fxT);cancelAnimationFrame(fxR);if(map?.getLayer('dot'))veil(1,0);cancelAnimationFrame(raf);if($('simbar'))$('simbar').hidden=true;put([])},reset(){rt=0;if(st.simm=='race')pause()},
 input(e){if(e.id=='sx'){st.sx=+e.value;txt('sxv',st.sx+' %');calc();txt('s_all',nf(calc.all));txt('s_6',nf(calc.six));txt('s_a',nf(15.53*st.sx/100));if($('s_ln')){$('s_ln').innerHTML=lin();typo($('s_ln'))}if(st.simm=='race'){pick();if(race){txt('r_s',ms(race.A-race.B));txt('r_b',ms(race.B))}$('hb').innerHTML=hours()}frame();return true}
  if(e.id=='sh'){st.simh=+e.value;rt=0;on=false;cancelAnimationFrame(raf);saveHash();render(0);$('sh').focus({preventScroll:true});return true}},
 get S(){return S},pick,calc,get race(){return race},set t(v){t=v;frame()},get t(){return t},set rt(v){rt=v;frame()},play,pause,get on(){return on}}})();
