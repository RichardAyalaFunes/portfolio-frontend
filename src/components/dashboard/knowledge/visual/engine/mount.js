/* Views: library, path, lessons, films, board, RAG zoom, pattern comparison, recall cards.
   mount() draws them inside a shadow root and returns open(id) and destroy(). */
import {TEMPLATE} from './template.js';
import {WORDS} from './words.js';
import {LS} from './lessons-core.js';
import {setScope, $, $$, calm, C, T, box, cross, collect, paint, shape, store, voice} from './lib.js';
import {FILM_GROW} from './film-grow.js';
import {FILM_AI} from './film-ai.js';
import {S} from './rag.js';
import {PT, Lane} from './patterns.js';
import {BOARD} from './board.js';
import {ROOMS, SPECIAL, PAGE, PATH, ORDER, PROPS, lessonLinks} from './library.js';

const BASE='/dashboard/knowledge/visual/';

export function mount(root,{navigate,toTop}){
root.innerHTML=TEMPLATE;
setScope(root);
const ticks={};let view='';
const go=id=>$(id).scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});

/* ---------- film player, shared by every story ---------- */
class Film{
 constructor(root,f,mins){this.f=f;this.end=f.ch.length*f.beat;this.t=0;this.on=false;this.c=-1;this.asked={};this.hold=0;
  root.innerHTML=`<div class="duo"><div><div class="stage"><svg viewBox="${f.box}" role="img" aria-label="Animated story">${f.html}</svg><button class="cover" style="position:absolute;inset:0;margin:auto;width:max-content;height:56px;background:var(--ink);color:var(--bg);font-weight:600;padding:0 24px">Play the story, ${mins}</button></div><div class="bar"><button class="go p">Play</button><input type="range" style="flex:1 1 200px;height:48px;margin:0;accent-color:var(--check)" min="0" max="${this.end}" step="0.1" value="0" aria-label="Position in the story"></div></div><div class="side" aria-live="polite"><div class="side cap"></div><div class="ask" hidden></div></div></div><div class="steps ch" style="margin-top:16px"></div>`;
  const q=s=>$(s,root);this.q=q;this.L=collect(q('svg'));
  q('.ch').innerHTML=f.ch.map((c,i)=>c[0]?`<button data-i="${i}">${c[0]}</button>`:'').join('');
  $$('.ch button',root).forEach(b=>b.onclick=()=>{q('.cover').hidden=true;this.seek(+b.dataset.i*f.beat+(calm?f.beat-1:.01));if(!calm)this.play(true)});
  q('.cover').onclick=()=>{q('.cover').hidden=true;this.t=0;this.c=-1;this.play(true)};
  q('.p').onclick=()=>{q('.cover').hidden=true;if(this.hold){this.unask();this.play(true)}else if(this.t>=this.end){this.asked={};this.t=0;this.c=-1;this.play(true)}else this.play(!this.on)};
  q('input').oninput=e=>{q('.cover').hidden=true;this.play(false);voice.stop();this.seek(+e.target.value)};
  this.show(5)}
 play(on){this.on=on;if(on){if(this.c<0||!voice.live)this.c=-1;this.show();voice.pause(false)}else voice.pause(true);this.btn()}
 btn(){this.q('.p').textContent=this.hold?'Skip the question':this.on?'Pause':this.t>=this.end?'Watch again':'Play'}
 show(at){const t=at??this.t;paint(this.L,t);if(at)return this.cap(0,1);this.q('input').value=t;this.cap(Math.min(this.f.ch.length-1,Math.floor(t/this.f.beat)))}
 cap(i,quiet){if(i===this.c)return;if(!quiet)this.c=i;const c=this.f.ch[i],pain=/^What hurts/.test(c[2]);this.q('.cap').innerHTML=`<p class="lead">${c[1]}</p><span class="term${pain?' pain':''}">${c[2]}</span><p class="s">${c[3]}</p>`;
  let k=i;while(!this.f.ch[k][0])k--;$$('.ch button',this.q('.ch')).forEach(b=>+b.dataset.i===k?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));if(this.on&&!quiet)voice.say(c[1])}
 seek(t){this.unask();this.t=t;const k=Math.floor(t/this.f.beat);for(const a in this.f.ask)this.asked[a]=+a<=k;if(!this.on)this.c=-1;this.show();this.btn()}
 unask(){this.hold=0;this.q('.ask').hidden=true}
 question(k){const[t,o,ok,why]=this.f.ask[k],el=this.q('.ask');this.hold=k;this.asked[k]=1;el.hidden=false;el.innerHTML=`<b>${t}</b>`+o.map((x,i)=>`<button data-i="${i}">${x}</button>`).join('');voice.say(t);
  $$('button',el).forEach(b=>b.onclick=()=>{$$('button',el).forEach((z,i)=>{z.disabled=true;if(i===ok)z.classList.add('ok')});if(+b.dataset.i!==ok)b.classList.add('no');voice.say(why);el.insertAdjacentHTML('beforeend',`<p>${why}</p><button class="go">Keep watching</button>`);el.lastElementChild.onclick=()=>{this.unask();this.play(true)};el.lastElementChild.focus({preventScroll:true})});this.btn()}
 tick(dt){if(!this.on||this.hold)return;const B=this.f.beat,n=this.t+dt,k=Math.floor(n/B);if(k>Math.floor(this.t/B)){if(voice.busy())return;if(this.f.ask[k]&&!this.asked[k])return this.question(k)}
  this.t=Math.min(this.end,n);if(this.t>=this.end){this.on=false;this.btn()}this.show()}
}
const films={grow:new Film($('#film-grow'),FILM_GROW,'1 min 30'),ai:new Film($('#film-ai'),FILM_AI,'1 min 20')};
ticks.grow=dt=>films.grow.tick(dt);ticks.aifail=dt=>films.ai.tick(dt);

/* ---------- library, path, progress ---------- */
let read=store.get('read',{}),room='agentic';
const N=ORDER.length,small=()=>innerWidth<=900;
$('#house').innerHTML=`<path d="M8 64L176 -52H464L632 64z" fill="#3a2744"/>`+box(12,56,616,348,'#e9d3c4',4)+box(192,-36,256,100,'#e9d3c4',4)+box(0,400,640,128,'#241a2b',0)+ROOMS.map(r=>{const[x,y,w,h]=r.at,c=r.q.length+(r.q.length>1?' questions':' question');return`<g class="room" data-k="${r.k}" role="button" tabindex="0" aria-label="${r.n}, ${c}" transform="translate(${x} ${y})"><rect class="wall" x="4" y="4" width="${w-8}" height="${h-8}" rx="4" fill="${r.c}"/><g transform="translate(0 -4)" pointer-events="none">${PROPS[r.k]()}</g><g pointer-events="none">${T(16,30,r.n,'st')}${T(16,50,c,'st sm')}</g></g>`}).join('');
const openRoom=(k,tap)=>{room=k;const r=ROOMS.find(r=>r.k===k);$$('.room').forEach(g=>g.setAttribute('aria-pressed',g.dataset.k===k));$('#room').innerHTML=`<h2>${r.n}</h2><div>${r.q.map(id=>`<a href="${BASE}${id}">${k==='cloud'&&id==='grow'?'What is each box for?':PAGE(id).q}<span class="mk${read[id]?' y':''}">${read[id]?'Read':''}</span><span class="kw">${WORDS[id].map(w=>w[0]).join(', ')}</span></a>`).join('')}</div>`;if(tap&&small())go('#room')};
$$('.room').forEach(g=>{g.onclick=()=>openRoom(g.dataset.k,1);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openRoom(g.dataset.k,1)}}});
const home=()=>{const d=ORDER.filter(x=>read[x]).length,nx=ORDER.find(x=>!read[x]);$('#libsum').textContent=d?`${d} of ${N} lessons read. Tap a room.`:`${N} short lessons in nine rooms. Tap a room.`;const c=$('#cont');c.href=BASE+(nx||'remember');c.textContent=nx?(d?'Continue: ':'Start: ')+PAGE(nx).n0:'All read. Review them';openRoom(room);
 $('#plist').innerHTML=PATH.map((id,i)=>`<a href="${BASE}${id}"><span class="num${read[id]?' y':''}">${i+1}</span><span><b>${PAGE(id).q}</b><br><span class="s">${PAGE(id).n}</span></span></a>`).join('')};
for(const id of ORDER)PAGE(id).n0=PAGE(id).n||PAGE(id).q;

/* ---------- step by step animation ---------- */
let flow=null;
class Flow{
 constructor(root,fs){this.fs=fs;this.root=root;this.i=0;root.innerHTML=(fs.length>1?`<div class="tabs">${fs.map((f,i)=>`<button data-i="${i}">${f.t}</button>`).join('')}</div>`:'')+`<div class="flow"><svg viewBox="0 0 480 256" role="img"></svg><p class="cp" aria-live="polite"></p><div class="ct"><button data-d="-1" aria-label="Step back">‹</button><button class="go p">Play</button><button data-d="1" aria-label="Next step">›</button></div></div>`;
  $$('.tabs button',root).forEach(b=>b.onclick=()=>{this.pick(+b.dataset.i);this.play(true)});
  $('.p',root).onclick=()=>{if(!this.on&&this.t>=this.L.len-.001)this.t=-1;this.play(!this.on)};
  $$('.ct [data-d]',root).forEach(b=>b.onclick=()=>{this.on=false;voice.stop();const c=Math.max(0,Math.min(this.L.len-1,Math.floor(this.t)+ +b.dataset.d));this.t=c+(calm?.99:.001);this.step=!calm;this.show(1)});this.pick(0)}
 pick(i){this.i=i;const f=this.fs[i];this.L=new Lane($('svg',this.root),{nodes:f.nodes,b:f.b});$('svg',this.root).setAttribute('aria-label',f.t);this.t=-1;this.on=false;this.step=false;$$('.tabs button',this.root).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));this.show()}
 show(say){const c=Math.floor(this.t);this.L.draw(Math.max(0,this.t));$('.cp',this.root).textContent=c<0?this.fs[this.i].t+'. Press play, or go step by step.':this.L.p.b[Math.min(c,this.L.len-1)][1];$('.p',this.root).textContent=this.on?'Pause':this.t>=this.L.len-.001?'Play again':'Play';if(say&&c>=0&&c<this.L.len)voice.say(this.L.p.b[c][1])}
 play(on){this.on=on;this.step=false;if(on){if(this.t<0)this.t=0;else if(this.t>=this.L.len)this.t=0;this.show(1)}else{voice.stop();this.show()}}
 tick(dt){if(!this.on&&!this.step)return;const n=this.t+dt/2.4,k=Math.floor(n);if(k>Math.floor(this.t)){if(this.step){this.step=false;return}if(voice.busy())return;if(k>=this.L.len){this.t=this.L.len;this.on=false;this.show();return}this.t=n;this.show(1);return}this.t=n;this.L.draw(n)}
}
ticks.lesson=dt=>flow&&flow.tick(dt);
const links=l=>l.length?`Your full notes: ${lessonLinks(l)}`:'';
const openLesson=id=>{const L=LS[id];$('#lesson').innerHTML=`<h1>${L.q}</h1><p class="lead" style="margin-top:16px;max-width:36em">${L.s}</p>
<div class="cols"><div class="stick"><div id="flow"></div></div><div class="qa"><p style="margin:0"><b>Picture this.</b> ${L.like}</p>${L.gap?`<p class="gap" style="margin:0">${L.gap}</p>`:''}${L.p.map(p=>`<section><h3>${p[0]}</h3><p>${p[1]}</p>${p[2]?`<pre tabindex="0">${p[2]}</pre>`:''}</section>`).join('')}</div></div>
${L.quiz?`<section class="block"><h2>Try it</h2><div class="quiz2">${L.quiz.map((q,i)=>`<div class="ask" data-q="${i}"><b>${q[0]}</b>${q[1].map((o,j)=>`<button data-i="${j}">${o}</button>`).join('')}</div>`).join('')}</div></section>`:''}
<section class="block say"><b>Say it in an interview</b><p style="margin-top:8px">${L.say}</p></section>
<p class="s" style="margin-top:24px">${links(L.l)}${L.src?`${L.l.length?'<br>':''}Sources: ${L.src.map(s=>`<a href="${s[1]}">${s[0]}</a>`).join(', ')}`:''}</p>`;
 flow=new Flow($('#flow'),L.f);
 $$('#lesson [data-q]').forEach(el=>{const q=L.quiz[+el.dataset.q];$$('button',el).forEach(b=>b.onclick=()=>{$$('button',el).forEach((z,i)=>{z.disabled=true;if(i===q[2])z.classList.add('ok')});if(+b.dataset.i!==q[2])b.classList.add('no');el.insertAdjacentHTML('beforeend',`<p>${q[3]}</p>`)})})};
const ending=id=>{const e=$('#end');e.hidden=!id;if(!id)return;const i=ORDER.indexOf(id),nx=ORDER[(i+1)%N];const have=WORDS[id].map(w=>w[0].toLowerCase()),names=[...WORDS[id],...((LS[id]||{}).names||[]).filter(n=>!have.some(x=>x.startsWith(n[0].toLowerCase().split(/ \(/)[0])))];e.innerHTML=`<section><h2>Words engineers use here</h2><p class="s" style="margin-top:8px">Try to use three of them in one sentence about your own work.</p><dl class="two">${names.map(n=>`<div><dt>${n[0]}</dt><dd>${n[1]}</dd></div>`).join('')}</dl></section><button class="go">${read[id]?'Next: ':'Mark as read. Next: '}${PAGE(nx).n0}</button><p class="s">Lesson ${i+1} of ${N}</p>`;$('.go',e).onclick=()=>{read[id]=day();store.set('read',read);navigate(BASE+nx)}};

/* ---------- jumps inside the drawn pages ---------- */
const STEP={grow:{Watch:'#film-grow','Build it':'#board'},aifail:{},rag:{'Guided tour':'tour',Explore:'#zoom'},patterns:{Compare:'#pairs','See all eight':'#alltab'}};
$$('[data-steps]').forEach(el=>{el.innerHTML=Object.entries(STEP[el.dataset.steps]).map(([s,t])=>`<button data-to="${t}">${s}</button>`).join('');$$('button',el).forEach(b=>b.onclick=()=>b.dataset.to==='tour'?$('#ztour').click():go(b.dataset.to))});

/* ---------- board ---------- */
let have=[],bt=0;
$('#bs').innerHTML=BOARD.base();
const PO=['race','cache','queue','box','lb','cdn','gate','net','svc','kube'];
const bshow=k=>{const p=BOARD.P[k];$$('#bs [data-p]').forEach(g=>{g.classList.toggle('on',have.includes(g.dataset.p));g.classList.toggle('new',g.dataset.p===k&&have.includes(k))});
 $('#bp').innerHTML=PO.map(x=>`<button data-k="${x}" aria-pressed="${have.includes(x)}">${BOARD.P[x].q}<span>${have.includes(x)?BOARD.P[x].n+', remove':''}</span></button>`).join('');
 $$('#bp button').forEach(b=>b.onclick=()=>{const x=b.dataset.k;const on=have.includes(x);have=on?have.filter(z=>z!==x):[...have,x];bshow(on?null:x);if(!on)voice.say(`${BOARD.P[x].n}. ${BOARD.P[x].job}`);const y=$('#bs').getBoundingClientRect();if(y.bottom<200||y.top<0)go('#board');$(`#bp [data-k=${x}]`).focus({preventScroll:true})});
 $('#bcount').textContent=`${2+have.filter(k=>k!=='race').length} pieces to run and pay for`;$('#bclear').disabled=!have.length;
 $('#bt').innerHTML=p?`<h2>${p.n}</h2><p>${p.job}</p><p class="s"><b style="color:var(--ink)">Picture this.</b> ${p.like}</p><dl class="facts"><div><dt>Price</dt><dd>${p.cost}</dd></div><div><dt>${p.wait?'Wait if':'When'}</dt><dd>${p.wait||p.now}</dd></div></dl>`:have.length?`<h2>${have.length} added</h2><p>Remove one and ask yourself: which pain comes back?</p>`:`<h2>One app, one database</h2><p>This is a complete system. Many products live here for a long time.</p><p class="s"><b style="color:var(--ink)">Picture this.</b> One cook and one pantry.</p>`};
$('#bclear').onclick=()=>{have=[];voice.stop();bshow()};bshow();
const dot=$('#bs [data-dot]');dot.setAttribute('cy',194);dot.setAttribute('cx',80);
const gt=ticks.grow;ticks.grow=dt=>{gt(dt);if(!calm){bt=(bt+dt)%4;const p=bt<2?bt/2:2-bt/2;dot.setAttribute('cx',80+430*p)}};

/* ---------- RAG zoom and tour ---------- */
const rect=id=>{const s=S[id];if(!s.p)return[0,0,1];const[a,b,c]=rect(s.p);return[a+s.at[0]*c,b+s.at[1]*c,c*s.at[2]]};
const build=id=>{const s=S[id],k=s.kids||[],lab=id==='rag'?'':k.map(c=>T(S[c].at[0]+80,392,S[c].short)).join('');return`<g class="scene" data-id="${id}" transform="translate(${s.at[0]} ${s.at[1]}) scale(${s.at[2]})"><rect class="fr" width="640" height="400" rx="${id==='rag'?0:20}" fill="${s.bg}"/>${s.svg}${lab}${k.map(build).join('')}</g>`};
$('#zs').innerHTML=build('rag');
for(const id in S){const g=$(`#zs [data-id=${id}]`);S[id].g=g;S[id].l=collect(g,e=>e.closest('.scene')===g);paint(S[id].l,S[id].still)}
let zi='rag',zt=0,cam=[0,0,1],camF,camT,camP=1,tour=-1;const TOUR=['rag','docs','find','who','trust','rag'];
const path=id=>S[id].p?[...path(S[id].p),id]:[id];
const setCam=()=>$('#zs').setAttribute('viewBox',`${cam[0]} ${cam[1]} ${640*cam[2]} ${400*cam[2]}`);
const tbtn=()=>$('#ztour').textContent=tour<0?'Play the guided tour':'Stop the tour';
const zgo=(id,quiet)=>{paint(S[zi].l,S[zi].still);zi=id;zt=0;const s=S[id],p=path(id);camF=cam.slice();camT=rect(id);camP=calm||quiet?1:0;if(camP){cam=camT.slice();setCam()}
 for(const k in S){const c=S[k].g.classList;c.toggle('kid',(s.kids||[]).includes(k));c.toggle('far',!p.includes(k))}
 if(!calm)paint(s.l,0);
 $('#zc').innerHTML=p.map((k,i)=>i<p.length-1?`<button data-z="${k}">${k==='rag'?'RAG':S[k].short}</button><span aria-hidden="true">›</span>`:`<span>${k==='rag'?'RAG, the whole picture':S[k].short}</span>`).join('');
 const next=s.kids||S[s.p].kids.filter(k=>k!==id);
 $('#zt').innerHTML=`<h2>${s.q}</h2><p>${s.a}</p><p class="s"><b style="color:var(--ink)">Picture this.</b> ${s.like}</p><dl class="names">${s.names.map(n=>`<div><dt>${n[0]}</dt><dd>${n[1]}</dd></div>`).join('')}</dl><div class="qs"><span class="s">${s.kids?'Go deeper':'Next to this one'}</span>${next.map(k=>`<button data-z="${k}">${S[k].q}</button>`).join('')}</div>`;$('#zout').disabled=!s.p;
 if(!quiet)voice.say(tour===TOUR.length-1?'So: decide, search, read, write, and check. Now choose a question and go deeper.':s.a)};
$('main[data-view=rag]').addEventListener('click',e=>{const b=e.target.closest('[data-z]'),g=e.target.closest('.scene.kid');if(b||g){tour=-1;tbtn();zgo(b?b.dataset.z:g.dataset.id)}});
$('#zout').onclick=()=>{tour=-1;tbtn();zgo(S[zi].p)};
$('#ztour').onclick=()=>{if(tour>=0){tour=-1;voice.stop()}else{tour=0;zgo('rag')}tbtn()};
ticks.rag=dt=>{if(camP<1){camP=Math.min(1,camP+dt);const p=camP*camP*(3-2*camP),w=camF[2]*Math.pow(camT[2]/camF[2],p),q=Math.abs(camT[2]-camF[2])<1e-9?p:(w-camF[2])/(camT[2]-camF[2]);cam=[camF[0]+(camT[0]-camF[0])*q,camF[1]+(camT[1]-camF[1])*q,w];setCam();return}
 zt+=dt;const D=S[zi].dur;if(!calm)paint(S[zi].l,Math.min(zt%(D+1.6),D));if(tour>=0&&zt>D+.8&&!voice.busy()){tour++;if(tour>=TOUR.length)tour=-1;else zgo(TOUR[tour]);tbtn()}};
zgo('rag',1);

/* ---------- patterns ---------- */
const house=(k,end)=>{const c=i=>k.has(i)?C.doc:end?'none':'#4a5066',o=i=>!k.has(i)&&end?`stroke="${C.bad}" stroke-width="3" stroke-dasharray="4 4"`:'';
 return`<svg viewBox="0 0 176 128" class="hs" role="img" aria-label="Roof ${k.has(0)?'done':'open'}, wiring ${k.has(1)?'done':'open'}, pool ${k.has(2)?'done':'open'}"><path d="M8 52L56 16L104 52z" fill="${c(0)}" ${o(0)}/><rect x="16" y="54" width="80" height="50" fill="#dfe3ee"/><rect x="26" y="70" width="18" height="34" fill="#8a93ab"/><rect x="60" y="64" width="28" height="30" rx="3" fill="${c(1)==='none'?'#fff':c(1)}" ${o(1)}/><path d="M76 68l-8 12h6l-2 10 8-13h-6z" fill="${k.has(1)?C.dark:'#fff'}" ${end&&!k.has(1)?`style="fill:${C.bad}"`:''}/><rect x="112" y="92" width="60" height="16" rx="8" fill="${c(2)}" ${o(2)}/>`+T(56,46,'Roof','sm'+(k.has(0)?' d':''))+T(56,122,'Wiring','sm')+T(142,122,'Pool','sm')+(end?[0,1,2].filter(i=>!k.has(i)).map(i=>`<g transform="translate(${[56,74,142][i]} ${[34,79,100][i]})">${cross(0,0,C.bad,.9)}</g>`).join(''):'')+`</svg>`};
$('#jobhouse').innerHTML=house(new Set([0,1,2]));
$('#key').innerHTML=[['think','The AI thinks'],['act','A tool does something'],['check','Your code checks'],['who','A person decides']].map(([k,n])=>`<li><svg viewBox="0 0 64 64" aria-hidden="true">${shape[k]}</svg>${n}</li>`).join('');
const WHO={single:'Your code. There is only one step.',chain:'Your code. The order never changes.',router:'The AI, once: it picks a desk.',plan:'The AI, once: it writes a list.',react:'The AI, again after every step.',multi:'The AI manager shares out the work.',reflect:'A second AI call approves or sends back.',human:'A person approves or stops it.'};
const PAIR=[['Is there a list?','react','plan','ReAct keeps no list, so it can forget a part. Plan and execute writes the list first, and your code checks it.'],
 ['Are the steps known?','chain','react','In a workflow your code already knows the next step. In ReAct the AI chooses it each time.'],
 ['One step or several?','single','chain','A single call answers one thing. A workflow is several calls in an order you fixed.'],
 ['One helper or all of them?','router','multi','A router picks one desk and stops there. A multi-agent system uses several and joins their work.'],
 ['One worker or a team?','plan','multi','Both split the job. One worker goes part by part. A team works at the same time, and is harder to follow when it fails.'],
 ['Who reviews the work?','reflect','human','A critic is another AI call that improves the text. A person gives permission for something you cannot undo.']];
let pi=0,lanes=[],ph=0,ron=false,both=false;
$('#pairs').innerHTML=PAIR.map((p,i)=>`<button data-i="${i}"><b>${p[0]}</b><span>${PT[p[1]].n} or ${PT[p[2]].n}</span></button>`).join('');
const laneDraw=l=>{const s=l.L.draw(Math.max(0,Math.min(l.L.len-.001,l.t))),started=l.t>=0;l.s=s;const sig=[started,s.i,s.k.size,s.end].join();if(sig===l.sig)return;l.sig=sig;
 $('.cap',l.el).textContent=started?l.L.p.b[s.i][1]:l.L.p.like+'.';$('.h',l.el).innerHTML=house(started?s.k:new Set,started&&s.end);
 $('.cnt',l.el).textContent=started?`${s.m} AI ${s.m===1?'call':'calls'}, ${s.t} tool ${s.t===1?'call':'calls'}`:''};
const pload=i=>{pi=i;ph=0;const P=PAIR[i];$$('#pairs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 $('#lanes').innerHTML=[P[1],P[2]].map(id=>`<article class="lane"><svg viewBox="0 0 480 256" role="img" aria-label="${PT[id].n} in motion"></svg><div class="b"><div><h2>${PT[id].n}</h2><p class="cap"></p><p class="s cnt"></p></div><div class="h"></div></div></article>`).join('');
 lanes=$$('#lanes .lane').map((el,j)=>({el,t:-1,L:new Lane($('svg',el),P[j+1])}));lanes.forEach(laneDraw);$('#verdict').hidden=true;focusLane()};
const focusLane=()=>{lanes.forEach((l,j)=>l.el.classList.toggle('wait',!both&&ph<2&&j!==ph));$('#rplay').textContent=ron?'Pause':ph===2?'Play again':'Play'};
const verdict=()=>{ph=2;ron=false;const P=PAIR[pi],a=PT[P[1]],b=PT[P[2]],row=(n,x,y)=>`<tr><th scope="row">${n}</th><td>${x}</td><td>${y}</td></tr>`;$('#verdict').hidden=false;$('#verdict').innerHTML=`<p class="lead">${P[3]}</p><div style="overflow-x:auto"><table><tr><td></td><th scope="col">${a.n}</th><th scope="col">${b.n}</th></tr>${row('Who decides the next step',WHO[P[1]],WHO[P[2]])}${row('Use it when',a.use,b.use)}${row('Watch out',a.risk,b.risk)}</table></div>`;focusLane();voice.say(P[3]);$('#verdict').scrollIntoView({behavior:calm?'auto':'smooth',block:'nearest'})};
const intro=()=>{const l=lanes[ph];if(!both)voice.say(`${l.L.p.n}. ${l.L.p.like}.`)};
const rstart=()=>{if(ph===2)pload(pi);ron=true;focusLane();if(lanes[ph].t===-1)intro();if(calm){lanes.forEach(l=>{l.t=l.L.len;laneDraw(l)});verdict()}};
$$('#pairs button').forEach(b=>b.onclick=()=>{ron=false;voice.stop();pload(+b.dataset.i);rstart();const y=$('#lanes').getBoundingClientRect();if(y.bottom>innerHeight)$('#lanes').scrollIntoView({behavior:calm?'auto':'smooth',block:'center'})});
$('#rplay').onclick=()=>{if(ron){ron=false;voice.pause(true);focusLane()}else{voice.pause(false);rstart()}};
$('#rboth').onclick=()=>{both=!both;$('#rboth').setAttribute('aria-pressed',both);$('#rboth').textContent=both?'Run one at a time':'Run both at once';$('#rboth').nextElementSibling.textContent=both?'Both start together, without voice.':'The left one goes first, then the right one.';voice.stop();pload(pi);rstart()};
$('#alltab').innerHTML=`<tr><td></td><th scope="col">Pattern</th><th scope="col">Who decides the next step</th><th scope="col">Use it when</th><th scope="col">Watch out</th></tr>`+['Your code picks the path','The AI picks the path','Add-ons for any of the others'].map((g,i)=>`<tr class="g"><td colspan="5">${g}</td></tr>`+Object.entries(PT).filter(([,p])=>p.who===i).map(([k,p])=>`<tr><td><svg data-pt="${k}" viewBox="0 0 480 256" aria-hidden="true"></svg></td><th scope="row">${p.n}<br><span class="s" style="font-weight:400">${p.like}</span></th><td data-l="Who decides the next step">${WHO[k]}</td><td data-l="Use it when">${p.use}</td><td data-l="Watch out">${p.risk}</td></tr>`).join('')).join('');
const minis=$$('#alltab [data-pt]').map(e=>{const l=new Lane(e,e.dataset.pt,{mini:1});l.draw(0);return l});let mt=0;
ticks.patterns=dt=>{if(!calm){mt+=dt/2;for(const l of minis)l.draw(mt%(l.len+.6))}if(!ron)return;const d=dt/2.4;
 if(both){let done=true;for(const l of lanes){l.t=Math.min(l.L.len,l.t+d);if(l.t<l.L.len)done=false;laneDraw(l)}if(done)verdict();return}
 const l=lanes[ph],n=l.t+d;if(Math.floor(n)>Math.floor(l.t)&&voice.busy())return;const cross=Math.floor(n)>Math.floor(l.t);l.t=n;if(n>=l.L.len){l.t=l.L.len;laneDraw(l);if(ph===0){ph=1;focusLane();intro()}else verdict();return}laneDraw(l);if(cross)voice.say(l.L.p.b[Math.floor(n)][1])};
pload(0);

/* ---------- recall cards ---------- */
const F=(f,a,b)=>({f,a,b}),CARDS=[
 ['g1','Growing a system','Which piece appears here, and which pain does it remove?','A cache. The same data was read again and again. Price: a copy can be old.',F('grow',16.4,23.8)],
 ['g2','Growing a system','Why does the line move again?','The slow job left the line. A queue holds it and a worker does it. Price: work can arrive twice, so repeating it must be safe.',F('grow',32.4,39.8)],
 ['g3','Growing a system','What was added, and what must the cooks never do now?','A load balancer and copies of the app. They must not keep anything important in their own memory.',F('grow',48.4,55.8)],
 ['g4','Growing a system','What goes wrong here? Name it, and give the fix.','A race condition: both check before either writes. Fix it with one conditional UPDATE in the database.',F('grow',56.4,63.9)],
 ['g5','Growing a system','When is this step worth it, and what is the price?','When teams block each other’s releases. Price: calls that fail, and no single transaction.',F('grow',72,79.5)],
 ['a1','AI failures','What rule frees the operators?','A timeout. Without it, a slow provider holds every worker and the whole app stops.',F('ai',13,23.5)],
 ['a2','AI failures','What does this switch do, and why one test call?','A circuit breaker. It stops calls after repeated failures. The test call checks if the provider is back.',F('ai',32.4,39.8)],
 ['a3','AI failures','What must be true before you use this second expert?','You already evaluated it on the same test questions. That is eval parity.',F('ai',40.2,47.8)],
 ['a4','AI failures','Nothing is red. What is wrong?','Soft degradation: fast answers, no errors, worse content. Only sampling and scoring outputs shows it.',F('ai',56.6,63.8)],
 ['r1','RAG','Tell the whole story of this picture.','Decide to search, find the right cards in the archive, write the answer from them, and check it.','rag'],
 ['r2','RAG','Why does the question land there?','Embeddings place similar meanings close together. The search returns the nearest cards.','find'],
 ['r3','RAG','What did the search by meaning get wrong, and what fixes it?','It confuses exact codes. Hybrid search adds keywords and joins both lists.','hybrid'],
 ['r4','RAG','What is the job of the figure in the middle?','A reranker. It reads the question with each card and keeps the best few.','rerank'],
 ['r5','RAG','What are the two gates?','Did we bring the right page, and did the answer stay with it? Retrieval quality and faithfulness.','trust'],
 ['r6','RAG','What can code prove, and what needs a judge?','Code proves that the quote, the page id, the customer and the format are right. Whether the meaning follows needs a judge.','code'],
 ...Object.keys(PT).map(k=>['p_'+k,'Agent patterns','Name this pattern. When would you use it?',`${PT[k].n}: ${PT[k].like.toLowerCase()}. ${PT[k].use}`,{p:k}]),
 ...Object.entries(LS).flatMap(([id,L])=>(L.c||[]).map(([q,x,f],i)=>['l_'+id+i,L.n||L.q,q,x,{fl:L.f[f]}]))];
const owner=id=>id[0]==='l'?id.slice(2).replace(/\d$/,k=>LS[id.slice(2)]?k:''):{g:'grow',a:'aifail',r:'rag',p:'patterns'}[id[0]];
const DAYS=[1,3,7,16,35],day=(n=0)=>{const d=new Date;d.setDate(d.getDate()+n);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
let mem=store.get('cards',{}),fresh=store.get('fresh',{}),queue=[],clip=null,ctm=0,card=null;
/* mix topics: take one from each in turn */
/* cards of lessons you have read come first */
const mixed=(()=>{const by={};CARDS.forEach(c=>(by[c[1]]??=[]).push(c));const o=[];for(let i=0;o.length<CARDS.length;i++)for(const t in by)if(by[t][i])o.push(by[t][i]);return o})();
const plan=()=>{const t=day(),used=fresh.d===t?fresh.n:0,due=mixed.filter(c=>mem[c[0]]&&mem[c[0]].due<=t),nw=mixed.filter(c=>!mem[c[0]]&&read[owner(c[0])]).slice(0,Math.max(0,8-used));queue=[...due,...nw]};
const badge=()=>{$('#today').textContent=queue.length?`Review ${queue.length} ${queue.length===1?'card':'cards'}`:Object.keys(mem).length?'Cards done today':'No cards yet'};
const setClip=(c,mute)=>{const s=$('#cs'),x=c[4];s.classList.toggle('mute',mute);ctm=0;
 if(typeof x==='string'){s.setAttribute('viewBox','0 0 640 400');s.innerHTML=`<rect width="640" height="400" fill="${S[x].bg}"/>${S[x].svg}`;const L=collect(s);clip=t=>paint(L,Math.min(t%(S[x].dur+1.5),S[x].dur));if(calm)clip=()=>paint(L,S[x].still)}
 else if(x.p||x.fl){s.setAttribute('viewBox','0 0 480 256');const L=new Lane(s,x.p||x.fl);clip=calm?()=>L.draw(1):t=>L.draw((t/2)%(L.len+.6))}
 else{const f=x.f==='grow'?FILM_GROW:FILM_AI;s.setAttribute('viewBox',f.box);s.innerHTML=f.html;const L=collect(s);clip=t=>paint(L,calm?x.b:x.a+Math.min(t%(x.b-x.a+1),x.b-x.a))}clip(0)};
const nextCard=()=>{card=queue[0];const el=$('#ct');boxes();badge();if(!card){const n=Object.values(mem).map(m=>m.due).sort()[0];$('#cs').parentElement.hidden=true;if(!n&&!Object.keys(read).length){el.innerHTML=`<h2>No cards yet</h2><p>Read a lesson and mark it as read. Its cards appear here the same day.</p><a href="${BASE}need">Start with the first lesson</a>`;return}el.innerHTML=`<h2>Done for today</h2><p>${n?`The next card comes back on ${new Date(n+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}.`:''} Tomorrow it will feel harder. That effort is what makes it stay.</p>`;return}
 $('#cs').parentElement.hidden=false;setClip(card,true);el.innerHTML=`<span class="s">${card[1]}, ${queue.length} left today</span><h2>${card[2]}</h2><button class="go">I said it, show me</button>`;$('button',el).onclick=()=>{$('#cs').classList.remove('mute');
  const b=mem[card[0]]?.b??0;el.innerHTML=`<span class="s">${card[1]}</span><h2>${card[2]}</h2><p>${card[3]}</p><div class="grade">${[['Blank',1],['Almost',2],['I knew it',DAYS[Math.min(4,b+1)]]].map(([n,d],i)=>`<button data-g="${i}">${n}<span>${d===1?'tomorrow':'in '+d+' days'}</span></button>`).join('')}</div>`;
  $$('[data-g]',el).forEach(x=>x.onclick=()=>{const g=+x.dataset.g,isNew=!mem[card[0]];if(isNew){fresh=fresh.d===day()?{d:day(),n:fresh.n+1}:{d:day(),n:1};store.set('fresh',fresh)}
   mem[card[0]]={b:g===0?0:g===1?b:Math.min(4,b+1),due:day(g===0?1:g===1?2:DAYS[Math.min(4,b+1)])};store.set('cards',mem);queue.shift();nextCard()})}};
const boxes=()=>{const n=[['Not seen yet',CARDS.filter(c=>!mem[c[0]]).length],['Learning',Object.values(mem).filter(m=>m.b===0).length],['Getting stronger',Object.values(mem).filter(m=>m.b>0&&m.b<3).length],['Solid',Object.values(mem).filter(m=>m.b>=3).length]];$('#cb').innerHTML=n.map(([a,k])=>`<li><span>${a}</span><i style="width:${Math.max(1.5,k/CARDS.length*100)}%;${k?'':'opacity:.25'}"></i><b>${k}</b></li>`).join('')};
ticks.remember=dt=>{if(card&&clip&&!calm){ctm+=dt;clip(ctm)}};
plan();badge();

/* ---------- voice button, views, clock ---------- */
const vb=$('#voice');if(!voice.has)vb.hidden=true;const vlab=()=>{vb.textContent=voice.on?'Voice on':'Voice off';vb.setAttribute('aria-pressed',voice.on)};vb.onclick=()=>{voice.stop();voice.on=!voice.on;store.set('voice',voice.on);vlab()};vlab();
if(voice.has)speechSynthesis.getVoices();
const fixed=['library','path','remember',...Object.keys(SPECIAL)];let at='';
const open=id=>{if(!fixed.includes(id)&&!LS[id])id='library';if(id===at)return;at=id;voice.stop();for(const f of Object.values(films))if(f.on)f.play(false);ron=false;focusLane();tour=-1;tbtn();flow=null;
 const v=LS[id]?'lesson':id;view=v;if(LS[id])openLesson(id);$$('[data-view]').forEach(m=>m.hidden=m.dataset.view!==v);
 const tab=v==='path'||v==='remember'?v:'library';$$('nav [data-tab]').forEach(a=>a.dataset.tab===tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 plan();badge();home();if(v==='remember')nextCard();ending(LS[id]||SPECIAL[id]?id:'');toTop()};
/* links inside the lessons go through the site's router; modified clicks keep their browser meaning */
const onClick=e=>{const a=e.target.closest?.('a[href^="/"]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(a.getAttribute('href'))};
root.addEventListener('click',onClick);
let last=performance.now(),raf=0;const loop=n=>{const dt=Math.min(.1,(n-last)/1000);last=n;ticks[view]?.(dt);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);
return{open,destroy(){cancelAnimationFrame(raf);voice.stop();root.removeEventListener('click',onClick)}};
}
