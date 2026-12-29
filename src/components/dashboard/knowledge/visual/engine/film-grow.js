import {C, T, man, pg, box, ln, tick, G, win, from, pop, L2} from './lib.js';
/* Film: a system grows only when something hurts (lessons 1.5, 1.6, 1.10 and 7.3), told as a restaurant */
const FILM_GROW=(()=>{
const row=[120,200,276];
const bowl=(c=C.doc)=>`<path d="M-13-2h26a13 13 0 0 1-26 0z" fill="${c}"/><path d="M-5-8q3-4 0-8M4-8q3-4 0-8" stroke="${c}" stroke-width="2.5" fill="none"/>`;
const fish=(c=C.doc)=>`<path d="M-14 0Q-2-13 12 0Q-2 13-14 0z" fill="${c}"/><path d="M10 0l12-9v18z" fill="${c}"/><circle cx="-6" cy="-2" r="2" fill="${C.dark}"/>`;
const cake=(c=C.act)=>`<rect x="-20" y="-4" width="40" height="16" rx="3" fill="${c}"/><rect x="-13" y="-17" width="26" height="14" rx="3" fill="${c}"/><rect x="-6" y="-28" width="12" height="12" rx="3" fill="${c}"/>`;
const fly=(t,d,a,b,s)=>G(`data-m="${t}:${a};${t+d}:${b}" data-o="0:0;${t}:0;${t+.15}:1;${t+d}:1;${t+d+.3}:0"`,s);
const tk=`<rect x="-9" y="-12" width="18" height="24" rx="3" fill="${C.act}"/>`;
/* one order: ticket in, dish out */
const order=(t,y,gap=1.2,d=.7)=>fly(t,d,`136,${y-26}`,`286,${y-26}`,tk)+fly(t+d+gap,d,`286,${y-26}`,`172,${y-26}`,bowl());
let w='';
w+=box(0,0,180,360,'#3a2a48',0)+box(180,0,280,360,'#2a2342',0)+box(460,0,180,360,'#1f3a3c',0);
w+=L2(90,28,'Guests','your users')+L2(320,28,'Kitchen','your app')+L2(550,28,'Pantry','your database');
w+=box(496,76,108,196,'#2f7d6b',8)+[0,1,2].map(i=>box(506,92+i*60,88,44,'#1b4b44',4)).join('');
w+=G('data-o="0:1;56:1;56.4:0;71.6:0;72:1"',[0,1,2].map(i=>pg(528,114+i*60,C.doc,18,26)+pg(552,114+i*60,C.doc,18,26)+pg(576,114+i*60,C.doc,18,26)).join(''));
/* guests */
[140,100,60,20].forEach((x,i)=>{w+=man(x,200,C.who,1,`data-f="0:var(--who);${26+i}:var(--bad);33:var(--who)"`)});
[[140,120],[100,120],[60,120],[140,276],[100,276],[60,276],[20,120],[20,276]].forEach(([x,y],i)=>{w+=G(`data-m="0:-60,${y};${40.4+i*.4}:-60,${y};${41.6+i*.4}:${x},${y}"`,man(0,0,C.who,1,`data-f="0:var(--who);44:var(--bad);49.5:var(--who)"`))});
/* the first cook walks */
const walk=[[0,310],[2.4,310],[3.2,470],[4,310],[5.4,310],[6.2,470],[7,310],[8.6,310],[9.3,470],[10,310],[10.3,310],[11,470],[11.7,310],[12,310],[12.7,470],[13.4,310],[13.7,310],[14.4,470],[15.1,310],[18.6,310],[18.9,350],[19.2,310],[20.4,310],[20.7,350],[21,310],[22.2,310],[22.5,350],[22.8,310]];
w+=G(`data-o="${win(10,15.6)}"`,ln('M340 176H480',C.bad,4,'stroke-dasharray="2 10"')+[0,1,2,3].map(i=>G(`data-o="${from([10,11.7,13.4,15.1][i])}"`,ln(`M${372+i*16} 236v20`,C.bad,5))).join('')+T(400,284,'Trips for the same soup','sm'));
/* cache */
w+=G(`data-o="${from(16.6)}"`,box(372,116,72,48,C.doc,8)+G('transform="translate(392 146)"',bowl(C.dark))+G('transform="translate(426 146)"',bowl(C.dark))+L2(408,182,'Counter','cache'));
/* cooks */
w+=G(`data-m="${walk.map(([t,x])=>t+':'+x+',200').join(';')}"`,man(0,0,C.check,1.2,`data-f="0:var(--check);25.6:var(--bad);33:var(--check);43:var(--bad);49:var(--check)"`));
w+=G(`data-m="0:310,420;48.2:310,420;49.2:310,120"`,man(0,0,C.check,1.2))+G(`data-m="0:310,440;48.4:310,440;49.4:310,276"`,man(0,0,C.check,1.2));
/* beat 0 and 1 orders */
w+=order(1.6,200,1.7)+order(4.6,200,1.7);
[8,9.7,11.4,13.1].forEach(t=>w+=fly(t,.5,'136,174','286,174',tk)+fly(t+2,.5,'286,174','172,174',bowl()));
[18,19.8,21.6].forEach(t=>w+=order(t,200,.5,.5));
/* the cake blocks the line */
w+=fly(24.6,1,'136,174','286,174',tk)+G(`data-o="${win(25.8,33)}"`,G('transform="translate(352 200)"',cake(C.bad))+`<circle cx="310" cy="124" r="16" fill="#fff"/>`+G('transform="translate(310 124)"',G('data-r="25.8:0;32:720"',ln('M0 0V-10',C.dark,3)))+box(20,232,150,34,C.bad)+T(95,255,'Still waiting','d'));
/* rail and worker */
w+=G(`data-o="${from(32.8)}"`,ln('M200 302H392','#cfc8e6',5)+man(424,334,C.check,1.1)+T(232,328,'Rail','')+T(232,346,'queue','sm dimt')+T(340,328,'Second cook')+T(340,346,'worker','sm dimt'));
w+=G('data-m="33:352,200;34:220,306;36:380,306;36.4:380,306" data-o="0:0;33:0;33.1:1;36.4:1;36.8:0"',`<g transform="scale(.7)">${cake()}</g>`)+G('data-m="37.8:424,300;39.2:140,250" data-o="0:0;37.6:0;37.8:1;39.3:1;39.6:0"',`<g transform="scale(.8)">${cake(C.doc)}</g>`);
[34.4,35.9,37.4].forEach(t=>w+=order(t,200,.4,.5));
/* lunch */
w+=G(`data-o="${win(43.4,48)}"`,box(216,232,188,34,C.bad)+T(310,255,'One cook, 12 guests','d'));
[41,43.4,45.8].forEach(t=>w+=order(t,200,.9,.6));
/* host */
w+=G(`data-o="${from(48.6)}"`,man(210,200,C.ink,1.1)+T(226,228,'Host','')+T(226,246,'load balancer','sm dimt'));
[0,1,2,1,0,2].forEach((r,i)=>{const t=49.8+i*.9;w+=G(`data-m="${t}:136,174;${t+.4}:204,174;${t+.9}:288,${row[r]-26}" data-o="0:0;${t}:0;${t+.1}:1;${t+.9}:1;${t+1.1}:0"`,tk)+fly(t+1.3,.7,`288,${row[r]-26}`,`172,${row[r]-26}`,bowl())});
/* the last fish */
w+=G(`data-o="${win(56.4,71.4)}"`,G('data-o="0:1;61.6:1;61.9:0;64.2:0;64.5:1;67.4:1;67.7:0"',G('transform="translate(550 174)"',`<g transform="scale(1.3)">${fish()}</g>`))+G('data-o="0:1;67.4:1;67.8:0"',T(550,296,'One fish left')));
w+=[0,2].map(i=>G(`data-o="${win(57.6+i*.2,63.6)}"`,ln(`M336 ${row[i]-26}C420 ${row[i]-26} 460 174 520 174`,C.bad,4,`stroke-dasharray="2 9"`)+box(190,i?256:78,84,30,C.ink)+T(232,i?278:100,'1 left','d'))).join('');
w+=[0,2].map(i=>G(`data-m="61.2:310,${row[i]-26};62.6:172,${row[i]-26}" data-o="0:0;61.1:0;61.3:1;63.6:1;64:0"`,fish(C.bad))).join('')+G(`data-o="${win(62.6,63.6)}"`,box(20,190,152,34,C.bad)+T(96,213,'Sold twice','d'));
/* one move */
w+=G('data-o="0:0;65:0;65.4:1;71:1;71.4:0"',ln('M336 94C420 94 460 174 520 174',C.check,6,'data-d="0:0;65.4:0;67.2:1"')+G('data-m="67.4:550,174;69:310,94;70:172,94" data-o="0:0;67.4:0;67.5:1"',fish()));
w+=G('data-o="0:0;66.8:0;67.2:1;71:1;71.4:0"',ln('M336 250C420 250 460 200 500 190',C.check,6,'data-d="0:0;67.4:0;68.8:1"')+G(`data-o="${from(69)}"`,box(352,236,104,34,C.ink)+T(404,259,'Sold out','d')));
w+=G('transform="translate(550 128)"',G(`data-s="${pop(66)};71:1;71.4:0"`,`<path d="M0-26L26 0L0 26L-26 0z" fill="${C.check}"/>`+tick(-1,1,C.dark,1.1)));
/* the world shrinks, a second shop opens */
let f=box(0,0,640,360,'#1b1730',0)+G('data-m="0:0,0;72:0,0;73.4:24,64" data-s="0:1;72:1;73.4:.52"',w);
f+=G(`data-o="${from(73.2)}"`,T(190,40,'Main restaurant')+box(424,64,192,187,'#2a2342',4)+T(520,40,'Pastry shop')+man(484,220,C.think,1.5)+box(548,120,48,104,'#2f7d6b',6)+[0,1,2].map(i=>pg(572,140+i*32,C.doc,16,22)).join('')+T(484,246,'own team','sm')+T(572,246,'own data','sm'))+G(`data-o="${win(74.4,79.6)}"`,ln('M360 158H420',C.act,5)+G('data-m="74.8:360,158;75.8:420,158;76.4:420,158;77.4:360,158"',`<circle r="8" fill="${C.act}"/>`))+G(`data-o="${win(77.2,79.6)}"`,box(152,284,336,40,C.check)+T(320,310,'Price: calls between shops can fail','d'));
/* recap */
f+=G(`data-o="${from(80)}"`,box(0,0,640,360,'#1b1730',0)+T(168,48,'When this hurts')+T(480,48,'Add this')+[['Same reads, again and again','Cache'],['One slow task blocks all','Queue and worker'],['One server is not enough','Load balancer'],['Two people, one last item','Conditional update'],['Two teams block each other','Separate service']].map((r,i)=>G(`data-o="${from(80.6+i*1.1)}"`,box(24,68+i*54,296,42,C.bad)+T(172,95+i*54,r[0],'d')+ln(`M328 ${89+i*54}h24m-8-7l8 7l-8 7`,C.ink,4)+box(364,68+i*54,252,42,C.check)+T(490,95+i*54,r[1],'d'))).join(''));
const ch=[
 ['One cook','Day one. One cook and one pantry. That is one app and one database. It is cheap, and easy to change.','Monolith','Most products should start here.'],
 ['Same soup','Everyone orders the soup, and the cook walks to the pantry every single time.','What hurts: repeated reads','The database answers the same question thousands of times.'],
 ['','So the soup stays on the counter. That is a cache: quick copies of what people ask for most.','Cache','The price: a copy can be old, so decide when to refresh it.'],
 ['The cake','Then someone orders a wedding cake. It takes an hour, and the whole line waits behind it.','What hurts: slow work in the line','In your app: exports, emails, AI calls that take more than a few seconds.'],
 ['','The order goes on a rail, and a second cook takes it. The line keeps moving.','Queue and worker','The price: an order can arrive twice, so doing it twice must be safe.'],
 ['Lunch time','Lunch time. The line grows, and one cook is not enough.','What hurts: too much traffic','First check the simple fix: can one bigger server handle it?'],
 ['','Now there are three cooks doing the same job, and a host at the door who shares out the guests.','Load balancer and copies','The price: cooks keep nothing in their pockets. Anything important lives in the pantry.'],
 ['The last fish','One fish left. Two cooks look at the same moment, both see it, and both sell it.','What hurts: race condition','It passes every test with one user. It appears with two.'],
 ['','Now checking and taking are one single move, inside the pantry. The second cook hears: sold out.','Conditional update','One SQL statement: UPDATE items SET stock = stock - 1 WHERE id = 7 AND stock > 0.'],
 ['Second shop','The pastry team wants its own hours and its own recipes. Now a second shop makes sense.','Microservice','You gain independent teams. You pay with calls that can fail, and with data that is no longer in one place.'],
 ['When it hurts','You do not add a piece because it looks professional. You add it when something hurts.','Problem first, piece second','In an interview, say the problem, then the piece, then its price.']];
const ask={4:['The cake blocks the line. What would you change?',['Buy a faster oven','Take the cake out of the line','Ask the guests to be patient'],1,'A faster oven still blocks everyone. The slow job has to leave the line.'],
 8:['Two cooks, one fish. What stops this?',['The cooks check faster','Each cook keeps a private list','Checking and taking become one move'],2,'Faster only makes it rarer. A private list fails as soon as there is a second cook.'],
 10:['A friend opens five shops on day one. Good idea?',['Yes, it will grow anyway','No, nothing hurts yet'],1,'Five shops mean five kitchens to run, and phone calls between them, before the first full table.']};
return{html:f,ch,ask,beat:8,box:'0 0 640 360'};
})();

export {FILM_GROW};
