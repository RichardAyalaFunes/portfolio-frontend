/**
 * A role's workspace (stage dates, salary, links, activity, artifacts, notes doc) and the
 * table built on it: Notion-style sections, the status label, the stage reached and the
 * one-click row actions. Mirrors backend domain/applications/workspace.py.
 *
 * Dependency-free (type imports only) so `node --test` runs its unit tests.
 */

import type { JobApplication } from '../../api/dashboardApi';
import { bucketOf, type BucketId } from './queueBuckets.ts';

export const WS_STAGES = ['Applied', 'Screening', 'Technical', '3rd call', '4th+ call', 'Founder call', 'Offer'] as const;
export type WsStage = (typeof WS_STAGES)[number];
export const OUTCOMES = ['Missed', 'Not even close', 'Role closed', 'Withdrew'] as const;
export const SKIP_REASONS = ['Location', 'Salary', 'Stack', 'Seniority', 'Other'] as const;
export const CVS = ['AI Engineer', 'Founding', 'Full Stack', 'Forward Deployed'] as const;
export const LINK_KINDS = ['LinkedIn', 'Portal', 'Board', 'Applied via', 'Other'] as const;

export type Source = 'you' | 'Claude' | 'Codex' | 'Search';

export interface ActivityEntry {
    id: string;
    date: string;
    text: string;
    src: Source;
    kind: string;
}

export interface Artifact {
    id: string;
    kind: string;
    title: string;
    state: 'draft' | 'sent' | 'used';
    src: Source;
    date: string;
    body?: string;
    to?: string;
}

export interface DocBlock {
    t: 'p' | 'h' | 'li' | 'todo' | 'q' | 'code' | 'sub';
    x: string;
    done?: boolean;
    page?: string;
    role?: string;
}

export interface DocPage {
    id: string;
    title: string;
    blocks: DocBlock[];
}

export interface Workspace {
    stage_dates?: Partial<Record<WsStage, string>>;
    money?: { offer?: string; want?: string; current?: string };
    links?: Array<{ kind: string; url: string }>;
    activity?: ActivityEntry[];
    artifacts?: Artifact[];
    artifact_count?: number;
    doc?: { blocks: DocBlock[]; pages: DocPage[] };
    outcome?: (typeof OUTCOMES)[number];
    standby?: boolean;
}

type Role = Pick<JobApplication, 'status' | 'application_stage' | 'live_state' | 'drop_stage' | 'drop_reason' | 'score'> &
    Partial<Pick<JobApplication, 'created_at' | 'updated_at' | 'first_seen' | 'posted_date'>> & { workspace?: Workspace };

export function today(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let counter = 0;
export function newId(): string {
    counter += 1;
    return `${Date.now().toString(36)}${counter.toString(36)}`;
}

// ── Stage ───────────────────────────────────────────────────────────────────

/** Furthest stage reached and its date; falls back to the old single stage when no dates exist. */
export function stageReached(role: Role): { stage: string; date: string | null; index: number } | null {
    const dates = role.workspace?.stage_dates ?? {};
    for (let i = WS_STAGES.length - 1; i >= 0; i -= 1) {
        const d = dates[WS_STAGES[i]];
        if (d) return { stage: WS_STAGES[i], date: d, index: i };
    }
    const legacy: Record<string, number> = { Applied: 0, Interviewing: 1, Offer: 6 };
    if (role.application_stage in legacy) {
        const i = legacy[role.application_stage];
        return { stage: WS_STAGES[i], date: null, index: i };
    }
    if (role.application_stage === 'Closed') return { stage: 'Applied', date: null, index: 0 };
    return null;
}

/** The old single stage column that matches a workspace stage (kept in step so metrics still work). */
export function legacyStageFor(stage: WsStage): string {
    if (stage === 'Applied') return 'Applied';
    if (stage === 'Offer') return 'Offer';
    return 'Interviewing';
}

export function nextWsStage(role: Role): WsStage | null {
    const r = stageReached(role);
    if (!r) return 'Applied';
    return WS_STAGES[r.index + 1] ?? null;
}

// ── Status (the column) ────────────────────────────────────────────────────

export type SectionId = 'review' | 'apply' | 'active' | 'closed';

export const SECTIONS: ReadonlyArray<{ id: SectionId; label: string; by: 'score' | 'activity' }> = [
    { id: 'review', label: 'Needs your review', by: 'score' },
    { id: 'apply', label: 'Ready to apply', by: 'score' },
    { id: 'active', label: 'Active and stand-by', by: 'activity' },
    { id: 'closed', label: 'Closed and set aside', by: 'activity' },
];

const SECTION_OF: Record<BucketId, SectionId> = {
    to_review: 'review',
    flagged: 'review',
    didnt_pass: 'closed',
    to_apply: 'apply',
    applied: 'active',
    interviewing: 'active',
    offer: 'active',
    closed: 'closed',
    rejected: 'closed',
    cold: 'closed',
    dropped: 'closed',
    no_longer_open: 'closed',
};

export function sectionOf(role: Role): SectionId {
    return SECTION_OF[bucketOf(role)];
}

export type StatusTone = 'review' | 'flag' | 'apply' | 'active' | 'hold' | 'closed';

export function statusOf(role: Role): { label: string; tone: StatusTone } {
    const b = bucketOf(role);
    const ws = role.workspace ?? {};
    switch (b) {
        case 'to_review': return { label: 'To review', tone: 'review' };
        case 'flagged': return { label: 'Flagged', tone: 'flag' };
        case 'to_apply': return { label: 'To apply', tone: 'apply' };
        case 'applied':
        case 'interviewing':
        case 'offer':
            return ws.standby ? { label: 'Stand-by', tone: 'hold' } : { label: 'Active', tone: 'active' };
        case 'closed': return { label: ws.outcome ?? 'Closed', tone: 'closed' };
        case 'rejected': return { label: 'Rejected', tone: 'closed' };
        case 'cold': return { label: 'Cold', tone: 'closed' };
        case 'dropped': return { label: 'Dropped', tone: 'closed' };
        case 'didnt_pass': return { label: "Didn't pass", tone: 'closed' };
        case 'no_longer_open': return { label: 'Role closed', tone: 'closed' };
    }
}

// ── Activity ────────────────────────────────────────────────────────────────

export function lastActivity(role: Role): ActivityEntry | null {
    const list = role.workspace?.activity ?? [];
    return list.reduce<ActivityEntry | null>((best, e) => (!best || e.date >= best.date ? e : best), null);
}

/** The date the table sorts "last activity" by: the newest log entry, else the last edit. */
export function activityDate(role: Role): string {
    return lastActivity(role)?.date ?? (role.updated_at ?? role.created_at ?? role.first_seen ?? '').slice(0, 10);
}

export function withActivity(ws: Workspace, text: string, kind = 'note', src: Source = 'you', date = today()): Workspace {
    return { ...ws, activity: [...(ws.activity ?? []), { id: newId(), date, text, src, kind }] };
}

export function withStage(ws: Workspace, stage: WsStage, date = today()): Workspace {
    const dates = { ...(ws.stage_dates ?? {}) };
    dates[stage] = date;
    for (const earlier of WS_STAGES.slice(0, WS_STAGES.indexOf(stage))) if (!dates[earlier]) dates[earlier] = date;
    return { ...ws, stage_dates: dates };
}

export function withoutStage(ws: Workspace, stage: WsStage): Workspace {
    const dates = { ...(ws.stage_dates ?? {}) };
    for (const later of WS_STAGES.slice(WS_STAGES.indexOf(stage))) delete dates[later];
    return { ...ws, stage_dates: dates };
}

// ── Row actions ─────────────────────────────────────────────────────────────

/** What one action writes: a status/stage patch for the role and a new workspace. */
export interface ActionResult {
    patch: { status?: string; stage?: string };
    workspace: Workspace;
}

export type ActionMenu = 'skip' | 'close' | 'cv' | null;

export interface RowAction {
    id: string;
    label: string;
    menu?: ActionMenu;
    primary?: boolean;
}

export function actionsFor(role: Role): RowAction[] {
    const section = sectionOf(role);
    const ws = role.workspace ?? {};
    if (section === 'review') return [{ id: 'approve', label: 'Approve', primary: true }, { id: 'skip', label: 'Reject…', menu: 'skip' }];
    if (section === 'apply') return [{ id: 'applied', label: 'Mark applied…', menu: 'cv', primary: true }, { id: 'skip', label: 'Reject…', menu: 'skip' }];
    if (section === 'active') {
        const next = nextWsStage(role);
        return [
            ...(next ? [{ id: `reach:${next}`, label: `Reached ${next}`, primary: true }] : []),
            { id: 'close', label: 'Close…', menu: 'close' as const },
            ws.standby ? { id: 'resume', label: 'Resume' } : { id: 'standby', label: 'Stand-by' },
        ];
    }
    return [{ id: 'reopen', label: 'Reopen' }];
}

export function runAction(role: Role, action: string, value?: string): ActionResult {
    let ws: Workspace = { ...(role.workspace ?? {}) };
    const reached = stageReached(role);
    if (action === 'approve') return { patch: { status: 'Approved' }, workspace: withActivity(ws, 'Approved to apply', 'status') };
    if (action === 'skip') return { patch: { status: 'Rejected' }, workspace: withActivity(ws, `Rejected: ${value ?? 'Other'}`, 'status') };
    if (action === 'applied') {
        ws = withStage(ws, 'Applied');
        const cv = value ?? 'AI Engineer';
        ws = { ...ws, artifacts: [...(ws.artifacts ?? []), { id: newId(), kind: 'CV', title: `${cv} CV`, state: 'used', src: 'you', date: today() }] };
        return { patch: { status: 'Approved', stage: 'Applied' }, workspace: withActivity(ws, `Applied with the ${cv} CV`, 'stage') };
    }
    if (action.startsWith('reach:')) {
        const stage = action.slice(6) as WsStage;
        ws = withActivity(withStage(ws, stage), `Reached ${stage}`, 'stage');
        delete ws.standby;
        return { patch: { stage: legacyStageFor(stage) }, workspace: ws };
    }
    if (action === 'close') {
        const outcome = (value ?? 'Missed') as Workspace['outcome'];
        ws = withActivity({ ...ws, outcome }, `Closed: ${outcome}${reached ? ` after ${reached.stage}` : ''}`, 'status');
        delete ws.standby;
        return { patch: { stage: 'Closed' }, workspace: ws };
    }
    if (action === 'standby') return { patch: {}, workspace: withActivity({ ...ws, standby: true }, 'Put on stand-by', 'status') };
    if (action === 'resume') {
        const next = withActivity(ws, 'Resumed', 'status');
        delete next.standby;
        return { patch: {}, workspace: next };
    }
    if (action === 'reopen') {
        const next = withActivity(ws, 'Reopened', 'status');
        delete next.outcome;
        if (reached && role.application_stage === 'Closed') return { patch: { stage: legacyStageFor(reached.stage as WsStage) }, workspace: next };
        return { patch: { status: 'To validate' }, workspace: next };
    }
    return { patch: {}, workspace: ws };
}

/**
 * Take back what one action did to the workspace, keeping anything else he changed since:
 * the entries it added go, and the stage dates, outcome and stand-by return to what they were.
 */
export function undoTracking(latest: Workspace, before: Workspace, after: Workspace): Workspace {
    const had = new Set([...(before.activity ?? []), ...(before.artifacts ?? [])].map((e) => e.id));
    const added = new Set([...(after.activity ?? []), ...(after.artifacts ?? [])].map((e) => e.id).filter((id) => !had.has(id)));
    const rest = { ...latest };
    delete rest.outcome;
    delete rest.standby;
    return {
        ...rest,
        ...(latest.activity ? { activity: latest.activity.filter((e) => !added.has(e.id)) } : {}),
        ...(latest.artifacts ? { artifacts: latest.artifacts.filter((a) => !added.has(a.id)) } : {}),
        stage_dates: before.stage_dates ?? {},
        ...(before.outcome ? { outcome: before.outcome } : {}),
        ...(before.standby ? { standby: true } : {}),
    };
}

// ── Sorting inside a section ───────────────────────────────────────────────

export function sortSection<T extends Role>(rows: ReadonlyArray<T>, by: 'score' | 'activity', userSort: string): T[] {
    const out = [...rows];
    const effective = userSort === 'smart' ? by : userSort;
    if (effective === 'score' || effective === 'score.desc') out.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    else {
        // Day of the last activity, then the exact last edit, so the role touched last is on top.
        const key = (r: T) => `${activityDate(r)}|${r.updated_at ?? ''}`;
        out.sort((a, b) => (effective === 'posted_date.asc' ? key(a).localeCompare(key(b)) : key(b).localeCompare(key(a))));
    }
    return out;
}

/** The role's own notes doc, or an empty one. The plain-text `notes` field is separate: it is the feedback the search agent reads. */
export function docOf(ws: Workspace): { blocks: DocBlock[]; pages: DocPage[] } {
    if (ws.doc && (ws.doc.blocks.length || ws.doc.pages.length)) return ws.doc;
    return { blocks: [{ t: 'p', x: '' }], pages: [] };
}

export type HeadingLevel = 1 | 2 | 3;

/**
 * Headings are stored as one block type ('h', the only one the backend accepts) with the level
 * as a Markdown prefix in the text: "Prep" is level 1, "## Prep" level 2, "### Prep" level 3.
 */
export function parseHeading(x: string): { level: HeadingLevel; text: string } {
    const m = /^(#{1,3}) (.*)$/s.exec(x);
    return m ? { level: m[1].length as HeadingLevel, text: m[2] } : { level: 1, text: x };
}

export function formatHeading(level: HeadingLevel, text: string): string {
    return level === 1 ? text : `${'#'.repeat(level)} ${text}`;
}

// ── Links and pay ───────────────────────────────────────────────────────────

const urlKey = (url: string) => url.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');

/** True when the posting's own URL is already one of the saved links, so it is not shown twice. */
export function hasLink(links: ReadonlyArray<{ url: string }>, url: string): boolean {
    return links.some((l) => urlKey(l.url) === urlKey(url));
}
