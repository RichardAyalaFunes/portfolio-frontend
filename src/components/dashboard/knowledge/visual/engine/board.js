import {C, T, man, box, ln, tick} from './lib.js';
/* Board: press a pain, the piece that fixes it appears in the diagram (lessons 1.10 and 7.3) */
const BOARD=(()=>{
const b=(x,y,a,s,c,w=88,h=56)=>`<g transform="translate(${x} ${y})">${box(-w/2,-h/2,w,h,c,8)}${T(0,s?-1:6,a,'d')}${s?T(0,17,s,'sm d'):''}</g>`;
const P={
box:{q:'It works on my laptop, but not on the server',n:'Container',like:'A meal kit. Same ingredients and same steps, in any kitchen.',job:'Packs the app with everything it needs, so it runs the same everywhere. Docker is the usual tool.',cost:'Images to build, store and update.',wait:'your platform already builds from your code, as Vercel does.',
 s:`<rect x="330" y="146" width="112" height="92" rx="10" fill="none" stroke="${C.check}" stroke-width="5"/>`+T(436,258,'Container','sm')},
cache:{q:'The same data is read again and again',n:'Cache',like:'The soup on the counter.',job:'Answers repeated reads from memory, so the database rests.',cost:'A copy can be old. You must decide when it expires.',wait:'a database index fixes the slow query. Try that first.',
 s:ln('M386 162V124',C.doc,4)+b(386,94,'Cache','counter',C.doc)},
queue:{q:'One slow task makes everyone wait',n:'Queue and worker',like:'The rail and the second cook.',job:'Takes slow work out of the request, and tries it again if it fails.',cost:'Work can arrive twice, so repeating it must be safe. That is idempotency.',wait:'the task takes less than a few seconds.',
 s:ln('M386 222V282M430 318H470',C.act,4)+b(386,318,'Queue','rail',C.act)+b(518,318,'Worker','2nd cook',C.check)+ln('M530 290L556 232',C.act,4)},
lb:{q:'One server is not enough, or a deploy cuts people off',n:'Load balancer and copies',like:'The host at the door, and three cooks.',job:'Spreads requests over healthy copies of your app.',cost:'The app can keep nothing important in its own memory.',wait:'one bigger server solves it for now.',
 s:box(358,182,88,56,'#a8894a',8)+box(350,173,88,56,'#d1ab57',8)+b(270,194,'Balancer','host',C.ink)},
cdn:{q:'Images load slowly for people far away',n:'CDN and file storage',like:'A small kiosk in every neighbourhood, selling only what never changes.',job:'Keeps files near the user, so your server never sends them.',cost:'Old copies must be cleared when a file changes.',wait:'your users are close and the files are few.',
 s:ln('M66 176L128 116',C.act,4)+b(168,92,'CDN','kiosk',C.doc)},
race:{q:'Two people bought the last one',n:'Conditional update',like:'Checking and taking the fish in one move.',job:'Lets the database check and write in one step, so only one buyer wins.',cost:'Almost nothing. You handle the “sold out” answer.',wait:null,now:'Do not wait. A wrong result is a bug at any size.',
 s:`<g transform="translate(604 162)"><path d="M0-24L24 0L0 24L-24 0z" fill="${C.check}"/>${tick(-1,1,C.dark,1)}</g>`},
gate:{q:'Other companies want to call my API',n:'API gateway',like:'A ticket window that checks your card and counts your visits.',job:'Checks keys and limits for each client before your code runs.',cost:'One more stop for every request, and one more thing to configure.',wait:'only your own app calls the API.',
 s:b(160,194,'Gateway','window',C.check)},
net:{q:'Anyone on the internet can reach my database',n:'Private network, with a VPN to enter',like:'The staff-only door. Guests never walk into the pantry.',job:'Hides the database and the app. Only the front door is public, and your team enters by VPN.',cost:'Private servers need a controlled way out, and your team needs a way in.',wait:null,now:'Do not wait if you hold customer data. Many managed platforms give you part of this.',
 s:`<rect x="324" y="52" width="308" height="312" rx="16" fill="none" stroke="${C.ink}" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>`+T(478,384,'Private network: staff only','sm')},
svc:{q:'Two teams block each other’s releases',n:'Separate service',like:'The pastry shop, with its own team and its own pantry.',job:'Lets one team change, release and grow its part alone.',cost:'Calls that can fail, and data that is no longer in one transaction.',wait:'you are one team. Clear modules inside one app give you most of the order.',
 s:ln('M424 176L476 118',C.act,4)+b(518,94,'Service','pastry shop',C.think)},
kube:{q:'We run dozens of services and restart them by hand',n:'Kubernetes',like:'The regional manager of a restaurant chain.',job:'Decides where each container runs, restarts the broken ones and adds copies.',cost:'Upgrades, add-ons, and people who know it well.',wait:'you have a few services. A managed container service is enough.',
 s:`<path d="M332 60H572V148H480V240H572V356H332z" fill="none" stroke="${C.think}" stroke-width="5" stroke-linejoin="round"/>`+T(460,46,'Kubernetes','sm')}
};
const order=['net','kube','cdn','gate','lb','svc','cache','queue','box','race'];
const base=(on)=>box(0,0,640,400,'#262a4a',0)+ln('M80 194H556','#8f97c4',4)+`<circle data-dot r="8" fill="#fff"/>`+order.filter(k=>['net','kube','lb'].includes(k)).map(k=>`<g data-p="${k}">${P[k].s}</g>`).join('')+man(54,220,C.who,1.3)+T(54,244,'Users','sm')+b(386,194,'App','cook',C.check)+b(556,194,'Database','pantry',C.doc,96)+order.filter(k=>!['net','kube','lb'].includes(k)).map(k=>`<g data-p="${k}">${P[k].s}</g>`).join('');
return{P,base};
})();

export {BOARD};
