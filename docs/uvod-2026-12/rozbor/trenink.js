// Ukázka tréninku v telefonu. Úlohy, texty a kresby jsou skutečné (ukazky.js), vzhled podle karty úlohy v appce.
window.Trenink=(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],klid=matchMedia("(prefers-reduced-motion: reduce)").matches;
const JM={9:["Rovnice","Slovní úloha","Výrazy"],5:["Počítání","Slovní úloha","Zlomky"]};
const MO=[["Vybere si, co chce procvičit","Každé téma je rozdělené na menší dovednosti. Úlohy se přizpůsobí tomu, jak mu jdou."],["Neví? Otevře si nápovědu","Hexík ukáže, kam se dívat, a pak přidává krok po kroku. Nic naráz."],["Splete se a hned ví proč","Na místa, kde se často chybuje, se appka zeptá. Špatná odpověď dostane vysvětlení."],["Postup zůstane před očima","U každého řádku je poznámka, co se v něm stalo."],["Poslední výpočet udělá samo","Za správný výsledek jsou krystaly. Kdo si nechá ukázat celé řešení, nedostane nic."]];
const OCI=(a,b)=>`<g class="oci"><circle cx="18" cy="21" r="3.8" fill="#fff"/><circle cx="${18+a}" cy="${21+b}" r="1.9" fill="#0D1B3E"/><circle cx="30" cy="21" r="3.8" fill="#fff"/><circle cx="${30+a}" cy="${21+b}" r="1.9" fill="#0D1B3E"/></g>`,C=d=>`<path d="${d}" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
const hex=n=>`<svg class="hx ${n}" width="46" height="46" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l19 11v22L24 46 5 35V13z" fill="#5B55D6" stroke="#5B55D6" stroke-width="4" stroke-linejoin="round"/>${n==="q"?OCI(1,-1.6)+C("M20 32h8")+C("M27 14.5q4-2 7 1"):n==="ne"?OCI(.8,.8)+C("M19 32q5-2 10 0")+C("M14 16l7-1.5M34 16l-7-1.5"):OCI(.8,.8)+C(n==="ok"?"M16 29q8 8 16 0":"M17 30q7 5 14 0")}</svg>`;
const GEM='<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l4 6-10 11L2 10z" fill="#5B55D6"/><path d="M6 4l3 6h6l3-6M9 10l3 11 3-11M2 10h20" stroke="#B9B6FF" stroke-width="1.3" fill="none"/></svg>';
let tr=9,ui=0,mom=-1,st=null,cas=[],mer=0;
const U=()=>window.UKAZKY[tr][ui],po=(ms,f)=>cas.push(setTimeout(f,klid?0:ms)),stop=()=>{cas.forEach(clearTimeout);cas=[]};
const posl=()=>U().k.findIndex(k=>k.x),otk=()=>U().k.findIndex(k=>k.o),spatna=o=>o.m.findIndex(m=>!m[1]);
const norm=s=>s.toLowerCase().replace(/<[^>]+>/g,"").replace(/\s|^x=/g,"").replace(/[−–]/g,"-").replace(/²|\^2/g,"2").replace(/^x=/,"");
function ts(){const w=$("#tel");if(!w)return;const p=$("#disp"),o=$("#obsah"),f=o.querySelector(".fokus"),v=p.clientHeight;let y=0;if(f){const d=f.offsetTop+f.offsetHeight+18;y=Math.max(0,Math.min(o.offsetHeight-v,d-v))}o.style.transform=`translateY(${-y}px)`}
function klep(sel){const e=$("#obsah "+sel);if(!e||klid)return;const r=document.createElement("i");r.className="prst";e.append(r)}
/** Obrázky kroku za sebou; řádek výpočtu přibude s posledním. */
function kresli(k,odp){const ob=$("#obsah .platno-obraz");if(!ob)return;clearTimeout(mer);const ceka=k.o&&odp==null,s=ceka?[k.p??k.s[0]]:klid?[k.s.at(-1)]:k.s;let i=0;const dal=()=>{if(!ob.isConnected)return;ob.innerHTML=s[i];i++;if(i<s.length)mer=setTimeout(dal,1700);else if(!ceka){const l=$("#obsah .platno-radky");l&&l.querySelectorAll(".ted").forEach(e=>e.classList.add("je"));ts()}};dal()}
function vykresli(){const u=U(),s=st,o=$("#obsah");
 if(s.vyber){o.innerHTML=`<div class="vh"><span class="vi">${hex("")}</span><div><h3>${u.tema}</h3><p>Vyber, co chceš procvičit. Úlohy se přizpůsobí tomu, jak ti jdou.</p></div></div>${u.vyber.map((v,i)=>`<button class="dv1 ${v.t?"cil":""}" data-t="${v.t?"zacni":"nic"}"><i>${i+1}</i><span><b>${v.n}</b><small>${v.p}</small><em><u style="width:${v.t?34:[62,18,45,8,27][i%5]}%"></u></em></span></button>`).join("")}`;ts();return}
 const k=s.krok>=0?u.k[s.krok]:null,ceka=k&&k.o&&s.odp==null,ok=k&&k.o&&s.odp!=null&&k.o.m[s.odp][1];
 const rad=k?u.k.slice(0,s.krok+1).flatMap((x,j)=>x.r.map(r=>[...r,j===s.krok])).filter(r=>!(ceka&&r[2])).slice(-4):[];
 const text=ceka?`${k.t} <b>${k.o.q}</b>`:k&&k.o&&s.odp!=null?(ok?`<b>Správně.</b> ${k.o.ok}`:`<b>Pozor.</b> ${k.o.ne}`):k?.t;
 o.innerHTML=`<div class="hu"><span>3 / 10</span><em><u style="width:${s.hotovo?40:30}%"></u></em></div><div class="st"><span>${u.tema}, ${u.dov.toLowerCase()}</span><b aria-label="obtížnost ${u.hv} ze 3">${"★".repeat(u.hv)}</b></div>
 ${k&&u.kr?`<div class="platno-zadani"><small>${u.kr.pokyn}</small><b>${u.kr.vyraz}</b></div>`:`<p class="za ${k?"zl1":""}">${u.zad}</p>`}
 ${k&&!s.hotovo?`<div class="nh"><b>Nápověda</b><span>${GEM}${s.krok<2?"plná odměna":"poloviční odměna"}</span></div><div class="platno-obraz"></div><ul class="platno-radky">${rad.map(r=>`<li class="${r[2]?"ted":""}"><span>${r[0]}</span><i>${r[1]}</i></li>`).join("")}</ul>
 <div class="bu">${hex(ceka?"q":k.o&&s.odp!=null?(ok?"ok":"ne"):k.x?"q":"")}<p class="platno-bublina" data-nalada="${k.o&&s.odp!=null?(ok?"ano":"pozor"):""}">${text}</p></div>
 ${k.o?`<div class="mo ${k.x?"":"fokus"}">${k.o.m.map((m,i)=>`<button class="platno-moznost" data-t="moz" data-i="${i}" ${s.odp!=null?"disabled":""} data-stav="${s.odp==null?"":m[1]?"ok":i===s.odp?"ne":""}">${m[0]}</button>`).join("")}</div>`:""}
 ${k.x?"":`<div class="na ${k.o?"":"fokus"}"><button data-t="zpet" ${s.krok?"":"disabled"}>Zpět</button><em><u style="width:${(s.krok+1)/(posl()+1)*100}%"></u></em><button class="dal" data-t="dal" ${ceka?"disabled":""}>Další krok</button></div>`}`:""}
 ${s.hotovo?`<div class="vys fokus"><b>Správně!</b><p>Výsledek: <b>${u.odp}</b></p><p><b>Na co si dát pozor:</b> ${u.pozor}</p><span class="kry">${GEM}<b>krystaly za správnou odpověď</b></span></div><button class="pok" data-t="dalsi">Další příklad</button>`
 :`<div class="odp ${!k||k.x?"fokus":""}"><input id="vst" aria-label="Tvoje odpověď" placeholder="Tvoje odpověď" autocomplete="off" value="${s.psano??""}">${s.chyba?`<p class="chy">${u.rada}</p>`:""}<button class="zk" data-t="zkontroluj" ${s.psano?"":"disabled"}>Zkontrolovat</button>${k?"":`<button class="nb" data-t="napoveda">Nápověda po krocích</button>`}</div>`}`;
 if(k&&!s.hotovo){kresli(k,s.odp);if(klid)$$("#obsah .ted").forEach(e=>e.classList.add("je"))}ts()}
const nast=z=>{st={...st,...z};vykresli()};
const cisty=t=>t.replace(/<[^>]+>/g,"").replace(/^x = /,"");
function hotovo(){nast({hotovo:true,chyba:false});if(!klid){const v=$("#obsah .vys");for(let i=0;i<9;i++){const g=document.createElement("span");g.className="let";g.innerHTML=GEM;g.style.cssText=`--x:${(i-4)*30}px;--y:${-90-(i*53%70)}px;--r:${(i*71%120)-60}deg;animation-delay:${i*.05}s`;v.append(g)}}}
function moment(m,znovu){if(m===mom&&!znovu)return;mom=m;stop();$$("#mom li").forEach((l,i)=>{l.classList.toggle("je",i===m);l.classList.toggle("byl",i<m)});const c=$("#kde");if(c)c.innerHTML=`<b>${MO[m][0]}</b><span>${MO[m][1]}</span>`;
 const q=otk(),p=posl(),zac={vyber:false,krok:-1,odp:null,hotovo:false,psano:"",chyba:false};
 if(m===0){st={...zac,vyber:true};vykresli();po(2000,()=>klep(".cil"));po(2550,()=>nast({vyber:false}))}
 if(m===1){st=zac;vykresli();po(700,()=>klep(".nb"));po(1250,()=>nast({krok:0}))}
 if(m===2){st={...zac,krok:q};vykresli();po(1500,()=>klep(`[data-i="${spatna(U().k[q].o)}"]`));po(2050,()=>nast({odp:spatna(U().k[q].o)}))}
 if(m===3){const jdi=i=>{const k=U().k[i];st={...zac,krok:i,odp:k.o?k.o.m.findIndex(x=>x[1]):null};vykresli();if(i<p)po(k.s.length>1?3300:2100,()=>jdi(i+1))};jdi(Math.min(p,q+1))}
 if(m===4){st={...zac,krok:p};vykresli();const t=cisty(U().odp);[...t].forEach((_,i)=>po(900+i*130,()=>{const v=$("#vst");if(v)v.value=st.psano=t.slice(0,i+1);const z=$("#obsah .zk");if(z)z.disabled=false}));po(1300+t.length*130,()=>klep(".zk"));po(1850+t.length*130,hotovo)}}
function zkontroluj(){const v=norm($("#vst").value);if(!v)return;if(v===norm(U().odp))hotovo();else nast({psano:$("#vst").value,chyba:true})}
function vyber(i,m=1){ui=i;$$("#ukol button").forEach((b,j)=>b.setAttribute("aria-pressed",j===i));moment(m,true)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-t],[data-u]");if(!b)return;if(b.dataset.u)return vyber(+b.dataset.u,Math.max(0,mom));stop();const u=U(),t=b.dataset.t,k=st.krok;
 if(t==="zacni")nast({vyber:false});if(t==="napoveda")nast({krok:0,odp:null,chyba:false});if(t==="moz")nast({odp:+b.dataset.i});if(t==="dal")nast({krok:Math.min(posl(),k+1),odp:null});if(t==="zpet")nast({krok:Math.max(0,k-1),odp:null});if(t==="zkontroluj")zkontroluj();if(t==="dalsi")vyber((ui+1)%3,1)});
document.addEventListener("input",e=>{if(e.target.id==="vst"){stop();st.psano=e.target.value;$("#obsah .zk").disabled=!e.target.value.trim()}});
document.addEventListener("keydown",e=>{if(e.target.id==="vst"&&e.key==="Enter")zkontroluj()});document.addEventListener("focusin",e=>{if(e.target.id==="vst")stop()});
function nahraj(t){tr=t;ui=0;$("#ukol").innerHTML=window.UKAZKY[t].map((u,i)=>`<button data-u="${i}" aria-pressed="${!i}"><span class="nahl">${u.k.at(-2).s.at(-1)}</span><b>${JM[t][i]}</b><small>${u.dov}</small></button>`).join("");$("#mom").innerHTML=MO.map((m,i)=>`<li><button data-mom="${i}"><b>${m[0]}</b><span><span>${m[1]}</span></span></button></li>`).join("");if(mom<0){st={vyber:true};vykresli()}else{const m=mom;mom=-1;moment(m)}}
return{nahraj,moment,pocet:MO.length,srovnej:ts,stop}})();
