/* Shared drawing helpers, the timeline engine and the voice. Every view uses these. */
/* every lookup starts at the shadow root, never at the site's own document */
let scope=document;
const setScope=r=>{scope=r};
const $=(s,r=scope)=>r.querySelector(s);
const $$=(s,r=scope)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const C={think:'var(--think)',act:'var(--act)',check:'var(--check)',doc:'var(--doc)',bad:'var(--bad)',who:'var(--who)',ink:'var(--ink)',dark:'var(--dark)'};
const T=(x,y,s,c='')=>`<text x="${x}" y="${y}" class="${c}">${s}</text>`;
const man=(x,y,c,s=1,a='')=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0v-10a16 16 0 0 1 32 0v10z" fill="${c}" ${a}/><path d="M4-26a16 16 0 0 1 12 16v10H6z" opacity=".16"/><circle cy="-35" r="10" fill="#f3c9a5"/><path d="M-10-36a10 10 0 0 1 20 0q-9-6-20 0" fill="#3a2a35"/></g>`;
const pg=(x,y,c=C.doc,w=24,h=32)=>`<g transform="translate(${x-w/2} ${y-h/2})"><rect width="${w}" height="${h}" rx="3" fill="${c}"/><path d="M${w*.2} ${h*.28}H${w*.8}M${w*.2} ${h*.5}H${w*.8}M${w*.2} ${h*.72}H${w*.6}" stroke="#1a1626" stroke-opacity=".55" stroke-width="${Math.max(2,h*.06)}"/></g>`;
const box=(x,y,w,h,c,r=8,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${a}/>`;
const ln=(d,c=C.act,w=3,a='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const tick=(x,y,c=C.dark,s=1)=>ln(`M${x-7*s} ${y}l${5*s} ${6*s}l${9*s} ${-12*s}`,c,4*s);
const cross=(x,y,c=C.bad,s=1)=>ln(`M${x-7*s} ${y-7*s}l${14*s} ${14*s}M${x+7*s} ${y-7*s}l${-14*s} ${14*s}`,c,4*s);
const G=(a,s)=>`<g ${a}>${s}</g>`;

/* ---------- timeline engine: data-m move, data-o opacity, data-s scale, data-r rotate, data-d draw, data-f fill ---------- */
const parse=s=>s.split(';').map(k=>{const i=k.indexOf(':');return[+k.slice(0,i),k.slice(i+1)]});
const num=(fr,t)=>{let i=0;while(i<fr.length&&fr[i][0]<=t)i++;if(!i)return fr[0][1];if(i===fr.length)return fr[i-1][1];const[a,u]=fr[i-1],[b,v]=fr[i];let p=(t-a)/((b-a)||1);p=p*p*(3-2*p);return u.map((x,j)=>x+(v[j]-x)*p)};
const collect=(root,ok=()=>1)=>$$('[data-m],[data-o],[data-s],[data-r],[data-d],[data-f]',root).filter(ok).map(e=>{const o={e};for(const k of'mosrd')if(e.dataset[k])o[k]=parse(e.dataset[k]).map(([t,v])=>[t,v.split(',').map(Number)]);if(e.dataset.f)o.f=parse(e.dataset.f);if(o.d){e.setAttribute('pathLength',1);e.setAttribute('stroke-dasharray','1 2')}return o});
const paint=(list,t)=>{for(const o of list){const e=o.e;
 if(o.m||o.s||o.r){const m=o.m?num(o.m,t):[0,0];e.setAttribute('transform',`translate(${m[0].toFixed(1)} ${m[1].toFixed(1)})`+(o.r?` rotate(${num(o.r,t)[0].toFixed(1)})`:'')+(o.s?` scale(${Math.max(.001,num(o.s,t)[0]).toFixed(3)})`:''))}
 if(o.o)e.setAttribute('opacity',num(o.o,t)[0].toFixed(2));
 if(o.d)e.setAttribute('stroke-dashoffset',(1-num(o.d,t)[0]).toFixed(3));
 if(o.f){let v=o.f[0][1];for(const[a,c]of o.f)if(a<=t)v=c;e.setAttribute('fill',v)}}};
const win=(a,b,f=.4)=>`0:0;${a}:0;${a+f}:1;${b}:1;${b+f}:0`;
const from=(a,f=.4)=>`0:0;${a}:0;${a+f}:1`;
const pop=(a)=>`0:0;${a}:0;${a+.25}:1.15;${a+.4}:1`;


/* a label with the analogy on top and the real thing under it */
const L2=(x,y,a,b,c='')=>T(x,y,a,c)+T(x,y+18,b,'sm '+(c||'dimt'));
const shape={think:'<circle cx="32" cy="32" r="26" fill="var(--think)"/><g fill="var(--dark)"><circle cx="21" cy="32" r="4"/><circle cx="32" cy="32" r="4"/><circle cx="43" cy="32" r="4"/></g>',
 act:'<rect x="8" y="8" width="48" height="48" rx="8" fill="var(--act)"/><path d="M22 32h20m-8-8l8 8-8 8" stroke="var(--dark)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 check:'<path d="M32 2L62 32L32 62L2 32z" fill="var(--check)"/>'+tick(31,33,C.dark,1.1),
 doc:pg(32,32,C.doc,42,54),who:man(32,58,C.who,1.2),bad:'<circle cx="32" cy="32" r="26" fill="none" stroke="var(--bad)" stroke-width="5"/>'+cross(32,32,C.bad,1.2)};

/* ---------- saved on this device only ---------- */
const store={get(k,d){try{return JSON.parse(localStorage.getItem('knowledge_visual_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('knowledge_visual_'+k,JSON.stringify(v))}catch{}}};

/* ---------- voice ---------- */
const voice={on:store.get('voice',true)&&'speechSynthesis'in window,has:'speechSynthesis'in window,id:0,live:false,t0:0,began:false,
 pick(){const v=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));for(const r of[/natural/i,/google us english/i,/samantha|ava|allison/i,/en-us/i]){const f=v.find(x=>r.test(x.name)||r.test(x.lang));if(f)return f}return v[0]},
 say(txt){if(!this.on)return;const id=++this.id,u=new SpeechSynthesisUtterance(txt),v=this.pick();u.lang='en-US';if(v)u.voice=v;u.onstart=()=>{if(id===this.id)this.began=true};u.onend=u.onerror=()=>{if(id===this.id)this.live=false};speechSynthesis.cancel();speechSynthesis.resume();speechSynthesis.speak(u);this.live=true;this.began=false;this.t0=performance.now()},
 stop(){this.id++;this.live=false;if(this.has)speechSynthesis.cancel()},
 pause(p){if(!this.on||!this.has)return;p?speechSynthesis.pause():speechSynthesis.resume()},
 busy(){const d=performance.now()-this.t0;return this.on&&this.live&&(this.began?d<25000:d<1500)}};

export {setScope, $, $$, calm, C, T, man, pg, box, ln, tick, cross, G, parse, num, collect, paint, win, from, pop, L2, shape, store, voice};
