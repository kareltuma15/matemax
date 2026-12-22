{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],klid=matchMedia("(prefers-reduced-motion: reduce)").matches,mob=()=>innerWidth<=860;
let tr=9;try{if(localStorage.getItem("mm-navrh-trida")==="5")tr=5}catch{}
const dny=()=>Math.ceil((new Date(2027,3,tr===9?12:14)-new Date().setHours(0,0,0,0))/864e5),pas=()=>new Date()<new Date(2027,0,1)?399:299;
const bodu=n=>n+(n===1?" bod":n>1&&n<5?" body":" bodů"),z=n=>(n===4||n===3?"ze ":"z ")+n;
const NAVY=[13,27,62],BILA=[255,255,255],LAV=[175,172,251],MODRA=[46,109,164],OK=[27,129,89],NE=[201,64,44],RUZ=[253,228,222],FIAL=[108,102,224];
const ik=p=>`<svg width="30" height="22" viewBox="0 0 30 22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${p}</svg>`,TROJ=ik('<path d="M2 20 12 2l16 18z"/>'),SLO=ik('<path d="M2 21h26M6 21v-8M13 21V5M20 21V10"/>'),KRU=ik('<circle cx="13" cy="11" r="9"/><path d="M13 11h15"/>');
// ── úlohy testu: [text na papíře, body, téma]; chyby = pořadí nezvládnutých úloh ve třech ukázkových testech ──
const T={9:{tem:["Zlomky","Výrazy","Rovnice","Geometrie","Slovní úlohy","Grafy a logika","Konstrukční úlohy","Úhly","Souhrnné"],hlavni:3,
 ul:[["¾ : 2",2,0],["⅔ − ½",3,0],["(x − 3)²",3,1],["3(x − 2)",4,2],["2 : 3",3,4],["80 km/h",4,4],["α + β",3,7],[SLO,2,5],[TROJ,3,6],[KRU,4,6],["a² + b²",2,3],["180°",2,7],["S = ab",2,3],["V = a³",4,3],["15 %",5,4],["2, 5, 8",4,8]],chyby:[[1,3,5,8,9,13,14,15],[5,8,9,13,15],[9,15]]},
5:{tem:["Počítání s čísly","Jednotky, čas a peníze","Slovní úlohy a úvaha","Zlomky a části celku","Obvod a obsah","Tělesa a souměrnost","Rýsování","Grafy, tabulky a vzory"],hlavni:0,
 ul:[["60 − 6 · 8",4,0],["135 min",4,1],["o 3 víc",4,2],["¼ z 60",4,3],["3krát",4,2],[SLO,4,7],[TROJ,6,6],["S = ab",2,4],["o = 4a",2,4],["m, cm",2,1],["o 5 dřív",5,2],["▦",3,5],["1, 4, 7",3,7],["◇",3,5]],chyby:[[1,3,5,6,8,10,12,11],[3,6,10,12],[6,9]]}};
const P={9:{k:["Rovnice jako v testu. Rozepíšeme ji.","Trojka násobí všechno v první závorce.","Mínus dvojka násobí i jedničku. Proto je tu − 2, ne + 2.","Sečteme x s x a čísla s čísly.","Poslední krok je na vás. Kolik je x?"],m:[-3,3,13],ok:13,re:{"-3":"− 3 − 8 je − 11. Osmičku je potřeba na obou stranách přičíst.",3:"3 − 8 je − 5, ne 5. Zkuste to ještě jednou.",13:"Správně. Zkouška: 3 · 11 − 2 · 14 = 33 − 28 = 5."}},
5:{k:["Příklad jako v testu. Rozepíšeme ho.","Nejdřív závorka: 3 + 5 je 8.","Násobení má přednost před odčítáním: 6 · 8 je 48.","Poslední krok je na vás. Kolik to je?"],m:[12,22,108],ok:12,re:{22:"22 + 48 je 70, to je o deset víc než 60.",108:"108 je součet. Tady se odčítá.",12:"Správně. Zkouška: 12 + 48 = 60."}}};
let faze=0,krok=0,volba=null,samo=!klid,vybrana=-1;

// ── rozepsaný příklad ──
function namaluj(){const s=$("#mat"),ns="http://www.w3.org/2000/svg";s.innerHTML=`<defs>${[["m","#2E6DA4"],["c","#C9402C"]].map(([i,c])=>`<marker id="h${i}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${c}"/></marker>`).join("")}</defs>`;
 const el=(t,a,g)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);g.append(e);return e},sk=od=>el("g",{"data-od":od,class:"kus"},s);
 const radek=(y,casti,vel=46)=>{let x=4;const box=[];for(const [od,text] of casti){const g=sk(od);for(const t of text.split(" ")){const op="−+·=".includes(t);if(op)x+=10;const e=el("text",{x,y,"font-size":vel,fill:"#0D1B3E"},g);e.innerHTML=t.replace("x",'<tspan font-style="italic">x</tspan>');const w=e.getComputedTextLength();box.push({x,w,y,s:x+w/2});x+=w+(op?10:1.5)}}return{b:box,x}};
 const sip=(od,a,b,v,c)=>el("path",{d:`M${a.s} ${a.y-39}Q${(a.s+b.s)/2} ${a.y-39-v*2} ${b.s} ${b.y-38}`,fill:"none",stroke:c==="m"?"#2E6DA4":"#C9402C","stroke-width":3,"marker-end":`url(#h${c})`,pathLength:1,class:"tah"},sk(od));
 const cara=(od,a,b,c)=>el("path",{d:`M${a.x} ${a.y+11}H${b.x+b.w}`,stroke:c==="m"?"#2E6DA4":"#C9402C","stroke-width":4,"stroke-linecap":"round",fill:"none",pathLength:1,class:"tah"},sk(od));
 const svor=(od,a,b,t)=>{const y=a.y+13;el("path",{d:`M${a.x} ${y}v9H${b.x+b.w}v-9`,stroke:"#2E6DA4","stroke-width":3,fill:"none",pathLength:1,class:"tah"},sk(od));const e=el("text",{x:(a.x+b.x+b.w)/2,y:y+40,"font-size":31,fill:"#2E6DA4","text-anchor":"middle","font-weight":600},sk(od));e.textContent=t};
 const pole=(od,x,y)=>{const g=sk(od);el("rect",{id:"okno",x:x+4,y:y-40,width:92,height:54,rx:7,fill:"#F1F4FB",stroke:"#0D1B3E","stroke-width":2},g);const e=el("text",{id:"vysl",x:x+50,y:y-1,"font-size":40,"text-anchor":"middle","font-weight":600},g);e.textContent="?"};
 if(tr===9){const a=radek(96,[[0,"3 ( x − 2 ) − 2 ( x + 1 ) = 5"]]).b;sip(1,a[0],a[2],14,"m");sip(1,a[0],a[4],25,"m");sip(2,a[7],a[9],14,"c");sip(2,a[7],a[11],25,"c");
  const b=radek(188,[[1,"3x − 6"],[2,"− 2x − 2 = 5"]]).b;cara(3,b[0],b[0],"m");cara(3,b[3],b[4],"m");cara(3,b[1],b[2],"c");cara(2,b[5],b[6],"c");radek(268,[[3,"x − 8 = 5"]]);const r=radek(344,[[4,"x ="]]);pole(4,r.x,344)}
 else{const a=radek(62,[[0,"60 − 6 · ( 3 + 5 )"]]).b;svor(1,a[4],a[8],"8");const b=radek(184,[[1,"60 − 6 · 8"]]).b;svor(2,b[2],b[4],"48");const r=radek(312,[[2,"60 − 48 ="]]);pole(3,r.x,312)}
 dejKrok(krok)}
const K=()=>P[tr].k.length-1;
function dejKrok(k){krok=k;$$("#mat .kus").forEach(g=>g.classList.toggle("je",+g.dataset.od<=k));const p=P[tr],hot=k===K();
 $("#pozn").textContent=hot&&volba!==null?p.re[volba]:p.k[k];$("#moz").style.visibility=hot?"visible":"hidden";
 $$("#moz button").forEach(b=>b.className=+b.dataset.v===volba&&volba!==null?(volba===p.ok?"ok":"ne"):"");$$("#kr button").forEach((b,i)=>b.setAttribute("aria-pressed",i+1===k));
 const v=$("#vysl");if(v){v.textContent=volba===null?"?":String(volba).replace("-","−");const c=volba===null?"#0D1B3E":volba===p.ok?"#1B8159":"#C9402C";v.setAttribute("fill",c);$("#okno").setAttribute("stroke",c)}}
let casovac;function hraj(){clearTimeout(casovac);if(!samo)return;casovac=setTimeout(()=>{if(!samo)return;const q=$('#mat').getBoundingClientRect();if(!document.hidden&&q.top+q.height*.55<innerHeight&&q.bottom>80)dejKrok(krok+1);if(krok<K())hraj()},krok?2700:1300)}

// ── papíry ──
const N=25,H=$("#papiry"),pa=[],ted=[];for(let i=0;i<N;i++){const b=document.createElement("button");b.className="pa";b.tabIndex=-1;b.dataset.pa=i;H.append(b);pa.push(b);ted.push(null)}
const list=document.createElement("div");list.id="list";list.innerHTML=`<style>.kus{opacity:0;transition:opacity .45s .12s}.kus.je{opacity:1}.tah{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .8s cubic-bezier(.4,0,.2,1)}.je .tah,.je.tah{stroke-dashoffset:0}</style><div id="vnitrek"><div class="hl"><span id="hlL"></span><span id="hlP"></span></div><svg id="mat" viewBox="0 0 540 364" role="img" aria-label="Postup řešení po krocích"></svg><p id="pozn" aria-live="polite"></p><div id="moz"></div><div id="kr"></div></div>`;H.append(list);
const main=$("main"),SE=$$("section.dv"),MI=SE.map(s=>s.querySelector(".misto"));let R=[],C=[],tL=null;
const rozdil=()=>T[tr],spatne=()=>new Set(T[tr].chyby[faze]);
function zmer(){const m=main.getBoundingClientRect(),q=e=>{const r=e.getBoundingClientRect();return{x:r.left-m.left,y:r.top-m.top,w:r.width,h:r.height}};
 $("#vnitrek").style.width=MI[0].clientWidth+"px";MI[0].style.height=$("#vnitrek").offsetHeight+"px";R=MI.map(q);R.gr=q($("#gr"));C=[sc0(),sc1(),sc2(),sc3(),sc4(),sc5(),sc6()]}
const zakl={o:1,r:4,c:BILA,t:0,a:0},vse=f=>[...Array(N)].map((_,i)=>({...zakl,...f(i)}));
function sc0(){const r=R[0];return vse(i=>({x:r.x,y:r.y,w:r.w,h:r.h,a:[-2.4,1.7,-1.1][i]??0,o:i<T[tr].ul.length?1:0,c:i<3?[[205,212,236],[226,231,246],[240,243,251]][i]:BILA}))}
function sc1(){const r=R[1],n=T[tr].ul.length,s=spatne(),rd=Math.ceil(n/4),hor=mob()?66:104,g=mob()?7:10,w=(r.w-3*g)/4,h=(r.h-hor-38-(rd-1)*g)/rd;return vse(i=>{const j=Math.min(i,n-1);return{x:r.x+(j%4)*(w+g),y:r.y+hor+Math.floor(j/4)*(h+g),w,h,o:i<n?1:0,t:1,c:s.has(i)?RUZ:BILA,r:5}})}
const ztrata=()=>{const s=spatne(),o=T[tr].tem.map((n,i)=>({i,n,b:0,u:[]}));T[tr].ul.forEach((u,i)=>{o[u[2]].u.push(i);if(s.has(i))o[u[2]].b+=u[1]});return o.sort((a,b)=>b.b-a.b)};
function sc2(){const r=R[2],o=ztrata(),s=spatne(),h=r.h/o.length,L=mob()?Math.min(158,r.w*.44):235,v=Math.min(r.w<300?20:mob()?27:34,h-12),p={};o.forEach((t,j)=>t.u.forEach((u,k)=>p[u]={x:r.x+L+k*(v+6),y:r.y+j*h+(h-v)/2}));
 $$(".tn").forEach((e,j)=>{e.style.cssText=`top:${j*h}px;height:${h}px;width:${L-8}px`});$$(".te").forEach((e,j)=>{e.style.cssText=`top:${j*h}px;height:${h}px`});
 return vse(i=>({x:r.x+L,y:r.y,o:0,...p[i],...(p[i]?{o:1}:{}),w:v,h:v,r:5,c:s.has(i)?NE:OK}))}
const VYV=[18,20,19,23,25,24,28,31];
function sc3(){const r=R.gr,g=mob()?8:16,w=(r.w-7*g)/8,d=r.h-26;[0,7].forEach(j=>$('#g'+j).style.cssText=`left:${j*(w+g)}px;width:${w}px;top:${d-Math.max(8,d*VYV[j]/34)-3}px`);return vse(i=>{const j=i%8,h=Math.max(8,d*VYV[j]/34);return{x:r.x+j*(w+g),y:r.y+d-h,w,h,o:i<8?1:0,r:4,c:j===7?NAVY:MODRA}})}
const HOT=[1,1,0,1,1,0,1,1,1,1,0,1,1,1,1,0,1,1,1,1,1];
function sc4(){const r=R[4],W=r.w*(mob()?1:.6),c=Math.min(W/7,r.h/(mob()?7:4)),y0=r.y+(mob()?34:r.h*.2),v=c*.8;$("#dny").style.cssText=`left:0;top:${y0-r.y-32}px;width:${c*7}px`;$("#dny").innerHTML=["po","út","st","čt","pá","so","ne"].map(d=>`<span class="dn" style="display:inline-block;width:${c}px;padding-right:${c-v}px">${d}</span>`).join("");
 return vse(i=>{const j=Math.min(i,20);return{x:r.x+(j%7)*c,y:y0+Math.floor(j/7)*c,w:v,h:v,o:i<21?1:0,r:v/2,c:HOT[j]?FIAL:BILA}})}
function sc5(){const r=R[5],c=Math.min(r.w*(mob()?.62:.68)/5,(r.h-20)/5),v=c*.76,y0=r.y+(r.h-c*5-14)/2;const st=(e,y)=>e.style.cssText=`left:${c*5+12}px;top:${y}px`;st($("#r5"),y0-r.y+v/2-22);st($("#r20"),y0-r.y+c*2+14+v/2-22);
 return vse(i=>({x:r.x+(i%5)*c,y:y0+Math.floor(i/5)*c+(i>4?14:0),w:v,h:v,r:v/2,c:i<5?LAV:BILA}))}
function sc6(){const r=R[6],d=dny(),W=Math.max(1,Math.min(N,Math.ceil(d/7))),g=mob()?4:7,w=(r.w-(W-1)*g)/W,h=mob()?46:78,y=r.y+r.h-h-34;const dnes=new Date();dnes.setHours(0,0,0,0);let ms="";for(let m=0;m<4;m++){const od=Math.max(0,(new Date(2027,m,1)-dnes)/6048e5);if(od<W-(mob()?.2:0))ms+=`<span class="me po" style="left:${Math.min(r.w-46,Math.floor(od)*(w+g))}px">${["leden","únor","březen","duben"][m]}</span>`}$("#mesice").innerHTML=ms;
 return vse(i=>{const j=Math.min(i,W-1);return{x:r.x+j*(w+g),y,w,h,o:i<W?1:0,r:4,c:j===W-1?NAVY:LAV}})}

const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mx=(a,b,e)=>a+(b-a)*e;
function poloha(){const m=main.offsetTop,vh=innerHeight,h=m,c=scrollY-m+h+(vh-h)/2,p=R.map(r=>r.y+r.h/2);if(c<=p[0])return 0;for(let i=0;i<p.length-1;i++)if(c<p[i+1])return i+(c-p[i])/(p[i+1]-p[i]);return p.length-1}
let min=0,kl=1,akt=-1;
function snimek(t){requestAnimationFrame(snimek);if(document.hidden||!C.length)return;const dt=Math.min(.1,(t-min)/1000||.016);min=t;const u=poloha(),a=Math.min(5,Math.floor(u)),f=u-a,k=kl||klid?1:1-Math.exp(-dt*13);kl=0;
 const i0=Math.round(u);if(i0!==akt){akt=i0;SE.forEach((s,j)=>s.classList.toggle("je",j===i0));$$("header nav a").forEach(l=>l.getAttribute("href")==="#"+SE[i0].id?l.setAttribute("aria-current","true"):l.removeAttribute("aria-current"));pa.forEach((e,j)=>{e.classList.toggle("klik",i0===1&&j<T[tr].ul.length);e.tabIndex=i0===1&&j<T[tr].ul.length?0:-1})}
 for(let i=0;i<N;i++){const A=C[a][i],B=C[a+1][i],e=mob()?sm((f-.38-(i/N)*.06)/.3):sm((f-.27-(i/N)*.1)/.36),q=ted[i]??={...A,c:[...A.c],z:""},cil={};for(const v of ["x","y","w","h","o","r","t","a"])cil[v]=mx(A[v],B[v],e);if(mob())cil.o*=Math.max(0,Math.abs(2*e-1)*2-1);
  // schovaný papír se přesune hned, viditelný plynule
  const kk=q.o<.02?1:k;for(const v in cil)q[v]=mx(q[v],cil[v],v==="o"?k:kk);for(let j=0;j<3;j++)q.c[j]=mx(q.c[j],mx(A.c[j],B.c[j],e),kk);
  const st=q.o<.02?"display:none":`transform:translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) rotate(${q.a.toFixed(2)}deg);width:${q.w.toFixed(1)}px;height:${q.h.toFixed(1)}px;opacity:${q.o.toFixed(2)};border-radius:${q.r.toFixed(1)}px;background:rgb(${q.c.map(Math.round)})`;
  if(st!==q.z){q.z=st;pa[i].style.cssText=st;const m=pa[i].firstElementChild;if(m)m.style.opacity=(q.t>.6?(q.t-.6)/.4:0).toFixed(2)}}
 const e=a?1:sm((f-(mob()?.38:.27))/(mob()?.3:.36)),Z=C[1][T[tr].hlavni],o=mob()?Math.max(0,1-e*2.6):e>.62?Math.max(0,1-(e-.62)/.3):1,cil={x:mx(R[0].x,Z.x,e),y:mx(R[0].y,Z.y,e),w:mx(R[0].w,Z.w,e),h:mx(R[0].h,Z.h,e),o};tL??={...cil};for(const v in cil)tL[v]=mx(tL[v],cil[v],k);
 const st=tL.o<.02?"display:none":`transform:translate3d(${tL.x.toFixed(1)}px,${tL.y.toFixed(1)}px,0);width:${tL.w.toFixed(1)}px;height:${tL.h.toFixed(1)}px;opacity:${tL.o.toFixed(2)}`;if(st!==snimek.z){snimek.z=st;list.style.cssText=st;$("#vnitrek").style.transform=`scale(${(tL.w/R[0].w).toFixed(4)})`}}

// ── obsah ──
let skTed=0,skC;function skore(){const s=spatne(),c=T[tr].ul.reduce((a,u,i)=>a+(s.has(i)?0:u[1]),0);cancelAnimationFrame(skC);const od=skTed,t0=performance.now(),b=$("#skore b");const kr=t=>{const e=klid?1:Math.min(1,(t-t0)/600);skTed=Math.round(mx(od,c,sm(e)));b.textContent=skTed;if(e<1)skC=requestAnimationFrame(kr)};kr(t0)}
function obsahFaze(){const s=spatne(),o=ztrata();$$("#faze button").forEach((b,i)=>b.setAttribute("aria-pressed",i===faze));T[tr].ul.forEach((u,i)=>{const e=pa[i].querySelector("em");e.textContent=(s.has(i)?0:u[1])+"/"+u[1];e.style.color=s.has(i)?"#B03522":"#1B8159"});
 $$("#mt .po").forEach(e=>e.remove());$("#mt").insertAdjacentHTML("beforeend",o.map((t,j)=>`<div class="po tn${j?"":" pr"}">${t.n}</div><div class="po te">${t.b?(mob()?`chybí ${t.b} b.`:`chybí ${bodu(t.b)}`):"v pořádku"}</div>`).join(""));skore();vyznam()}
function vyznam(){const i=vybrana,u=T[tr].ul[i];$("#vyznam").textContent=u?`Úloha ${i+1}, ${T[tr].tem[u[2]].toLowerCase()}: ${spatne().has(i)?0:u[1]} ${z(u[1])} bodů`:"Růžové úlohy zatím nevyšly."}
function postav(){const d=T[tr],n=d.ul.length,p=P[tr];$$("[data-tr]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tr===tr));
 $("#testT").textContent=`Cvičný test má ${n} úloh jako u přijímaček. Po něm uvidíte odhad bodů a úlohu po úloze, co vyšlo a co ne.`;
 $("#temT").textContent=tr===9?"9 témat z testu CERMAT, přes 1 300 úloh ve třech úrovních. Nejtěžší odpovídají skutečným testům.":"8 okruhů z testu pro víceletá gymnázia, tři úrovně. Nejtěžší odpovídají skutečným testům.";
 $("#zl").textContent=tr===9?"Rovnice":"Počítání s čísly";$("#dot").textContent=tr===9?"Konstrukční úlohy":"Rýsování";
 $("#hlL").textContent="Úloha "+(d.hlavni+1);$("#hlP").textContent="max. "+bodu(d.ul[d.hlavni][1]);
 pa.forEach((e,i)=>{const u=d.ul[i];e.innerHTML=u?`<div class="mi"><span>${i+1}<em></em></span><b>${u[0]}</b></div>`:"";e.setAttribute("aria-label",u?`Úloha ${i+1}, ${d.tem[u[2]]}`:"")});
 $("#moz").innerHTML=p.m.map(v=>`<button data-v="${v}">${String(v).replace("-","−")}</button>`).join("");$("#kr").innerHTML=p.k.slice(1).map((_,i)=>`<button data-kr="${i+1}">${i+1}. krok</button>`).join("");
 $("#ce").innerHTML=[["Zdarma","0 Kč",tr===9?"Zlomky, výrazy a rovnice, diagnostika a první cvičný test.":"Počítání, jednotky a slovní úlohy, diagnostika a cvičný test."],["Pas do přijímaček",`${pas()} Kč jednou`,`Premium se vším až do 30. 4. 2027. Samo se neprodlouží.${pas()===399?" Od 1. ledna stojí 299 Kč.":""}`],["Měsíčně","99 Kč za měsíc","Totéž co Pas, zrušíte kdykoli."]].map(([a,b,c])=>`<li><b>${a}</b><strong>${b}</strong><p>${c}</p></li>`).join("");
 const w=Math.ceil(dny()/7);$("#odp").innerHTML=`<b>${dny()}</b><span>dní do přijímaček, to je ${w} ${w>4?"týdnů":"týdny"}</span>`;
 $("#nov").innerHTML=[["Postup nakreslený po krocích","Nápověda se šipkami, závorkami a dílky. Poslední výpočet zůstane na dítěti."],["Úlohy podle skutečných testů",tr===9?"Prošli jsme 6 posledních testů CERMAT. Přibylo 135 úloh.":"Prošli jsme 8 posledních testů pro páťáky. Přibylo 90 úloh."],["Test nanečisto online","V sobotu 9. ledna. Vytisknete, dítě vyplní, vyfotíte. Opraví ho Karel Tůma."]].map(([a,b])=>`<li><h3>${a}</h3><p>${b}</p></li>`).join("");
 obsahFaze();namaluj();zmer()}
function trida(n){tr=n;krok=0;volba=null;vybrana=-1;samo=!klid;if(klid)krok=K();try{localStorage.setItem("mm-navrh-trida",tr)}catch{}postav();hraj();$("#regT").textContent=tr+". třída"}

// ── registrace ──
let regje=false,cim=0,prihl=false,odkud;
function registrace(j,p=false){if(j)odkud=document.activeElement;regje=j;prihl=p;cim=0;document.body.classList.toggle("r",j);$("#reg").classList.toggle("je",j);$("#form").hidden=false;$("#hotovo").hidden=true;$("#regT").textContent=tr+". třída";souh();$(".rf").scrollTop=$("#reg").scrollTop=0;j?$("#zavri").focus({preventScroll:true}):odkud?.focus({preventScroll:true})}
function souh(){$("#souh").classList.toggle("ted",!!cim);$("#souhT").textContent=cim?"Poslední věc: než účet vytvoříme, potřebujeme souhlas s":"Před vytvořením účtu se zeptáme na souhlas s";$("#vytvor").textContent=prihl?"Přihlásit se":cim?"Souhlasím a vytvořit účet":"Vytvořit účet";$("#reg").classList.toggle("p",prihl);$("#regH").textContent=prihl?"Přihlášení":"Účet zdarma";$("#prepT").textContent=prihl?"Ještě nemáte účet?":"Už máte účet?";$("#prep").textContent=prihl?"Začít zdarma":"Přihlásit se";$("#rlH").textContent=prihl?"Pokračujte tam, kde jste skončili":"Co bude dál";$(".rl ol").hidden=prihl}
document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b)return;const D=b.dataset;if(b.matches("[data-nic]"))e.preventDefault();const h=b.getAttribute("href");
 if(h?.length>1&&h[0]==="#"&&!b.matches("[data-nic]")){e.preventDefault();$(h).scrollIntoView({behavior:klid?"auto":"smooth"})}
 if(D.tr&&+D.tr!==tr)trida(+D.tr);if(D.kr){samo=false;volba=null;dejKrok(+D.kr)}if(D.v){samo=false;volba=+D.v;dejKrok(K())}
 if(b.parentElement.id==="faze"){faze=[...b.parentElement.children].indexOf(b);obsahFaze();zmer()}if(D.pa){vybrana=+D.pa;vyznam()}
 if(b.matches("[data-reg]"))registrace(true);if(b.matches("[data-prihl]"))registrace(true,true);if(b.id==="prep"){prihl=!prihl;cim=0;souh()}
 if(D.krok&&!prihl){if(!cim){cim=1;souh();$("#souh").scrollIntoView({block:"center",behavior:"smooth"})}else{$("#form").hidden=true;$("#hotovo").hidden=false}}
 if(b.id==="zavri"||b.id==="zpet2")registrace(false);if(b.id==="zmen")trida(tr===9?5:9)});
addEventListener("keydown",e=>{if(!regje)return;if(e.key==="Escape")registrace(false);if(e.key==="Tab"){const f=$$("#reg button,#reg a,#reg input").filter(x=>x.offsetParent);const p=f[0],q=f.at(-1);if(e.shiftKey&&document.activeElement===p){e.preventDefault();q.focus()}else if(!e.shiftKey&&document.activeElement===q){e.preventDefault();p.focus()}}});
let sir=0;new ResizeObserver(()=>{if(main.offsetWidth===sir&&Math.abs(main.offsetHeight-(zmer.v||0))<2)return;if(main.offsetWidth!==sir){sir=main.offsetWidth;kl=1;if(pa[0].firstChild)obsahFaze()}zmer();zmer.v=main.offsetHeight}).observe(main);
if(klid)krok=K();postav();hraj();requestAnimationFrame(snimek);
document.fonts.load('500 46px "STIX Two Text"',"3x−").then(()=>document.fonts.ready).then(()=>{namaluj();zmer()}).catch(()=>{});
window.__navrh={poloha,konec:()=>scrollTo(0,1e6)};
}
