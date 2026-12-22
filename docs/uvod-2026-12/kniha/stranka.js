{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],html=document.documentElement,Sc=window.Sceny;
const klid=matchMedia("(prefers-reduced-motion: reduce)").matches,mob=()=>innerWidth<=900;
let tr=9;try{if(localStorage.getItem("mm-navrh-trida")==="5")tr=5}catch{}
const dny=()=>Math.ceil((new Date(2027,3,tr===9?12:14)-new Date().setHours(0,0,0,0))/864e5),pas=()=>new Date()<new Date(2027,0,1)?399:299;

const JM=["Příklad","Témata","Cvičný test","Odměny","Pro rodiče","Cena"],t5=(a,b)=>tr===9?a:b;
// ── příklad ──
const UL={9:{ot:"Kolik je 15 % z 240?",m:[24,32,36,40],ok:36,re:{24:"24 je jen 10 %. Ještě kousek chybí.",32:"32 je asi 13 %. Skoro!",36:"Přesně tak, 36 čtverečků je 15 %.",40:"40 už je moc, to je skoro 17 %."},k:["Celek je 240 čtverečků. Rozdělíme ho na deset stejných pruhů, každý je 10 %.","Jeden pruh má 24 čtverečků. Půlka pruhu je 5 %, tedy 12.",["24 + 12 = ? Poslední výpočet je na tobě.","24 + 12 = 36. Máš to!"]]},
5:{ot:"Kolik je třetina z 240?",m:[40,60,80,120],ok:80,re:{40:"40 je jen šestina. Přidej.",60:"60 je čtvrtina. Skoro!",80:"Přesně tak, 80 čtverečků je třetina.",120:"120 je celá polovina."},k:["Třetina znamená rozdělit na tři stejné díly.","Jeden díl vytáhneme dopředu. To je ta třetina.",["240 : 3 = ? Poslední výpočet je na tobě.","240 : 3 = 80. Máš to!"]]}};
let volba=0,krok=-1,tema=0,samo=true,mesic=1,duk=0,plan=1,kniha=null,akt=-1,L=[];const BODY=[18,31,42],BG=["#2747D9","#0B7A6B","#6A35C9","#C23A1E","#B82A6E","#0A6FA8","#1C7C3F","#2747D9"];
/** Papír ukáže, co je zrovna zvolené: měřítko s vlaječkou, nebo kroky řešení. */
function ukaz(){if(!kniha)return;const U=UL[tr],ok=volba===U.ok,n=krok<0&&!!volba,sx=volba/240,k=kniha;
 k.dej("pruh",{on:n&&!ok,sx});k.dej("pruhok",{on:n&&ok,sx});if(n){k.dej("vlajka",{on:true,x:-6.5+13*sx});k.kresli("vlajka",Sc.vlajka(volba,ok?Sc.Z:"#FF9A8F"))}else k.dej("vlajka",{on:false});
 const kt=["celek je 240",t5("1 pruh = 24","240 = 3 díly"),t5("10 % + 5 %","třetina z 240"),ok?t5("24 + 12 = 36","240 : 3 = 80"):t5("24 + 12 = ?","240 : 3 = ?")][krok+1];if(kt!==ukaz.kt){ukaz.kt=kt;k.kresli("karta",Sc.karta(kt,krok===2&&ok?Sc.G:Sc.Z,krok===2&&ok?"#fff":undefined))}
 if(tr===9){k.dej("b0",{z:krok>0?1:-1.5});k.dej("b1",{on:krok<1});k.dej("b1p",{on:krok>0});k.dej("pul",{on:krok>0,x:krok>1?-5.85:-4.4,y:krok>1?2.69:0})}
 else for(let i=0;i<3;i++)k.dej("b"+i,{z:krok>0&&!i?.7:-1.5});
 const sv=krok>0;if(sv!==ukaz.sv){ukaz.sv=sv;for(let i=1;i<(tr===9?10:3);i++)k.kresli("b"+i,Sc.pruh(tr,sv))}}
const LIST=()=>{const U=UL[tr];return[
 {h:`<div class="tr"><button data-tr="9">9. třída</button><button data-tr="5">5. třída</button></div><h1>Matika na přijímačky, které rozumíš.</h1><p class="po">Deset minut denně. Hexík ti příklady kreslí a rodiče vidí, jak se zlepšuješ.</p><div class="dvoj"><button class="tl" data-reg>Začít zdarma</button><button class="tl bi" data-prihl>Přihlásit se</button></div>`,d:"Nejdřív zkusit příklad →"},
 {h:`<h2>${U.ot}</h2><p class="po">Klepni na odpověď. Papír ti ji ukáže.</p><div class="ov moz" id="moz">${U.m.map(x=>`<button data-v="${x}">${x}</button>`).join("")}</div><div class="re" id="re" aria-live="polite"></div>`},
 {h:`<h2>Trénuješ to, co ti zatím nejde.</h2><p class="po">${t5("9 témat z testu CERMAT, přes 1 300 úloh ve třech úrovních.","8 okruhů z testu pro páťáky, tři úrovně.")}</p><div class="ov vol dl" id="tem">${Sc.TEMATA[tr].map((x,i)=>`<button data-tema="${i}">${x[0]}</button>`).join("")}</div>`},
 {h:`<h2>Víš, na kolik bodů máš.</h2><p class="po">${t5("70 minut a 16 úloh","70 minut a 14 úloh")} jako u přijímaček. Potom odhad bodů z 50.</p><div class="ov vol" id="mes"><button>Začátek</button><button>Po měsíci</button><button>Před testem</button></div><p class="zb">Ukázka, jak může odhad růst. A 9. ledna je test nanečisto z domova, 199 Kč.</p>`},
 {h:`<h2>Za správné odpovědi jsou krystaly.</h2><p class="po">Hexíkovi za ně pořídíš oblek nebo domek. Za peníze se nekupují. Vyber mu oblek:</p><div class="ov vol" id="sat"><button>Klasik</button><button>Drak</button><button>Král</button><button>Neon</button></div>`},
 {h:`<h2>Rodiče vidí, že to roste.</h2><p class="po">Každé pondělí e-mail s odhadem bodů a tím, co dotáhnout. V Premium.</p><div class="ov vol" id="duk"><button>Ukázka přehledu</button><button>Loňské výsledky</button></div><p class="zb" id="dukT"></p>`},
 {h:`<h2>Kolik to stojí?</h2><div class="ov vol" id="plan"><button>Zdarma</button><button>Pas</button><button>Měsíčně</button></div><div id="pop"></div>`},
 {h:`<h2>Zbývá ${dny()} dní. Začni dnes.</h2><p class="po">Účet je zdarma, bez karty a za chvilku hotový.</p><div class="dvoj"><button class="tl" data-reg>Začít zdarma</button><button class="tl bi" data-prihl>Přihlásit se</button></div>`}]};
const KROK=1.15,Y=i=>Math.round(i*KROK*innerHeight),jdi=i=>{html.classList.remove("hotovo");scrollTo({top:i>7?$("#klid").offsetTop-60:Y(i),behavior:klid?"auto":"smooth"});clearTimeout(jdi.t);jdi.t=setTimeout(()=>html.classList.add("hotovo"),1400)};
const HX={9:["ohnivy",4,{hlava:"ksiltovka",oci:"slunecni"}],5:["dracek",4,{oci:"hvezdicky"}]},SAT=[["klasik",3,{}],["dracek",4,{}],["zlaty",4,{hlava:"koruna"}],["neon",4,{krk:"retez"}]];
const sceny=()=>[Sc.uvod(tr,dny()),Sc.priklad(tr),Sc.temata(tr,tema),Sc.test(tr,BODY[mesic]),Sc.odmeny(),Sc.rodice(duk),Sc.cena(pas(),plan),Sc.cil()];
function postav(){L=LIST();
 $("#listy").innerHTML=L.map((l,i)=>`<div class="li1">${l.h}<div class="dalsi">${i?`<button class="tl ob zp" data-jdi="${i-1}" aria-label="Předchozí stránka">←</button>`:""}<button class="tl ob" data-jdi="${i+1}">${l.d??(i<6?`Otočit: ${JM[i]} →`:i<7?"Otočit na konec →":"Novinky a otázky ↓")}</button></div></div>`).join("");
 $("#mapa").innerHTML=JM.map((n,i)=>`<button data-jdi="${i+1}" aria-label="${i+1}. ${n}"><i>${i+1}</i><span>${n}</span></button>`).join("");
 $("#nov").innerHTML=[["Hexík ti příklad nakreslí","Nápověda s dílky, šipkami a závorkami. Krok za krokem a poslední výpočet necháme na tobě."],["Úlohy podle skutečných testů",t5("Prošli jsme 6 posledních testů CERMAT. Přibylo 135 úloh.","Prošli jsme 8 posledních testů pro páťáky. Přibylo 90 úloh.")],["Test nanečisto online","V sobotu 9. ledna. Vytiskneš, vyplníš, vyfotíš. Opraví ho Karel Tůma."]].map(([a,b])=>`<li><h3>${a}</h3><p>${b}</p></li>`).join("");
 $$("[data-tr]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tr===tr));akt=-1;rekni();oznac();ukaz.kt="celek je 240";ukaz.sv=false;kniha?.nahraj(sceny());ukaz();rozmisti()}
function rekni(){const U=UL[tr],ok=volba===U.ok;$$("#moz button").forEach(b=>b.className=+b.dataset.v===volba?(ok?"ok":"ne"):"");
 $("#re").innerHTML=(krok<0?(volba?U.re[volba]:"Nevíš? Nech si to rozkreslit."):(krok<2?U.k[krok]:U.k[2][+ok]))+`<div class="kr">${krok<0?`<button data-kr="0">${volba?"Ukaž mi proč":"Nakresli mi to"}</button>`:[0,1,2].map(i=>`<button data-kr="${i}" aria-pressed="${i===krok}">${i+1}. krok</button>`).join("")}</div>`}
function oznac(){const o=(id,i)=>$$(id+" button").forEach((b,j)=>b.setAttribute("aria-pressed",j===i));o("#tem",tema);o("#mes",mesic);o("#duk",duk);o("#plan",plan);
 $("#dukT").innerHTML=duk?"Loni přijali všech 25 dětí, které Karel Tůma připravoval: 5 páťáků a 20 deváťáků.":"Tohle je ukázka na vymyšleném dítěti, ne skutečný žák.";
 $("#pop").innerHTML=`<p class="po">${[`<b>0 Kč.</b> ${t5("Zlomky, výrazy a rovnice, diagnostika a Hexík s odměnami.","Počítání, jednotky a slovní úlohy, diagnostika, cvičný test a Hexík s odměnami.")}`,`<b>Pas do přijímaček, ${pas()} Kč jednou.</b> Všechno až do 30. 4. 2027, samo se neprodlouží. ${pas()===299?"Měsíčně by leden až duben stál 396 Kč.":"Od 1. ledna 299 Kč."}`,"<b>99 Kč za měsíc.</b> Totéž co Pas, zrušíš kdykoli."][plan]}</p><p class="ov"><button class="tl" data-reg>${["Začít zdarma","Chci Pas","Vyzkoušet měsíc"][plan]}</button></p>`}
function rozmisti(){const vh=innerHeight,W=innerWidth,cv=$("#svet").clientHeight||vh;html.style.setProperty("--vh",vh/100+"px");const p=$("#panel"),v=p.offsetHeight;
 kniha?.ram(mob()?{x:0,y:104/cv,w:1,h:Math.max(120,vh-104-v-22)/cv}:{x:(p.offsetLeft+p.offsetWidth+6)/W,y:74/cv,w:1-(p.offsetLeft+p.offsetWidth+6)/W,h:(vh-74)/cv})}
function snimek(){const vh=innerHeight,u=Math.min(7,scrollY/(KROK*vh)),k=kniha?kniha.u():u,i=Math.round(k),a=Math.floor(k),t=Math.max(0,Math.min(1,(k-a-.22)/.56));
 const n2=$("#n2"),b2=Math.min(7,a+1);if(a!==snimek.a){snimek.a=a;$("#n1").style.background=BG[a];n2.style.background=BG[b2]}const vid=t>.001;if(vid!==snimek.v){snimek.v=vid;n2.style.visibility=vid?"visible":"hidden"}if(vid)n2.style.transform=`translate3d(${((1-t)*100).toFixed(2)}%,0,0) skewX(-8deg)`;
 if(i!==akt){akt=i;$$(".li1").forEach((e,j)=>{e.classList.toggle("je",j===i);e.classList.toggle("pred",j<i)});$$("#mapa button").forEach((b,j)=>{j===i-1?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current");b.classList.toggle("byl",j<i-1)});if(i===7)setTimeout(()=>{if(akt===7){kniha?.konfety();kniha?.reaguj("jasot")}},700);else if(i)kniha?.reaguj("mavani")}
 $("#panel").classList.toggle("pryc",scrollY>Y(7)+vh*.3);requestAnimationFrame(snimek)}
setInterval(()=>{if(samo&&!klid&&!document.hidden&&akt===2&&!regje&&Math.abs(scrollY-Y(2))<innerHeight*.2)dejT((tema+1)%Sc.TEMATA[tr].length)},2800);
function dejT(i){tema=i;oznac();kniha?.kresli("tema",Sc.TEMATA[tr][i][1]);if(mob()){const b=$$("#tem button")[i];$("#tem").scrollTo({left:b.offsetLeft-50,behavior:klid?"auto":"smooth"})}}
// ── registrace a přihlášení ──
let regje=false,cim=0,prihl=false;
function registrace(j,p=false){regje=j;$(".rf").scrollTop=0;prihl=p;document.body.classList.toggle("r",j);$("#reg").classList.toggle("je",j);$("#form").hidden=false;$("#hotovo").hidden=true;cim=0;souh();$("#regT").textContent=tr+". třída";
 if(j){const r=$("#regs").getBoundingClientRect(),cv=$("#svet").clientHeight;kniha?.vynut({x:0,y:.03,w:r.width/innerWidth,h:r.height/cv-(mob()?.05:.03)});kniha?.reaguj("mavani");$("#zavri").focus({preventScroll:true})}else kniha?.vynut(null)}
function souh(){$("#souh").classList.toggle("ted",!!cim);$("#souhT").textContent=cim?"Poslední věc: než účet vytvoříme, potřebujeme tvůj souhlas s":"Před vytvořením účtu se tě zeptáme na souhlas s";$("#vytvor").textContent=prihl?"Přihlásit se":cim?"Souhlasím a vytvořit účet":"Vytvořit účet";$("#reg").classList.toggle("p",prihl);$("#regH").textContent=prihl?"Vítej zpátky":"Účet zdarma";$("#prepT").textContent=prihl?"Ještě nemáš účet?":"Už máš účet?";$("#prep").textContent=prihl?"Začít zdarma":"Přihlásit se"}
function trida(n){tr=n;volba=0;krok=-1;tema=0;samo=true;try{localStorage.setItem("mm-navrh-trida",tr)}catch{}kniha?.oblec(...HX[tr]);postav();kniha?.reaguj("pirueta")}
document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b){if(!regje&&scrollY<Y(7)+200)kniha?.klepni(e.clientX,e.clientY);return}if(b.matches("[data-nic]"))e.preventDefault();if(b.matches(".logo")){e.preventDefault();jdi(0)}
 const D=b.dataset,i=[...b.parentElement.children].indexOf(b),v=b.parentElement.id;
 if(D.jdi)jdi(+D.jdi);if(D.tr&&+D.tr!==tr)trida(+D.tr);
 if(D.v){volba=+D.v;const ok=volba===UL[tr].ok;if(krok<2)krok=-1;rekni();ukaz();kniha?.reaguj(ok?"jasot":"povzbud",ok?"radost":"povzbuzeni");if(ok)kniha?.konfety()}
 if(D.kr){krok=+D.kr;rekni();ukaz();kniha?.reaguj("poskok")}
 if(D.tema){samo=false;dejT(+D.tema)}
 if(v==="mes"){mesic=i;oznac();kniha?.dej("rucka",{rz:Sc.uhelR(BODY[i])});kniha?.kresli("cislo",Sc.cislo(BODY[i]));kniha?.reaguj(i===2?"jasot":"poskok");if(i===2)kniha?.konfety()}
 if(v==="sat"){$$("#sat button").forEach(x=>x.setAttribute("aria-pressed",x===b));kniha?.oblec(...SAT[i]);kniha?.reaguj("pirueta");kniha?.konfety()}
 if(v==="duk"){duk=i;oznac();kniha?.dej("sl",{on:!i});kniha?.dej("ukazka",{on:!i});kniha?.dej("p25",{on:!!i});kniha?.dej("p25b",{on:!!i});kniha?.reaguj(i?"jasot":"poskok");if(i)kniha?.konfety()}
 if(v==="plan"){plan=i;oznac();kniha?.kresli("visacka",Sc.visacka(...Sc.CENY(pas())[i]));kniha?.reaguj("poskok")}
 if(b.matches("[data-reg]"))registrace(true);if(b.matches("[data-prihl]"))registrace(true,true);if(b.id==="prep"){prihl=!prihl;cim=0;souh();$(".rf").scrollTop=0}
 if(D.krok&&!prihl){if(!cim){cim=1;souh();$("#souh").scrollIntoView({block:"center",behavior:"smooth"})}else if(b.id==="vytvor"){$("#form").hidden=true;$("#hotovo").hidden=false;kniha?.konfety();kniha?.reaguj("radost")}}
 if(b.id==="zavri"||b.id==="zpet2")registrace(false);if(b.id==="zmen"){trida(tr===9?5:9);$("#regT").textContent=tr+". třída"}});
addEventListener("keydown",e=>{if(e.key==="Escape"&&regje)registrace(false)});
const pisma=Promise.all(['800 100px "Bricolage Grotesque"','700 30px "DM Sans"'].map(f=>document.fonts.load(f,"čřž√π"))).catch(()=>{});
postav();Promise.race([pisma,new Promise(r=>setTimeout(r,1200))]).then(()=>{if(window.umi3D?.()){try{kniha=Kniha.vytvorKnihu($("#svet"));kniha.posun(()=>Math.min(7,scrollY/(KROK*innerHeight)));kniha.oblec(...HX[tr])}catch(e){console.error(e);kniha=null}}window.__svet=kniha;if(kniha){kniha.nahraj(sceny());ukaz();rozmisti()}performance.mark("kniha");setTimeout(()=>html.classList.add("hotovo"),600)});
requestAnimationFrame(snimek);
let sir=innerWidth,vys=innerHeight;addEventListener("resize",()=>{if(innerWidth!==sir||Math.abs(innerHeight-vys)>130){sir=innerWidth;vys=innerHeight;kniha?.velikost();rozmisti()}});
}
