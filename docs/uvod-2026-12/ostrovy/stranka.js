{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],{tvar,znak,na,sirka,vytvorSvet,N}=Svet;
const klid=matchMedia("(prefers-reduced-motion: reduce)").matches,mob=()=>innerWidth<=900;
let tr=9;try{if(localStorage.getItem("mm-navrh-trida")==="5")tr=5}catch{}
const Z="#FFC93C",F="#6A63F0",M="#2E7BE6",T="#12B5C9",K="#FF6B6B",G="#25B36B",B="#FFFFFF",O="#FF9A3D";
const dny=()=>Math.ceil((new Date(2027,3,tr===9?12:14)-new Date().setHours(0,0,0,0))/864e5),pas=()=>new Date()<new Date(2027,0,1)?399:299;

// ── šest ostrovů; na mobilu dva sloupce, na počítači tři ──
const MISTA={d:[[-34,0,-18],[0,3,-21],[34,-1,-15],[34,1,19],[0,-2,23],[-34,2,19]],m:[[-32,0,-17],[0,2,-19],[32,-1,-15],[32,0,17],[0,-1,20],[-32,1,17]]};
const BAR=[["#9BE3B5","#84D8A2","#3E8F63"],["#B9B4FF","#A8A2FB","#5F58C4"],["#9AD8F7","#84CCF1","#3C87B5"],["#FFC0D6","#FBAECA","#BF5F88"],["#FFDF8E","#FFD571","#C4902B"],["#FFBE9E","#FFAF89","#C5694A"]];
const misto=j=>MISTA[mob()?"m":"d"][j],ostrovy=()=>MISTA[mob()?"m":"d"].map((p,j)=>({p,barvy:[BAR[j][0],BAR[j][1]],zem:BAR[j][2]}));
const JM=["Příklad","Témata","Cvičný test","Odměny","Pro rodiče","Cena"];
/** Tvar na ostrově: záběr je vždycky stejný, takže se stránka chová předvídatelně. */
const nej=(j,t,max=23)=>{let h=0;for(let i=0;i<N;i++)if(t.p[i*4+3]>.3)h=Math.max(h,t.p[i*4+1]);const k=Math.min(1.25,max/sirka(t),(t.hex&&t.hex.p[1]>3?10.2:14.5)/h),o=misto(j);return{...na(t,o,k),okraj:undefined,zaber:{s:[o[0],o[1]+5.2,o[2]],w:mob()?27:30,h:mob()?20:23},pitch:t.pitch??.3,let:1}};

// ── příklad ──
const UL={9:{ot:"Kolik je 15 % z 240?",m:[24,32,36,40],ok:36,re:{24:"24 je jen 10 %. Ještě kousek chybí.",32:"32 je asi 13 %. Skoro!",36:"Přesně tak, 36 kostek je 15 %.",40:"40 už je moc, to je skoro 17 %."},
  k:["Všech 240 kostek je 100 %. Deset stejných věží, každá je 10 %.","Jedna věž je 24 kostek. Půlka věže je 5 %, tedy 12.",["24 + 12 = ? Poslední výpočet je na tobě.","24 + 12 = 36. Máš to!"]]},
 5:{ot:"Kolik je třetina z 240?",m:[40,60,80,120],ok:80,re:{40:"40 je jen šestina. Přidej.",60:"60 je čtvrtina. Skoro!",80:"Přesně tak, 80 kostek je třetina.",120:"120 je celá polovina."},
  k:["Třetina znamená rozdělit na tři stejné díly.","Jeden díl si dáme bokem. To je ta třetina.",["240 : 3 = ? Poslední výpočet je na tobě.","240 : 3 = 80. Máš to!"]]}};
let volba=0,krok=-1;
function priklad(){
 if(krok<0)return tvar(i=>{let s,r;if(tr===9){s=Math.floor(i/12);r=i%12}else{r=11-Math.floor(i/20);s=i%20}const z=i<volba;return[s-9.5,z?2.1:.5,r-5.5,z?(volba===UL[tr].ok?Z:K):(s+r)%2?"#FFFFFF":"#D5E4FF"]},{yaw:-.4,pitch:.5,vlna:volba?.1:.55,hex:{p:[7.6,1.1,-3.8],s:1.9}});
 if(tr===9)return tvar(i=>{const v=Math.floor(i/24),j=i%24,y=Math.floor(j/4),a=j%4;let X=(v%5-2)*3.6,Zz=v<5?1:-3.4,b=v%2?B:"#CFE0FF",Y=y+.5;
   if(krok>0){if(v===0){b=Z;Zz+=4.6}else if(v===1&&y>2){b=K;Zz+=4.6;Y-=3}else b="#E9F5EE"}
   if(krok>1&&(v===0||v===1&&y>2)){const n=v===0?j:24+(j-12);return[n%3-1,Math.floor(n/9)+.5,Math.floor(n%9/3)-1+6.4,b]}
   return[X+a%2-.5,Y,Zz+(a>1?.5:-.5),b,krok>1?.75:1]},{yaw:.3,pitch:.42,hex:{p:krok>1?[4.4,0,6.4]:[7.6,0,6],s:1.75}});
 return tvar(i=>{const v=Math.floor(i/80),j=i%80;let Zz=-1,b=[B,"#CFE0FF",B][v];if(krok>0){if(v===0){b=Z;Zz=4}else b="#E9F5EE"}return[(v-1)*6+j%4-1.5,Math.floor(j/16)+.5,Zz+Math.floor(j%16/4)-1.5,b]},{yaw:.3,pitch:.42,hex:{p:[krok>0?0:7.4,0,6.2],s:1.75}})}
// ── témata ──
const kr=(x,b)=>{x.lineWidth=b},zl=x=>{x.font='900 200px "DM Sans",sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText("1",450,95);x.fillText("2",450,335);x.fillRect(330,196,240,34)},kruz=x=>{kr(x,40);x.beginPath();x.arc(450,210,160,0,7);x.moveTo(450,210);x.lineTo(600,120);x.stroke()},gr=x=>[120,220,170,330].forEach((h,i)=>x.fillRect(230+i*115,390-h,84,h));
const TEM={9:[["Zlomky",zl],["Výrazy","x²"],["Rovnice",x=>{kr(x,70);x.beginPath();x.moveTo(280,150);x.lineTo(620,150);x.moveTo(280,280);x.lineTo(620,280);x.stroke()}],["Geometrie",x=>{kr(x,50);x.lineJoin="miter";x.beginPath();x.moveTo(450,45);x.lineTo(690,375);x.lineTo(210,375);x.closePath();x.stroke()}],["Slovní úlohy","%"],["Grafy a logika",gr],["Konstrukční úlohy",kruz],["Úhly",x=>{kr(x,46);x.beginPath();x.moveTo(630,60);x.lineTo(270,370);x.lineTo(690,370);x.stroke();x.lineWidth=30;x.beginPath();x.arc(270,370,190,-.7,0);x.stroke()}],["Souhrnné",x=>{x.beginPath();for(let i=0;i<10;i++){const r=i%2?90:205,a=-Math.PI/2+i*Math.PI/5;x.lineTo(450+Math.cos(a)*r,225+Math.sin(a)*r)}x.fill()}]],
 5:[["Počítání s čísly","5+3"],["Jednotky, čas a peníze",x=>{kr(x,42);x.beginPath();x.arc(450,210,165,0,7);x.moveTo(450,110);x.lineTo(450,215);x.lineTo(530,250);x.stroke()}],["Slovní úlohy a úvaha","?"],["Zlomky a části celku",zl],["Obvod a obsah",x=>{kr(x,48);x.lineJoin="miter";x.strokeRect(240,80,420,260)}],["Tělesa a souměrnost",x=>{kr(x,34);x.strokeRect(260,150,240,230);x.beginPath();x.moveTo(260,150);x.lineTo(370,45);x.lineTo(620,45);x.lineTo(620,270);x.lineTo(500,380);x.moveTo(500,150);x.lineTo(620,45);x.stroke()}],["Rýsování",kruz],["Grafy, tabulky a vzory",gr]]};
let tema=0,samo=true;
const temata=()=>{const t=znak(TEM[tr][tema][1],(x,y,i)=>(i*7)%5?B:Z,{yaw:-.18});const s=sirka(t),v=Math.min(17/s,1.05);return{...nej(1,t,s*v),hex:{p:[misto(1)[0]+8.4,misto(1)[1],misto(1)[2]+5],s:1.9}}};
// ── cvičný test: 50 bodů jako 50 kostek a číslo nad nimi ──
let mesic=1;const BODY=[18,31,42];
function test(){const b=BODY[mesic],c=znak(String(b),()=>"",{pocet:190}),p=[];for(let i=0;i<50;i++)p.push([(i%10-4.5)*1.75,.8,(2-Math.floor(i/10))*1.75+3.4,i<b?Z:B,1.6]);
 let s=1e9,e=-1e9;for(let i=0;i<190;i++){s=Math.min(s,c.p[i*4]);e=Math.max(e,c.p[i*4])}let vy=0;for(let i=0;i<190;i++)vy=Math.max(vy,c.p[i*4+1]);const q=Math.min(9/vy,15/(e-s));
 for(let i=0;i<190;i++)p.push([(c.p[i*4]-(s+e)/2)*q,c.p[i*4+1]*q,c.p[i*4+2]*q-4.6,i%2?M:"#4C93F2",q]);return tvar(i=>p[i],{yaw:-.22,pitch:.4,hex:{p:[9.8,0,-1.6],s:1.8}})}
// ── odměny ──
function dum(){const k=[];for(let y=0;y<4;y++)for(let x=0;x<6;x++)for(let z=0;z<5;z++){if(x>0&&x<5&&z>0&&z<4)continue;if(z===4&&x===2&&y<2)continue;const ok=y===2&&z===4&&(x===1||x===4)||y===2&&x===0&&z===2||y===2&&x===5&&z===2;k.push([x-2.5,y+.5,z-2,ok?"#FFF27A":y%2?"#FFFFFF":"#EDE9FF"])}
 [7,5,3,1].forEach((w,y)=>{for(let x=0;x<8;x++)for(let z=0;z<w;z++)k.push([x-3.5,4.5+y,z-(w-1)/2,y%2?"#8B7BFF":"#6F5CF2"])});
 for(let y=0;y<3;y++)k.push([2.5,6.5+y,-1.2,"#E8E6FF",.9]);for(let y=0;y<3;y++)k.push([-6.6,y+.5,1.4,"#A5683C"]);
 for(let a=0;a<27;a++)k.push([-6.6+a%3-1,3.5+Math.floor(a/9),1.4+Math.floor(a%9/3)-1,a%4?"#35C27D":"#5FE0A0"]);k.push([-6.6,6.5,1.4,"#FFD84D"]);
 for(let z=0;z<4;z++)k.push([-.5,.12,3.2+z*1.1,"#fff",.7]);while(k.length<N){const i=k.length;k.push([Math.sin(i*2.4)*7,.4,5.4+Math.cos(i*3)*1.4,T,.7])}
 return tvar(i=>k[i],{yaw:-.32,pitch:.3,hex:{p:[4.6,0,5.6],s:2.1}})}
// ── rodiče ──
let duk=0;const rodice=()=>{if(duk)return znak("25/25",(x)=>x<-2?M:x>2?F:K,{yaw:-.15,nahore:[.5,.085]});const H=[4,6,8,11,14,17],b=["#CFE0FF","#A9CCFF","#7FB2FF","#4F93F3","#2E7BE6",F];return tvar(i=>{let v=0,j=i;while(j>=H[v]*4){j-=H[v]*4;v++}const a=j%4;return[(v-2.5)*2.9+a%2-.5,Math.floor(j/4)+.5,a>1?.5:-.5,b[v]]},{yaw:-.3,pitch:.28,hex:{p:[-6.4,0,4.6],s:1.9}})};
// ── cena ──
let plan=1;const cena=()=>znak([ "0",String(pas()),"99"][plan],(x,y)=>[y%2?G:"#5FD08C",y%2?F:"#857FF6",y%2?T:M][plan],{yaw:-.18,nahore:[.5,[.14,.095,.115][plan]]});
// ── přehled: na každém ostrově malý model ──
function prehled(konec){const p=[],put=(j,a)=>{const o=misto(j);a.slice(0,40).forEach(([x,y,z,b,s=2])=>p.push([o[0]+x,o[1]+y,o[2]+z,b,s]))},radek=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 put(0,radek(40,i=>[(i%8-3.5)*2.1,i%8<2?3:1,(Math.floor(i/8)-2)*2.1,i%8<2?Z:B]));
 const X=[];for(let y=0;y<7;y++)for(const x of new Set([y,6-y]))X.push([x-3,y]);put(1,radek(40,i=>i<26?[X[i%13][0]*1.9,X[i%13][1]*1.9+1,Math.floor(i/13)*-1.9,B,1.8]:[((i-26)%7-3)*2,.5,5+Math.floor((i-26)/7)*2,Z,.9]));
 put(2,radek(40,i=>[(i%8-3.5)*2.1,1,(Math.floor(i/8)-2)*2.1,i<(konec?33:24)?Z:B]));
 const D=[];for(let y=0;y<3;y++)for(let a=0;a<9;a++)if(!(a===4))D.push([(a%3-1)*2,y*2+1,(Math.floor(a/3)-1)*2,B]);for(let a=0;a<16;a++)D.push([(a%4-1.5)*2,7,(Math.floor(a/4)-1.5)*2,F]);put(3,D);
 const S=[];[2,4,6,8].forEach((h,v)=>{for(let y=0;y<h;y++)for(let a=0;a<2;a++)S.push([(v-1.5)*3.4,y*1.9+1,a*1.9-.9,["#A9CCFF","#7FB2FF","#4F93F3",M][v],1.8])});put(4,S);
 const C=[];[4,3,2,1].forEach((w,y)=>{for(let a=0;a<w*w;a++)C.push([(a%w-(w-1)/2)*2,y*2+1,(Math.floor(a/w)-(w-1)/2)*2,y%2?B:Z])});while(C.length<40)C.push([0,9+(C.length-30)*.55,0,O,.8]);put(5,C);
 while(p.length<N)p.push([...misto(3).map((v,i)=>v+[-7,1,5][i]),G,2]);
 const h=misto(konec?5:0);return{...tvar(i=>p[i],{yaw:0,pitch:mob()?.6:.62,vlna:.25,okraj:mob()?8.5:9.5}),hex:{p:[h[0]+(konec?5:6),h[1],h[2]+6.5],s:4}}}

// ── karta: jedno místo, jedna věta, jedna věc na vyzkoušení ──
const t5=(a,b)=>tr===9?a:b;
const LIST=()=>{const U=UL[tr],p=pas();return[
 {bg:["#8FD3FF","#E9F7FF"],h:`<div class="tr"><button data-tr="9">9. třída</button><button data-tr="5">5. třída</button></div><h1 style="margin-top:14px">Matika na přijímačky, které rozumíš.</h1><p class="po">Deset minut denně. Hexík ti příklady kreslí a rodiče vidí, jak se zlepšuješ.</p><p class="zb">Do přijímaček zbývá <b>${dny()} dní</b>.</p><div class="dvoj"><button class="tl go" data-reg>Začít zdarma</button><button class="tl bi" data-prihl>Přihlásit se</button></div>`,d:"Nejdřív zkusit příklad →"},
 {bg:["#7CCBFF","#DDF6E8"],h:`<h2>${U.ot}</h2><p class="po">Klepni na odpověď. Kostky ti ji ukážou.</p><div class="ov moz" id="moz">${U.m.map(x=>`<button data-v="${x}">${x}</button>`).join("")}</div><div class="re" id="re" aria-live="polite"></div>`},
 {bg:["#A9A4FF","#ECEBFF"],h:`<h2>Trénuješ to, co ti zatím nejde.</h2><p class="po">${t5("9 témat z testu CERMAT, přes 1 300 úloh ve třech úrovních.","8 okruhů z testu pro páťáky, tři úrovně.")}</p><div class="ov vol dl" id="tem">${TEM[tr].map((x,i)=>`<button data-tema="${i}" aria-pressed="${!i}">${x[0]}</button>`).join("")}</div>`},
 {bg:["#62BDF0","#DDF3FF"],h:`<h2>Víš, na kolik bodů máš.</h2><p class="po">${t5("70 minut a 16 úloh","70 minut a 14 úloh")} jako u přijímaček. Potom odhad bodů z 50.</p><div class="ov vol" id="mes"><button>Začátek</button><button>Po měsíci</button><button>Před testem</button></div><p class="zb">Ukázka, jak může odhad růst. A 9. ledna je test nanečisto z domova, 199 Kč.</p>`},
 {bg:["#FF9EC2","#FFEAF2"],h:`<h2>Za správné odpovědi jsou krystaly.</h2><p class="po">Hexíkovi za ně pořídíš oblek nebo domek. Za peníze se nekupují. Vyber mu oblek:</p><div class="ov vol" id="sat"><button>Klasik</button><button>Drak</button><button>Král</button><button>Neon</button></div>`},
 {bg:["#FFD05E","#FFF6DC"],h:`<h2>Rodiče vidí, že to roste.</h2><p class="po">Každé pondělí e-mail s odhadem bodů a tím, co dotáhnout. V Premium.</p><div class="ov vol" id="duk"><button>Ukázka přehledu</button><button>Loňské výsledky</button></div><div id="dukT"></div>`},
 {bg:["#FF9A74","#FFEBDF"],h:`<h2>Kolik to stojí?</h2><div class="ov vol" id="plan"><button>Zdarma</button><button>Pas</button><button>Měsíčně</button></div><div id="pop"></div>`},
 {bg:["#1D5FB5","#A6DCFF"],h:`<h2>Zbývá ${dny()} dní. Začni dnes.</h2><p class="po">Účet je zdarma, bez karty a za chvilku hotový.</p><p class="ov"><button class="tl go" style="width:100%" data-reg>Vytvořit účet zdarma</button></p><p class="zb">Níž najdeš novinky a odpovědi pro rodiče.</p>`}]};
let L=[],svet=null,akt=-1;
const KROK=1.15,Y=i=>Math.round(i*KROK*innerHeight),jdi=i=>{html.style.scrollSnapType="none";scrollTo({top:i>7?$("#klid").offsetTop-60:Y(i),behavior:klid?"auto":"smooth"});clearTimeout(jdi.t);jdi.t=setTimeout(()=>html.style.scrollSnapType="",1400)},html=document.documentElement;
function postav(){L=LIST();
 $("#listy").innerHTML=L.map((l,i)=>`<div class="li1">${i&&i<7?`<p class="kde">${i} ze 6 · ${JM[i-1]}</p>`:""}${l.h}<div style="flex:1"></div><div class="dalsi">${i?`<button class="tl li zp" data-jdi="${i-1}" aria-label="Předchozí">←</button>`:""}<button class="tl ${i?"li":""}" data-jdi="${i+1}">${l.d??(i<6?`Dál: ${JM[i]} →`:i<7?"Dál: celá mapa →":"Novinky a otázky ↓")}</button></div></div>`).join("");
 $("#mapa").innerHTML=JM.map((n,i)=>`<button data-jdi="${i+1}" aria-label="${i+1}. ${n}"><i>${i+1}</i><span>${n}</span></button>`).join("");
 $("#nov").innerHTML=[["Hexík ti příklad nakreslí","Nápověda s dílky, šipkami a závorkami. Krok za krokem a poslední výpočet necháme na tobě."],["Úlohy podle skutečných testů",t5("Prošli jsme 6 posledních testů CERMAT. Přibylo 135 úloh.","Prošli jsme 8 posledních testů pro páťáky. Přibylo 90 úloh.")],["Test nanečisto online","V sobotu 9. ledna. Vytiskneš, vyplníš, vyfotíš. Opraví ho Karel Tůma."]].map(([a,b])=>`<li><h3>${a}</h3><p>${b}</p></li>`).join("");
 $$("[data-tr]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tr===tr));akt=-1;rekni();oznac();rozmisti()}
function rekni(){const U=UL[tr],ok=volba===U.ok;$$("#moz button").forEach(b=>b.className=+b.dataset.v===volba?(ok?"ok":"ne"):"");
 $("#re").innerHTML=(krok<0?(volba?U.re[volba]:"Nevíš? Nech si to rozkreslit."):(krok<2?U.k[krok]:U.k[2][+ok]))+`<div class="kr">${krok<0?`<button data-kr="0">${volba?"Ukaž mi proč":"Nakresli mi to"}</button>`:[0,1,2].map(i=>`<button data-kr="${i}" aria-pressed="${i===krok}">${i+1}. krok</button>`).join("")}</div>`}
function oznac(){const o=(id,i)=>$$(id+" button").forEach((b,j)=>b.setAttribute("aria-pressed",j===i));o("#tem",tema);o("#mes",mesic);o("#duk",duk);o("#plan",plan);
 $("#dukT").innerHTML=duk?`<p class="zb"><b>25 z 25.</b> Loni přijali všechny, které Karel Tůma připravoval: 5 páťáků a 20 deváťáků.</p>`:`<div class="cis"><p><b>5</b>dní tréninku</p><p><b>78 %</b>správně</p><p><b>31</b>bodů z 50</p></div>`;
 $("#pop").innerHTML=`<p class="po">${[`<b>0 Kč.</b> ${t5("Zlomky, výrazy a rovnice, diagnostika a Hexík s odměnami.","Počítání, jednotky a slovní úlohy, diagnostika, cvičný test a Hexík s odměnami.")}`,`<b>Pas do přijímaček, ${pas()} Kč jednou.</b> Všechno až do 30. 4. 2027, samo se neprodlouží. ${pas()===299?"Měsíčně by leden až duben stál 396 Kč.":"Od 1. ledna 299 Kč."}`,"<b>99 Kč za měsíc.</b> Totéž co Pas, zrušíš kdykoli."][plan]}</p><p class="ov"><button class="tl go" style="width:100%" data-reg>${["Začít zdarma","Chci Pas","Vyzkoušet měsíc"][plan]}</button></p>`}
const TV=()=>[prehled(0),nej(0,priklad(),20),temata(),nej(2,test(),19),nej(3,dum(),17),nej(4,rodice(),duk?22:mob()?11.6:17.4),nej(5,cena(),plan?21:12),prehled(1)];
function rozmisti(){const vh=innerHeight,W=innerWidth,cv=$("#svet").clientHeight||vh;
 html.style.setProperty("--vh",vh/100+"px");
 const r=$("#panel").getBoundingClientRect(),v=$("#panel").offsetHeight,m=mob(),ram=m?{x:0,y:104/cv,w:1,h:(vh-104-v-14)/cv}:{x:(r.width+$("#panel").offsetLeft)/W,y:64/cv,w:1-(r.width+$("#panel").offsetLeft)/W,h:(vh-64)/cv};
 if(!svet)return;svet.nastav(TV().map((t,i)=>({...t,ram,od:Y(i)-vh*.16,do:i<7?Y(i)+vh*.16:1e9})));
 const P=$("#popisky"),pop=[];P.innerHTML="";const p=(k,o,pos,html,c="",kdy)=>{const e=document.createElement(k===0||k===7?"button":"b");e.innerHTML=html;e.className=c;if(k===0||k===7)e.dataset.jdi=o+1;P.append(e);const q=misto(o);pop.push({el:e,k,p:[q[0]+pos[0],q[1]+pos[1],q[2]+pos[2]],kdy})};
 JM.forEach((n,j)=>[0,7].forEach(k=>p(k,j,[0,-2.5,14],`<i>${j+1}</i>${m?"":n}`)));
 const s=1.09;if(tr===9){p(1,0,[-7.2*s,7.6*s,1],"10 % = 24","",()=>krok===0);p(1,0,[-7.2*s,7.4*s,5.6*s],"24","z",()=>krok===1);p(1,0,[-3.6*s,4.4*s,5.6*s],"12","f",()=>krok===1);p(1,0,[-.4,5.6*s,7*s],"24 + 12","z",()=>krok===2)}
 else{[-1,0,1].forEach(v=>p(1,0,[v*6*1.1,6.6,-1],"1 díl","",()=>krok===0));p(1,0,[-6.6,6.8,4.4],"třetina","z",()=>krok>0)}
 [1,6].forEach(q=>p(5,4,m?[(q===1?-5.2:5.2),q===1?4.4:13.6,0]:[(q===1?-6.4:6.4),q===1?5:16.3,0],q+". týden",q>1?"f":"",()=>!duk));
 svet.popisky(pop)}
const zm=i=>{const t=[()=>prehled(0),()=>nej(0,priklad(),20),temata,()=>nej(2,test(),19),()=>nej(3,dum(),17),()=>nej(4,rodice(),duk?22:mob()?11.6:17.4),()=>nej(5,cena(),plan?21:12)][i]();svet?.zmen(i,t)};
function snimek(){const vh=innerHeight,u=Math.min(7,scrollY/(KROK*vh)),i=Math.round(u),a=Math.floor(u),t=Math.max(0,Math.min(1,(u-a-.2)/.6)),A=L[a].bg,C=L[Math.min(7,a+1)].bg;
 $("#n1").style.cssText=`--a:${A[0]};--b:${A[1]}`;$("#n2").style.cssText=`--a:${C[0]};--b:${C[1]};opacity:${t.toFixed(3)}`;const ho=x=>[1,3,5].map(q=>parseInt(x.slice(q,q+2),16)),ma=ho(A[0]).map((x,q)=>Math.round((x*.45+ho(A[1])[q]*.55)*(1-t)+(ho(C[0])[q]*.45+ho(C[1])[q]*.55)*t));svet?.mlha(`rgb(${ma})`,Math.max(0,Math.min(1,Math.min(u,7-u)*1.6-.5))*.999);
 if(i!==akt){akt=i;$$(".li1").forEach((e,j)=>{e.classList.toggle("je",j===i);e.classList.toggle("pred",j<i)});$$("#mapa button").forEach((b,j)=>{j===i-1?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current");b.classList.toggle("byl",j<i-1)});if(i===7){svet?.konfety();svet?.reaguj("jasot")}else if(i)svet?.reaguj("mavani")}
 const kon=scrollY>Y(7)+vh*.3;$("#panel").classList.toggle("pryc",kon);$("#popisky").style.visibility=kon?"hidden":"";
 requestAnimationFrame(snimek)}
setInterval(()=>{if(samo&&!klid&&!document.hidden&&akt===2&&Math.abs(scrollY-Y(2))<innerHeight*.2)dejT((tema+1)%TEM[tr].length)},2800);
function dejT(i){tema=i;oznac();zm(2);if(mob()){const b=$$("#tem button")[i];$("#tem").scrollTo({left:b.offsetLeft-50,behavior:klid?"auto":"smooth"})}}
// ── registrace ──
let regje=false,cim=0,prihl=false;
function registrace(j,p=false){regje=j;$(".rf").scrollTop=0;prihl=p;document.body.classList.toggle("r",j);$("#reg").classList.toggle("je",j);$("#form").hidden=false;$("#hotovo").hidden=true;cim=0;souh();$("#regT").textContent=tr+". třída";
 if(j){const r=$("#regs").getBoundingClientRect(),cv=$("#svet").clientHeight,o=[0,60,0];svet?.vynut({...na(tvar(i=>{const a=i*2.39996,q=7.6+(i%7)*.5;return[Math.cos(a)*q,(i/N)*13+.6,Math.sin(a)*q,[Z,F,T,K,B][i%5],.45+(i%4)*.13]},{toci:.4,pitch:.14,hex:{p:[0,3.4,0],s:3}}),o),od:0,do:0,ram:{x:0,y:0,w:r.width/innerWidth,h:r.height/cv}});svet?.reaguj("mavani");$("#zavri").focus({preventScroll:true})}else svet?.vynut(null)}
function souh(){$("#souh").classList.toggle("ted",!!cim);$("#souhT").textContent=cim?"Poslední věc: než účet vytvoříme, potřebujeme tvůj souhlas s":"Před vytvořením účtu se tě zeptáme na souhlas s";$("#vytvor").textContent=prihl?"Přihlásit se":cim?"Souhlasím a vytvořit účet":"Vytvořit účet";$("#reg").classList.toggle("p",prihl);$("#regH").textContent=prihl?"Vítej zpátky":"Účet zdarma";$("#prepT").textContent=prihl?"Ještě nemáš účet?":"Už máš účet?";$("#prep").textContent=prihl?"Začít zdarma":"Přihlásit se"}
const HX={9:["ohnivy",4,{hlava:"ksiltovka",oci:"slunecni"}],5:["dracek",4,{oci:"hvezdicky"}]},SAT=[["klasik",3,{}],["dracek",4,{}],["zlaty",4,{hlava:"koruna"}],["neon",4,{krk:"retez"}]];
function trida(n){tr=n;volba=0;krok=-1;tema=0;samo=true;try{localStorage.setItem("mm-navrh-trida",tr)}catch{}postav();svet?.oblec(...HX[tr]);svet?.reaguj("pirueta");svet?.vlna(1)}
document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b)return;if(b.matches("[data-nic]"))e.preventDefault();if(b.matches(".logo")){e.preventDefault();jdi(0)}
 const D=b.dataset,i=[...b.parentElement.children].indexOf(b),v=b.parentElement.id;
 if(D.jdi)jdi(+D.jdi);if(D.tr&&+D.tr!==tr)trida(+D.tr);
 if(D.v){volba=+D.v;const ok=volba===UL[tr].ok;if(krok<2)krok=-1;rekni();zm(1);svet?.reaguj(ok?"jasot":"povzbud",ok?"radost":"povzbuzeni");if(ok){svet?.konfety();setTimeout(()=>svet?.vlna(1.2),250)}}
 if(D.kr){krok=+D.kr;rekni();zm(1);svet?.reaguj("poskok")}
 if(D.tema){samo=false;dejT(+D.tema)}
 if(v==="mes"){mesic=i;oznac();zm(3);svet?.reaguj(i===2?"jasot":"poskok");if(i===2)svet?.konfety()}
 if(v==="sat"){$$("#sat button").forEach(x=>x.setAttribute("aria-pressed",x===b));svet?.oblec(...SAT[i]);svet?.reaguj("pirueta");svet?.vlna(1.2);svet?.konfety()}
 if(v==="duk"){duk=i;oznac();zm(5);svet?.reaguj(i?"jasot":"poskok");if(i)svet?.konfety()}
 if(v==="plan"){plan=i;oznac();zm(6);svet?.reaguj("poskok")}
 if(b.matches("[data-reg]"))registrace(true);if(b.matches("[data-prihl]"))registrace(true,true);if(b.id==="prep"){prihl=!prihl;cim=0;souh();$(".rf").scrollTop=0}
 if(D.krok&&!prihl){if(!cim){cim=1;souh();$("#souh").scrollIntoView({block:"center",behavior:"smooth"})}else if(b.id==="vytvor"){$("#form").hidden=true;$("#hotovo").hidden=false;svet?.konfety();svet?.reaguj("radost")}}
 if(b.id==="zavri"||b.id==="zpet2")registrace(false);if(b.id==="zmen"){trida(tr===9?5:9);$("#regT").textContent=tr+". třída"}});
addEventListener("keydown",e=>{if(e.key==="Escape"&&regje)registrace(false)});
if(window.umi3D?.()){try{svet=vytvorSvet($("#svet"),{ostrovy:ostrovy(),oddal:.75});svet.oblec(...HX[tr])}catch(e){console.error(e);svet=null}}
window.__svet=svet;postav();setTimeout(()=>html.classList.add("hotovo"),600);requestAnimationFrame(snimek);
document.fonts?.load('900 330px "DM Sans"').then(()=>document.fonts.ready).then(rozmisti);
let sir=innerWidth,vys=innerHeight,bm=mob();addEventListener("resize",()=>{if(innerWidth!==sir||Math.abs(innerHeight-vys)>130){sir=innerWidth;vys=innerHeight;if(mob()!==bm){bm=mob();svet?.ostrovy(ostrovy())}svet?.velikost();rozmisti()}});
if(location.hash==="#registrace")setTimeout(()=>registrace(true),300);
}
