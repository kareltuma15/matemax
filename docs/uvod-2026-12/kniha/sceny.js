// Papírové vystřihovánky: nula je dole uprostřed dílu, nahoru je záporné y.
window.Sceny=(()=>{
const I="#14213D",Z="#FFC530",R="#FF5C4D",G="#1FA971",M="#2F6BFF",F="#7A4DFF",P="#FF7DB0",S="#8AD4FF",W="#FFFFFF",FT='"Bricolage Grotesque","DM Sans",sans-serif';
const ob=(c,x,y,w,h,r,b)=>{c.fillStyle=b;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()},kr=(c,x,y,r,b)=>{c.fillStyle=b;c.beginPath();c.arc(x,y,r,0,7);c.fill()},mn=(c,b,...p)=>{c.fillStyle=b;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()},car=(c,b,w,...p)=>{c.strokeStyle=b;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()};
const tx=(c,t,x,y,v,b=I,max)=>{c.font=`800 ${v}px ${FT}`;const w=c.measureText(t).width;if(max&&w>max)c.font=`800 ${v*max/w}px ${FT}`;c.fillStyle=b;c.fillText(t,x,y)};
/** velký vystřižený nápis se spodní barevnou hranou */
const nap=(c,t,x,y,v,b,h,max)=>{tx(c,t,x,y+v*.045,v,h,max);tx(c,t,x,y-v*.02,v,b,max)};
const strom=(b1,b2)=>(c,w,h)=>{ob(c,-.14,-h*.45,.28,h*.45,.05,"#A8643A");kr(c,0,-h*.62,w*.46,b1);kr(c,-w*.13,-h*.7,w*.26,b2)};
const smrk=(b1,b2)=>(c,w,h)=>{ob(c,-.13,-.5,.26,.5,.03,"#A8643A");for(let i=0;i<3;i++){const y=-.4-i*h*.26;mn(c,i%2?b2:b1,-w*(.48-i*.09),y,w*(.48-i*.09),y,0,y-h*.42)}};
const mrak=(c,w,h)=>{c.fillStyle=W;for(const[x,y,r]of[[-.3,.12,.26],[0,-.06,.36],[.3,.1,.28]])kr(c,x*w,y*h,r*h*1.25,"#EAF4FF");ob(c,-w*.45,h*.05,w*.9,h*.36,h*.18,"#EAF4FF")};
const karta=(t,b=W,i=I)=>(c,w,h)=>{ob(c,-w/2,-h,w,h,.25,b);tx(c,t,0,-h*.48,h*.56,i,w*.86)};
const krystal=(b1,b2,b3)=>(c,w,h)=>{mn(c,b1,-w/2,-h*.65,-w*.25,-h,w*.25,-h,w/2,-h*.65,0,0);mn(c,b2,-w*.2,-h*.65,0,-h,w*.2,-h*.65,0,0);mn(c,b3,-w/2,-h*.65,-w*.25,-h,-w*.2,-h*.65)};
const D=(o,kresli)=>({...o,kresli});
const cesta=(c,b="#FFE3A3")=>{c.strokeStyle=b;c.lineWidth=1.5;const p=()=>{c.beginPath();c.moveTo(-.6,4.9);c.bezierCurveTo(-1.2,2.6,3.6,3.2,2.4,1.2);c.bezierCurveTo(1.6,-.2,3.4,-.4,4.2,-1);c.stroke()};p();c.strokeStyle=W;c.lineWidth=.12;c.setLineDash([.35,.35]);p();c.setLineDash([])};

// ── 0: cesta k přijímačkám ──
const uvod=(t,dny)=>({yaw:.06,pitch:.5,hex:{p:[-.7,0,2.7],s:.92},tisk:c=>{cesta(c);kr(c,-4.6,2.6,1.5,"#D6F5E3");kr(c,5.6,2.9,1.1,"#D6F5E3")},dily:[
 D({x:-4.3,z:-3.7,y:5.1,w:2.7,h:2.7,volny:true,toc:.25,zp:.5},c=>{for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);mn(c,i%2?"#FF9E2C":Z,-.26,-.8,.26,-.8,0,-1.35);c.restore()}kr(c,0,0,.86,Z)}),
 D({x:0,z:-3.6,w:13.2,h:4.5,zp:.1},(c,w)=>{mn(c,F,-6.6,0,-3.7,-3.7,-.9,0);mn(c,M,-2.6,0,1.1,-4.5,4.9,0);mn(c,"#9A78FF",2,0,4.7,-3.3,6.6,-1.1,6.6,0);mn(c,W,1.1,-4.5,.2,-3.4,.7,-3.1,1.1,-3.5,1.6,-3,2,-3.4);mn(c,W,-3.7,-3.7,-4.35,-2.88,-3.7,-3,-3.1,-2.85);mn(c,W,4.7,-3.3,4.1,-2.6,4.7,-2.75,5.2,-2.62)}),
 D({x:-2.9,z:-2.9,y:4.5,w:2.4,h:1.2,volny:true,pluje:.5,zp:.6},mrak),D({x:5.2,z:-3.1,y:5.3,w:2,h:1,volny:true,pluje:.6,zp:.7},mrak),
 D({x:0,z:-2.3,w:13.6,h:2.3,zp:.2},c=>{c.fillStyle="#46C98B";c.beginPath();c.moveTo(-6.8,0);c.lineTo(-6.8,-1.5);c.bezierCurveTo(-4,-3,-2.4,-1,0,-1.4);c.bezierCurveTo(2.2,-1.8,4,-2.9,6.8,-1.6);c.lineTo(6.8,0);c.fill()}),
 D({x:4.1,z:-1.3,w:3.7,h:3.5,zp:.36},(c,w)=>{car(c,I,.07,0,-3,0,-3.5);mn(c,R,0,-3.5,.62,-3.32,0,-3.12);mn(c,"#E2483A",-1,-2.2,0,-3.05,1,-2.2);ob(c,-1.85,-1.9,3.7,1.9,.05,"#FFE1A0");ob(c,-.95,-2.25,1.9,2.25,.04,"#FFD074");mn(c,R,-1.85,-1.9,-1.6,-2.2,-.95,-2.2,-.95,-1.9);mn(c,R,1.85,-1.9,1.6,-2.2,.95,-2.2,.95,-1.9);ob(c,-.9,-1.95,1.8,.42,.06,W);tx(c,t===9?"STŘEDNÍ ŠKOLA":"GYMNÁZIUM",0,-1.73,.25,I,1.6);ob(c,-.32,-.95,.64,.95,[.32,.32,0,0],"#8A4B2A");for(const x of[-1.55,1.15])for(const y of[-1.55,-.8])ob(c,x,y,.42,.5,.05,M);for(const x of[-.75,.45])ob(c,x,-1.35,.3,.4,.05,M)}),
 D({x:-5.6,z:-1.2,w:1.5,h:2.5,zp:.3},strom("#1FA971","#46C98B")),D({x:-4.2,z:-.5,w:1.2,h:2,zp:.4},smrk("#14805A","#1FA971")),D({x:1.7,z:-1.5,w:1,h:1.7,zp:.42},smrk("#14805A","#1FA971")),D({x:6.4,z:.1,w:1.1,h:1.9,zp:.46},strom("#1FA971","#46C98B")),
 D({x:-4.3,z:1.9,w:2.9,h:2.1,zp:.55},c=>{ob(c,-.13,-1.1,.26,1.1,.04,"#A8643A");mn(c,Z,-1.4,-2.1,.95,-2.1,1.45,-1.5,.95,-.9,-1.4,-.9);tx(c,dny+" dní",-.12,-1.62,.66,I);tx(c,"do přijímaček",-.12,-1.12,.27,I)}),
 D({x:4.9,z:2.9,w:1.7,h:.75,zp:.6},c=>{kr(c,-.4,-.25,.38,"#46C98B");kr(c,.35,-.2,.42,"#1FA971");kr(c,0,-.4,.34,"#46C98B");ob(c,-.8,-.2,1.6,.2,.1,"#1FA971");kr(c,-.4,-.4,.1,P);kr(c,.3,-.35,.1,Z);kr(c,.05,-.6,.1,R)})]});

// ── 1: příklad, 240 čtverečků ──
const blok=(s,r,b1,b2,t)=>(c,w,h)=>{const a=w/s;ob(c,-w/2,-h,w,h,.06,b1);for(let y=0;y<r;y++)for(let x=0;x<s;x++)ob(c,-w/2+x*a+a*.09,-(y+1)*a+a*.09,a*.82,a*.82,a*.16,b2);if(t){ob(c,-w*.47,-h*.64,w*.94,h*.27,.1,W);tx(c,t,0,-h*.5,h*.2,I,w*.86)}};
const priklad=t=>({yaw:-.05,pitch:.5,hex:{p:[5.5,0,2.9],s:.82},tisk:c=>{ob(c,-6.7,.2,13.4,.16,.08,"#8FB0EE")},dily:[...(t===9?Array.from({length:10},(_,i)=>D({id:"b"+i,x:-5.85+1.3*i,z:-1.5,w:1.12,h:1.68*1.6,zp:.04*i},blok(4,9.6,M,"#7FA8FF","10 %"))):[0,1,2].map(i=>D({id:"b"+i,x:-4.4+4.4*i,z:-1.5,w:4,h:3.2,zp:.1*i},blok(10,8,M,"#7FA8FF")))),
 ...(t===9?[D({id:"b1p",x:-4.55,z:-1.5,w:1.12,h:1.344,on:false},blok(4,4.8,"#C3D3F5","#E6EDFC")),D({id:"pul",x:-4.1,z:1,w:1.12,h:1.344,on:false},blok(4,4.8,R,"#FF9A8F","5 %"))]:[]),
 D({id:"pruh",x:-6.5,z:.35,w:13,h:.55,vlevo:true,on:false,sx:.1},(c,w,h)=>ob(c,-w/2,-h,w,h,.05,R)),D({id:"pruhok",x:-6.5,z:.35,w:13,h:.55,vlevo:true,on:false,sx:.1},(c,w,h)=>ob(c,-w/2,-h,w,h,.05,Z)),D({id:"vlajka",x:0,z:.75,w:1.5,h:1.5,on:false},()=>{}),
 D({id:"karta",x:-.4,z:2.7,w:5.2,h:1.35,zp:.5},karta("celek je 240",Z))]});

// ── 2: témata ──
const TEM={kruzitko:c=>{c.strokeStyle=M;c.lineWidth=.22;c.beginPath();c.arc(-.9,-.5,2.6,-1.25,-.12);c.stroke();car(c,I,.4,.1,-4.3,-1,-.5);car(c,R,.4,.1,-4.3,1.7,-.7);mn(c,Z,1.5,-.95,1.9,-.65,1.75,-.1);mn(c,"#98A5C6",-1.2,-.6,-.8,-.5,-1.12,0);kr(c,.1,-4.3,.5,Z);kr(c,.1,-4.3,.2,I)},
 zlomek:c=>{nap(c,"1",0,-3.85,2.3,M,"#1A3FB0");ob(c,-1.7,-2.62,3.4,.34,.17,R);nap(c,"2",0,-1.15,2.3,M,"#1A3FB0")},graf:c=>{[[1.6,S],[2.8,M],[2.1,F],[3.9,R]].forEach(([h,b],i)=>ob(c,-2.9+i*1.5,-h-.25,1.15,h,.08,b));car(c,I,.16,-3.3,-4.7,-3.3,-.2,3.3,-.2)},
 bublina:c=>{ob(c,-3.1,-4.8,6.2,3.6,.9,P);mn(c,P,-1.6,-1.4,-.2,-1.4,-1.7,-.1);nap(c,"?",0,-2.95,3,W,"#D94C86")}};
const TEMATA={9:[["Zlomky",TEM.zlomek],["Výrazy",c=>nap(c,"x²",0,-2.4,4.6,F,"#4F2AC4",6.6)],["Rovnice",c=>{car(c,I,.26,0,-3.9,0,-.4);ob(c,-1.2,-.4,2.4,.4,.15,I);car(c,I,.22,-2.6,-3.8,2.6,-3.8);kr(c,0,-3.9,.3,Z);for(const s of[-1,1]){car(c,I,.08,s*2.6,-3.8,s*2.6-1,-2.1);car(c,I,.08,s*2.6,-3.8,s*2.6+1,-2.1);c.fillStyle=M;c.beginPath();c.arc(s*2.6,-2.1,1.15,0,Math.PI);c.fill()}ob(c,-3.25,-3.25,1.3,1.1,.12,R);tx(c,"x",-2.6,-2.75,1,W);ob(c,1.95,-3.25,1.3,1.1,.12,Z);tx(c,"5",2.6,-2.68,.9,I)}],["Geometrie",c=>{mn(c,G,-3,-.5,3,-.5,-3,-4.8);mn(c,"#7FE0B4",-2.3,-1.1,1,-1.1,-2.3,-3.5);c.strokeStyle=W;c.lineWidth=.12;c.strokeRect(-3,-1.1,.6,.6);tx(c,"c",.55,-3.1,.9,I);tx(c,"a",-3.4,-2.6,.8,I);tx(c,"b",0,-.02,.7,I)}],["Slovní úlohy",TEM.bublina],["Grafy a logika",TEM.graf],["Konstrukční úlohy",TEM.kruzitko],["Úhly",c=>{c.fillStyle="#FFE3A3";c.beginPath();c.moveTo(-2.7,-.4);c.arc(-2.7,-.4,3.2,-.86,0);c.fill();car(c,M,.34,.9,-4.5,-2.7,-.4,3.2,-.4);tx(c,"α",-.7,-1.25,1.2,R)}],["Souhrnné",c=>{c.fillStyle=Z;c.beginPath();for(let i=0;i<10;i++){const r=i%2?1.2:2.5,a=-Math.PI/2+i*Math.PI/5;c.lineTo(Math.cos(a)*r,-2.35+Math.sin(a)*r)}c.fill();tx(c,"M²",.05,-2.15,1.2,I)}]],
 5:[["Počítání s čísly",c=>nap(c,"5+3",0,-2.4,3.7,F,"#4F2AC4",6.8)],["Jednotky, čas a peníze",c=>{kr(c,0,-2.4,2.35,R);kr(c,0,-2.4,1.95,W);for(let i=0;i<12;i++){const a=i*Math.PI/6;kr(c,Math.cos(a)*1.6,-2.4+Math.sin(a)*1.6,i%3?.07:.14,I)}car(c,I,.22,0,-3.7,0,-2.4,.95,-1.9);kr(c,0,-2.4,.2,Z)}],["Slovní úlohy a úvaha",TEM.bublina],["Zlomky a části celku",TEM.zlomek],["Obvod a obsah",c=>{ob(c,-3,-4.3,6,3.6,.05,"#7FE0B4");c.strokeStyle=W;c.lineWidth=.06;for(let i=1;i<5;i++)car(c,W,.06,-3+i*1.2,-4.3,-3+i*1.2,-.7);for(let i=1;i<3;i++)car(c,W,.06,-3,-4.3+i*1.2,3,-4.3+i*1.2);c.strokeStyle=G;c.lineWidth=.22;c.strokeRect(-3,-4.3,6,3.6);tx(c,"5 cm",0,-.28,.62,I);tx(c,"3",3.4,-2.5,.7,I)}],["Tělesa a souměrnost",c=>{mn(c,S,-2.2,-3.6,0,-4.8,2.2,-3.6,0,-2.4);mn(c,M,-2.2,-3.6,0,-2.4,0,-.1,-2.2,-1.3);mn(c,F,2.2,-3.6,0,-2.4,0,-.1,2.2,-1.3)}],["Rýsování",TEM.kruzitko],["Grafy, tabulky a vzory",TEM.graf]]};
const temata=(t,i)=>({yaw:.08,pitch:.46,hex:{p:[4.5,0,2.6],s:.95},tisk:c=>{c.strokeStyle="#B9CDF2";c.lineWidth=.08;c.beginPath();c.arc(0,-.4,3.9,0,7);c.stroke()},dily:[
 D({x:-5.7,z:-2.2,w:1,h:4.9,zp:.1},c=>{mn(c,"#F7D9B0",-.5,-3.9,.5,-3.9,0,-4.9);mn(c,I,-.17,-4.56,.17,-4.56,0,-4.9);ob(c,-.5,-3.9,1,3.4,0,Z);ob(c,-.17,-3.9,.34,3.4,0,"#FFDD80");ob(c,-.5,-.9,1,.3,0,"#C4CBE0");ob(c,-.5,-.62,1,.62,[0,0,.2,.2],P)}),
 D({x:5.8,z:-2.4,w:1.1,h:4.6,zp:.18},c=>{ob(c,-.55,-4.6,1.1,4.6,.1,S);for(let k=0;k<16;k++)car(c,I,.05,-.55,-.3-k*.27,k%5?-.3:-.1,-.3-k*.27);for(let k=1;k<4;k++)tx(c,k,.2,-.3-k*1.35,.42,I)}),
 D({id:"tema",x:.1,z:-1.2,w:7.6,h:5.1,zp:.3,okraj:.18},TEMATA[t][i][1]),D({x:-4.9,z:1.5,w:1.3,h:1.3,zp:.45},c=>nap(c,"+",0,-.62,1.9,R,"#C93527")),D({x:-3.1,z:2.7,w:1.2,h:1.2,zp:.52},c=>nap(c,"%",0,-.58,1.25,G,"#137A50"))]});

// ── 3: cvičný test ──
const uhelR=b=>(25-b)/50*Math.PI,cislo=(b,p="bodů z 50")=>(c,w,h)=>{ob(c,-w/2,-h,w,h,.3,I);tx(c,b,0,-h*.6,h*.66,Z,w*.9);tx(c,p,0,-h*.17,h*.2,W,w*.86)};
const test=(t,b)=>({yaw:-.06,pitch:.44,hex:{p:[5.2,0,2.7],s:.86},tisk:c=>{ob(c,-3.6,-.2,7.2,3.6,.4,"#E3EDFF")},dily:[
 D({x:0,z:-1.9,w:9.6,h:4.9,zp:.1},c=>{const B=[R,"#FF9338",Z,"#8FD14F",G];B.forEach((b,i)=>{c.fillStyle=b;c.beginPath();c.arc(0,-.1,4.8,Math.PI*(1+i/5),Math.PI*(1+(i+1)/5));c.arc(0,-.1,2.9,Math.PI*(1+(i+1)/5),Math.PI*(1+i/5),true);c.fill()});c.fillStyle="#F4F7FF";c.beginPath();c.arc(0,-.1,2.9,Math.PI,0);c.fill();for(let i=0;i<6;i++){const a=Math.PI*(1+i/5),r=2.35;tx(c,i*10,Math.cos(a)*r*(i%5?1:.97),-.1+Math.sin(a)*r-(i%5?0:.3),.52,I)}for(let i=1;i<5;i++){const a=Math.PI*(1+i/5);car(c,W,.1,Math.cos(a)*2.9,-.1+Math.sin(a)*2.9,Math.cos(a)*4.8,-.1+Math.sin(a)*4.8)}}),
 D({id:"rucka",x:0,z:-1.5,w:.8,h:4.1,zp:.4,rz:uhelR(b)},c=>{mn(c,I,-.24,-.3,.24,-.3,0,-4.1);kr(c,0,-.38,.38,I);kr(c,0,-.38,.16,Z)}),
 D({x:-5.4,z:.4,w:2.3,h:2.7,zp:.3},c=>{ob(c,-.22,-2.7,.44,.4,.1,I);kr(c,0,-1.15,1.13,R);kr(c,0,-1.15,.9,W);tx(c,"70",0,-1.3,.85,I);tx(c,"minut",0,-.72,.32,I)}),
 D({x:5.6,z:-.9,w:2.4,h:3.3,zp:.36},c=>{ob(c,-1.2,-3.3,2.4,3.3,.12,"#EAF1FF");ob(c,-1.2,-3.3,2.4,.75,[.12,.12,0,0],M);tx(c,"TEST",0,-2.9,.5,W);for(let i=0;i<4;i++){ob(c,-.95,-2.3+i*.54,.32,.32,.06,i<3?G:"#C4CFE8");ob(c,-.45,-2.24+i*.54,i%2?1.1:1.4,.18,.09,"#AFBEDF");if(i<3)car(c,W,.07,-.88,-2.13+i*.54,-.81,-2.05+i*.54,-.7,-2.23+i*.54)}}),
 D({id:"cislo",x:-.2,z:1.7,w:3.5,h:2,zp:.5},cislo(b))]});

// ── 4: odměny ──
const odmeny=()=>({yaw:.05,pitch:.46,hex:{p:[3.1,0,2.1],s:1.35},tisk:c=>{kr(c,0,1,5.6,"#D6F5E3");c.strokeStyle="#FFE3A3";c.lineWidth=1.1;c.beginPath();c.moveTo(-1.6,-1.2);c.quadraticCurveTo(-1.8,2,.4,4.7);c.stroke()},dily:[
 D({x:-5.7,z:-2.8,w:2,h:3.6,zp:.1},strom("#1FA971","#46C98B")),D({x:5.3,z:-2.7,w:2.2,h:4.1,zp:.16},smrk("#14805A","#1FA971")),D({x:3.6,z:-3.3,w:1.6,h:2.9,zp:.2},smrk("#1FA971","#46C98B")),
 D({x:3.6,z:-3.4,y:5.2,w:2.3,h:1.1,volny:true,pluje:.6,zp:.6},mrak),
 D({x:-1.6,z:-1.6,w:6,h:5.2,zp:.26},c=>{ob(c,1.2,-4.8,.7,1.6,.05,"#C9503F");ob(c,-2.4,-2.7,4.8,2.7,.05,"#FFF0CC");mn(c,F,-3,-2.6,0,-5.1,3,-2.6);mn(c,"#9A78FF",-2.1,-2.75,0,-4.55,2.1,-2.75);kr(c,0,-3.35,.42,W);kr(c,0,-3.35,.32,S);ob(c,-.45,-1.5,.9,1.5,[.45,.45,0,0],R);kr(c,.24,-.7,.07,Z);for(const x of[-1.9,.95]){ob(c,x,-1.9,.95,.95,.08,W);ob(c,x+.09,-1.81,.77,.77,.05,"#FFE27A");car(c,W,.07,x+.47,-1.81,x+.47,-1.04);car(c,W,.07,x+.09,-1.42,x+.86,-1.42);ob(c,x-.05,-.98,1.05,.2,.05,P)}}),
 D({x:-4.9,z:.2,w:3.2,h:.95,zp:.4},c=>{ob(c,-1.6,-.7,3.2,.14,.04,"#E9EDFA");ob(c,-1.6,-.35,3.2,.14,.04,"#E9EDFA");for(let i=0;i<6;i++){const x=-1.5+i*.54;mn(c,"#D5DDF3",x,0,x,-.8,x+.15,-.95,x+.3,-.8,x+.3,0)}}),
 D({x:-4.3,z:2.7,w:2.3,h:1.7,zp:.5},c=>{ob(c,-1.1,-1,2.2,1,.08,"#B5652F");ob(c,-1.15,-1.65,2.3,.75,[.4,.4,.05,.05],"#D07A3B");ob(c,-1.15,-1,2.3,.16,0,Z);ob(c,-.24,-1.18,.48,.5,.08,Z);kr(c,0,-.95,.09,I)}),
 D({x:-1.9,z:2.9,w:.8,h:1.1,zp:.58},krystal("#12B5C9","#6FE8F2","#A8F5FA")),D({x:-2.8,z:3.6,w:.62,h:.85,zp:.64},krystal(F,"#B49BFF","#D7CAFF")),D({x:.1,z:3.3,w:.7,h:.95,zp:.7},krystal(P,"#FFC0DA","#FFE0EC"))]});

// ── 5: rodiče ──
const TYD=[14,18,21,25,28,31];
const rodice=d=>({yaw:-.05,pitch:.46,hex:{p:[-5.3,0,1.3],s:.88},tisk:c=>{ob(c,-3.4,-.75,10,.14,.07,"#B9CDF2")},dily:[...TYD.map((b,i)=>D({id:"sl",x:-2.5+i*1.62,z:-1.6,w:1.25,h:b/31*4.9,zp:.1+i*.09,on:!d},(c,w,h)=>{ob(c,-w/2,-h,w,h,.1,["#8AB8FF","#6BA2FF","#4F8BFF",M,"#5B59F5",F][i]);tx(c,b,0,-h+.55,.72,W);tx(c,i+1+".",0,-.32,.42,W)})),
 D({id:"ukazka",x:3.5,z:1.6,w:5.4,h:.95,zp:.6,on:!d},karta("ukázka odhadu bodů",Z)),D({id:"p25",x:1.2,z:-1.5,w:9.6,h:3.5,on:!!d,okraj:.18},c=>nap(c,"25 z 25",0,-1.7,3,M,"#1A3FB0",9.4)),D({id:"p25b",x:3.4,z:1.4,w:5.6,h:.95,on:!!d},karta("přijatých loni",Z)),
 D({x:-1.7,z:2.9,w:3.4,h:2.3,zp:.45},c=>{ob(c,-1.4,-2.5,2.8,1.8,.1,"#F4F7FF");ob(c,-1.1,-2.25,1.5,.17,.08,F);ob(c,-1.1,-1.95,2.2,.12,.06,"#AFBEDF");ob(c,-1.1,-1.72,1.8,.12,.06,"#AFBEDF");ob(c,-1.8,-1.6,3.6,1.6,.12,R);mn(c,"#FF8A7F",-1.8,-1.52,1.8,-1.52,0,-.55);mn(c,"#E2483A",-1.75,-.02,1.75,-.02,0,-.85)})]});

// ── 6: cena ──
const visacka=(t,p)=>(c,w,h)=>{c.fillStyle=Z;c.beginPath();c.moveTo(-w/2+1.2,-h);c.lineTo(w/2-.2,-h);c.arcTo(w/2,-h,w/2,0,.4);c.lineTo(w/2,-.3);c.arcTo(w/2,0,0,0,.4);c.lineTo(-w/2+1.2,0);c.lineTo(-w/2,-h*.32);c.lineTo(-w/2,-h*.68);c.closePath();c.fill();kr(c,-w/2+.85,-h/2,.34,W);kr(c,-w/2+.85,-h/2,.2,"#C98F00");tx(c,t,.45,-h*.58,h*.52,I,w*.72);tx(c,p,.45,-h*.2,h*.15,I,w*.72)};
const CENY=p=>[["0 Kč","napořád"],[p+" Kč","jednou, do 30. 4. 2027"],["99 Kč","za měsíc"]];
const cena=(p,i)=>({yaw:.06,pitch:.45,hex:{p:[4.9,0,2.5],s:.95},tisk:c=>{ob(c,-4.4,-.6,8.8,2.6,.4,"#FFF1CF")},dily:[
 D({x:-6,z:-2.6,w:1.7,h:3,zp:.1},strom("#1FA971","#46C98B")),D({x:6,z:-2.3,w:1.6,h:2.9,zp:.16},smrk("#14805A","#1FA971")),D({id:"visacka",x:0,z:-1.3,w:8.6,h:4.3,zp:.24,okraj:.18},visacka(...CENY(p)[i])),
 D({x:-4.9,z:1.8,w:2.2,h:2.4,zp:.4},c=>{ob(c,-1.1,-2.2,2.2,2.2,.15,"#F4F7FF");ob(c,-1.1,-2.2,2.2,.65,[.15,.15,0,0],R);for(const x of[-.55,.55])ob(c,x-.08,-2.4,.16,.4,.06,I);tx(c,"duben",0,-1.86,.36,W);tx(c,"30.",0,-.72,1,I)}),
 D({x:-2.5,z:2.8,w:.8,h:1.1,zp:.5},krystal("#12B5C9","#6FE8F2","#A8F5FA")),D({x:-1.4,z:3.2,w:.65,h:.9,zp:.56},krystal(P,"#FFC0DA","#FFE0EC"))]});

// ── 7: cíl ──
const hvezda=b=>c=>{c.fillStyle=b;c.beginPath();for(let i=0;i<10;i++){const r=i%2?.24:.55,a=-Math.PI/2+i*Math.PI/5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.fill()};
const cil=()=>({yaw:0,pitch:.46,hex:{p:[0,.95,.9],s:1.05},tisk:c=>{mn(c,"#FFE3A3",-1.3,-1.8,1.3,-1.8,3,4.8,-3,4.8);car(c,W,.14,0,-1.6,0,4.6)},dily:[
 D({x:0,z:-3.4,w:13.2,h:2.8,zp:.1},c=>{c.fillStyle="#46C98B";c.beginPath();c.moveTo(-6.6,0);c.lineTo(-6.6,-1.6);c.bezierCurveTo(-4,-3.6,-1.4,-1.4,0,-1.6);c.bezierCurveTo(2,-1.8,4.6,-3.4,6.6,-1.4);c.lineTo(6.6,0);c.fill()}),
 D({x:0,z:-1.9,w:9.4,h:5.2,zp:.22},c=>{for(const x of[-4.5,4])ob(c,x,-5,.5,5,.08,R);ob(c,-4.7,-5.2,9.4,1.7,.15,I);tx(c,"CÍL",0,-4.3,1.25,Z);for(let i=0;i<7;i++)for(const s of[-1,1])for(let r=0;r<2;r++)ob(c,s*(1.7+i*.4)-.2,-4.75+r*.4,.4,.4,0,(i+r)%2?W:"#33436B")}),
 D({x:-5.4,z:-.7,w:1.3,h:2.3,zp:.3},strom("#1FA971","#46C98B")),D({x:5.5,z:-.7,w:1.3,h:2.4,zp:.34},smrk("#14805A","#1FA971")),
 D({x:0,z:1.7,w:3.6,h:1.05,zp:.36},(c,w,h)=>{ob(c,-1.8,-h,3.6,h,.1,Z);tx(c,"1",0,-h*.46,.85,I)}),
 ...[[-3,6.2,Z],[3.1,6.4,P],[-5.6,4.6,S],[5.6,4.7,Z]].map(([x,y,b],i)=>D({x,y,z:-1.6,w:1.2,h:1.2,volny:true,toc:i%2?.5:-.5,zp:.5+i*.08},hvezda(b))),D({x:-4.5,z:2.2,w:.8,h:1.1,zp:.5},krystal("#12B5C9","#6FE8F2","#A8F5FA")),D({x:4.5,z:2.2,w:.8,h:1.1,zp:.54},krystal(F,"#B49BFF","#D7CAFF"))]});
return{pruh:(t,svetly)=>t===9?blok(4,9.6,svetly?"#C3D3F5":M,svetly?"#E6EDFC":"#7FA8FF","10 %"):blok(10,8,svetly?"#C3D3F5":M,svetly?"#E6EDFC":"#7FA8FF"),uvod,priklad,temata,test,odmeny,rodice,cena,cil,TEMATA,cislo,uhelR,karta,visacka,CENY,vlajka:(t,b)=>c=>{ob(c,-.05,-1.5,.1,1.5,.05,I);ob(c,-.7,-1.5,1.4,.8,.15,b);tx(c,t,0,-1.08,.62,I)},M,Z,R,G};
})();
