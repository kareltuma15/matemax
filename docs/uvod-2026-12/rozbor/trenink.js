// Ukázka tréninku: pět telefonů vedle sebe, přehrávají se zleva doprava. Úlohy, texty a kresby jsou skutečné (ukazky.js), vzhled podle karty úlohy v appce.
window.Trenink=(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],klid=matchMedia("(prefers-reduced-motion: reduce)").matches;
const JM={9:["Rovnice","Slovní úloha","Výrazy"],5:["Počítání","Slovní úloha","Zlomky"]};
const MO=[["Vybere si, co chce procvičit","Každé téma je rozdělené na menší dovednosti. Úlohy se přizpůsobí tomu, jak mu jdou."],["Neví? Otevře si nápovědu","Hexík ukáže, kam se dívat, a pak přidává krok po kroku. Nic naráz."],["Splete se a hned ví proč","Na místa, kde se často chybuje, se appka zeptá. Špatná odpověď dostane vysvětlení."],["Postup zůstane před očima","U každého řádku je poznámka, co se v něm stalo."],["Poslední výpočet udělá samo","Za správný výsledek jsou krystaly. Kdo si nechá ukázat celé řešení, nedostane nic."]];
const OCI=(a,b)=>`<g class="oci"><circle cx="18" cy="21" r="3.8" fill="#fff"/><circle cx="${18+a}" cy="${21+b}" r="1.9" fill="#0D1B3E"/><circle cx="30" cy="21" r="3.8" fill="#fff"/><circle cx="${30+a}" cy="${21+b}" r="1.9" fill="#0D1B3E"/></g>`,C=d=>`<path d="${d}" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
const hex=n=>`<svg class="hx ${n}" width="46" height="46" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l19 11v22L24 46 5 35V13z" fill="#5B55D6" stroke="#5B55D6" stroke-width="4" stroke-linejoin="round"/>${n==="q"?OCI(1,-1.6)+C("M20 32h8")+C("M27 14.5q4-2 7 1"):n==="ne"?OCI(.8,.8)+C("M19 32q5-2 10 0")+C("M14 16l7-1.5M34 16l-7-1.5"):OCI(.8,.8)+C(n==="ok"?"M16 29q8 8 16 0":"M17 30q7 5 14 0")}</svg>`;
const GEM='<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l4 6-10 11L2 10z" fill="#5B55D6"/><path d="M6 4l3 6h6l3-6M9 10l3 11 3-11M2 10h20" stroke="#B9B6FF" stroke-width="1.3" fill="none"/></svg>';
let tr=9,ui=0,mom=0,auto=!klid,vidim=false,bezi=false,cas=[],mer=0,sam=0;const st=[];
const U=()=>window.UKAZKY[tr][ui],po=(ms,f)=>cas.push(setTimeout(f,klid?0:ms)),stop=()=>{cas.forEach(clearTimeout);cas=[];clearTimeout(mer);bezi=false};
const ob=m=>$$("#mom .obsah")[m],pas=()=>$("#pasT");
const posl=()=>U().k.findIndex(k=>k.x),otk=()=>U().k.findIndex(k=>k.o),spatna=o=>o.m.findIndex(m=>!m[1]);
const norm=s=>s.toLowerCase().replace(/<[^>]+>/g,"").replace(/\s|^x=/g,"").replace(/[−–]/g,"-").replace(/²|\^2/g,"2").replace(/^x=/,"");
function ts(m){const o=ob(m);if(!o)return;const f=o.querySelector(".fokus"),v=o.parentElement.clientHeight;let y=0;if(f){const d=f.offsetTop+f.offsetHeight+18;y=Math.max(0,Math.min(o.offsetHeight-v,d-v))}o.style.transform=`translateY(${-y}px)`}
function klep(sel){const e=ob(mom).querySelector(sel);if(!e||klid)return;const r=document.createElement("i");r.className="prst";e.append(r)}
/** Obrázky kroku za sebou; řádek výpočtu přibude s posledním. */
function kresli(m,k,odp){const b=ob(m).querySelector(".platno-obraz");if(!b)return;clearTimeout(mer);const ceka=k.o&&odp==null,s=ceka?[k.p??k.s[0]]:klid||m!==mom||!bezi&&!ziva?[k.s.at(-1)]:k.s;let i=0;const dal=()=>{if(!b.isConnected)return;b.innerHTML=s[i];i++;if(i<s.length)mer=setTimeout(dal,1500);else if(!ceka)ob(m).querySelectorAll(".ted").forEach(e=>e.classList.add("je"));ts(m)};dal()}
let ziva=false;
function vykresli(m){const u=U(),s=st[m],o=ob(m);
 if(s.vyber){o.innerHTML=`<div class="vh"><span class="vi">${hex("")}</span><div><h3>${u.tema}</h3><p>Vyber, co chceš procvičit. Úlohy se přizpůsobí tomu, jak ti jdou.</p></div></div>${u.vyber.map((v,i)=>`<button class="dv1 ${v.t?"cil":""}" data-t="${v.t?"zacni":"nic"}"><i>${i+1}</i><span><b>${v.n}</b><small>${v.p}</small><em><u style="width:${v.t?34:[62,18,45,8,27][i%5]}%"></u></em></span></button>`).join("")}`;ts(m);return}
 const k=s.krok>=0?u.k[s.krok]:null,ceka=k&&k.o&&s.odp==null,ok=k&&k.o&&s.odp!=null&&k.o.m[s.odp][1];
 const rad=k?u.k.slice(0,s.krok+1).flatMap((x,j)=>x.r.map(r=>[...r,j===s.krok])).filter(r=>!(ceka&&r[2])).slice(-4):[];
 const text=ceka?`${k.t} <b>${k.o.q}</b>`:k&&k.o&&s.odp!=null?(ok?`<b>Správně.</b> ${k.o.ok}`:`<b>Pozor.</b> ${k.o.ne}`):k?.t;
 o.innerHTML=`<div class="hu"><span>3 / 10</span><em><u style="width:${s.hotovo?40:30}%"></u></em></div><div class="st"><span>${u.tema}, ${u.dov.toLowerCase()}</span><b aria-label="obtížnost ${u.hv} ze 3">${"★".repeat(u.hv)}</b></div>
 ${k&&u.kr?`<div class="platno-zadani"><small>${u.kr.pokyn}</small><b>${u.kr.vyraz}</b></div>`:`<p class="za ${k?"zl1":""}">${u.zad}</p>`}
 ${k&&!s.hotovo?`<div class="nh"><b>Nápověda</b><span>${GEM}${s.krok<2?"plná odměna":"poloviční odměna"}</span></div><div class="platno-obraz"></div><ul class="platno-radky">${rad.map(r=>`<li class="${r[2]?"ted":""}"><span>${r[0]}</span><i>${r[1]}</i></li>`).join("")}</ul>
 <div class="bu">${hex(ceka?"q":k.o&&s.odp!=null?(ok?"ok":"ne"):k.x?"q":"")}<p class="platno-bublina" data-nalada="${k.o&&s.odp!=null?(ok?"ano":"pozor"):""}">${text}</p></div>
 ${k.o?`<div class="mo ${!k.x&&ceka?"fokus":""}">${k.o.m.map((m,i)=>`<button class="platno-moznost" data-t="moz" data-i="${i}" ${s.odp!=null?"disabled":""} data-stav="${s.odp==null?"":m[1]?"ok":i===s.odp?"ne":""}">${m[0]}</button>`).join("")}</div>`:""}
 ${k.x?"":`<div class="na ${ceka?"":"fokus"}"><button data-t="zpet" ${s.krok?"":"disabled"}>Zpět</button><em><u style="width:${(s.krok+1)/(posl()+1)*100}%"></u></em><button class="dal" data-t="dal" ${ceka?"disabled":""}>Další krok</button></div>`}`:""}
 ${s.hotovo?`<div class="vys ${ziva?"":"fokus"}"><b>Správně!</b><p>Výsledek: <b>${u.odp}</b></p><p><b>Na co si dát pozor:</b> ${u.pozor}</p><span class="kry">${GEM}<b>krystaly za správnou odpověď</b></span></div>${ziva?`<button class="pok" data-reg>Pokračovat zdarma</button><button class="nb fokus" data-t="dalsi">Další ukázka</button>`:`<button class="pok" data-t="dalsi">Další příklad</button>`}`
 :`<div class="odp ${!k||k.x?"fokus":""}"><input class="vst" aria-label="Tvoje odpověď" placeholder="Tvoje odpověď" autocomplete="off" value="${s.psano??""}">${s.chyba?`<p class="chy">${u.rada}</p>`:""}<button class="zk" data-t="zkontroluj" ${s.psano?"":"disabled"}>Zkontrolovat</button>${k?"":`<button class="nb" data-t="napoveda">Nápověda po krocích</button>`}</div>`}`;
 if(k&&!s.hotovo)kresli(m,k,s.odp);ts(m)}
const nast=(z,m=mom)=>{st[m]={...st[m],...z};vykresli(m)};
const cisty=t=>t.replace(/<[^>]+>/g,"").replace(/^x = /,"");
function hotovo(){nast({hotovo:true,chyba:false});if(!klid){const v=ob(mom).querySelector(".vys");for(let i=0;i<9;i++){const g=document.createElement("span");g.className="let";g.innerHTML=GEM;g.style.cssText=`--x:${(i-4)*30}px;--y:${-90-(i*53%70)}px;--r:${(i*71%120)-60}deg;animation-delay:${i*.05}s`;v.append(g)}}}
const ZAC={vyber:false,krok:-1,odp:null,hotovo:false,psano:"",chyba:false},spravna=k=>k.o?k.o.m.findIndex(x=>x[1]):null;
/** Jak telefon vypadá, když na něm přehrávání skončí. Tak stojí všechny, dokud na ně nepřijde řada. */
function konec(m){const q=otk(),p=posl(),k3=Math.max(Math.min(p,q+1),p-1);return[{...ZAC,vyber:true},{...ZAC,krok:0},{...ZAC,krok:q,odp:spatna(U().k[q].o)},{...ZAC,krok:k3,odp:spravna(U().k[k3])},{...ZAC,krok:p,hotovo:true}][m]}
function stred(m,hned){const p=pas(),l=$$("#mom>li")[m];sam=performance.now()+(hned?150:900);p.scrollTo({left:l.offsetLeft-(p.clientWidth-l.offsetWidth)/2,behavior:hned||klid?"auto":"smooth"})}
function aktivni(m){if(m!==mom&&st[mom]&&!ziva){st[mom]=konec(mom);const b=mom;mom=m;vykresli(b)}mom=m;$$("#mom>li").forEach((l,i)=>{l.classList.toggle("je",i===m);l.classList.toggle("byl",i<m)})}
const cara=ms=>{const c=$$("#mom .ca i")[mom];c.style.animation="none";void c.offsetWidth;c.style.animation=klid?"none":`cara ${ms}ms linear both`};
const tlac=()=>{const b=$("#hrat");b.textContent=bezi||auto&&!klid?"Pozastavit":"Přehrát od začátku"};
/** Přehraje jeden telefon; když běží celá ukázka, po něm přejde na další. */
function moment(m){stop();ziva=false;aktivni(m);bezi=!klid;stred(m);const q=otk(),p=posl();let T=0;
 if(klid){st[m]=konec(m);vykresli(m);tlac();return}
 if(m===0){st[0]={...ZAC,vyber:true};vykresli(0);po(1300,()=>klep(".cil"));T=2000}
 if(m===1){st[1]={...ZAC};vykresli(1);po(1000,()=>klep(".nb"));po(1500,()=>nast({krok:0}));T=4700}
 if(m===2){st[2]={...ZAC,krok:q};vykresli(2);po(1700,()=>klep(`[data-i="${spatna(U().k[q].o)}"]`));po(2250,()=>nast({odp:spatna(U().k[q].o)}));T=5600}
 if(m===3){let i=Math.min(p,Math.max(q+1,p-2));const d=Math.max(i,p-1);for(;i<=d;i++){const j=i,k=U().k[j];po(T,()=>{st[3]={...ZAC,krok:j,odp:spravna(k)};vykresli(3)});T+=900+k.s.length*1500}}
 if(m===4){st[4]={...ZAC,krok:p};vykresli(4);const t=cisty(U().odp),z=1000+t.length*110;[...t].forEach((_,i)=>po(800+i*110,()=>{const v=ob(4).querySelector(".vst");if(v)v.value=st[4].psano=t.slice(0,i+1);const b=ob(4).querySelector(".zk");if(b)b.disabled=false}));po(z,()=>klep(".zk"));po(z+500,hotovo);T=z+900}
 cara(T);tlac();po(T,()=>{bezi=false;if(m<4&&auto)moment(m+1);else{auto=false;tlac()}})}
function zkontroluj(){const v=norm(ob(mom).querySelector(".vst").value);if(!v)return;if(v===norm(U().odp))hotovo();else nast({psano:ob(mom).querySelector(".vst").value,chyba:true})}
/** Návštěvník sáhl do telefonu: ukázka se zastaví a telefon je jeho. */
function prevzit(m){if(m!==mom){stop();ziva=true;const b=mom;mom=m;st[b]=konec(b);vykresli(b);aktivni(m);stred(m)}stop();auto=false;ziva=true;$$("#mom .ca i").forEach(c=>c.style.animation="none");tlac()}
function vse(){for(let i=0;i<5;i++){st[i]=konec(i);vykresli(i)}}
function vyber(i,m=0){stop();ui=i;$$("#ukol button").forEach((b,j)=>b.setAttribute("aria-pressed",j===i));vse();auto=!klid;moment(m)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-t],[data-u],[data-mom],#hrat");if(!b)return;if(b.dataset.u)return vyber(+b.dataset.u);
 if(b.id==="hrat"){if(bezi||auto&&!klid){stop();auto=false;$$("#mom .ca i").forEach(c=>c.style.animationPlayState="paused");tlac()}else{auto=!klid;vse();moment(0)}return}
 if(b.dataset.mom){auto=false;return moment(+b.dataset.mom)}
 const t=b.dataset.t,m=+b.closest("#mom>li").dataset.m,p0=st[m].krok;prevzit(m);const k=st[m].krok>=0||p0<0?st[m].krok:p0;
 if(t==="zacni"){prevzit(1);nast({...ZAC},1)}if(t==="napoveda")nast({krok:0,odp:null,chyba:false});if(t==="moz")nast({odp:+b.dataset.i});if(t==="dal")nast({krok:Math.min(posl(),k+1),odp:null});if(t==="zpet")nast({krok:Math.max(0,k-1),odp:null});if(t==="zkontroluj")zkontroluj();if(t==="dalsi")vyber((ui+1)%3)});
document.addEventListener("input",e=>{if(!e.target.matches(".vst"))return;st[mom].psano=e.target.value;ob(mom).querySelector(".zk").disabled=!e.target.value.trim()});
document.addEventListener("keydown",e=>{if(e.target.matches?.(".vst")&&e.key==="Enter")zkontroluj()});
document.addEventListener("focusin",e=>{if(e.target.matches(".vst"))prevzit(+e.target.closest("#mom>li").dataset.m)});
// tah prstem do stran: ukázka přestane sama jezdit a přehraje se telefon, na kterém pás zastaví
let tah=0,prst=false;pas().addEventListener("touchstart",()=>{prst=true;sam=0},{passive:true});
pas().addEventListener("scroll",()=>{window.__pas?.();if(performance.now()<sam)return;if(prst&&bezi){stop();auto=false;$$("#mom .ca i").forEach(c=>c.style.animation="none");tlac()}clearTimeout(tah);tah=setTimeout(()=>{if(performance.now()<sam||!prst)return;prst=false;if(innerWidth>860)return;const s=pas().scrollLeft+pas().clientWidth/2;let n=0,d=1e9;$$("#mom>li").forEach((l,i)=>{const v=Math.abs(l.offsetLeft+l.offsetWidth/2-s);if(v<d){d=v;n=i}});if(n!==mom){auto=false;moment(n)}else{st[mom]=konec(mom);vykresli(mom)}},160)},{passive:true});
new IntersectionObserver(([e])=>{const v=e.intersectionRatio>=.4;if(v===vidim)return;vidim=v;if(v){if(auto&&!bezi)moment(mom)}else if(bezi){stop();if(!auto){st[mom]=konec(mom);vykresli(mom);tlac()}}},{threshold:[0,.4,.8]}).observe(pas());
function nahraj(t){stop();tr=t;ui=0;mom=0;auto=!klid;ziva=false;$("#ukol").innerHTML=window.UKAZKY[t].map((u,i)=>`<button data-u="${i}" aria-pressed="${!i}">${JM[t][i]}</button>`).join("");$("#mom").innerHTML=MO.map((m,i)=>`<li data-m="${i}"><div class="ca"><i></i></div><button data-mom="${i}" aria-label="Přehrát: ${m[0]}"><b>${m[0]}</b><span>${m[1]}</span></button><div class="tel"><div class="disp"><div class="obsah"></div></div></div></li>`).join("");vse();aktivni(0);pas().scrollLeft=0;tlac();if(vidim&&auto)moment(0)}
return{nahraj,srovnej:()=>{for(let i=0;i<5;i++)ts(i);stred(mom,true)}}})();
