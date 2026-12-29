/** The visual lesson that explains each full note. tests/dashboard/visualLessons.test.ts keeps it in step with the library. */
const VISUAL_FOR_NOTE: Readonly<Record<string, string>> = {
    'learn/1-backend/1-1-code-structure-clean-hexagonal-ddd': 'code',
    'learn/1-backend/1-10-architecture-patterns-and-service-boundaries': 'grow',
    'learn/1-backend/1-11-data-pipelines-etl-elt-and-ai-extraction': 'pipes',
    'learn/1-backend/1-12-pipeline-batch-stream-cdc-and-reliability': 'pipes',
    'learn/1-backend/1-13-diagnosing-and-improving-performance': 'trace',
    'learn/1-backend/1-14-threads-processes-and-async': 'race',
    'learn/1-backend/1-2-api-design-gateways-and-bff': 'apis',
    'learn/1-backend/1-3-identity-authn-authz-oauth-jwt-sso': 'access',
    'learn/1-backend/1-4-queues-idempotency-and-race-conditions': 'queue',
    'learn/1-backend/1-5-scaling-resilience-and-observability': 'grow',
    'learn/1-backend/1-6-backend-decision-checklist': 'grow',
    'learn/1-backend/1-7-logging-what-to-log-and-how': 'trace',
    'learn/1-backend/1-8-debugging-method-and-audit-trails': 'trace',
    'learn/1-backend/1-9-typescript-node-and-runtime-contracts': 'ts',
    'learn/2-agentic/2-1-agent-patterns-react-plan-execute-memory': 'patterns',
    'learn/2-agentic/2-10-mcp-server-security-auth-tenants-injection': 'mcp',
    'learn/2-agentic/2-2-langgraph-state-checkpoints-hitl-multi-agent': 'memory',
    'learn/2-agentic/2-3-rag-embeddings-vector-stores': 'rag',
    'learn/2-agentic/2-4-prompting-and-context-engineering': 'prompt',
    'learn/2-agentic/2-5-guardrails-evals-and-observability': 'guard',
    'learn/2-agentic/2-6-harness-engineering-claude-code-cron-skills': 'mcp',
    'learn/2-agentic/2-7-state-memory-and-recovery': 'memory',
    'learn/2-agentic/2-8-multi-turn-context-and-conversation-design': 'memory',
    'learn/2-agentic/2-9-agentic-and-deterministic-workflows': 'need',
    'learn/3-git-playwright-claude/3-1-git-for-ai-assisted-teams-worktrees-rebase-prs': 'gitai',
    'learn/3-git-playwright-claude/3-2-playwright-e2e-and-browser-agents': 'e2e',
    'learn/3-git-playwright-claude/3-3-claude-code-workspace-github-cloud-ci': 'gitai',
    'learn/4-database/4-1-indexes-query-plans-views-n-1': 'query',
    'learn/4-database/4-2-transactions-isolation-levels-locks': 'crowd',
    'learn/4-database/4-3-connections-pooling-supabase-rls': 'crowd',
    'learn/4-database/4-4-choosing-a-database-oltp-olap-nosql-scale': 'pickdb',
    'learn/4-database/4-5-indexes-in-depth-types-design-and-cost': 'query',
    'learn/4-database/4-6-reading-query-plans-explain-analyze-and-pg-stat-statements': 'query',
    'learn/4-database/4-7-zero-downtime-migrations-on-big-tables': 'migrate',
    'learn/4-database/4-8-oltp-and-olap-schemas-and-analytics-in-postgres': 'pickdb',
    'learn/5-frontend/5-1-react-fundamentals-props-state-hooks': 'ts',
    'learn/5-frontend/5-2-frontend-architecture-layers-and-data': 'react',
    'learn/5-frontend/5-3-react-performance-decisions': 'page',
    'learn/5-frontend/5-4-react-to-next-routing-and-server-client-boundaries': 'where',
    'learn/5-frontend/5-5-next-rendering-caching-seo-and-canvas': 'page',
    'learn/5-frontend/5-6-next-full-stack-backend-and-service-boundaries': 'where',
    'learn/5-frontend/5-7-next-production-performance-and-review': 'page',
    'learn/6-genai-production/6-1-determinism-and-reproducibility': 'evals',
    'learn/6-genai-production/6-2-testing-and-comparing-models': 'evals',
    'learn/6-genai-production/6-3-streaming-results-sse-sockets-webhooks': 'stream',
    'learn/6-genai-production/6-4-ai-job-pipelines-queues-workers-monitoring': 'queue',
    'learn/6-genai-production/6-5-fallbacks-routing-and-quality-degradation': 'aifail',
    'learn/6-genai-production/6-6-profile-data-modelling-and-privacy-law': 'privacy',
    'learn/6-genai-production/6-7-deploying-ai-changes-with-evals-and-rollback': 'evals',
    'learn/7-cloud-infrastructure/7-1-domains-dns-and-tls': 'dns',
    'learn/7-cloud-infrastructure/7-2-subdomains-in-practice-routing-cookies-and-cors': 'dns',
    'learn/7-cloud-infrastructure/7-3-cloud-architecture-every-box-and-its-purpose': 'grow',
    'learn/7-cloud-infrastructure/7-4-reverse-proxies-nginx-and-bot-control': 'grow',
    'learn/7-cloud-infrastructure/7-5-build-and-verify-a-canary-rollout': 'release',
    'learn/7-cloud-infrastructure/7-6-canary-rollout-local-lab': 'release',
    'learn/8-multi-tenant-saas/8-1-multi-tenancy-models-and-data-isolation': 'tenant',
    'learn/8-multi-tenant-saas/8-2-row-level-security-end-to-end': 'tenant',
    'learn/8-multi-tenant-saas/8-3-proving-tenant-isolation': 'tenant',
};

const VISUAL_PREFIX = 'visual/';

export function visualHrefForNote(slug: string): string | null {
    return Object.hasOwn(VISUAL_FOR_NOTE, slug) ? `/dashboard/knowledge/${VISUAL_PREFIX}${VISUAL_FOR_NOTE[slug]}` : null;
}

/** The view to open for a library path, or null when the path is a full note. */
export function visualIdFromSlug(slug: string): string | null {
    if (slug === '') return 'library';
    return slug.startsWith(VISUAL_PREFIX) ? slug.slice(VISUAL_PREFIX.length) : null;
}
