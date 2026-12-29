/**
 * The queue's remembered filters: which buckets, which role types, source, run and
 * sort Richard last picked. They are read on load and written on every change,
 * so reopening the dashboard shows his own quick filters, not a reset list.
 * The search box is deliberately not remembered (a stale search looks like an
 * empty queue).
 *
 * Storage is injectable and every access is guarded: localStorage can be missing
 * or throw (private browsing, quota), and the dashboard must work without it.
 */

import { DEFAULT_BUCKETS, DEFAULT_SORT, SORT_KEYS, isBucketId, type BucketId } from './queueBuckets.ts';
import { isRoleKind, kindOfLane, type RoleKind } from './roleSignals.ts';

export interface QueuePrefs {
    /** Empty means "All stages", which is a choice Richard can make and keep. */
    buckets: BucketId[];
    source?: string;
    run?: string;
    sort: string;
    /** Role kinds picked (AI, Backend, FDE, Founding, Full Stack). Empty means every kind. */
    kinds: RoleKind[];
    /** Show only VC-backed roles. */
    vcOnly: boolean;
    /** Notion-style table with a drawer, or the older card list. */
    layout: 'table' | 'list';
}

export const QUEUE_PREFS_KEY = 'dashboard_queue_prefs_v2';

export type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): PrefsStorage | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        return null;
    }
}

export function defaultQueuePrefs(): QueuePrefs {
    return { buckets: [...DEFAULT_BUCKETS], sort: DEFAULT_SORT, kinds: [], vcOnly: false, layout: 'table' };
}

function optionalString(value: unknown): string | undefined {
    return typeof value === 'string' && value ? value : undefined;
}

export function parseQueuePrefs(raw: string | null): QueuePrefs {
    const fallback = defaultQueuePrefs();
    if (!raw) return fallback;

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return fallback;
    }
    if (typeof parsed !== 'object' || parsed === null) return fallback;
    const stored = parsed as Record<string, unknown>;

    let buckets = fallback.buckets;
    if (Array.isArray(stored.buckets)) {
        const known = stored.buckets.filter(isBucketId);
        // [] is a real choice ("All stages"); a non-empty list of names we no longer know is not.
        buckets = known.length > 0 || stored.buckets.length === 0 ? known : fallback.buckets;
    }

    // The lane dropdown was merged into the role types: carry over what he had picked there.
    let kinds = Array.isArray(stored.kinds) ? stored.kinds.filter(isRoleKind) : [];
    if (kinds.length === 0 && Array.isArray(stored.lanes)) {
        const fromLanes = stored.lanes.map((lane) => (typeof lane === 'string' ? kindOfLane(lane) : null));
        kinds = [...new Set(fromLanes.filter(isRoleKind))];
    }

    return {
        buckets,
        source: optionalString(stored.source),
        run: optionalString(stored.run),
        // Prefs saved before the table existed (no `layout`) move to the table's own order.
        sort:
            typeof stored.sort === 'string' && SORT_KEYS.includes(stored.sort) && 'layout' in stored
                ? stored.sort
                : DEFAULT_SORT,
        kinds,
        vcOnly: stored.vcOnly === true,
        layout: stored.layout === 'list' ? 'list' : 'table',
    };
}

export function loadQueuePrefs(storage: PrefsStorage | null = browserStorage()): QueuePrefs {
    try {
        return parseQueuePrefs(storage?.getItem(QUEUE_PREFS_KEY) ?? null);
    } catch {
        return defaultQueuePrefs();
    }
}

export function saveQueuePrefs(prefs: QueuePrefs, storage: PrefsStorage | null = browserStorage()): void {
    try {
        storage?.setItem(QUEUE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
        // Storage unavailable: the selection just will not persist.
    }
}
