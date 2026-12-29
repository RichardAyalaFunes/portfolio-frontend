import {C, man, pg, box, ln} from './lib.js';
import {LS} from './lessons-core.js';
import './lessons-more.js';
/* The proposed library: 8 rooms, 28 questions, all 58 lessons. [question, lessons, view if it is built] */
const SITE='/dashboard/knowledge/learn/';
const LESSON={'1.1':'1-1-code-structure-clean-hexagonal-ddd','1.2':'1-2-api-design-gateways-and-bff','1.3':'1-3-identity-authn-authz-oauth-jwt-sso','1.4':'1-4-queues-idempotency-and-race-conditions','1.5':'1-5-scaling-resilience-and-observability','1.6':'1-6-backend-decision-checklist','1.7':'1-7-logging-what-to-log-and-how','1.8':'1-8-debugging-method-and-audit-trails','1.9':'1-9-typescript-node-and-runtime-contracts','1.10':'1-10-architecture-patterns-and-service-boundaries','1.11':'1-11-data-pipelines-etl-elt-and-ai-extraction','1.12':'1-12-pipeline-batch-stream-cdc-and-reliability','1.13':'1-13-diagnosing-and-improving-performance','1.14':'1-14-threads-processes-and-async',
'2.1':'2-1-agent-patterns-react-plan-execute-memory','2.2':'2-2-langgraph-state-checkpoints-hitl-multi-agent','2.3':'2-3-rag-embeddings-vector-stores','2.4':'2-4-prompting-and-context-engineering','2.5':'2-5-guardrails-evals-and-observability','2.6':'2-6-harness-engineering-claude-code-cron-skills','2.7':'2-7-state-memory-and-recovery','2.8':'2-8-multi-turn-context-and-conversation-design','2.9':'2-9-agentic-and-deterministic-workflows','2.10':'2-10-mcp-server-security-auth-tenants-injection',
'3.1':'3-1-git-for-ai-assisted-teams-worktrees-rebase-prs','3.2':'3-2-playwright-e2e-and-browser-agents','3.3':'3-3-claude-code-workspace-github-cloud-ci',
'4.1':'4-1-indexes-query-plans-views-n-1','4.2':'4-2-transactions-isolation-levels-locks','4.3':'4-3-connections-pooling-supabase-rls','4.4':'4-4-choosing-a-database-oltp-olap-nosql-scale','4.5':'4-5-indexes-in-depth-types-design-and-cost','4.6':'4-6-reading-query-plans-explain-analyze-and-pg-stat-statements','4.7':'4-7-zero-downtime-migrations-on-big-tables','4.8':'4-8-oltp-and-olap-schemas-and-analytics-in-postgres',
'5.1':'5-1-react-fundamentals-props-state-hooks','5.2':'5-2-frontend-architecture-layers-and-data','5.3':'5-3-react-performance-decisions','5.4':'5-4-react-to-next-routing-and-server-client-boundaries','5.5':'5-5-next-rendering-caching-seo-and-canvas','5.6':'5-6-next-full-stack-backend-and-service-boundaries','5.7':'5-7-next-production-performance-and-review',
'6.1':'6-1-determinism-and-reproducibility','6.2':'6-2-testing-and-comparing-models','6.3':'6-3-streaming-results-sse-sockets-webhooks','6.4':'6-4-ai-job-pipelines-queues-workers-monitoring','6.5':'6-5-fallbacks-routing-and-quality-degradation','6.6':'6-6-profile-data-modelling-and-privacy-law','6.7':'6-7-deploying-ai-changes-with-evals-and-rollback',
'7.1':'7-1-domains-dns-and-tls','7.2':'7-2-subdomains-in-practice-routing-cookies-and-cors','7.3':'7-3-cloud-architecture-every-box-and-its-purpose','7.4':'7-4-reverse-proxies-nginx-and-bot-control','7.5':'7-5-build-and-verify-a-canary-rollout','7.6':'7-6-canary-rollout-local-lab',
'8.1':'8-1-multi-tenancy-models-and-data-isolation','8.2':'8-2-row-level-security-end-to-end','8.3':'8-3-proving-tenant-isolation'};
const FOLDER={1:'1-backend',2:'2-agentic',3:'3-git-playwright-claude',4:'4-database',5:'5-frontend',6:'6-genai-production',7:'7-cloud-infrastructure',8:'8-multi-tenant-saas'};
const ROOMS=[
 {k:'customers',n:'Customers',at:[200,-28,240,92],c:'#8a5a2b',q:['customers']},
 {k:'agentic',n:'Agentic',at:[20,64,300,112],c:'#4a3a8c',q:['need','patterns','rag','rag5','mcp','memory','guard','prompt']},
 {k:'genai',n:'GenAI in production',at:[320,64,300,112],c:'#7d5a1e',q:['aifail','evals','trace','stream','privacy']},
 {k:'backend',n:'Backend',at:[20,176,200,112],c:'#24507a',q:['grow','apis','queue','race','code','access','pipes']},
 {k:'database',n:'Database',at:[220,176,200,112],c:'#1f5a50',q:['query','crowd','pickdb','migrate']},
 {k:'tenant',n:'Multi-tenant',at:[420,176,200,112],c:'#6b3550',q:['tenant']},
 {k:'frontend',n:'Frontend',at:[20,288,300,112],c:'#5a3b6e',q:['ts','react','where','page']},
 {k:'git',n:'Git, Playwright, Claude',at:[320,288,300,112],c:'#3f4a63',q:['gitai','e2e']},
 {k:'cloud',n:'Cloud infrastructure',at:[20,408,600,104],c:'#2b3a5c',q:['grow','dns','release']}
];
/* pages with their own drawings */
const SPECIAL={grow:{q:'When do I add each piece?',n:'Growing a system',l:['1.5','1.6','1.10','7.3','7.4']},aifail:{q:'What if the AI fails?',n:'AI failures',l:['6.4','6.5']},rag:{q:'How does AI look things up?',n:'RAG',l:['2.3']},patterns:{q:'Which agent pattern fits this job?',n:'Agent patterns',l:['2.1']}};
const PAGE=id=>SPECIAL[id]||LS[id];
/* reading order: the main path first, then the rest */
const PATH=['need','patterns','rag','rag5','apis','queue','memory','mcp','guard','evals','trace','aifail','customers','ts','grow'];
const ORDER=[...PATH,...ROOMS.flatMap(r=>r.q).filter((x,i,a)=>!PATH.includes(x)&&a.indexOf(x)===i)];
const PROPS={customers:()=>man(150,88,C.who,.9)+man(196,88,C.check,.9)+box(162,40,24,14,'#fff',5),
 agentic:()=>man(196,112,C.think)+man(244,112,C.think)+box(172,92,96,8,'#2a2145',2)+pg(220,78,C.doc,18,24),
 genai:()=>box(188,40,40,30,'#1a1626',4)+box(236,40,40,30,'#1a1626',4)+ln('M194 62l8-8 8 4 12-12',C.doc,2)+ln('M242 50l10 4 8 6 10 4',C.bad,2)+man(232,112,C.check,.9),
 backend:()=>box(104,80,80,32,'#3a6d9e',4)+[124,148,172].map(x=>pg(x,70,'#cfe2f5',16,20)).join(''),
 database:()=>[112,144,176].map(x=>box(x-14,52,28,60,'#2f8573',3)+ln(`M${x-5} 66h10M${x-5} 82h10M${x-5} 98h10`,'#bff0df',2)).join(''),
 tenant:()=>[104,136,168].map(x=>box(x,60,24,52,'#9a5577',3)+`<circle cx="${x+18}" cy="88" r="3" fill="#fff"/>`).join(''),
 frontend:()=>box(176,80,96,32,'#83609b',4)+man(224,82,C.who,.9),
 git:()=>box(168,88,112,8,'#7886a6',2)+ln('M180 96v16M268 96v16','#7886a6',6)+ln('M200 80v-20m0 8l20-8v20M248 82l20-22','#d5dcec',4),
 cloud:()=>ln('M260 40h80v40h120v-32h100','#6579ad',10)+`<circle cx="340" cy="60" r="14" fill="#6579ad"/><circle cx="460" cy="64" r="14" fill="#6579ad"/>`+ln('M340 60l6-7M460 64l-6-7','#fff',3)};
const lessonLinks=l=>l.map(i=>`<a href="${SITE}${FOLDER[i.split('.')[0]]}/${LESSON[i]}">${i}</a>`).join(', ');

export {SITE, LESSON, FOLDER, ROOMS, SPECIAL, PAGE, PATH, ORDER, PROPS, lessonLinks};
