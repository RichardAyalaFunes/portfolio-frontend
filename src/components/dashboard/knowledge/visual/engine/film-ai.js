import {C, T, man, pg, box, ln, cross, G, win, from, pop, L2} from './lib.js';
/* Film: what happens when the AI provider fails (lesson 6.5) */
const FILM_AI=(()=>{
const Y=[100,160,220,280];
const wire=y=>`M256 ${y-16}C316 ${y-16} 322 152 372 152`;
const trip=(t,y,o={})=>{const{src=[484,140],c=C.doc,d=2.2,sick=0}=o;return G(`data-m="${t}:${src};${t+d*.35}:372,146;${t+d*.65}:252,${y-34};${t+d}:112,${y-24}" data-o="0:0;${t}:0;${t+.2}:1;${t+d}:1;${t+d+.5}:0"`,sick?`<rect x="-12" y="-16" width="24" height="32" rx="3" fill="${C.doc}" fill-opacity="${1-sick*.75}" stroke="${C.bad}" stroke-width="${sick>.4?3:0}"/>`+ln(sick>.6?'M-7-7h6':'M-7-7h14M-7 0h8',C.dark,2):pg(0,0,c))};
const dial=(t,y,o={})=>{const{end=[484,140],c=C.act,dead=0,d=1}=o;return G(`data-m="${t}:256,${y-16};${t+d*.6}:372,152;${t+d}:${end}" data-o="0:0;${t}:0;${t+.1}:1;${t+d}:1;${t+d+.2}:0"`,`<circle r="6" fill="${c}"/>`)+(dead?G(`transform="translate(${end[0]-8} ${end[1]+8})"`,G(`data-o="0:0;${t+d}:0;${t+d+.1}:1;${t+d+.6}:1;${t+d+.9}:0"`,cross(0,0))):'')};
let f='';
f+=box(0,0,640,360,'#262040',0)+box(0,0,184,360,'#352a4e',0)+box(440,0,200,360,'#31285a',0);
f+=L2(84,24,'Customers','your users')+L2(236,24,'Operators','your servers')+L2(540,24,'Outside expert','the AI model');
f+=G('data-o="0:1;8:1;8.4:0;55.8:0;56.4:1"',Y.map(y=>ln(wire(y))).join('')+ln('M372 152H484'));
f+=G('data-o="0:0;8:0;8.4:1;17:1;17.6:.25;24:.25;32.4:.25;33.2:0"',Y.map(y=>ln(wire(y),C.bad,3,'stroke-dasharray="2 9"')).join('')+ln('M372 152H484',C.bad,3,'stroke-dasharray="2 9"'));
f+=G('data-o="0:1;8:1;8.6:.3;55.8:.3;56.4:1"',man(540,196,C.think,2.4));
f+=G(`data-o="${win(9,39.6)}"`,T(540,222,'No answer'));
Y.forEach((y,i)=>{f+=man(84,y,C.who);f+=man(236,y,C.check,1,`data-f="0:var(--check);${8.6+i*.3}:var(--bad);${17.6+i*.6}:var(--check)"`)+box(212,y-4,48,6,'#4a3f6b',2);
 for(const t of[.6,3.2,5.6])if(t+i*.45<6.4)f+=dial(t+i*.45,y,{d:.7})+trip(t+i*.45+.8,y,{d:1.7});
 f+=G(`transform="translate(284 ${y-40})"`,G(`data-o="${win(8.8,18+i*.6,.3)}"`,`<circle r="11" fill="#fff"/>`+G(`data-r="8.8:0;16:300;${17.4+i*.6}:360"`,ln('M0 0V-7',C.dark,3))))});
/* stuck customers */
f+=[0,1,2,3].map(i=>G(`data-m="0:-40,0;${9.5+i*1}:-40,0;${10.4+i}:${20+i%2*20},0;20:${20+i%2*20},0;21.5:-40,0"`,man(0,340-i*4,C.who,.9))).join('');
f+=G(`data-o="${win(12.5,19)}"`,box(100,308,184,36,C.bad)+T(192,332,'No free operator','d'));
/* timeout */
f+=G(`data-o="${win(17.2,23.6)}"`,box(296,268,136,40,C.check)+T(364,294,'10 s, hang up','d'));
/* retries */
[[24.4,25.9,29],[24.9,26.9,30.2],[25.3,27.6,29.6],[24.6,26.4,30.6]].forEach((r,i)=>r.forEach(t=>f+=dial(t,Y[i],{dead:1,d:.8})));
f+=G(`data-o="${win(24.4,31.6)}"`,[0,1,2].map(i=>G(`data-o="${from([24.4,26,29][i])}"`,box([288,320,376][i],300,16,24,C.act,4))).join('')+ln('M306 312h12M338 312h36','#fff',2,'stroke-dasharray="2 5"')+T(340,350,'Wait longer each time','sm'));
/* breaker */
f+=G(`data-o="${win(32.2,55.4)}"`,Y.map(y=>ln(wire(y),'#8c86a8')).join('')+`<circle cx="372" cy="152" r="8" fill="${C.check}"/><circle cx="436" cy="152" r="8" fill="${C.check}"/>`+ln('M436 152H484','#8c86a8')+`<g transform="translate(372 152)">`+G('data-r="0:0;33:0;33.6:-48;55:-48"',ln('M0 0H62',C.check,7))+`</g>`);
f+=G(`data-o="${win(33.6,39.6)}"`,box(300,64,96,36,C.check)+T(348,88,'Open','d'));
f+=G(`data-m="36.8:372,152;37.8:484,146" data-o="0:0;36.8:0;36.9:1;37.8:1;38:0"`,`<circle r="7" fill="${C.act}"/>`)+G('transform="translate(470 172)"',G('data-o="0:0;37.8:0;37.9:1;39.4:1;39.8:0"',cross(0,0)))+G(`data-o="${win(36.4,39.4)}"`,T(376,196,'One test call','sm'));
/* backup */
f+=G(`data-o="${win(40.2,55.4)}"`,ln('M372 152C400 240 440 290 496 296',C.act)+man(540,322,C.think,1.8)+T(540,346,'Backup, already graded','sm'));
for(const[i,t]of[[0,41.4],[2,42.2],[1,43.4],[3,44.4],[0,45.4],[2,49],[1,51.6]])f+=dial(t,Y[i],{end:[500,292],d:.8})+trip(t+.9,Y[i],{src:[500,292],d:1.9});
/* tray */
f+=G(`data-o="${win(48.2,55.4)}"`,ln('M120 318v24h72v-24',C.ink,5));
f+=[0,1,2].map(i=>G(`data-m="${48.8+i*.9}:92,${Y[i+1]-30};${49.8+i*.9}:156,${330-i*8};${i==2?53.8:60}:156,${330-i*8};${i==2?54.8:61}:236,240" data-o="${win(48.8+i*.9,55.2)}"`,`<g transform="rotate(90)">${pg(0,0,C.doc,18,40)}</g>`)).join('');
f+=G(`data-o="${win(51.6,55.4)}"`,box(208,308,168,36,C.ink)+T(292,332,'Ready in 1 hour','d'));
/* quiet failure */
f+=G(`data-o="${win(57,71.6)}"`,['Errors','Speed'].map((n,i)=>`<circle cx="${312+i*88}" cy="60" r="8" fill="${C.doc}"/>`+T(326+i*88,66,n,'st sm')).join(''));
[57,58.2,59.4,60.6,61.6,62.4].forEach((t,k)=>f+=dial(t,Y[k%4],{d:.6})+trip(t+.7,Y[k%4],{d:1.9,sick:.05+k*.18}));
/* grader */
f+=G(`data-o="${win(64.2,71.6)}"`,box(296,220,328,128,C.ink)+T(312,246,'Score of a daily sample','d st sm')+ln('M312 308H608','#8c86a8',2,'stroke-dasharray="6 6"')+ln('M312 264L352 268L392 266L432 276L472 288L512 302L552 318L592 330',C.bad,5,'data-d="0:0;65.4:0;69.6:1"'));
f+=G('transform="translate(576 268)"',G(`data-s="${pop(69.4)};71.6:1;72:0"`,`<path d="M-24 18L0-24L24 18z" fill="${C.check}"/>`+ln('M0-8V4',C.dark,5)+`<circle cy="11" r="3" fill="${C.dark}"/>`));
[64.4,65.6,66.8,68].forEach((t,k)=>f+=trip(t,Y[k],{d:1.9,sick:.75}));
/* recap */
f+=G(`data-o="${from(72)}"`,box(0,0,640,360,'#1b1730',0)+T(168,56,'Loud failure')+T(480,56,'Quiet failure')+ln('M328 40V320','#4a3f6b',3)+
 [['Timeout','hang up'],['Retry','call back, slower'],['Breaker','stop calling'],['Fallback','graded backup'],['Queue','into the tray']].map((r,i)=>G(`data-o="${from(72.8+i*.6)}"`,box(32,80+i*50,272,40,C.check)+T(48,106+i*50,r[0],'d st')+T(150,106+i*50,r[1],'d st sm hm'))).join('')+
 [['Sample','take some each day'],['Score','judge the output'],['Roll back','prompt or model']].map((r,i)=>G(`data-o="${from(76+i*.7)}"`,box(352,80+i*50,264,40,C.doc)+T(368,106+i*50,r[0],'d st')+T(464,106+i*50,r[1],'d st sm hm'))).join(''));
const ch=[
 ['Normal day','Operators phone an outside expert for every report. Answers come in seconds.','Model provider','The operators are your workers. The expert is the AI model you call.'],
 ['Silence','One evening the expert stops picking up. No error, only ringing. Every operator is on hold.','Hanging call','A slow service is more dangerous than a dead one, because waiting holds your workers.'],
 ['Hang up','Rule one: hang up after ten seconds. The operator is free again, even with no answer.','Timeout','Set one on every outside call. Ten seconds is an example, not a standard.'],
 ['Redial, slower','Call back three times at most, and wait longer each time. If everyone redials at once, the expert never recovers.','Retry with backoff and jitter','Backoff is the longer wait. Jitter is the random part, so calls do not land together.'],
 ['Stop calling','After enough failures a switch opens and nobody dials. Later, one test call checks if the expert is back.','Circuit breaker','Like the breaker in your house. The test call is the half-open state.'],
 ['The backup','Calls go to a second expert. You graded this one in advance, so you know the quality you will get.','Fallback with eval parity','Same test questions for both models, before the emergency.'],
 ['The tray','Jobs nobody can take now wait in a tray, and the customer gets an honest message.','Queue and graceful degradation','An outage becomes a backlog and not lost work.'],
 ['Quiet failure','Next week the expert is back, polite and fast. Every light is green, but the reports are getting worse.','Soft degradation','Everything returns 200 OK. Nothing throws an exception.'],
 ['The grader','So each day you score a sample. Empty reports, cut-off reports and refusals make the drop visible.','Output monitoring, LLM as judge','You alert on what came out, not only on whether something came out.'],
 ['Two toolkits','Loud failures need switches. Quiet failures need grading. Name which one you have before you fix it.','Hard and soft failure','Starting an answer with this split makes it sound designed.']];
const ask={2:['Everyone is on hold. What breaks next?',['Only the reports that need the expert','Everything that needs an operator'],1,'Even a simple address change has nobody to serve it. One slow service takes down the whole office.'],
 8:['The reports are bad. Which alarm rings?',['Error rate','Response time','None of them'],2,'The calls succeed and they are fast. You only find out by looking at the reports.']};
return{html:f,ch,ask,beat:8,box:'0 0 640 360'}})();

export {FILM_AI};
