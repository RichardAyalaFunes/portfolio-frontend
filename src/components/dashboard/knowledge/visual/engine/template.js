/* Markup and styles of the visual lessons. They live inside a shadow root, so nothing leaks out. */
export const TEMPLATE=`<style>
/* Four sizes: 14/24, 16/24, 24/32, 40/48. Two weights. Spacing in multiples of 8. Colour = meaning. */
:host{display:block;--bg:#101218;--panel:#1a1d28;--line:#343a4b;--ink:#f1f3f6;--dim:#b0b7c6;--think:#b9a3ff;--act:#5fb4ff;--check:#ffd166;--doc:#62d6b0;--bad:#ff7a6b;--who:#f3c9a5;--dark:#1a1626;--scene:#262040}
*{box-sizing:border-box;min-width:0}
.vk{color-scheme:dark;min-height:100%;background:var(--bg);color:var(--ink);font:400 16px/24px Outfit,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,p,ul,ol,dl,dd{margin:0;padding:0}ul,ol{list-style:none}
h1{font-weight:600;font-size:40px;line-height:48px;text-wrap:balance}
h2,.lead{font-weight:600;font-size:24px;line-height:32px;text-wrap:balance}.lead{font-weight:400}
h3,b,dt,th{font-weight:600;font-size:16px;line-height:24px}
.s{font-size:14px;line-height:24px;color:var(--dim)}
.w{max-width:68ch}
a{color:var(--ink)}
button{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:8px;min-height:48px;padding:8px 16px;cursor:pointer;text-align:left}
button:hover{border-color:var(--ink)}button:disabled{cursor:default}
:focus-visible{outline:3px solid var(--act);outline-offset:2px}
.go{background:var(--ink);color:var(--bg);font-weight:600;border-color:var(--ink)}
.wrap{max-width:1240px;margin:0 auto;padding:32px 24px 64px}.block{margin-top:64px}
svg{display:block;width:100%;height:auto}
svg text{font:600 18px Outfit,system-ui,sans-serif;fill:var(--ink);text-anchor:middle}
svg text.sm{font-size:14px;font-weight:400}svg text.st{text-anchor:start}svg text.dimt{fill:var(--dim)}svg text.d{fill:var(--dark)}
.mute text{display:none}
[hidden]{display:none!important}
.duo{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:32px;margin-top:24px;align-items:start}
.stage{border-radius:16px;overflow:hidden;background:var(--scene);position:relative}
.side{display:grid;gap:16px;align-content:start}
.bar{display:flex;gap:16px;align-items:center;margin-top:16px;flex-wrap:wrap}
.term{justify-self:start;background:var(--ink);color:var(--bg);border-radius:8px;padding:0 8px;font-weight:600}
.term.pain{background:var(--bad);color:var(--dark)}
.ask{border:2px solid var(--check);border-radius:16px;padding:24px;display:grid;gap:8px}
.ok{background:var(--doc)!important;color:var(--dark)!important;border-color:var(--doc)!important}.no{border-color:var(--bad)!important;color:var(--bad)!important}
.steps{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.steps button,.steps span{min-height:32px;padding:4px 16px;border-radius:16px;font-size:14px;line-height:22px;border:1px solid var(--line)}
.steps span{color:var(--dim);border-style:dashed}
@media(max-width:900px){.duo{grid-template-columns:minmax(0,1fr);gap:16px}}
@media(max-width:600px){.wrap{padding:24px 16px 48px}h1{font-size:32px;line-height:40px}svg text{font-size:21px}svg text.sm{font-size:17px}svg text.hm{display:none}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
nav{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line)}
nav>div{max-width:1240px;margin:auto;padding:0 24px;display:flex;align-items:center;gap:24px}
nav ul{display:flex;gap:24px;overflow-x:auto;flex:1}
nav li{flex:none}nav a{display:block;white-space:nowrap;padding:12px 0;text-decoration:none;color:var(--dim);border-bottom:3px solid transparent}
nav a[aria-current]{color:var(--ink);font-weight:600;border-color:var(--ink)}
nav button{flex:none;min-height:32px;padding:0 8px;font-size:14px}
@media(max-width:600px){nav>div{padding:0 16px;gap:8px}nav ul{gap:16px}}

#board,#film-grow,#film-ai,#pairs,#alltab,#zoom,#room{scroll-margin-top:72px}
</style><div class="vk">
<nav aria-label="Main"><div><ul>
<li><a data-tab="library" href="/dashboard/knowledge">Library</a></li><li><a data-tab="path" href="/dashboard/knowledge/visual/path">Path</a></li><li><a data-tab="remember" href="/dashboard/knowledge/visual/remember">Remember</a></li><li><a href="/dashboard/knowledge/notes">Notes</a></li>
</ul><button id="voice" aria-pressed="true">Voice on</button></div></nav>

<!-- LIBRARY -->
<main data-view="library">
<style>
.hero{background:linear-gradient(#2c2149,#7b4668 84%,#c9786a)}
.hero .in{max-width:1240px;margin:auto;padding:32px 24px 0;display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:16px 40px;align-items:start}
.hero header{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:16px 32px;align-items:center;justify-content:space-between}
.hero header p{margin-top:8px}.acts{display:flex;flex-wrap:wrap;gap:8px}.acts a{display:block;text-decoration:none;border-radius:8px;padding:12px 16px;font-weight:600;background:var(--ink);color:var(--bg)}.acts a+a{background:var(--bg);color:var(--ink)}
.house{align-self:start;margin-bottom:32px;border-radius:8px}
.room{cursor:pointer}.room:focus{outline:none}.room:hover .wall,.room:focus-visible .wall{stroke:#fff;stroke-width:3}.room[aria-pressed=true] .wall{stroke:#fff;stroke-width:5}
.panel{background:var(--bg);border-radius:16px;padding:24px;margin-bottom:32px;display:grid;gap:8px;scroll-margin-top:64px}
.panel a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 16px;align-items:center;min-height:48px;padding:12px 0;border-top:1px solid var(--line);text-decoration:none;font-weight:600}
.panel a:hover>span:first-child{text-decoration:underline}.kw{grid-column:1/-1;font-size:14px;line-height:24px;font-weight:400;color:var(--doc)}.mk{font-size:14px;font-weight:400;color:var(--dim)}.mk.y{color:var(--doc)}
@media(max-width:900px){.hero .in{grid-template-columns:minmax(0,1fr)}.panel{margin:0 0 24px;padding:16px}}
@media(max-width:600px){.hero .in{padding:24px 16px 0}.house .sm{display:none}.acts,.acts a{width:100%}}
</style>
<div class="hero"><div class="in">
<header><div><h1>Find it by the question you have</h1><p id="libsum"></p></div><div class="acts"><a id="cont" href="/dashboard/knowledge/visual/need"></a><a id="today" href="/dashboard/knowledge/visual/remember"></a></div></header>
<svg id="house" class="house" viewBox="0 -64 640 592" role="group" aria-label="A building with nine rooms, one per area"></svg>
<section class="panel" id="room" aria-live="polite"></section>
</div></div>
</main>

<!-- PATH -->
<main data-view="path" hidden><div class="wrap" style="max-width:800px">
<style>
.plist a{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:0 16px;align-items:center;padding:16px 0;border-top:1px solid var(--line);text-decoration:none}
.plist a:hover b{text-decoration:underline}
.num{width:40px;height:40px;border-radius:20px;display:grid;place-items:center;background:var(--panel);font-weight:600}.num.y{background:var(--doc);color:var(--dark)}
</style>
<h1>Your path</h1>
<p style="margin-top:8px">Fifteen lessons, in an order that builds each idea on the one before.</p>
<div class="plist" id="plist" style="margin-top:24px"></div>
</div></main>

<!-- ONE LESSON -->
<main data-view="lesson" hidden><div class="wrap">
<style>
.cols{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:32px;margin-top:24px;align-items:start}
.flow{border-radius:16px;overflow:hidden;background:var(--panel)}.flow svg{background:var(--scene)}
.flow .cp{padding:16px 24px 0;min-height:112px;font-size:18px;line-height:24px}.flow .ct{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;padding:8px 24px 24px}.flow .ct button{text-align:center;padding:8px}
.tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.tabs button{min-height:40px;padding:8px 16px;font-size:14px}.tabs button[aria-pressed=true]{background:var(--think);border-color:var(--think);color:var(--dark);font-weight:600}
.stick{position:sticky;top:72px}
.qa{display:grid;gap:32px}.qa h3{font-size:16px}.qa p{margin-top:8px}
pre{margin:16px 0 0;padding:16px;background:#0a0b0f;border:1px solid var(--line);border-radius:8px;overflow-x:auto;font:14px/24px ui-monospace,Menlo,Consolas,monospace}
.gap{border:2px solid var(--check);border-radius:8px;padding:16px}
.say{background:var(--ink);color:var(--bg);border-radius:16px;padding:24px}.say b{display:block;font-size:14px}
.quiz2{display:grid;gap:16px;margin-top:16px}.quiz2 .ask{border-color:var(--act)}.quiz2 b{white-space:pre-wrap}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 32px;margin-top:16px}.two dt{color:var(--doc)}.end section{margin:0 0 24px}
.end{max-width:1240px;margin:0 auto;padding:0 24px 64px;display:grid;gap:16px}.end .go{text-align:center}
@media(max-width:900px){.cols{grid-template-columns:minmax(0,1fr);gap:24px}.stick{position:static}.flow .cp{padding:16px 16px 0}.flow .ct{padding:8px 16px 16px}}
@media(max-width:600px){.two{grid-template-columns:minmax(0,1fr)}.flow svg text.sm{font-size:21px}.end{padding:0 16px 48px}.say,.ask{padding:16px}}
</style>
<div id="lesson"></div>
</div></main>

<!-- GROWING A SYSTEM -->
<main data-view="grow" hidden><div class="wrap">
<h1>When do I add each piece?</h1>
<p class="w" style="margin-top:8px">A system starts small. You add a piece when something hurts, and every piece has a price.</p>
<div class="steps" data-steps="grow"></div>
<section id="film-grow"></section>
<section class="block" id="board">
<style>
.pains{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:24px}
.pains button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center}
.pains button span{font-size:14px;color:var(--dim)}
.pains button[aria-pressed=true]{border-color:var(--check)}.pains button[aria-pressed=true] span{color:var(--check)}
#bs [data-p]{opacity:0}#bs [data-p].on{opacity:1;transition:opacity .4s}#bs [data-p].new{animation:blink 1s 2}
@keyframes blink{50%{opacity:.25}}
.facts{display:grid;gap:8px}.facts div{display:grid;grid-template-columns:88px minmax(0,1fr);gap:8px}.facts dt{font-size:14px;color:var(--dim)}
@media(max-width:700px){.pains,.pains button{grid-template-columns:minmax(0,1fr)}.pains button{gap:0}}
</style>
<h2>Now build it yourself</h2>
<p class="w" style="margin-top:8px">Start with an app and a database. Choose a pain and see which piece removes it, what it costs, and when to wait.</p>
<div class="duo"><div><div class="stage"><svg id="bs" viewBox="0 0 640 400" role="img" aria-label="Architecture diagram that grows as you add pieces"></svg></div>
<div class="bar"><button id="bclear">Start small again</button><span class="s" id="bcount"></span></div></div>
<div class="side" id="bt" aria-live="polite"></div></div>
<h3 style="margin-top:32px">What hurts?</h3>
<div class="pains" id="bp" style="margin-top:8px"></div>
<p class="s" style="margin-top:24px">Full notes: <a href="/dashboard/knowledge/learn/1-backend/1-10-architecture-patterns-and-service-boundaries">1.10 Architecture patterns</a> and <a href="/dashboard/knowledge/learn/7-cloud-infrastructure/7-3-cloud-architecture-every-box-and-its-purpose">7.3 Every box and its purpose</a></p>
</section>
</div></main>

<!-- AI FAILURES -->
<main data-view="aifail" hidden><div class="wrap">
<h1>What if the AI fails?</h1>
<p class="w" style="margin-top:8px">It fails in two ways: loudly, when it stops answering, and quietly, when it keeps answering but gets worse.</p>
<div class="steps" data-steps="aifail"></div>
<section id="film-ai"></section>
<p class="s" style="margin-top:32px">Full notes: <a href="/dashboard/knowledge/learn/6-genai-production/6-5-fallbacks-routing-and-quality-degradation">6.5 When the AI gets worse</a></p>
</div></main>

<!-- RAG -->
<main data-view="rag" hidden><div class="wrap">
<style>
#zs{aspect-ratio:8/5;touch-action:manipulation}
.scene.kid{cursor:pointer}.scene.kid>.fr{stroke:#fff;stroke-opacity:.75;stroke-width:8}.scene.kid:hover>.fr{stroke-opacity:1;stroke-width:16}
.scene.far text{opacity:0}
.crumb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:16px;font-size:14px}.crumb button{min-height:32px;padding:4px 8px}
.qs{display:grid;gap:8px}.qs button{background:var(--doc);border-color:var(--doc);color:var(--dark);font-weight:600}
.names{display:grid;gap:8px}.names dt{color:var(--doc)}.names dd{font-size:14px;color:var(--dim)}
</style>
<h1>How does AI look things up?</h1>
<p class="w" style="margin-top:8px">RAG searches your documents first, and then writes the answer.</p>
<div class="steps" data-steps="rag"></div>
<div class="crumb" id="zc"></div>
<div class="duo" style="margin-top:16px"><div id="zoom"><div class="stage"><svg id="zs" viewBox="0 0 640 400" role="img" aria-label="A picture you can zoom into"></svg></div>
<div class="bar"><button class="go" id="ztour">Play the guided tour</button><button id="zout">Zoom out</button><span class="s">Or click a small picture to go inside it.</span></div></div>
<div class="side" id="zt" aria-live="polite"></div></div>
<p class="s" style="margin-top:32px">Full notes: <a href="/dashboard/knowledge/learn/2-agentic/2-3-rag-embeddings-vector-stores">2.3 RAG, embeddings and vector stores</a></p>
</div></main>

<!-- PATTERNS -->
<main data-view="patterns" hidden><div class="wrap">
<style>
.job{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;margin-top:24px;background:var(--panel);border-radius:16px;padding:24px;align-items:center}
.job .a{display:grid;grid-template-columns:176px minmax(0,1fr);gap:24px;align-items:center}
.key{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.key svg{width:40px}.key li{display:grid;gap:8px;font-size:14px;line-height:16px;align-content:start}
.pairs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px}
.pairs button{display:grid}.pairs button[aria-pressed=true]{background:var(--think);border-color:var(--think);color:var(--dark)}.pairs button span{font-size:14px;color:var(--dim)}.pairs button[aria-pressed=true] span{color:var(--dark)}
.lanes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:24px}
.lane{border-radius:16px;overflow:hidden;background:var(--panel);transition:opacity .3s}.lane.wait{opacity:.45}
.lane>svg{background:var(--scene)}
.lane .b{padding:16px 24px 24px;display:grid;grid-template-columns:minmax(0,1fr) 144px;gap:16px;min-height:168px;align-content:start}
.lane .cap{min-height:72px;margin-top:8px}
.verdict{margin-top:24px;border:2px solid var(--check);border-radius:16px;padding:24px;display:grid;gap:16px}
table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:12px 16px 12px 0;border-top:1px solid var(--line);vertical-align:top}
.all{overflow-x:auto;margin-top:16px}.all table{min-width:880px}.all svg{width:160px;border-radius:8px;background:var(--scene)}.all td:first-child{width:176px}
.all tr.g td{border:0;padding-top:32px;font-weight:600;color:var(--think)}
@media(max-width:900px){.job{grid-template-columns:minmax(0,1fr)}.pairs{grid-template-columns:repeat(2,minmax(0,1fr))}.lane .b{padding:16px;grid-template-columns:minmax(0,1fr)}.lane .hs{width:144px}}
@media(max-width:700px){.all table{min-width:0}.all table,.all tbody,.all tr,.all td,.all th{display:block;width:auto!important}.all tr:first-child{display:none}.all tr{border-top:1px solid var(--line);padding:16px 0}.all tr.g{border:0;padding:16px 0 0}.all td,.all th{border:0;padding:4px 0}.all td[data-l]::before{content:attr(data-l);display:block;font-size:14px;color:var(--dim)}.all svg{width:100%}}
@media(max-width:600px){.lanes{grid-template-columns:minmax(0,1fr)}.job{padding:16px}.job .a{grid-template-columns:112px minmax(0,1fr);gap:16px}.lane .b{grid-template-columns:minmax(0,1fr) 112px}.lane .hs{width:112px}.verdict{padding:16px}}
</style>
<h1>Which agent pattern fits this job?</h1>
<p class="w" style="margin-top:8px">A pattern answers one question: who decides the next step, your code or the AI?</p>
<div class="steps" data-steps="patterns"></div>
<div class="job">
<div class="a"><div id="jobhouse"></div><div><h3>The job, always the same</h3><p>An AI inspector checks one house for an insurer. Three parts must be in the report: the <b>roof</b>, the <b>wiring</b> and the <b>pool</b>. Each part turns green when it is checked.</p></div></div>
<ul class="key" id="key" aria-label="What each shape means"></ul>
</div>
<h2 style="margin-top:40px">What do you want to tell apart?</h2>
<div class="pairs" id="pairs"></div>
<div class="lanes" id="lanes"></div>
<div class="bar"><button class="go" id="rplay">Play</button><button id="rboth" aria-pressed="false">Run both at once</button><span class="s">The left one goes first, then the right one.</span></div>
<div class="verdict" id="verdict" hidden></div>
<section class="block"><h2>All eight in one table</h2><div class="all"><table id="alltab"></table></div>
<p class="s" style="margin-top:16px">Full notes: <a href="/dashboard/knowledge/learn/2-agentic/2-1-agent-patterns-react-plan-execute-memory">2.1 Agent patterns</a></p></section>
</div></main>

<!-- REMEMBER -->
<main data-view="remember" hidden><div class="wrap">
<style>
.grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.grade button{display:grid;text-align:center;justify-content:center;padding:8px}.grade span{font-size:14px;color:var(--dim)}
.boxes{display:grid;gap:8px;margin-top:16px}.boxes li{display:grid;grid-template-columns:176px minmax(0,1fr) 40px;gap:16px;align-items:center}.boxes i{display:block;height:16px;border-radius:8px;background:var(--act)}
@media(max-width:600px){.boxes li{grid-template-columns:120px minmax(0,1fr) 32px}}
</style>
<h1>Explain it before you see it</h1>
<p class="w" style="margin-top:8px">The picture has no labels. Say the answer out loud, then check. Topics are mixed on purpose, because that is how an interview feels.</p>
<div class="duo"><div><div class="stage"><svg id="cs" class="mute" viewBox="0 0 640 360" role="img" aria-label="An animation without labels"></svg></div></div><div class="side" id="ct" aria-live="polite"></div></div>
<section class="block"><h2>Where your cards are</h2><ul class="boxes" id="cb"></ul>
<p class="s w" style="margin-top:16px">A card you know comes back later each time: after 3 days, then 7, 16 and 35. A blank one comes back tomorrow. This is saved only in this browser.</p></section>
</div></main>
<div class="end" id="end" hidden></div>

</div>`;
