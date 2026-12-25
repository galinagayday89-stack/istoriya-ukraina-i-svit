"use strict";
/* ===== Основа ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app=$("#app"),KEY="istoriya-uis-1";
const shuf=(a,rnd=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
/* Готові розділи та їхні теми */
const READY=()=>COURSE.flatMap(c=>c.s).filter(s=>s.ready);
const sidOf=id=>id.replace(/-\d+$/,""),num=id=>id.split("-")[2];
const ROM=["","І","ІІ","ІІІ","ІV","V","VІ"],secName=sid=>sid.split("-")[0]+" клас, "+(sid.endsWith("-0")?"вступ":"розділ "+ROM[sid.split("-")[1]]);
const topicOpts=(sel)=>READY().map(s=>`<optgroup label="${secName(s.id)}">${secTopics(s.id).map(t=>`<option value="${t.id}" ${t.id===sel?"selected":""}>${num(t.id)}. ${t.t}</option>`).join("")}</optgroup>`).join("");
const secOpts=(sel,pre="")=>READY().map(s=>`<option value="${pre+s.id}" ${pre+s.id===sel?"selected":""}>${secName(s.id)}</option>`).join("");
const scope=v=>v.startsWith("s")?secTopics(v.slice(1)):[topic(v)];
let curS=READY()[1].id;
const testN=sid=>Math.min(24,secTopics(sid).reduce((s,t)=>s+t.quiz.length,0)),qWord=n=>n+(n%10===1&&n%100!==11?" запитання":n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?" запитання":" запитань");
const tWord=n=>n+(n===1?" тема":n<5?" теми":" тем");
const secChips=fn=>{$$("[data-sec]").forEach(b=>b.onclick=()=>{curS=b.dataset.sec;fn()})};
const chipsHtml=()=>`<div class="chips">${READY().map(s=>`<button data-sec="${s.id}" class="${s.id===curS?"on":""}">${secName(s.id)}</button>`).join("")}</div>`;
const cap=s=>s[0].toUpperCase()+s.slice(1);
const topic=id=>TOPICS.find(t=>t.id===id),secTopics=sid=>TOPICS.filter(t=>t.id.startsWith(sid+"-"));
const section=sid=>COURSE.flatMap(c=>c.s).find(s=>s.id===sid);
let mem={};
function load(){try{mem=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){mem={}}mem.prog=mem.prog||{};mem.queue=mem.queue||[];mem.dev=mem.dev||uid()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(mem))}catch(e){}}
load();save();
const who=()=>mem.student?mem.student.name+"|"+mem.student.cls:"гість";
const P=()=>mem.prog[who()]=mem.prog[who()]||{};
const tp=id=>P()[id]=P()[id]||{};
const mark12=(k,n)=>Math.max(1,Math.round(k/n*12));
/* Вага кожної частини теми у відсотках */
const parts=[["th","Теорія",20],["term","Поняття",15],["ord","Хронологія",15],["map","Карта",15],["quiz","Тест",35]];
const pctOf=p=>{p=p||{};return Math.round(parts.reduce((s,[k,,w])=>s+(k==="quiz"?(p.quiz||0)/12*w:p[k]?w:0),0))};
const pct=id=>pctOf(P()[id]);
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
const secPct=sid=>avg(secTopics(sid).map(t=>pct(t.id)));
const clsPct=c=>avg(c.s.map(s=>secPct(s.id)));
let tt;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),2600)};
const bar=p=>`<div class="bar"><i style="width:${p}%"></i></div>`;
$("#avtor").textContent=CFG.avtor;

/* ===== Зв'язок із таблицею вчителя ===== */
async function post(url,data){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(data)});return r.json()}
const okUrl=u=>/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u||"");
const unb64=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));
const b64=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
{const k=new URLSearchParams(location.search).get("k");if(k)try{const o=unb64(k);if(okUrl(o.u)){mem.link={u:o.u,s:String(o.s||"")};save()}}catch(e){}}
function send(kind,tid,title,score,max,text){
  if(!mem.link||!mem.student)return;
  mem.queue.push({id:uid(),name:mem.student.name,cls:mem.student.cls,kind,tid,title,score,max,pct:/^\d+-\d+-\d+$/.test(tid)?pct(tid):"",text:text||""});save();flush()}
let busy=false;
async function flush(){if(busy||!mem.link||!mem.queue.length)return;busy=true;const n=mem.queue.length;
  try{const r=await post(mem.link.u,{type:"add",rows:mem.queue.slice(0,n)});if(r.ok){mem.queue=mem.queue.slice(n);save()}}catch(e){}busy=false}
addEventListener("online",flush);setInterval(flush,60000);flush();
function done(id,k){const p=tp(id);if(!p[k]){p[k]=1;save();send(parts.find(x=>x[0]===k)[1],id,topic(id).t,1,1)}}

/* ===== Доступ ===== */
let access=!CFG.licenzii;
async function checkAccess(){
  if(!CFG.licenzii)return true;
  const ask=mem.link&&mem.link.s?{type:"student",key:mem.link.s}:mem.code?{type:"check",code:mem.code,device:mem.dev}:null;
  if(!ask)return false;
  try{const r=await post(CFG.licenzii,ask);mem.okTime=r.ok?Date.now():0;if(r.student)mem.stud=r.student;save();return !!r.ok}
  catch(e){return Date.now()-(mem.okTime||0)<7*864e5}}
function gate(){app.innerHTML=`<div class="wrap"><form class="card gate"><h1>Вхід на платформу</h1><p>Учитель вводить код, отриманий після придбання. Учні заходять за посиланням від свого вчителя, без коду.</p><label>Код доступу<input id="code" autocomplete="off" required></label><button class="btn">Увійти</button><p id="gm" style="margin-top:14px">${esc(CFG.kontakt)}</p></form></div>`;
  $("form").onsubmit=async e=>{e.preventDefault();mem.code=$("#code").value.trim().toUpperCase();delete mem.link;save();$("#gm").textContent="Перевіряю код…";if(await checkAccess()){access=true;route()}else $("#gm").textContent="Код не підійшов. Перевірте його або напишіть авторці."}}

/* ===== Головна, курс ===== */
const V={};
V.golovna=()=>{const f=TOPICS.find(t=>pct(t.id)<100)||TOPICS[0];
 app.innerHTML=`<div class="wrap"><h1 class="sr">Історія: Україна і світ. 10–12 класи</h1><div class="hero"><img src="img/hero.jpg" alt="Компас, карта світу та краєвид Києва"><a class="btn" href="#t-${f.id}">${pct(TOPICS[0].id)?"Продовжити подорож":"Почати подорож"}</a></div>
 <div class="g3">${COURSE.map(c=>`<a class="cls" href="#klas-${c.n}" style="background-image:url(img/${c.img})"><b>${c.n} клас</b><span>${c.r}</span><div class="bar"><i style="width:${clsPct(c)}%"></i></div><small>Пройдено ${clsPct(c)} %</small></a>`).join("")}</div>
 <div class="beads" aria-hidden="true">${"<i></i>".repeat(5)}</div>
 <div class="g5">${[["teoriya","Теорія","kurs"],["praktyka","Практика","maisternya"],["zavdannya","Завдання","zavdannya"],["testy","Тести","testy"],["trenazhery","Тренажери","trenazhery"]].map(([i,n,h])=>`<a class="tile" href="#${h}"><img src="img/t_${i}.jpg" alt=""><span>${n}</span></a>`).join("")}</div></div>`};
const secRow=s=>`<a class="card sec" href="#rozdil-${s.id}"><h3>${s.t}</h3><span class="pill ${s.ready?"":"g"}">${s.ready?"Пройдено "+secPct(s.id)+" %":"Готується"}</span><p>${s.ready?tWord(secTopics(s.id).length)+", практична робота, підсумковий тест":tWord(s.topics.length)+" за програмою"}</p></a>`;
V.kurs=()=>{app.innerHTML=`<div class="wrap"><h1>Курс за класами</h1>${COURSE.map(c=>`<h2 id="k${c.n}">${c.n} клас <span class="pill">${c.r}</span></h2>${c.s.map(secRow).join("")}`).join("")}</div>`};
V.klas=n=>{const c=COURSE.find(c=>c.n==n);if(!c)return V.kurs();app.innerHTML=`<div class="wrap"><h1 class="sr">${c.n} клас</h1><a class="cls" style="background-image:url(img/${c.img});margin-bottom:22px" href="#kurs"><b>${c.n} клас</b><span>${c.r}</span><small>Усі класи</small></a>${c.s.map(secRow).join("")}${c.s.every(s=>s.ready)?`<div class="card sec"><h3>Узагальнення за рік. Річний тест</h3><a class="btn" href="#rik-${c.n}">Почати</a><p>24 запитання з усіх розділів, 12 балів.${P()["rik"+c.n]?` Найкращий результат: <b>${P()["rik"+c.n]}</b>.`:""}</p></div>`:""}</div>`};
const topicRow=(t,i,h)=>`<li><a class="trow" href="#${h||"t-"+t.id}"><i>${i+1}</i><b>${t.t}</b>${bar(pct(t.id))}<em>${pct(t.id)} %</em></a></li>`;
V.rozdil=sid=>{const s=section(sid);if(!s)return V.kurs();
 app.innerHTML=`<div class="wrap"><div class="banner"><a href="#klas-${sid.split("-")[0]}">${sid.split("-")[0]} клас</a><h1>${s.t}</h1></div>${s.ready?`<ol class="list">${secTopics(sid).map((t,i)=>topicRow(t,i)).join("")}</ol><div class="two" style="margin-top:18px"><div class="card"><h2>Практична робота</h2><p>${PRAKTYKUM[sid].t.replace("Практична робота. ","")}. 4 завдання, 12 балів.</p><a class="btn" href="#robota-${sid}">Перейти до роботи</a></div><div class="card"><h2>Підсумковий тест</h2><p>${qWord(testN(sid))}, оцінка за 12-бальною шкалою.${P()["test"+sid]?` Найкращий результат: <b>${P()["test"+sid]}</b>.`:""}</p><a class="btn" href="#test-${sid}">Почати тест</a></div></div>`
 :`<div class="card"><h2>Теми розділу</h2><p>Структуру взято з навчальної програми. Наповнення цього розділу готується.</p><ul>${s.topics.map(x=>`<li>${x}</li>`).join("")}</ul></div>`}</div>`};

/* ===== Тема ===== */
let tab="Теорія";const TABS=["Теорія","Лінія часу","Карта","Джерела","Практика","Тест"];
V.t=(id,keep)=>{const t=topic(id);if(!t)return V.kurs();if(!keep)tab="Теорія";const sid=id.replace(/-\d+$/,"");
 app.innerHTML=`<div class="wrap"><div class="banner"><a href="#rozdil-${sid}">Тема ${id.split("-")[2]}. До списку тем</a><h1>${t.t}</h1></div><div class="lay"><div class="tabs" role="group" aria-label="Частини теми">${TABS.map(x=>`<button data-t="${x}">${x}</button>`).join("")}</div><div><div class="card" id="pane"></div><div class="next"><button class="btn" id="nx">Далі</button></div></div><div class="card side" id="side"></div></div></div>`;
 $$(".tabs button").forEach(b=>b.onclick=()=>{tab=b.dataset.t;pane(t)});
 $("#nx").onclick=()=>{if(tab==="Теорія")done(id,"th");const i=TABS.indexOf(tab);if(i<5){tab=TABS[i+1];pane(t);app.scrollIntoView()}else{const a=secTopics(sid),n=a[a.indexOf(t)+1];location.hash=n?"t-"+n.id:"rozdil-"+sid}};pane(t)};
function side(id){const s=$("#side");if(!s)return;const p=tp(id);s.innerHTML=`<h2>Мій прогрес</h2><div class="ring" style="--p:${pct(id)}"><b>${pct(id)} %</b></div><ul>${parts.map(([k,n])=>`<li><span>${n}</span><b>${k==="quiz"?(p.quiz?p.quiz+" із 12":"—"):p[k]?"Готово":"—"}</b></li>`).join("")}</ul>`}
function pane(t){const el=$("#pane");$$(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===tab));side(t.id);
 $("#nx").textContent=tab==="Тест"?"Наступна тема":"Далі";
 if(tab==="Теорія")el.innerHTML=`<p class="key">${t.key}</p>${["10-1-5","10-1-6","10-1-7","10-1-10","10-1-12"].includes(t.id)?`<img class="pic" src="img/topic.jpg" alt="Український прапор, архівні світлини та краєвид Києва">`:""}<div class="read">${t.th.map(([h,x])=>`<h2>${h}</h2>${x}`).join("")}</div><h2>Постаті</h2><div class="ppl">${t.ppl.map(([n,d])=>`<div><b>${n}</b>${d}</div>`).join("")}</div><h2>Поняття</h2><dl class="read">${t.terms.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`;
 if(tab==="Лінія часу")el.innerHTML=`<h2>Лінія часу</h2>`+tline(t.ev);
 if(tab==="Карта"){el.innerHTML=`<h2>Карта подій</h2><p>Натисніть позначку, щоб дізнатися, що сталося. Кордони на карті сучасні.</p><div id="m"></div>`;drawMap($("#m"),t.map,{labels:1})}
 if(tab==="Джерела")el.innerHTML=`<h2>${t.src.t}</h2><p><span class="pill">${t.src.k}</span></p>${t.src.q}<h3>Запитання до джерела</h3><div id="sq"></div>`,openTasks($("#sq"),t,t.src.qs.map((q,i)=>["Джерела",q,"s"+i]));
 if(tab==="Практика"){el.innerHTML=`<h2>Поняття</h2><div id="a"></div><hr style="border:0;margin:14px"><h2>Хронологія</h2><div id="b"></div><hr style="border:0;margin:14px"><h2>Знайди на карті</h2><div id="c"></div><hr style="border:0;margin:14px"><h2>Завдання</h2><div id="d"></div>`;
  gMatch($("#a"),t.terms,()=>{done(t.id,"term");side(t.id)});gOrder($("#b"),t.ev,()=>{done(t.id,"ord");side(t.id)});gMap($("#c"),t.map,()=>{done(t.id,"map");side(t.id)});openTasks($("#d"),t,taskList(t))}
 if(tab==="Тест"){el.innerHTML=`<h2>Перевір себе</h2><div id="z"></div>`;quiz($("#z"),shuf(t.quiz),{now:1,end:(k,n)=>{const m=mark12(k,n),p=tp(t.id);p.quiz=Math.max(p.quiz||0,m);p.last=m;save();send("Тест",t.id,t.t,m,12);side(t.id)}})}}
const taskList=t=>[...t.tasks.p.map((q,i)=>["Базовий рівень",q,"p"+i]),...t.tasks.d.map((q,i)=>["Достатній рівень",q,"d"+i]),...t.tasks.v.map((q,i)=>["Високий рівень",q,"v"+i]),["Дискусія",t.disc,"x"]];
function openTasks(el,t,list,store){const p=store||tp(t.id);p.ans=p.ans||{};
 el.innerHTML=list.map(([l,q,k])=>`<div class="q"><label><span class="pill">${l}</span><br>${q}<textarea data-k="${k}">${esc(p.ans[k]||"")}</textarea></label><button class="btn line" data-s="${k}">Зберегти відповідь</button></div>`).join("");
 $$("textarea",el).forEach(a=>a.oninput=()=>{p.ans[a.dataset.k]=a.value;save()});
 $$("[data-s]",el).forEach(b=>b.onclick=()=>{const x=list.find(z=>z[2]===b.dataset.s),v=(p.ans[x[2]]||"").trim();if(!v)return toast("Спершу напишіть відповідь");save();send("Відповідь",t.id,t.t,"","",x[1].replace(/<[^>]+>/g,"")+"\n"+v);toast(mem.link&&mem.student?"Відповідь надіслано вчителю":"Відповідь збережено на цьому пристрої")})}

/* ===== Лінія часу ===== */
const tline=(ev,link)=>`<div class="tlh"><span>Світ</span><span>Україна</span></div><div class="tl">${[...ev].sort((a,b)=>a[0]<b[0]?-1:1).map(e=>`<${link?`a href="#t-${e[4]}"`:"div"} class="e ${e[2]}"><b>${cap(e[1])}</b>${e[3]}</${link?"a":"div"}>`).join("")}</div>`;
let tf="all";
V.liniya=()=>{const all=secTopics(curS).flatMap(t=>t.ev.map(e=>[...e,t.id])).filter(e=>tf==="all"||e[2]===tf);
 app.innerHTML=`<div class="wrap" style="max-width:1000px"><h1>Лінія часу: Україна і світ</h1><p>Події подано поруч, щоб було видно, як світове минуле перепліталося з українським. Натисніть подію, щоб перейти до теми.</p>${chipsHtml()}<div class="chips">${[["all","Усі події"],["u","Україна"],["w","Світ"]].map(([k,n])=>`<button data-f="${k}" class="${tf===k?"on":""}">${n}</button>`).join("")}</div>${tline(all,1)}</div>`;
 $$("[data-f]").forEach(b=>b.onclick=()=>{tf=b.dataset.f;V.liniya()});secChips(V.liniya)};

/* ===== Карта ===== */
const px=lo=>637.8137*lo*Math.PI/180,py=la=>-637.8137*Math.log(Math.tan(Math.PI/4+la*Math.PI/360));
const NAMES=[["Україна",31.2,49.3],["Польща",19.3,51.9],["Німеччина",10.2,50.9],["Франція",2.4,46.6],["Італія",12.6,43],["Румунія",25,45.8],["Білорусь",28,53.4],["Росія",39,55.2],["Угорщина",19.3,46.9],["Австрія",14.3,47.5],["Туреччина",33.5,39],["Чехія",15.4,49.7],["Велика Британія",-1.6,52.7],["Ірландія",-8,53],["Литва",23.8,55.3],["Іспанія",-3.6,40.2],["Швеція",15,59],["Болгарія",25.2,42.7]];
const NAMESW=[["Індія",79,22],["Китай",102,35],["Японія",138,37.4],["Монголія",103,46.8],["Іран",54,32.5],["Афганістан",66,33.7],["Ірак",43.4,32.6],["Сирія",38.6,35.2],["Єгипет",29.5,26.6],["Саудівська Аравія",44.5,24],["Туреччина",35.5,38.6],["Україна",31.2,49.3],["Казахстан",67,48],["Пакистан",69,29.5],["США",-99,39.5],["Канада",-105,56],["Мексика",-102.5,24],["Бразилія",-53,-10],["Аргентина",-65.5,-36],["Перу",-75,-10],["Колумбія",-73,4],["Венесуела",-66,7],["Болівія",-64.5,-17],["Чилі",-71,-30],["Куба",-79,21.8],["Алжир",3,28],["Росія",95,62],["Велика Британія",-1.6,52.7],["Франція",2.4,46.6]];
function drawMap(el,pts,o={}){
 const world=pts.some(p=>p[1]<-12||p[1]>44||p[2]<35||p[2]>62),LAND=world?MAPASVIT:MAPA,NM=world?NAMESW:NAMES;
 const xs=pts.map(p=>px(p[1])),ys=pts.map(p=>py(p[2]));let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 let w=Math.max(x1-x0,42)*1.35,h=Math.max(y1-y0,30)*1.5,cx=(x0+x1)/2,cy=(y0+y1)/2;
 el.innerHTML=`<div class="map"><svg role="group" aria-label="${world?"Карта світу":"Карта Європи"}"></svg><div class="zoom"><button aria-label="Наблизити">+</button><button aria-label="Віддалити">−</button></div>${o.game?"":`<div class="mi" aria-live="polite">Оберіть позначку на карті.</div>`}</div>`;
 const svg=$("svg",el);svg.innerHTML=LAND.map(([a,n,d])=>`<path class="c ${a==="UKR"?"ukr":""}" d="${d}"/>`).join("")+NM.map(n=>`<text class="cn" text-anchor="middle" x="${px(n[1])}" y="${py(n[2])}">${n[0]}</text>`).join("")+pts.map((p,i)=>`<g class="pt" data-i="${i}" tabindex="0" role="button" aria-label="${o.game?"Позначка "+(i+1):p[0]}"><circle class="hit"/><circle class="dot"/>${o.labels?`<text>${p[0]}</text>`:""}</g>`).join("");
 let fit=1;const draw=()=>{const W=svg.clientWidth||800,H=svg.clientHeight||500,fs=W<500?12.5:15;
  /* запас по краях, щоб назви не виходили за карту */
  if(fit){const pw=o.labels?Math.min(W*.26,130):40,ph=48;w=Math.max(42*1.2,(x1-x0)*W/(W-2*pw));h=Math.max(30*1.2,(y1-y0)*H/(H-2*ph));cx=(x0+x1)/2;cy=(y0+y1)/2}
  const k=Math.max(w/W,h/H),vw=W*k,vh=H*k;svg.setAttribute("viewBox",`${cx-vw/2} ${cy-vh/2} ${vw} ${vh}`);
  $$(".c",svg).forEach(c=>c.style.strokeWidth=.9*k);$$(".cn",svg).forEach(t=>{t.style.fontSize=13*k+"px";t.style.strokeWidth=3*k});
  const used=[];for(let pass=0;pass<3;pass++)pts.forEach((p,i)=>{const g=$$(".pt",svg)[i],x=xs[i],y=ys[i];const [a,b]=$$("circle",g);a.setAttribute("r",22*k);b.setAttribute("r",8*k);b.style.strokeWidth=2.5*k;[a,b].forEach(c=>{c.setAttribute("cx",x);c.setAttribute("cy",y)});
   const t=$("text",g);if(t){t.style.fontSize=fs*k+"px";const tw=(t.getComputedTextLength()||p[0].length*fs*.57*k)+3*k,th=(fs+2)*k,c=[[12*k,5*k],[-12*k-tw,5*k],[-tw/2,-14*k],[-tw/2,25*k],[10*k,-9*k],[10*k,21*k],[-10*k-tw,-9*k],[-10*k-tw,21*k],[-tw/2,-28*k],[-tw/2,39*k],[14*k,33*k],[-14*k-tw,33*k],[14*k,-22*k],[-14*k-tw,-22*k]];
   const L=cx-vw/2+3*k,R=cx+vw/2-3*k,T=cy-vh/2+3*k,B=cy+vh/2-3*k,ov=(a0,a1,b0,b1)=>Math.max(0,Math.min(a1,b1)-Math.max(a0,b0));
   const bad=([dx,dy],n)=>{const X=x+dx,X2=X+tw,Y=y+dy-th,Y2=y+dy+3*k;let r=n*.01;used.forEach((u,j)=>{if(j!==i)r+=ov(X,X2,u[0],u[2])*ov(Y,Y2,u[1],u[3])/k/k});pts.forEach((q,j)=>{if(j!==i)r+=ov(X,X2,xs[j]-9*k,xs[j]+9*k)*ov(Y,Y2,ys[j]-9*k,ys[j]+9*k)/k/k});r+=(Math.max(0,L-X)+Math.max(0,X2-R)+Math.max(0,T-Y)+Math.max(0,Y2-B))/k*20;r+=ov(X,X2,R-62*k,R)*ov(Y,Y2,T,T+112*k)/k/k;return r};
   const b2=c.map((z,n)=>[bad(z,n),z]).sort((m,n)=>m[0]-n[0])[0][1];used[i]=[x+b2[0],y+b2[1]-th,x+b2[0]+tw,y+b2[1]+3*k];t.setAttribute("x",x+b2[0]);t.setAttribute("y",y+b2[1]);t.style.strokeWidth=4*k}});
  $$(".cn",svg).forEach((t,i)=>{const x=px(NM[i][1]),y=py(NM[i][2]),n=NM[i][0].length*4*k;t.style.display=(used.some(u=>x-n<u[2]&&x+n>u[0]&&y-13*k<u[3]&&y>u[1])||pts.some((q,j)=>Math.abs(xs[j]-x)<n+9*k&&Math.abs(ys[j]-y)<16*k))?"none":""});return k};
 let k=draw();new ResizeObserver(()=>k=draw()).observe(svg);
 const [zi,zo]=$$(".zoom button",el);zi.onclick=()=>{fit=0;w/=1.4;h/=1.4;k=draw()};zo.onclick=()=>{fit=0;w=Math.min(w*1.4,world?4200:900);h=Math.min(h*1.4,world?3000:700);k=draw()};
 let d=null,moved=0;svg.onpointerdown=e=>{d=[e.clientX,e.clientY];moved=0};svg.onpointermove=e=>{if(!d)return;const a=e.clientX-d[0],b=e.clientY-d[1];moved+=Math.abs(a)+Math.abs(b);if(moved>6){fit=0;cx-=a*k;cy-=b*k;d=[e.clientX,e.clientY];draw()}};svg.onpointerup=svg.onpointerleave=()=>d=null;
 const pick=g=>{const i=+g.dataset.i;if(o.game)return o.game(i,g);$$(".pt",svg).forEach(x=>x.classList.toggle("on",x===g));const p=pts[i];$(".mi",el).innerHTML=`<b>${p[0]}.</b> ${p[3]}${p[4]?` <a style="color:#cfe1ff" href="#t-${p[4]}">До теми</a>`:""}`};
 $$(".pt",svg).forEach(g=>{g.onclick=()=>{if(moved<=6)pick(g)};g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(g)}}})}
let mapT="s"+curS;
V.karta=()=>{const list=scope(mapT).flatMap(t=>t.map.map(p=>[...p,t.id]));
 app.innerHTML=`<div class="wrap"><h1>Карта подій</h1><div class="row"><select id="mt" aria-label="Тема"><optgroup label="Увесь розділ">${secOpts(mapT,"s")}</optgroup>${topicOpts(mapT)}</select><span>Кордони сучасні, позначки показують історичні події.</span></div><div id="m"></div></div>`;
 /* в одному місті могло статися кілька подій */const by={};list.forEach(p=>{const n=p[0].replace(/^.*, (?=Київ)/,"");by[n]?by[n][3]+="<br>"+p[3]:by[n]=[n,...p.slice(1)]});
 $("#mt").onchange=e=>{mapT=e.target.value;V.karta()};drawMap($("#m"),Object.values(by),{labels:mapT[0]!=="s"})};

/* ===== Вправи ===== */
function quiz(el,qs,o){let i=0,k=0;const log=[];
 const step=()=>{const [q,op,ex]=qs[i],s=shuf(op);el.innerHTML=`<div class="q"><p class="pill">Запитання ${i+1} із ${qs.length}</p><h3>${q}</h3><div class="opts">${s.map(x=>`<button>${x}</button>`).join("")}</div><div id="ex"></div></div>`;
  $$(".opts button",el).forEach((b,j)=>b.onclick=()=>{const ok=s[j]===op[0];if(ok)k++;log.push([q,op[0],s[j],ex]);if(!o.now){i++;return i<qs.length?step():fin()}
   $$(".opts button",el).forEach((c,z)=>{c.disabled=true;if(s[z]===op[0])c.classList.add("good")});if(!ok)b.classList.add("bad");
   $("#ex",el).innerHTML=`<p class="note ${ok?"ok":"no"}"><b>${ok?"Правильно.":"Неправильно."}</b> ${ex||""}</p><button class="btn dark">${i+1<qs.length?"Наступне запитання":"Показати результат"}</button>`;const n=$("#ex button",el);n.onclick=()=>{i++;i<qs.length?step():fin()};n.focus()})};
 const fin=()=>{const m=mark12(k,qs.length);o.end&&o.end(k,qs.length);el.innerHTML=`<div class="res"><p class="big">${m}</p><p>балів із 12. Правильних відповідей: ${k} із ${qs.length}.</p><button class="btn">Пройти ще раз</button></div>${o.now?"":`<h3>Розбір помилок</h3>${log.filter(l=>l[1]!==l[2]).map(l=>`<div class="note no" style="margin-bottom:10px"><b>${l[0]}</b><br>Ваша відповідь: ${l[2]}<br>Правильна: <b>${l[1]}</b>. ${l[3]}</div>`).join("")||"<p>Помилок немає. Чудовий результат!</p>"}`}`;$(".btn",el).onclick=()=>{if(o.again)return o.again();i=k=0;log.length=0;qs=shuf(qs);step()}};step()}
const again=(el,fn)=>{const b=document.createElement("button");b.className="btn line";b.textContent="Ще раз";b.onclick=fn;el.append(b)};
function gMatch(el,terms,end){const L=shuf(terms),R=shuf(terms);let a=null,b=null,n=0;
 el.innerHTML=`<p>Оберіть поняття, а потім його пояснення.</p><div class="mt"><div>${L.map(t=>`<button>${t[0]}</button>`).join("")}</div><div>${R.map(t=>`<button>${t[1]}</button>`).join("")}</div></div><p class="m" aria-live="polite"></p>`;
 const [A,B]=$$(".mt>div",el).map(d=>$$("button",d));const chk=()=>{if(a===null||b===null)return;const x=A[a],y=B[b],ok=L[a]===R[b];[x,y].forEach(z=>{z.classList.remove("sel");z.classList.add(ok?"good":"bad");if(ok)z.disabled=true;else setTimeout(()=>z.classList.remove("bad"),700)});a=b=null;if(ok&&++n===L.length){$(".m",el).innerHTML=`<span class="note ok">Усі пари знайдено.</span> `;end&&end();again($(".m",el),()=>gMatch(el,terms,end))}};
 A.forEach((x,i)=>x.onclick=()=>{A.forEach(z=>z.classList.remove("sel"));x.classList.add("sel");a=i;chk()});B.forEach((x,i)=>x.onclick=()=>{B.forEach(z=>z.classList.remove("sel"));x.classList.add("sel");b=i;chk()})}
function gOrder(el,ev,end){const good=[...ev].sort((a,b)=>a[0]<b[0]?-1:1),s=shuf(ev);let n=0;
 el.innerHTML=`<p>Натискайте події по черзі: від найранішої до найпізнішої.</p><div class="ord">${s.map(e=>`<button>${e[3]}</button>`).join("")}</div><p class="m" aria-live="polite"></p>`;
 $$(".ord button",el).forEach((b,i)=>b.onclick=()=>{if(s[i]===good[n]){n++;b.disabled=true;b.classList.add("good");b.innerHTML=`<span>${n}</span>${s[i][3]} <b>(${s[i][1]})</b>`;if(n===s.length){$(".m",el).innerHTML=`<span class="note ok">Послідовність правильна.</span> `;end&&end();again($(".m",el),()=>gOrder(el,ev,end))}}else{b.classList.add("bad");setTimeout(()=>b.classList.remove("bad"),700)}})}
function gMap(el,pts,end){const ord=shuf(pts.map((_,i)=>i));let n=0;el.innerHTML=`<p class="note" id="mq" aria-live="polite"></p><div class="mm"></div>`;const Q=$("#mq",el),say=()=>Q.innerHTML=`Знайдіть на карті: <b>${pts[ord[n]][0]}</b>`;say();
 drawMap($(".mm",el),pts,{game:(i,g)=>{if(n>=ord.length)return;if(i===ord[n]){g.classList.add("ok");n++;if(n===ord.length){Q.innerHTML="<b>Усі місця знайдено.</b> ";Q.classList.add("ok");end&&end();again(Q,()=>gMap(el,pts,end))}else say()}else if(!g.classList.contains("ok"))toast("Це інше місце. Спробуйте ще раз")}})}
function gCards(el,terms){let i=0,b=0;const s=shuf(terms);const d=()=>{el.innerHTML=`<button class="flip ${b?"b":""}">${s[i][b]}</button><div class="next"><button class="btn line">Назад</button><button class="btn">Вперед</button></div><p style="text-align:center;margin-top:10px">Картка ${i+1} із ${s.length}. Натисніть на неї, щоб перевернути.</p>`;$(".flip",el).onclick=()=>{b=1-b;d();$(".flip",el).focus()};const [p,n]=$$(".next button",el);p.onclick=()=>{i=(i+s.length-1)%s.length;b=0;d()};n.onclick=()=>{i=(i+1)%s.length;b=0;d()}};d()}
const pickQ=(items,all,n,q)=>shuf(items).slice(0,n).map(([a,b])=>[q(b),[a,...shuf([...new Set(all.filter(x=>x!==a))]).slice(0,3)],""]);
const uniq=(a,i=0)=>[...new Map(a.map(x=>[x[i],x])).values()];

/* ===== Тренажери ===== */
let trT="s"+curS,trK="Терміни";
const TR={"Терміни":"З'єднай поняття з поясненням","Хронологія":"Розташуй події в часі","Карта":"Знайди місце події","Дата-бліц":"Обери правильну дату","Хто це?":"Упізнай історичну постать","Картки":"Повтори поняття, перегортаючи картки","Мікс":"10 випадкових запитань"};
V.trenazhery=()=>{app.innerHTML=`<div class="wrap"><h1>Тренажери</h1><div class="row"><select id="tt" aria-label="Тема"><optgroup label="Увесь розділ">${secOpts(trT,"s")}</optgroup>${topicOpts(trT)}</select></div><div class="tools">${Object.entries(TR).map(([k,d])=>`<button data-k="${k}" class="${k===trK?"on":""}"><b>${k}</b>${d}</button>`).join("")}</div><div class="card" id="g"></div></div>`;
 $("#tt").onchange=e=>{trT=e.target.value;run()};$$("[data-k]").forEach(b=>b.onclick=()=>{trK=b.dataset.k;$$("[data-k]").forEach(x=>x.classList.toggle("on",x===b));run();$("#g").scrollIntoView({block:"nearest"})});
 const run=()=>{const el=$("#g"),ts=scope(trT),all=TOPICS,f=(a,k)=>a.flatMap(t=>t[k]);
  const terms=uniq(f(ts,"terms")),ev=uniq(f(ts,"ev"),1);
  if(trK==="Терміни")gMatch(el,shuf(terms).slice(0,6));if(trK==="Хронологія")gOrder(el,shuf(uniq(ev)).slice(0,6));if(trK==="Карта")gMap(el,shuf(uniq(f(ts,"map"))).slice(0,7));if(trK==="Картки")gCards(el,terms);
  const Z=(mk)=>quiz(el,mk(),{now:1,again:()=>Z(mk)});
  if(trK==="Дата-бліц")Z(()=>pickQ(ev.map(e=>[cap(e[1]),e[3]]),f(all,"ev").map(e=>cap(e[1])),10,b=>b+": коли це сталося?"));
  if(trK==="Хто це?")Z(()=>pickQ(uniq(f(ts,"ppl")),f(all,"ppl").map(p=>p[0]),10,b=>cap(b)+". Хто це?"));
  if(trK==="Мікс")Z(()=>shuf(f(ts,"quiz")).slice(0,10))};run()};

/* ===== Завдання, тести, практична, майстерня ===== */
V.zavdannya=()=>{app.innerHTML=`<div class="wrap"><h1>Завдання</h1><p>У кожній темі є завдання трьох рівнів, робота з джерелом і питання для дискусії.</p>${chipsHtml()}<ol class="list">${secTopics(curS).map((t,i)=>topicRow(t,i,"z-"+t.id)).join("")}</ol></div>`;secChips(V.zavdannya)};
V.z=id=>{const t=topic(id);if(!t)return V.zavdannya();app.innerHTML=`<div class="wrap" style="max-width:900px"><p><a href="#zavdannya">Усі завдання</a></p><h1>${t.t}</h1><div class="card" id="d"></div><a class="btn" href="#t-${id}">Відкрити тему</a></div>`;openTasks($("#d"),t,taskList(t))};
V.testy=()=>{app.innerHTML=`<div class="wrap"><h1>Тести</h1>${chipsHtml()}<div class="card sec"><h3>Підсумковий тест. ${section(curS).t}</h3><a class="btn" href="#test-${curS}">Почати</a><p>${qWord(testN(curS))}, 12 балів</p></div><h2>Тести за темами</h2><ol class="list">${secTopics(curS).map((t,i)=>`<li><a class="trow" href="#q-${t.id}"><i>${i+1}</i><b>${t.t}</b><span class="bar"><i style="width:${(tp(t.id).quiz||0)/12*100}%"></i></span><em>${tp(t.id).quiz||"—"}</em></a></li>`).join("")}</ol></div>`;secChips(V.testy)};
V.q=id=>{if(!topic(id))return V.testy();tab="Тест";V.t(id,1)};
const pool24=(sid,rnd)=>{const ts=secTopics(sid),a=[],b=[];ts.forEach(t=>{const q=shuf(t.quiz,rnd);a.push(q[0]);b.push(...q.slice(1))});return shuf([...a,...shuf(b,rnd).slice(0,24-a.length)],rnd)};
V.test=sid=>{const s=section(sid);if(!s||!s.ready)return V.testy();app.innerHTML=`<div class="wrap" style="max-width:860px"><h1>Підсумковий тест</h1><p>${s.t}</p><div class="card" id="z"></div></div>`;quiz($("#z"),pool24(sid),{again:()=>V.test(sid),end:(k,n)=>{const m=mark12(k,n);P()["test"+sid]=Math.max(P()["test"+sid]||0,m);save();send("Підсумковий тест",sid,s.t,m,12)}})};
V.rik=n=>{const c=COURSE.find(c=>c.n==n);if(!c||!c.s.every(s=>s.ready))return V.testy();const ss=c.s.filter(s=>!s.id.endsWith("-0")),qs=[];ss.forEach((s,i)=>qs.push(...shuf(secTopics(s.id).flatMap(t=>t.quiz)).slice(0,Math.floor(24/ss.length)+(i<24%ss.length?1:0))));app.innerHTML=`<div class="wrap" style="max-width:860px"><h1>Річний тест. ${c.n} клас</h1><div class="card" id="z"></div></div>`;quiz($("#z"),shuf(qs),{again:()=>V.rik(n),end:(k,l)=>{const m=mark12(k,l);P()["rik"+n]=Math.max(P()["rik"+n]||0,m);save();send("Підсумковий тест",n+"-rik","Річний тест, "+n+" клас",m,12)}})};
V.robota=sid=>{const w=PRAKTYKUM[sid];if(!w)return V.kurs();const st=P()["prak"+sid]=P()["prak"+sid]||{};app.innerHTML=`<div class="wrap" style="max-width:900px"><h1>${w.t}</h1><div class="card" id="d"></div></div>`;openTasks($("#d"),{id:sid,t:w.t},w.items.map((x,i)=>[x[0]+", "+x[2]+" бали",x[1],"r"+i]),st)};
const MA={"SWOT-аналіз":["Сильні сторони","Слабкі сторони","Можливості","Загрози"],"Т-таблиця":["За, здобутки","Проти, вади"],"Картка Фреєра":["Визначення","Ознаки","Приклади","Що до поняття не належить"],"Сенкан":["1 рядок: тема, один іменник","2 рядок: два прикметники","3 рядок: три дієслова","4 рядок: фраза з чотирьох слів","5 рядок: синонім, висновок"],"Історичний портрет":["Ім'я, роки життя","Ким був, за що відомий","Рішення, які змінили історію","Різні оцінки діяльності","Моя оцінка"],"Аналіз плаката":["Хто створив і коли","До кого звертається","Мета","Засоби впливу","Про що мовчить"]};let mk="SWOT-аналіз";
V.maisternya=()=>{const st=P().maister=P().maister||{},d=st[mk]=st[mk]||{t:"",v:[]};app.innerHTML=`<div class="wrap"><h1>Практика: майстерня історика</h1><div class="chips">${Object.keys(MA).map(k=>`<button data-k="${k}" class="${k===mk?"on":""}">${k}</button>`).join("")}</div><div class="card"><label>Тема роботи<input id="mtt" value="${esc(d.t)}" placeholder="Наприклад: зовнішня політика УНР"></label><div class="two">${MA[mk].map((f,i)=>`<label>${f}<textarea data-i="${i}">${esc(d.v[i]||"")}</textarea></label>`).join("")}</div><button class="btn" id="ms">Зберегти роботу</button></div></div>`;
 $$("[data-k]").forEach(b=>b.onclick=()=>{mk=b.dataset.k;V.maisternya()});$("#mtt").oninput=e=>{d.t=e.target.value;save()};$$("[data-i]").forEach(a=>a.oninput=()=>{d.v[a.dataset.i]=a.value;save()});
 $("#ms").onclick=()=>{if(!d.t.trim()||!d.v.some(Boolean))return toast("Укажіть тему й заповніть поля");send("Відповідь","maisternya",mk+": "+d.t,"","",MA[mk].map((f,i)=>f+": "+(d.v[i]||"")).join("\n"));toast(mem.link&&mem.student?"Роботу надіслано вчителю":"Роботу збережено на цьому пристрої")}};

/* ===== Учень і прогрес ===== */
V.uchen=()=>{const s=mem.student||{};app.innerHTML=`<div class="wrap"><form class="card gate"><h1>Вхід для учня</h1><p>${mem.link?"Ваші результати автоматично надходитимуть учителю.":"Прогрес зберігатиметься на цьому пристрої. Щоб результати бачив учитель, відкрийте сайт за його посиланням."}</p><label>Прізвище та ім'я<input id="sn" value="${esc(s.name)}" required maxlength="60" autocomplete="name"></label><label>Клас<input id="sc" value="${esc(s.cls)}" required maxlength="10" placeholder="10-А"></label><button class="btn">Увійти</button></form></div>`;
 $("form").onsubmit=e=>{e.preventDefault();const name=$("#sn").value.trim().replace(/\s+/g," "),cls=$("#sc").value.trim().toUpperCase();if(!name||!cls)return;const g=!mem.student&&mem.prog["гість"];mem.student={name,cls};if(g&&!mem.prog[who()])mem.prog[who()]=g;if(g)delete mem.prog["гість"];save();location.hash="progres"}};
V.progres=()=>{const sid=curS,all=secPct(sid),ts=secTopics(sid),started=ts.filter(t=>pct(t.id)),full=ts.filter(t=>pct(t.id)>=80),qz=ts.map(t=>tp(t.id).quiz).filter(Boolean),weak=ts.filter(t=>tp(t.id).quiz&&tp(t.id).quiz<7),n=ts.find(t=>pct(t.id)<80);
 app.innerHTML=`<div class="wrap"><h1>${mem.student?esc(mem.student.name)+", "+esc(mem.student.cls):"Мій прогрес"}</h1>${chipsHtml()}<div class="lay" style="grid-template-columns:repeat(auto-fit,minmax(270px,1fr))"><div class="card side" style="position:static"><h2>${secName(sid)}</h2><div class="ring" style="--p:${all}"><b>${all} %</b></div><ul><li><span>Розпочато тем</span><b>${started.length} із ${ts.length}</b></li><li><span>Засвоєно тем</span><b>${full.length}</b></li><li><span>Середній бал за тести</span><b>${qz.length?(qz.reduce((a,b)=>a+b)/qz.length).toFixed(1).replace(".",","):"—"}</b></li><li><span>Підсумковий тест</span><b>${P()["test"+sid]||"—"}</b></li></ul></div>
 <div class="card"><h2>Що робити далі</h2>${weak.length?`<p>Варто повторити, бо результат тесту нижчий за 7 балів:</p><ul>${weak.map(t=>`<li><a href="#t-${t.id}">${t.t}</a> (${tp(t.id).quiz})</li>`).join("")}</ul>`:"<p>Тем із низьким результатом немає.</p>"}${n?`<a class="btn" href="#t-${n.id}">${pct(n.id)?"Продовжити":"Почати"}: тема ${n.id.split("-")[2]}</a>`:`<a class="btn" href="#test-${sid}">Скласти підсумковий тест</a>`}<p style="margin-top:14px"><a href="#uchen">${mem.student?"Змінити учня":"Увійти під своїм ім'ям"}</a></p></div></div><h2>Знання за темами</h2><ol class="list">${ts.map((t,i)=>topicRow(t,i)).join("")}</ol></div>`;secChips(V.progres)};

/* ===== Маршрути ===== */
function route(){if(!access)return gate();const h=location.hash.slice(1)||"golovna",m=h.match(/^([a-z]+)(?:-(.+))?$/);(m&&V[m[1]]||V.golovna)(m&&m[2]);
 $$("#nav a").forEach(a=>a.classList.toggle("on",a.hash==="#"+h));scrollTo(0,0)}
addEventListener("hashchange",route);
addEventListener("DOMContentLoaded",async()=>{if(!access)access=await checkAccess();route()});
