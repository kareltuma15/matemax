{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],{tvar,znak,vytvorSvet,N}=Svet;
const klid=matchMedia("(prefers-reduced-motion: reduce)").matches,mob=()=>innerWidth<=900;
let tr=9;try{if(localStorage.getItem("mm-navrh-trida")==="5")tr=5}catch{}
const Z="#FFC93C",F="#6A63F0",M="#2E7BE6",T="#12B5C9",K="#FF6B6B",G="#25B36B",B="#FFFFFF",O="#FF9A3D";
const dny=()=>Math.ceil((new Date(2027,3,tr===9?12:14)-new Date().setHours(0,0,0,0))/864e5),pas=()=>new Date()<new Date(2027,0,1)?399:299;
const h2=t=>`<h2>${slova(t)}</h2>`,slova=t=>t.split(" ").map((s,i)=>`<span class="sl"><i style="--i:${i}">${s}</i></span>`).join(" ");
const den=()=>tr===9?"12. dubna":"14. dubna";

// ── tvary ──
const UL={9:{ot:"Tady je 240 kostek. Kolik je 15 % z nich?",m:[24,32,36,40],ok:36,re:{24:"24 je jen 10 %. Ještě kousek chybí.",32:"32 je asi 13 %. Skoro!",36:"Přesně tak! Koukni, proč to vychází.",40:"40 už je moc, to je skoro 17 %."}},
 5:{ot:"Tady je 240 kostek. Kolik je jedna třetina?",m:[40,60,80,120],ok:80,re:{40:"40 je jen šestina. Přidej.",60:"60 je čtvrtina. Skoro!",80:"Přesně tak! Koukni, proč to vychází.",120:"120 je celá polovina."}}};
let volba=0;
function pole(){const S=mob()?12:20,R=N/S;return tvar(i=>{let s,r;const podel=mob()===(tr===5);if(podel){s=Math.floor(i/R);r=i%R}else{r=R-1-Math.floor(i/S);s=i%S}
  const z=i<volba,x=s-(S-1)/2,y=r-(R-1)/2;return[x,z?2.1:.5,y,z?(volba===UL[tr].ok?Z:K):(s+r)%2?"#DCEBFF":"#9FC8F8"]},
  {yaw:mob()?.55:-.5,pitch:mob()?.62:.5,vlna:volba?.12:.75,let:1,hex:{p:mob()?[3.6,1.1,-7.6]:[7.4,1.1,-3.8],s:mob()?1.75:1.5}})}
function veze(f){ // 10 věží po 24 (9. tř.) nebo 3 díly po 80 (5. tř.)
 const m=mob();
 if(tr===9)return tvar(i=>{const v=Math.floor(i/24),j=i%24,y=Math.floor(j/4),a=j%4;let X=m?(v%5-2)*3:(v-4.5)*3,Zz=m?(v<5?1.7:-1.7):0,b=v%2?"#B9B4FF":"#8E88F7",Y=y+.5;
   if(m&&v<5===false)Zz=-1.8;
   if(f>0){if(v===0){b=Z;Zz+=3.4}else if(v===1&&y>2){b=K;Zz+=3.4;Y-=3}else b="#D9D7F5"}
   if(f>1&&(v===0||v===1&&y>2)){const n=v===0?j:24+(j-12);return[n%3-1,Math.floor(n/9)+.5,Math.floor(n%9/3)-1+(m?6.2:5.4),b,1]}
   return[X+a%2-.5,Y,Zz+(a>1?.5:-.5),b,f>1?.72:1]},{yaw:m?.35:-.38,pitch:m?.42:.32,let:f?.25:1,hex:f>1?{p:m?[5,0,6.4]:[4.6,0,5.6],s:1.5}:{p:m?[6.3,0,5]:[13.5,0,4.6],s:m?1.4:1.6}});
 return tvar(i=>{const v=Math.floor(i/80),j=i%80;let X=(v-1)*(m?5:6.4),Zz=0,b=["#B9B4FF","#8E88F7","#A5A0FF"][v];if(f>0){if(v===0){b=Z;Zz=m?5.4:5}else b="#D9D7F5"}
   return[X+j%4-1.5,Math.floor(j/16)+.5,Zz+Math.floor(j%16/4)-1.5,b,1]},{yaw:m?.3:-.35,pitch:.4,let:f?.25:1,hex:{p:f?[m?1.2:0,0,m?7:6.4]:[m?5:11,0,m?6:4],s:1.5}})}
function kvadr(f){const b=[M,T,Z,K],m=mob();return tvar(i=>{const y=Math.floor(i/60),j=i%60,s=j%10,r=Math.floor(j/10);return[s-4.5+(f?(m?0:(y-1.5)*.7):0),y*(f?3.3:1)+.5,r-2.5,b[y]]},{yaw:f?-.5:.62,pitch:f?.24:.42,let:f?.12:1,hex:{p:f?[m?6.6:9.4,0,m?5:4]:[m?3.6:9.6,m?4:0,m?0:3],s:m?1.5:1.7}})}
const DNY=[8,12,10,16,14],BD=[M,K,T,F,G];
function graf(f){return tvar(i=>{let v=0,j=i;while(j>=DNY[v]*4){j-=DNY[v]*4;v++}const y=Math.floor(j/4),a=j%4;let X=(v-2)*3.4,Y=y+.5,b=BD[v],Zz=0;
  if(f&&tr===9){if(y>11){b=Z;let k=0;for(let q=0;q<v;q++)k+=Math.max(0,DNY[q]-12)*4;k+=(y-12)*4+a;const c=k<16?0:2;X=(c-2)*3.4;Y=(c?10:8)+Math.floor((c?k-16:k)/4)+.5}}
  if(f&&tr===5){if(v===3&&y>7){b=Z;X+=mob()?-1.7:1.7;Zz=3.2;Y-=8}else if(v!==3&&v!==0)b="#E7D9A8"}
  return[X+a%2-.5,Y,Zz+(a>1?.5:-.5),b]},{yaw:mob()?-.3:.42,pitch:.2,let:f?.2:1,hex:{p:mob()?[-4,0,4.4]:[-9.6,0,2.4],s:1.6}})}
const kr=(x,b)=>{x.lineWidth=b};
const TEM={9:[["Zlomky","#B93264",x=>zl(x)],["Výrazy","#2468AE","x²"],["Rovnice","#5046CC",x=>{kr(x,70);x.beginPath();x.moveTo(280,150);x.lineTo(620,150);x.moveTo(280,280);x.lineTo(620,280);x.stroke()}],["Geometrie","#15724F",x=>{kr(x,50);x.lineJoin="miter";x.beginPath();x.moveTo(450,45);x.lineTo(690,375);x.lineTo(210,375);x.closePath();x.stroke()}],["Slovní úlohy","#8F5500","%"],["Grafy a logika","#8439A3",x=>[120,220,170,330].forEach((h,i)=>x.fillRect(230+i*115,390-h,84,h))],["Konstrukční úlohy","#33701F",x=>{kr(x,40);x.beginPath();x.arc(450,210,160,0,7);x.moveTo(450,210);x.lineTo(600,120);x.stroke()}],["Úhly","#B0401D",x=>{kr(x,46);x.beginPath();x.moveTo(630,60);x.lineTo(270,370);x.lineTo(690,370);x.stroke();x.lineWidth=30;x.beginPath();x.arc(270,370,190,-.7,0);x.stroke()}],["Souhrnné","#434D70",x=>{x.beginPath();for(let i=0;i<10;i++){const r=i%2?90:205,a=-Math.PI/2+i*Math.PI/5;x.lineTo(450+Math.cos(a)*r,225+Math.sin(a)*r)}x.fill()}]],
 5:[["Počítání s čísly","#2468AE","5+3"],["Jednotky, čas a peníze","#15724F",x=>{kr(x,42);x.beginPath();x.arc(450,210,165,0,7);x.moveTo(450,110);x.lineTo(450,215);x.lineTo(530,250);x.stroke()}],["Slovní úlohy a úvaha","#8F5500","?"],["Zlomky a části celku","#B93264",x=>zl(x)],["Obvod a obsah","#5046CC",x=>{kr(x,48);x.lineJoin="miter";x.strokeRect(240,80,420,260)}],["Tělesa a souměrnost","#8439A3",x=>{kr(x,34);x.strokeRect(260,150,240,230);x.beginPath();x.moveTo(260,150);x.lineTo(370,45);x.lineTo(620,45);x.lineTo(620,270);x.lineTo(500,380);x.moveTo(500,150);x.lineTo(620,45);x.stroke()}],["Rýsování","#33701F",x=>{kr(x,40);x.beginPath();x.arc(450,210,160,0,7);x.moveTo(450,210);x.lineTo(600,120);x.stroke()}],["Grafy, tabulky a vzory","#434D70",x=>[120,220,170,330].forEach((h,i)=>x.fillRect(230+i*115,390-h,84,h))]]};
function zl(x){x.font='900 200px "DM Sans",sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText("1",450,95);x.fillText("2",450,335);x.fillRect(330,196,240,34)}
let tema=0,temaSam=true;
const znT=()=>znak(TEM[tr][tema][2],(x,y,i)=>(i*7)%5?B:Z,{yaw:.28,pitch:.1,hex:null});
function cesta(f){ // hora z pěti schodů, Hexík po ní stoupá
 const m=mob(),st=[[-10,2],[-5,-1.6],[0,1.6],[5,-1.6],[10,1]],V=[1,2,3,4,5],k=[];
 st.forEach(([X,Zz],v)=>{for(let y=0;y<V[v];y++)for(let a=0;a<9;a++)k.push([X+a%3-1,y+.5,Zz+Math.floor(a/3)-1,v<=f?(y===V[v]-1?Z:"#F3A712"):(y===V[v]-1?"#5FD08C":"#2F9E62"),1])});
 for(let v=0;v<4;v++)for(let s=0;s<6;s++)for(let a=0;a<2;a++){const t=(s+.5)/6,[x1,z1]=st[v],[x2,z2]=st[v+1];k.push([x1+1.5+(x2-x1-3)*t,V[v]-.35+t*.8,z1+(z2-z1)*t+a*.8-.4,v<f?Z:B,.62])}
 while(k.length<N){const i=k.length,r=n=>{const q=Math.sin(i*n)*43758.5;return q-Math.floor(q)};k.push([r(12.9)*36-18,8+r(78.2)*7,-7-r(37.7)*8,B,.35+r(5.1)*.75])}
 const [hx,hz]=st[f];return tvar(i=>k[i],{yaw:m?-.35:-.2,pitch:.3,let:f?0:1,vlna:0,hex:{p:[hx,V[f],hz],s:1.25},zaber:m?{s:[hx+.6,V[f]-.6,hz],w:10,h:12.5}:{s:[hx*.5+.6,4.2,0],w:27,h:15}})}
function dum(){const k=[];for(let y=0;y<4;y++)for(let x=0;x<6;x++)for(let z=0;z<5;z++){if(x>0&&x<5&&z>0&&z<4)continue;if(z===4&&x===2&&y<2)continue;const ok=y===2&&z===4&&(x===1||x===4)||y===2&&x===0&&z===2||y===2&&x===5&&z===2;k.push([x-2.5,y+.5,z-2,ok?"#FFF27A":y%2?"#FFB9A3":"#FF9E86"])}
 [7,5,3,1].forEach((w,y)=>{for(let x=0;x<8;x++)for(let z=0;z<w;z++)k.push([x-3.5,4.5+y,z-(w-1)/2,y%2?"#8B7BFF":"#6F5CF2"])});
 for(let y=0;y<3;y++)k.push([2.5,6.5+y,-1.2,"#E8E6FF",.9]);for(let y=0;y<3;y++)k.push([-6.6,y+.5,1.4,"#A5683C"]);
 for(let a=0;a<27;a++)k.push([-6.6+a%3-1,3.5+Math.floor(a/9),1.4+Math.floor(a%9/3)-1,a%4?"#35C27D":"#5FE0A0"]);k.push([-6.6,6.5,1.4,"#FFD84D"]);
 for(let z=0;z<4;z++)k.push([-.5,.12,3.2+z*1.1,"#CFCBFF",.7]);while(k.length<N){const i=k.length;k.push([Math.sin(i*2.4)*11,10+i%4*1.2,-6+Math.cos(i*3)*3,"#FFF6B0",.35])}
 return tvar(i=>k[i],{yaw:mob()?.35:-.42,pitch:.22,vlna:0,hex:{p:mob()?[4.2,0,5]:[3.6,0,6],s:1.85}})}
const tydny=()=>{const H=[4,6,8,11,14,17],b=["#A9CCFF","#8DBBFF","#6FA8FB","#4F93F3","#2E7BE6",Z];return tvar(i=>{let v=0,j=i;while(j>=H[v]*4){j-=H[v]*4;v++}const a=j%4;return[(v-2.5)*2.9+a%2-.5,Math.floor(j/4)+.5,a>1?.5:-.5,b[v]]},{yaw:-.42,pitch:.18,hex:{p:mob()?[-5,0,4]:[-6.5,0,4.4],s:1.6}})};
const nap=(t,b,o={})=>znak(t,b,{yaw:mob()?-.12:-.25,pitch:.12,...o});
const kruh=()=>tvar(i=>{const a=i/N*Math.PI*2*3,r=9.5+Math.sin(i*1.7)*1.6;return[Math.cos(a)*r,(i/N)*15+.8,Math.sin(a)*r,[M,F,K,Z,T,G][i%6],.5+((i*7)%5)*.14]},{toci:.32,pitch:.16,let:1,hex:{p:[0,4.4,0],s:2.3}});
let plan=1;const cenaT=()=>nap([ "0","P","99" ][plan]==="P"?String(pas()):["0","","99"][plan],(x,y,i)=>plan===1?(y%2?Z:O):plan?(y%2?T:M):(y%2?G:"#5FD08C"),{nahore:[.5,plan===1?.085:plan?.1:.13]});
const more=()=>tvar(i=>[(i%20-9.5)*1.7,.5,(Math.floor(i/20)-5.5)*1.7,["#FFFFFF","#D6E8FF","#BFDcff"][i%3]],{pitch:.42,vlna:1.6,hex:null,zaber:{s:[0,2,0],w:20,h:14}});
const konecT=()=>nap(String(dny()),(x,y)=>y%2?B:Z,{nahore:[1,.11]});

// ── sekce ──
const TX={9:{h:"Matika, která se ti složí před očima.",prem:"Všech 9 témat, cvičné testy, odhad bodů a pondělní e-mail rodičům.",free:"Zlomky, výrazy a rovnice, diagnostika všech témat a Hexík s odměnami.",f:"70 minut, 16 úloh, 50 bodů",nov:"Prošli jsme 6 posledních testů CERMAT. Přibylo 135 úloh."},
 5:{h:"Matika, která se ti složí před očima.",prem:"Všech 8 okruhů, odhad bodů a pondělní e-mail rodičům.",free:"Počítání, jednotky a slovní úlohy, diagnostika, cvičný test a Hexík s odměnami.",f:"70 minut, 14 úloh, 50 bodů",nov:"Prošli jsme 8 posledních testů pro páťáky. Přibylo 90 úloh."}};
const f=(a,b,c="")=>`<div class="f">${h2(a)}<p class="lead">${b}</p>${c}</div>`,moz=(id,a,ok)=>`<div class="moz dv" data-dop="${ok}">${a.map(x=>`<button>${x}</button>`).join("")}</div><p class="re" aria-live="polite"></p>`;
const SEK=()=>{const t=TX[tr],U=UL[tr],d=tr===9;return[
 {id:"uvod",bg:["#1B53A6","#0FA0D0"],sv:1,n:1,L:.25,k:()=>[pole()],html:`<div class="h"><div class="hh"><p class="odp">Do přijímaček zbývá <b>${dny()} dní</b></p><h1>${slova(t.h)}</h1><div class="tr"><button data-tr="9">9. třída</button><button data-tr="5">5. třída</button></div><p class="lead">Příprava na přijímačky, ve které matiku vidíš. A hlavně si na ni sáhneš.</p></div><div class="uk" style="margin-top:24px"><p class="ot">${U.ot}</p><div class="moz" id="moz">${U.m.map(x=>`<button data-v="${x}">${x}</button>`).join("")}</div><p class="re" id="re" aria-live="polite">Klepni na odpověď, kostky ti ji ukážou.</p></div></div>`,za:`<svg class="dal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>`},
 {id:"rozklad",bg:["#EFEEFF","#D3D0FF"],n:3,l:1,k:()=>[veze(0),veze(1),veze(2)],html:d?f("Proč? Rozdělíme to.","Deset stejných věží. Celek je 100 %, jedna věž je 10 %.",'<p class="vz">240 : 10 = 24</p>')+f("Jedna věž a půlka.","10 % je 24 kostek. 5 % je polovina z nich, tedy 12.",'<p class="vz">10 % + 5 %</p>')+f("Poslední krok je tvůj.","Kostky jsou u sebe. Kolik jich je?",'<p class="vz">24 + 12 = ?</p>'+moz("a",[34,36],36))
   :f("Proč? Rozdělíme to.","Třetina znamená tři stejné díly. Žádný nesmí být větší.",'<p class="vz">240 : 3</p>')+f("Jeden díl bokem.","To je ta třetina. Zbylé dvě necháme být.",'<p class="vz">1 ze 3 dílů</p>')+f("Poslední krok je tvůj.","Kolik kostek je v jednom díle?",'<p class="vz">240 : 3 = ?</p>'+moz("a",[80,70],80))},
 {id:"objem",bg:["#0B5F78","#0E8E9E"],sv:1,n:2,k:()=>[kvadr(0),kvadr(1)],html:f("Objem bez vzorečku.","Těleso má 10 kostek na délku, 6 na šířku a 4 na výšku.")+f("Rozlož ho na vrstvy.","V jedné je 10 · 6 = 60 kostek. Vrstvy jsou čtyři.",'<p class="vz"><span id="poc">0</span> kostek</p>')},
 {id:"graf",bg:["#FFE08A","#FFC94D"],n:2,l:1,k:()=>[graf(0),graf(1)],html:f("Graf, na který si sáhneš.","Pět dní, pět věží. Čteš výšku, ne tabulku.")+(d?f("Průměr? Srovnej věže.","Vyšší dají nižším, až jsou všechny stejné.",'<p class="vz">240 : 5 = 48</p>'):f("O kolik víc?","Ve čtvrtek je o tenhle kousek víc než v pondělí.",'<p class="vz">64 − 32 = 32</p>'))},
 {id:"temata",bg:[TEM[tr][0][1],TEM[tr][0][1]],sv:1,n:1,k:()=>[znT()],html:`<div>${h2(d?"Všech 9 témat z testu.":"Všech 8 okruhů z testu.")}<p class="lead up">${d?"Přes 1 300 úloh ve třech úrovních. Nejtěžší je jako skutečný test.":"Tři úrovně. Nejtěžší je jako skutečný test."}</p><div class="tem up" id="tem">${TEM[tr].map((x,i)=>`<button data-tema="${i}" aria-pressed="${!i}">${x[0]}</button>`).join("")}</div></div>`},
 {id:"cesta",bg:["#8FDDF2","#E4F9FF"],n:5,L:.36,l:1,k:()=>[0,1,2,3,4].map(cesta),html:f("Dnes zjistíš, co umíš.","Krátká diagnostika najde slabá místa a sestaví ti plán.")+f("Deset minut denně.","Příklady přesně na to, co ti zatím nejde.")+f("Cvičný test na čas.","Úlohy jako u přijímaček a odhad bodů z 50.")+f("9. ledna test nanečisto.",`Píšeš ho doma. ${t.f}. 199 Kč, výsledek přijde rodičům e-mailem.`)+f(`${den()} už jdeš na jistotu.`,"Úlohy znáš. Jdeš si jen pro body.")},
 {id:"hra",bg:["#14123F","#38227A"],sv:1,n:1,k:()=>[dum()],html:`<div>${h2("Za správné příklady odměny.")}<p class="lead up">Domečky, truhly a obleky pro Hexíka. Krystaly jsou jen za správné odpovědi, za peníze se nekupují.</p><div class="sat up" id="sat"><button>Klasik</button><button>Drak</button><button>Král</button><button>Neon</button></div></div>`},
 {id:"rodice",bg:["#FFFFFF","#D9E9FF"],n:2,l:1,k:()=>[tydny(),nap("25/25",(x,y)=>x<-2?Z:x>2?M:F,{nahore:[.5,.075]})],html:`<div class="f">${h2("Rodiče vidí, že to roste.")}<p class="lead">Každé pondělí e-mail s odhadem bodů a jednou věcí k dotažení. V Premium.</p><div class="mail"><h3>Ema, tento týden <span style="font-weight:500">(ukázka)</span></h3><div class="cis"><p><b data-do="5">5</b>dní tréninku</p><p><b data-do="78" data-j=" %">78 %</b>správně</p><p><b data-do="31">31</b>bodů z 50</p></div></div></div>`+f("Loni přijali všech 25.","5 páťáků na gymnázium a 20 deváťáků na střední školu. Úlohy skládám podle skutečných testů CERMAT.",'<p class="lead"><b>Ing. Karel Tůma</b>, 10 let praxe, přes 200 žáků</p>')},
 {id:"novinky",bg:["#FF8F6B","#FFC1A1"],n:3,L:.36,k:()=>[kruh(),kruh(),kruh()],html:`<div>${h2("Co je nového")}<ul class="bal up" id="bal"><li style="--r:-2"><strong>Nápověda</strong><h3>Hexík ti příklad nakreslí</h3><p>Dílky, šipky, závorky. Krok za krokem.</p></li><li style="--r:2"><strong>Obsah</strong><h3>Úlohy podle skutečných testů</h3><p>${t.nov}</p></li><li style="--r:-1"><strong>Sobota 9. ledna</strong><h3>Test nanečisto online</h3><p>Vytiskneš, vyplníš, vyfotíš. Opraví ho Karel Tůma.</p></li></ul></div>`},
 {id:"cena",bg:["#DAD8FF","#F3F2FF"],n:1,l:1,k:()=>[cenaT()],html:`<div>${h2("Začni zdarma. Naplno až do přijímaček.")}<div class="pl up" id="plan"><button>Zdarma</button><button>Pas do přijímaček</button><button>Měsíčně</button></div><div class="pop" id="pop"></div></div>`},
 {id:"otazky",bg:["#CDE6FF","#8CC4F5"],vol:1,k:()=>[more()],html:`<div class="faq">${h2("Na co se rodiče ptají")}<details><summary>Musím zadávat kartu?</summary><p>Ne. Účet zdarma je bez karty.</p></details><details><summary>Nebude to jen hra?</summary><p>Krystaly dostane dítě jen za správně vyřešené příklady, za čas ani klikání nic.</p></details><details><summary>Kolik času denně to zabere?</summary><p>Stačí 10 minut. Pravidelnost je důležitější než dlouhé sezení jednou za týden.</p></details><details><summary>Jak to souvisí s testy nanečisto?</summary><p>Test ukáže, jak na tom dítě je v reálných podmínkách. MateMax pak trénuje přesně to, co v testu nešlo.</p></details></div>`},
 {id:"konec",bg:["#1B53A6","#0E2F66"],sv:1,n:1,L:.05,k:()=>[konecT()],html:`<div>${h2(`${dny()} dní je akorát dost.`)}<p class="lead up">Účet je zdarma a bez karty.</p><p class="up" style="margin-top:22px"><button class="tl go" data-reg>Vytvořit účet zdarma</button></p></div>`}]};

let sek=[],klice=[],svet=null,start=[];
function postav(){
 sek=SEK();
 $("#main").innerHTML=sek.map(s=>s.vol?`<section id="${s.id}">${s.html}</section>`:`<section id="${s.id}" class="${s.sv?"sv":""}" style="height:calc(100vh + ${Math.round(s.n*(s.L??.4)*100)}vh)"><div class="pin ${s.l?"l":""}">${s.id==="uvod"?s.html+'<div class="svet"></div>'+(s.za||""):`<div class="txt ${s.html.startsWith('<div class="f"')?"faze":""}">${s.html}</div><div class="svet"></div>`}</div></section>`).join("");
 $$("[data-tr]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tr===tr));$("#tr");planuj();rozmisti();zmenaSnimku=-1}
let zmenaSnimku=-1;
function rozmisti(){
 if(!sek.length)return;const vh=innerHeight,W=innerWidth,cv=$("#svet").clientHeight||vh;klice=[];start=[];const pop=[],P=$("#popisky");P.innerHTML="";
 const p=(s,m,t,pos,c="")=>{const el=document.createElement("b");el.innerHTML=t;el.className=c;P.append(el);pop.push({el,k:start[s]+m,p:pos})};
 sek.forEach((s,i)=>{const e=$("#"+s.id),T=e.offsetTop,H=e.offsetHeight,ks=s.k();start[i]=klice.length;s.T=T;s.H=H;s.D=H-vh;const n=ks.length,L=s.D/n;
  let ram={x:0,y:0,w:1,h:1};const v=e.querySelector(".svet");if(v){const a=v.getBoundingClientRect(),b=e.querySelector(".pin").getBoundingClientRect();ram={x:(a.left-b.left)/W,y:(a.top-b.top)/cv,w:a.width/W,h:a.height/cv}}
  ks.forEach((k,m)=>klice.push({...k,ram,od:s.vol?T-vh*.25:m?T+m*L+L*.32:T-vh*.12,do:s.vol?T+H-vh*.75:m<n-1?T+(m+1)*L-L*.12:T+s.D+vh*.12}))});
 const j=id=>sek.findIndex(s=>s.id===id),m=mob();
 if(tr===9){p(j("rozklad"),0,"10 % = 24",m?[-6,7.1,1.7]:[-13.5,7.2,0]);p(j("rozklad"),1,"24",m?[-6,7,5.2]:[-13.5,7.2,3.4],"z");p(j("rozklad"),1,"12",m?[-3,4.1,5.2]:[-10.5,4.2,3.4],"f")}
 else{[-1,0,1].forEach(v=>p(j("rozklad"),0,"?",[v*(m?5:6.4),6.2,0]));p(j("rozklad"),1,"třetina",[m?-5:-6.4,6.2,m?5.4:5],"z")}
 p(j("objem"),0,"10",[0,.2,4.2]);p(j("objem"),0,"6",[5.9,.2,.6]);p(j("objem"),0,"4",[-5.9,2,3]);[1,2,3,4].forEach(q=>p(j("objem"),1,String(q*60),[m?-4.5:-7+(q-2.5)*.7,(q-1)*3.3+.6,m?4:3],q>3?"z":""));
 DNY.forEach((h,v)=>p(j("graf"),0,`${["Po","Út","St","Čt","Pá"][v]} ${h*4}`,[(v-2)*3.4,h+1.2,0]));
 if(tr===9)DNY.forEach((h,v)=>p(j("graf"),1,"48",[(v-2)*3.4,13.2,0],"z"));else p(j("graf"),1,"o 32 víc",[3.4+(m?-1.7:1.7),9.2,3.2],"z");
 p(j("rodice"),0,"1. týden",[-7.25,5.2,0]);p(j("rodice"),0,"6. týden",[7.25,18.2,0],"z");
 if(svet){svet.nastav(klice);svet.popisky(pop)}}
const kl=id=>start[sek.findIndex(s=>s.id===id)];

// ── posun stránky řídí barvy, texty a čísla ──
function snimek(){
 const y=scrollY,vh=innerHeight;if(sek.length){
  let i=0;while(i<sek.length-1&&y>=sek[i+1].T-vh)i++;const a=sek[Math.max(0,i-1)],b=sek[i],t=i?Math.max(0,Math.min(1,((y-(b.T-vh))/vh-.25)/.5)):1;
  $("#pozadi").style.cssText=`--a:${a.bg[0]};--b:${a.bg[1]}`;$("#pozadi2").style.cssText=`--a:${b.bg[0]};--b:${b.bg[1]};clip-path:circle(${(t*t*(3-2*t)*125).toFixed(1)}vmax at ${i%2?82:18}% 104%)`;
  $("header").style.setProperty("--cesta",y/(document.documentElement.scrollHeight-vh));
  sek.forEach((s,k)=>{const e=$("#"+s.id),q=(y-s.T)/vh,je=q>-.45&&y<(s.vol?s.T+s.H-vh*.45:s.T+s.D+vh*.27);if(s.vol){e.classList.toggle("je",je);return}
   e.classList.toggle("je",je);const F=e.querySelectorAll(".faze>.f");if(F.length){const m=Math.max(0,Math.min(F.length-1,Math.floor((y-s.T)/(s.D/F.length)+.06)));F.forEach((x,z)=>{const on=je&&z===m;if(on&&!x.classList.contains("je"))prisel(s.id,z,x);x.classList.toggle("je",on)})}
   if(s.id==="novinky"){const m=Math.floor((y-s.T)/(s.D/3)+.1);$$("#bal li").forEach((x,z)=>x.classList.toggle("je",je&&z<=Math.max(0,m)))}});
  $("#dole").classList.toggle("je",y>vh*.6&&y<sek.at(-1).T-vh*.4);
 }
 requestAnimationFrame(snimek)}
function pocitej(el,cil,j="",od=0,ms=1100){const s=performance.now();const k=t=>{const p=Math.min(1,(t-s)/ms);el.textContent=Math.round(od+(cil-od)*(1-(1-p)**3))+j;if(p<1)requestAnimationFrame(k)};klid?el.textContent=cil+j:requestAnimationFrame(k)}
function prisel(id,m,x){
 if(id==="objem"&&m===1){const e=$("#poc");if(klid)e.textContent=240;else[60,120,180,240].forEach((v,i)=>setTimeout(()=>{e.textContent=v},350+i*330))}
 if(id==="rodice"&&!m)x.querySelectorAll("[data-do]").forEach(b=>pocitej(b,+b.dataset.do,b.dataset.j||""));
 if(id==="rodice"&&m||id==="cesta"&&m===4){svet?.konfety();svet?.reaguj("jasot")}
 else if(id==="cesta"||id==="graf")svet?.reaguj("poskok")}

// ── klepnutí ──
const HX={9:["ohnivy",4,{hlava:"ksiltovka",oci:"slunecni"}],5:["dracek",4,{oci:"hvezdicky"}]},SAT=[["klasik",3,{}],["dracek",4,{}],["zlaty",4,{hlava:"koruna"}],["neon",4,{krk:"retez"}]];
function planuj(){$$("#plan button").forEach((b,i)=>b.setAttribute("aria-pressed",i===plan));const t=TX[tr],p=pas();
 $("#pop").innerHTML=[`<p class="lead"><b>0 Kč.</b> ${t.free}</p>`,`<p class="lead"><b>${p} Kč jednou.</b> Platí do 30. 4. 2027 a samo se neprodlouží. ${t.prem}</p><p class="lead" style="font-size:16px">${p===299?"Měsíčně by leden až duben stál 396 Kč.":"Od 1. ledna bude za 299 Kč."}</p>`,`<p class="lead"><b>99 Kč za měsíc.</b> Totéž co Pas, zrušíš kdykoli.</p>`][plan]+`<p style="margin-top:18px"><button class="tl" data-reg>${["Začít zdarma","Chci Pas","Vyzkoušet měsíc"][plan]}</button></p>`}
function dejTema(i){tema=i;$$("[data-tema]").forEach((b,j)=>{b.setAttribute("aria-pressed",j===i);if(j===i&&mob())$("#tem").scrollTo({left:b.offsetLeft-60,behavior:klid?"auto":"smooth"})});const s=sek.find(x=>x.id==="temata");s.bg=[TEM[tr][i][1],TEM[tr][i][1]];svet?.zmen(kl("temata"),znT())}
setInterval(()=>{const e=$("#temata");if(temaSam&&!klid&&!document.hidden&&e?.classList.contains("je"))dejTema((tema+1)%TEM[tr].length)},2600);
setInterval(()=>{if(!klid&&!document.hidden&&scrollY<80&&!volba&&!regje){svet?.vlna(.8);svet?.reaguj("mavani")}},5200);
let regje=false,cim=0,odreg=0;
function registrace(j){regje=j;document.body.classList.toggle("r",j);$("#reg").classList.toggle("je",j);$("#form").hidden=false;$("#hotovo").hidden=true;cim=0;souh();$("#regT").textContent=tr+". třída";
 if(j){const r=$("#regs").getBoundingClientRect(),cv=$("#svet").clientHeight;svet?.vynut({...tvar(i=>{const a=i*2.39996,r=7.6+(i%7)*.5,y=(i/N)*13+.6;return[Math.cos(a)*r,y,Math.sin(a)*r,[Z,F,T,K,B][i%5],.45+(i%4)*.13]},{toci:.4,pitch:.14,hex:{p:[0,3.4,0],s:3}}),od:0,do:0,ram:{x:0,y:0,w:r.width/innerWidth,h:r.height/cv}});svet?.reaguj("mavani");$("#zavri").focus({preventScroll:true})}else svet?.vynut(null)}
function souh(){$("#souh").classList.toggle("ted",!!cim);$("#souhT").textContent=cim?"Poslední věc: než účet vytvoříme, potřebujeme tvůj souhlas s":"Před vytvořením účtu se tě zeptáme na souhlas s";$("#vytvor").textContent=cim?"Souhlasím a vytvořit účet":"Vytvořit účet"}
function trida(n){tr=n;volba=0;tema=0;temaSam=true;try{localStorage.setItem("mm-navrh-trida",tr)}catch{}const y=scrollY;postav();scrollTo({top:y,behavior:"instant"});svet?.oblec(...HX[tr]);svet?.reaguj("pirueta");svet?.vlna(1.1)}
document.addEventListener("click",e=>{
 const b=e.target.closest("button,a");if(!b)return;if(b.matches("[data-nic]"))e.preventDefault();
 if(b.dataset.tr&&+b.dataset.tr!==tr)trida(+b.dataset.tr);
 if(b.dataset.v){volba=+b.dataset.v;const ok=volba===UL[tr].ok;$$("#moz button").forEach(x=>x.className=x===b?(ok?"ok":"ne"):"");$("#re").textContent=UL[tr].re[volba];svet?.zmen(0,pole());svet?.reaguj(ok?"jasot":"povzbud",ok?"radost":"povzbuzeni");if(ok){svet?.konfety();setTimeout(()=>svet?.vlna(1.2),250);setTimeout(()=>{if(scrollY<60&&volba===UL[tr].ok&&!regje)scrollTo({top:$("#rozklad").offsetTop+4,behavior:klid?"auto":"smooth"})},2600)}}
 const dp=b.closest("[data-dop]");if(dp){const ok=b.textContent===dp.dataset.dop;b.className=ok?"ok":"ne";dp.nextElementSibling.textContent=ok?`${dp.dataset.dop}! A máš to.`:"Zkus to ještě přepočítat.";svet?.reaguj(ok?"radost":"povzbud",ok?"radost":"povzbuzeni");if(ok){svet?.konfety();svet?.vlna(1.3)}}
 if(b.dataset.tema){temaSam=false;dejTema(+b.dataset.tema)}
 if(b.parentElement.id==="sat"){const i=[...b.parentElement.children].indexOf(b);$$("#sat button").forEach(x=>x.setAttribute("aria-pressed",x===b));svet?.oblec(...SAT[i]);svet?.reaguj("pirueta");svet?.vlna(1.2);svet?.konfety()}
 if(b.parentElement.id==="plan"){plan=[...b.parentElement.children].indexOf(b);planuj();svet?.zmen(kl("cena"),cenaT());svet?.reaguj("poskok")}
 if(b.matches("[data-reg]"))registrace(true);
 if(b.dataset.krok){if(!cim){cim=1;souh();$("#souh").scrollIntoView({block:"center",behavior:"smooth"})}else if(b.id==="vytvor"){$("#form").hidden=true;$("#hotovo").hidden=false;svet?.konfety();svet?.reaguj("radost")}}
 if(b.id==="zavri"||b.id==="zpet2")registrace(false);
 if(b.id==="zmen"){trida(tr===9?5:9);$("#regT").textContent=tr+". třída"}
});
addEventListener("keydown",e=>{if(e.key==="Escape"&&regje)registrace(false)});
addEventListener("pointermove",e=>{document.documentElement.style.setProperty("--mx",(e.clientX/innerWidth*2-1).toFixed(3));document.documentElement.style.setProperty("--my",(1-e.clientY/innerHeight*2).toFixed(3))},{passive:true});
if(window.umi3D?.()){try{svet=vytvorSvet($("#svet"));svet.oblec(...HX[tr])}catch(e){console.error(e);svet=null}}
window.__svet=svet;
postav();requestAnimationFrame(snimek);
document.fonts?.load('900 330px "DM Sans"').then(()=>document.fonts.ready).then(rozmisti);
let sir=innerWidth,vys=innerHeight;addEventListener("resize",()=>{if(innerWidth!==sir||Math.abs(innerHeight-vys)>130){sir=innerWidth;vys=innerHeight;svet?.velikost();rozmisti()}});
if(location.hash)setTimeout(()=>location.hash==="#registrace"?registrace(true):$(location.hash)?.scrollIntoView(),300);
}
