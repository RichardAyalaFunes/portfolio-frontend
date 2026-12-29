import {$$, T, shape} from './lib.js';
/* Agent patterns (lesson 2.1). node: [kind,x,y,label]; beat: [moves, caption, {model calls, tool calls, parts done}] */
const J=['doc',36,120,'Job'],R=['doc',444,120,'Report'];
const PT={
single:{n:'Single call',like:'One phone call to a colleague',who:0,use:'One lookup or one extraction is the whole job.',risk:'It answers only what you asked. It never looks for more.',nodes:{J,M:['think',160,120,'Model'],T:['act',310,120,'Lookup'],R:['doc',444,40,'Report']},
 b:[['J>M','Reads the job.',{m:1}],['M>T','Looks up one thing: the roof.',{t:1}],['T>M','Gets one result back.',{m:1,k:[0]}],['M>R','Answers. Nobody asked about the wiring or the pool.']]},
chain:{n:'Workflow',like:'An assembly line',who:0,use:'You already know the steps, like a nightly pipeline.',risk:'Rigid. A house with solar panels has no station for them.',nodes:{J,A:['think',136,120,'Roof'],B:['think',240,120,'Wiring'],C:['think',344,120,'Pool'],R},
 b:[['J>A','Station one, always the roof.',{m:1,k:[0]}],['A>B','Station two, always the wiring.',{m:1,k:[1]}],['B>C','Station three, always the pool.',{m:1,k:[2]}],['C>R','Complete, because a developer fixed the order in code.']]},
router:{n:'Router',like:'A receptionist',who:1,use:'Requests come in a few clear types.',risk:'One wrong label sends the job to the wrong desk.',nodes:{J,M:['think',140,120,'Router'],A:['act',300,44,'Roof desk'],B:['act',300,120,'Wiring desk'],C:['act',300,196,'Pool desk'],R},extra:['M>B','M>C','B>R','C>R'],
 b:[['J>M','Reads the job and gives it one label: roof.',{m:1}],['M>A','Sends it to one desk. Its work ends here.',{m:1,k:[0]}],['A>R','The roof desk answers well. A mixed job loses the other parts.']]},
react:{n:'ReAct',like:'A detective with no checklist',who:1,use:'You cannot know the steps before you start.',risk:'It can drift, and forget one part of a longer job.',nodes:{J,M:['think',150,96,'Think'],T:['act',310,96,'Act'],C:['check',230,196,'Step limit'],R},
 b:[['J>M','Thinks: start with the roof.',{m:1}],['M>T','Opens the roof photos.',{t:1}],['T>M','Sees worn tiles. Thinks again: wiring next.',{m:1,k:[0]}],['M>T','Opens the wiring photos.',{t:1}],['T>M','Notes an old panel, and a strange cable.',{m:1,k:[1]}],['M>T','Follows the cable. Interesting, but not the job.',{t:1}],['T>M','Still thinking about the cable.',{m:1}],['M>C','The step limit is reached. Code stops the loop.'],['C>R','The pool was forgotten. No list reminded it.']]},
plan:{n:'Plan and execute',like:'A checklist before leaving the office',who:1,use:'The job has several parts and you need cost under control.',risk:'A bad plan gives a bad result, so allow a limited replan.',nodes:{J,P:['think',116,60,'Plan'],D:['think',230,100,'Do one',56,36],T:['act',350,60,'Tool'],C:['check',230,196,'All done?'],R:['doc',444,170,'Report']},
 b:[['J>P','Writes the list first: roof, wiring, pool.',{m:1}],['P>D','Takes item one.',{m:1}],['D>T','Checks the roof.',{t:1}],['T>D','Roof done. Next item.',{m:1,k:[0]}],['D>T','Checks the wiring.',{t:1}],['T>D','Wiring done. One item is still open.',{m:1,k:[1]}],['D>T','Checks the pool.',{t:1}],['T>D','Pool done.',{m:1,k:[2]}],['D>C','Code compares the work with the list.'],['C>R','All three parts are there. If one had failed, it would replan.']]},
multi:{n:'Multi-agent',like:'A manager with three specialists',who:1,use:'The parts need different skills or can run at the same time.',risk:'More calls, more cost, and harder to see what went wrong.',nodes:{J,S:['think',140,120,'Supervisor'],A:['think',300,44,'Roof'],B:['think',300,120,'Wiring'],C:['think',300,196,'Pool'],R:['doc',36,204,'Report']},
 b:[['J>S','The supervisor splits the job in three.',{m:1}],['S>A,S>B,S>C','Three specialists work at the same time.',{m:3,t:3}],['A>S,B>S,C>S','Each one brings back its part.',{m:1,k:[0,1,2]}],['S>R','The supervisor joins them into one report.']]},
reflect:{n:'Reflection',like:'A writer and an editor',who:2,use:'Quality matters more than speed.',risk:'About twice the cost, and an editor can approve a mistake.',nodes:{J,W:['think',160,120,'Writer'],K:['think',320,120,'Critic'],R:['doc',444,40,'Report']},
 b:[['J>W','Writes a first draft.',{m:1,k:[0,1]}],['W>K','The critic compares the draft with the job.',{m:1}],['K>W','Sends it back: the pool is missing.',{m:1,k:[2]}],['W>K','The critic reads the second draft.',{m:1}],['K>R','Approved. Better result, twice the calls.']]},
human:{n:'Human in the loop',like:'A signature before the door opens',who:2,use:'The action cannot be undone, or it affects a customer.',risk:'It waits for a person, sometimes for hours.',nodes:{J,M:['think',130,120,'Agent'],H:['who',240,120,'Person'],T:['act',350,120,'Send'],R},
 b:[['J>M','Has the three findings. Drafts a decision: refuse cover.',{m:1,k:[0,1,2]}],['M>H','Stops. Nothing has been sent.'],['','The person reads it. The agent’s state is saved while it waits.'],['H>T','Approved. Only now the tool runs.',{t:1}],['T>R','Sent, with a name next to the decision.']]}
};
class Lane{
 constructor(svg,id,o={}){this.p=typeof id==='string'?PT[id]:id;this.id=id;const N=this.p.nodes;this.E={};
  const keys=[...new Set([...(this.p.extra||[]),...this.p.b.flatMap(b=>b[0]?b[0].split(','):[])])];let h='';
  for(const k of keys){const[a,b]=k.split('>').map(x=>N[x]),two=keys.includes(k.split('>').reverse().join('>')),dx=b[1]-a[1],dy=b[2]-a[2],L=Math.hypot(dx,dy),q=two?34:0;
   h+=`<path data-e="${k}" d="M${a[1]} ${a[2]}Q${(a[1]+b[1])/2+dy/L*q} ${(a[2]+b[2])/2-dx/L*q} ${b[1]} ${b[2]}" fill="none" stroke="#8f86c4" stroke-width="3"/>`}
  for(const k in N){const[t,x,y,l,lx=0,ly=44]=N[k],s=t==='doc'?.7:.82;h+=`<g transform="translate(${x} ${y})"><g data-n="${k}"><g transform="scale(${s}) translate(-32 -32)">${shape[t]}</g></g>${o.mini?'':T(Math.max(6+l.length*5.4-x,Math.min(474-l.length*5.4-x,lx)),ly,l,'sm')}</g>`}
  svg.innerHTML=h+[0,1,2].map(()=>`<g data-k opacity="0"><circle r="11" fill="#fff"/><circle r="6" fill="var(--dark)"/></g>`).join('');
  $$('[data-e]',svg).forEach(e=>this.E[e.dataset.e]={e,l:e.getTotalLength()});this.N={};$$('[data-n]',svg).forEach(e=>this.N[e.dataset.n]=e);this.K=$$('[data-k]',svg);this.len=this.p.b.length}
 draw(t){const i=Math.min(this.len-1,Math.floor(t)),r=Math.min(1,t-i),mv=this.p.b[i][0]?this.p.b[i][0].split(','):[];let p=Math.min(1,r/.5);p=p*p*(3-2*p);
  const prev=this.p.b[Math.max(0,i-1)][0].split(',');
  for(const k in this.E){const on=mv.includes(k);this.E[k].e.setAttribute('stroke',on?'#fff':'#8f86c4');this.E[k].e.setAttribute('stroke-width',on?5:3)}
  const hot=new Set((mv.length?mv:prev).map(k=>k.split('>')[1]));
  for(const n in this.N)this.N[n].setAttribute('transform',`scale(${hot.has(n)&&p>=1?1+.14*Math.sin(Math.min(1,(r-.5)/.3)*Math.PI):1})`);
  this.K.forEach((g,j)=>{const k=mv[j]||(mv.length?null:prev[j]);if(!k)return g.setAttribute('opacity',0);const E=this.E[k],q=E.e.getPointAtLength(E.l*(mv.length?p:1));g.setAttribute('opacity',1);g.setAttribute('transform',`translate(${q.x} ${q.y-(mv.length&&p<1?0:30*Math.min(1,Math.max(0,(r-.5)*4))*(mv.length?1:1))})`)});
  const s={m:0,t:0,k:new Set,i,r};this.p.b.forEach((b,j)=>{if(j<i||(j===i&&r>=.5)){const x=b[2]||{};s.m+=x.m||0;s.t+=x.t||0;(x.k||[]).forEach(z=>s.k.add(z))}});s.end=i===this.len-1&&r>=.5;return s}
}

export {Lane, PT};
