/**
 * Signals read from a role that the queue filters and highlights on:
 *   - role kinds (AI, Backend, Forward Deployed, Founding, Full Stack), from the lane and the title;
 *   - venture backing (YC, Sequoia, a16z...), which Richard prioritizes;
 *   - the score tier that colors the score pill;
 *   - a search over title, company, links, contacts, tags and notes.
 *
 * Dependency-free (type imports only) so `node --test` runs its unit tests.
 */

import type { JobApplication } from '../../api/dashboardApi';

export type RoleKind = 'ai' | 'backend' | 'fde' | 'founding' | 'fullstack';

export const ROLE_KINDS: ReadonlyArray<{ id: RoleKind; label: string }> = [
    { id: 'ai', label: 'AI Engineer' },
    { id: 'backend', label: 'Backend' },
    { id: 'fde', label: 'Forward Deployed' },
    { id: 'founding', label: 'Founding' },
    { id: 'fullstack', label: 'Full Stack' },
];

export function isRoleKind(value: unknown): value is RoleKind {
    return typeof value === 'string' && ROLE_KINDS.some((k) => k.id === value);
}

type KindInput = Pick<JobApplication, 'title' | 'group'> & { secondary_lanes?: string[] | null };

/** Kind, the title words that mean it, and every lane name the agents have stored for it. */
const KIND_RULES: ReadonlyArray<[RoleKind, RegExp, ReadonlyArray<string>]> = [
    ['ai', /\b(ai|ml|llm|genai|gen ai|machine learning|agents?|agentic|applied scientist)\b/i, ['ai_engineer']],
    ['backend', /\b(back[- ]?end|python|platform|api|django|fastapi)\b/i, ['backend', 'backend_engineer']],
    ['fde', /\b(forward[- ]deployed|fde|solutions? engineer|deployment engineer)\b/i, ['forward_deployed_engineer', 'fde']],
    ['founding', /\b(founding|first engineer)\b/i, ['founding_engineer']],
    ['fullstack', /\b(full[- ]?stack)\b/i, ['full_stack', 'full_stack_engineer']],
];

/** Every kind a role belongs to: a role can be both AI and Full Stack. */
export function roleKinds(app: KindInput): RoleKind[] {
    const lanes = [app.group, ...(app.secondary_lanes ?? [])];
    return KIND_RULES.filter(([, re, names]) => re.test(app.title) || lanes.some((l) => l && names.includes(l))).map(([kind]) => kind);
}

/** The kind a stored lane name stands for, or null. */
export function kindOfLane(lane: string): RoleKind | null {
    return KIND_RULES.find(([, , names]) => names.includes(lane))?.[0] ?? null;
}

// ── Venture backing ─────────────────────────────────────────────────────────

type VcInput = Pick<JobApplication, 'source'> &
    Partial<Pick<JobApplication, 'tags' | 'why_apply' | 'considerations' | 'requirements_excerpt' | 'notes'>>;

const VC_NAMES: ReadonlyArray<[string, RegExp]> = [
    ['YC', /\b(y ?combinator|yc ?[swfx]\d{2}|\(yc\))/i],
    ['Sequoia', /\bsequoia\b/i],
    ['a16z', /\b(a16z|andreessen)\b/i],
    ['Accel', /\baccel\b/i],
    ['Index', /\bindex ventures\b/i],
    ['Lightspeed', /\blightspeed\b/i],
    ['Benchmark', /\bbenchmark capital\b/i],
    ['General Catalyst', /\bgeneral catalyst\b/i],
    ['Founders Fund', /\bfounders fund\b/i],
    ['Greylock', /\bgreylock\b/i],
    ['Kleiner Perkins', /\bkleiner\b/i],
    ['Khosla', /\bkhosla\b/i],
    ['Kaszek', /\bkaszek\b/i],
    ['Insight', /\binsight partners\b/i],
    ['Tiger Global', /\btiger global\b/i],
    ['SoftBank', /\bsoftbank\b/i],
    ['VC', /\b(vc|venture)[- ]backed\b/i],
];

/**
 * The backer to show, or null. A YC posting (source ycombinator) or an agent tag
 * (`yc`, `vc_backed`, `vc:<name>`) wins; otherwise the role's own text is read.
 */
export function vcBacker(app: VcInput): string | null {
    if (app.source === 'ycombinator') return 'YC';
    for (const tag of app.tags ?? []) {
        const t = tag.toLowerCase();
        if (t === 'yc') return 'YC';
        if (t.startsWith('vc:') && tag.length > 3) return tag.slice(3);
        if (t === 'vc_backed' || t === 'vc') return 'VC';
    }
    const text = [app.why_apply, app.considerations, app.requirements_excerpt, app.notes].filter(Boolean).join(' ');
    if (!text) return null;
    return VC_NAMES.find(([, re]) => re.test(text))?.[0] ?? null;
}

// ── Score tiers ─────────────────────────────────────────────────────────────

/** Under 76 gray, 76-81 yellow, 82-89 green, 90 and up red (the top tier). */
export function scoreTier(score: number | null): 0 | 1 | 2 | 3 | 4 {
    if (score === null) return 0;
    if (score >= 90) return 4;
    if (score >= 82) return 3;
    if (score >= 76) return 2;
    return 1;
}

// ── Search ──────────────────────────────────────────────────────────────────

type SearchInput = Pick<JobApplication, 'title' | 'company'> &
    Partial<Pick<JobApplication, 'jd_url' | 'postings' | 'contacts' | 'tags' | 'notes'>>;

function normalizeUrl(s: string): string {
    return s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
}

/** Title, company, recruiter/contact names, tags and notes; a pasted link matches the posting links. */
export function matchesSearch(app: SearchInput, query: string | undefined): boolean {
    const q = query?.trim().toLowerCase();
    if (!q) return true;
    const urls = [app.jd_url, ...(app.postings ?? []).map((p) => p.url)].filter((u): u is string => Boolean(u));
    if (/^(https?:\/\/|www\.)/.test(q) || /\.(com|io|co|ai|org|net)\//.test(q)) {
        const nq = normalizeUrl(q);
        return urls.some((u) => {
            const nu = normalizeUrl(u);
            return nu.includes(nq) || nq.includes(nu);
        });
    }
    const contacts = (app.contacts ?? [])
        .map((c) => Object.values(c as unknown as Record<string, unknown>).filter((v) => typeof v === 'string').join(' '))
        .join(' ');
    const hay = [app.title, app.company, contacts, (app.tags ?? []).join(' '), app.notes ?? '', urls.join(' ')]
        .join(' ')
        .toLowerCase();
    return hay.includes(q);
}
