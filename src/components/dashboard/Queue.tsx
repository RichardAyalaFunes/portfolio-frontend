import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react';
import { Outlet, useNavigate, useParams } from 'react-router-dom';
import { TableView } from './TableView';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { dashboardApi, type JobApplication, type SearchRun } from '../../api/dashboardApi';
import { ApplicationCard } from './ApplicationCard';
import { FilterMenu, type FilterMenuGroup } from './FilterMenu';
import { FilterSheet, type Filters } from './FilterSheet';
import { FreshnessHeader } from './FreshnessHeader';
import { freshnessGroup } from './dashboardTokens';
import type { QueueOutletContext } from './queueContext';
import {
    BUCKETS,
    BUCKET_BY_ID,
    BUCKET_GROUPS,
    DEFAULT_SORT,
    SORT_OPTIONS,
    bucketCounts,
    filterApplications,
    isBucketId,
    laneCounts,
    laneLabel,
    sortApplications,
    type BucketId,
    type QueueFilter,
} from './queueBuckets';
import { ROLE_KINDS, roleKinds } from './roleSignals';
import { clampDrawerWidth, loadDrawerWidth, saveDrawerWidth } from './drawerWidth';
import { loadQueuePrefs, saveQueuePrefs, type QueuePrefs } from './queuePrefs';
import { useApplications } from './useApplications';

const FRESHNESS_ORDER = ['Last 2 days', '3 to 7 days', '8 to 30 days', 'Older', 'Undated'];

const NO_APPLICATIONS: JobApplication[] = [];

/** One-tap views over the bucket filter: what he reads most (review, apply, then the ones to update). */
const QUICK_VIEWS: ReadonlyArray<{ label: string; buckets: ReadonlyArray<BucketId> }> = [
    { label: 'To review', buckets: ['to_review'] },
    { label: 'Flagged', buckets: ['flagged'] },
    { label: 'To apply', buckets: ['to_apply'] },
    { label: 'Applied', buckets: ['applied'] },
    { label: 'Interviewing', buckets: ['interviewing', 'offer'] },
    { label: 'All', buckets: [] },
];

function sameBuckets(a: ReadonlyArray<BucketId>, b: ReadonlyArray<BucketId>): boolean {
    return a.length === b.length && a.every((x) => b.includes(x));
}

function chipStyle(on: boolean): CSSProperties {
    return on
        ? { minHeight: 32, background: 'var(--db-text)', color: 'var(--db-bg)', border: '1px solid var(--db-text)' }
        : { minHeight: 32, background: 'var(--db-surface-2)', color: 'var(--db-text)', border: '1px solid var(--db-border)' };
}

function toggle<T>(list: ReadonlyArray<T>, item: T): T[] {
    return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

interface QueueProps {
    refreshToken: number;
}

export function Queue({ refreshToken }: QueueProps) {
    const { applicationId } = useParams();
    const hasDetail = Boolean(applicationId);
    const navigate = useNavigate();

    const { applications, error, reload, replace, add, remove } = useApplications(refreshToken);
    const [runs, setRuns] = useState<SearchRun[]>([]);
    const [search, setSearch] = useState('');
    const [prefs, setPrefs] = useState<QueuePrefs>(() => loadQueuePrefs());
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);
    const [drawerWidth, setDrawerWidth] = useState<number>(() => loadDrawerWidth());
    const [resizingDrawer, setResizingDrawer] = useState(false);
    const drawerRef = useRef<HTMLDivElement>(null);
    const dragOriginXRef = useRef(0);

    // His quick filters are remembered: reopening the dashboard shows what he last picked.
    useEffect(() => {
        saveQueuePrefs(prefs);
    }, [prefs]);

    useEffect(() => {
        dashboardApi.listRuns().then(setRuns).catch(() => {});
    }, [refreshToken]);

    function startDrawerResize(e: ReactMouseEvent) {
        e.preventDefault();
        dragOriginXRef.current = drawerRef.current?.getBoundingClientRect().left ?? 0;
        setResizingDrawer(true);
    }

    useEffect(() => {
        if (!resizingDrawer) return;
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';
        function handleMouseMove(e: MouseEvent) {
            setDrawerWidth(clampDrawerWidth(e.clientX - dragOriginXRef.current));
        }
        function handleMouseUp() {
            setResizingDrawer(false);
        }
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        return () => {
            document.body.style.userSelect = '';
            document.body.style.cursor = '';
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [resizingDrawer]);

    useEffect(() => {
        saveDrawerWidth(drawerWidth);
    }, [drawerWidth]);

    const all = applications ?? NO_APPLICATIONS;

    const lanes = useMemo(
        () => [...new Set([...all.map((a) => a.group).filter((g): g is string => Boolean(g)), ...prefs.lanes])].sort(),
        [all, prefs.lanes],
    );
    const sources = useMemo(
        () => [...new Set(all.map((a) => a.source).filter((s): s is string => Boolean(s)))].sort(),
        [all],
    );

    const filter: QueueFilter = useMemo(
        () => ({
            buckets: prefs.buckets,
            lanes: prefs.lanes,
            source: prefs.source,
            run: prefs.run,
            search,
            kinds: prefs.kinds,
            vcOnly: prefs.vcOnly,
        }),
        [prefs, search],
    );

    const filtered = useMemo(() => sortApplications(filterApplications(all, filter), prefs.sort), [all, filter, prefs.sort]);
    const counts = useMemo(() => bucketCounts(all, filter), [all, filter]);
    const laneTotals = useMemo(() => laneCounts(all, filter), [all, filter]);

    const bucketGroups: FilterMenuGroup[] = useMemo(
        () =>
            BUCKET_GROUPS.map((group) => ({
                id: group.id,
                heading: group.label,
                options: BUCKETS.filter((b) => b.group === group.id).map((b) => ({
                    id: b.id,
                    label: b.label,
                    hint: b.hint,
                    color: b.color,
                    count: counts[b.id],
                })),
            })),
        [counts],
    );

    const laneGroups: FilterMenuGroup[] = useMemo(
        () => [{ id: 'lanes', options: lanes.map((lane) => ({ id: lane, label: laneLabel(lane), count: laneTotals[lane] ?? 0 })) }],
        [lanes, laneTotals],
    );

    const kindCounts = useMemo(() => {
        const base = filterApplications(all, { ...filter, kinds: [] });
        return Object.fromEntries(ROLE_KINDS.map((k) => [k.id, base.filter((a) => roleKinds(a).includes(k.id)).length]));
    }, [all, filter]);
    const vcCount = useMemo(() => filterApplications(all, { ...filter, vcOnly: true }).length, [all, filter]);

    const groupedSections = useMemo(() => {
        // Sorted by score, the list is one ranking: date headers would break it up.
        if (prefs.sort === 'score.desc') return filtered.length ? [{ key: 'By score', items: filtered }] : [];
        const buckets = new Map<string, JobApplication[]>();
        for (const app of filtered) {
            const key = freshnessGroup(app.posted_date);
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key)!.push(app);
        }
        return FRESHNESS_ORDER.filter((key) => buckets.has(key)).map((key) => ({ key, items: buckets.get(key)! }));
    }, [filtered, prefs.sort]);

    const sheetFilters: Filters = { source: prefs.source, run: prefs.run, sort: prefs.sort };
    const activeChips: Array<{ key: keyof Filters; label: string }> = [
        ...(prefs.source ? [{ key: 'source' as const, label: prefs.source }] : []),
        ...(prefs.run ? [{ key: 'run' as const, label: `Run ${prefs.run}` }] : []),
    ];

    function applySheet(next: Filters) {
        setPrefs((p) => ({ ...p, source: next.source, run: next.run, sort: next.sort ?? DEFAULT_SORT }));
    }

    function clearChip(key: keyof Filters) {
        setPrefs((p) => ({ ...p, [key]: key === 'sort' ? DEFAULT_SORT : undefined }));
    }

    const onlyBucket = prefs.buckets.length === 1 ? BUCKET_BY_ID[prefs.buckets[0]] : null;
    // "Caught up" only when nothing narrows To review down: a remembered lane, source or run filter can hide
    // roles that are still waiting, and then the honest message is "nothing matches".
    const reviewCaughtUp =
        onlyBucket?.id === 'to_review' && !search.trim() && prefs.lanes.length === 0 && !prefs.source && !prefs.run;

    const roleRefs = useMemo(() => all.map((a) => ({ id: a.id, label: `${a.company}: ${a.title}` })), [all]);
    const outletContext: QueueOutletContext = useMemo(
        () => ({ onApplicationChanged: replace, onApplicationAdded: add, onApplicationRemoved: remove, roles: roleRefs }),
        [replace, add, remove, roleRefs],
    );
    const isTable = prefs.layout === 'table';

    return (
        <div className={isTable ? 'lg:h-full' : 'lg:flex lg:h-full'}>
            <div
                ref={drawerRef}
                className={
                    isTable
                        ? 'flex flex-col lg:h-full'
                        : `${hasDetail ? 'hidden lg:flex' : 'flex'} lg:flex-col flex-col lg:w-[var(--db-drawer-w)] lg:shrink-0 relative`
                }
                style={isTable ? undefined : ({ borderRight: '1px solid var(--db-border)', '--db-drawer-w': `${drawerWidth}px` } as CSSProperties)}
            >
                {!isTable && (
                    <div
                        onMouseDown={startDrawerResize}
                        className="hidden lg:block absolute top-0 right-0 h-full w-1.5 cursor-col-resize z-30"
                        style={{ background: resizingDrawer ? 'var(--db-accent)' : 'transparent' }}
                    />
                )}

                <div className="flex flex-col gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--db-border)' }}>
                    <div className="flex gap-1.5 flex-wrap items-center" role="group" aria-label="Layout">
                        {(['table', 'list'] as const).map((l) => (
                            <button
                                key={l}
                                onClick={() => setPrefs((p) => ({ ...p, layout: l }))}
                                aria-pressed={prefs.layout === l}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                                style={chipStyle(prefs.layout === l)}
                            >
                                {l === 'table' ? 'Table' : 'List'}
                            </button>
                        ))}
                    </div>
                    <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Quick views">
                        {QUICK_VIEWS.map((v) => {
                            const on = sameBuckets(prefs.buckets, v.buckets);
                            const n = v.buckets.length ? v.buckets.reduce((s, b) => s + counts[b], 0) : null;
                            return (
                                <button
                                    key={v.label}
                                    onClick={() => setPrefs((p) => ({ ...p, buckets: [...v.buckets] }))}
                                    aria-pressed={on}
                                    className="px-2.5 py-1 rounded-full text-xs font-semibold"
                                    style={chipStyle(on)}
                                >
                                    {v.label}
                                    {n !== null && applications && <span className="ml-1 opacity-70 tabular-nums">{n}</span>}
                                </button>
                            );
                        })}
                    </div>

                    <FilterMenu
                        ariaLabel="Stage filter"
                        emptyLabel="All stages"
                        groups={bucketGroups}
                        selected={prefs.buckets}
                        onToggle={(id) => isBucketId(id) && setPrefs((p) => ({ ...p, buckets: toggle(p.buckets, id) }))}
                        onClear={() => setPrefs((p) => ({ ...p, buckets: [] }))}
                        trailing={applications ? `${filtered.length}` : undefined}
                    />

                    {lanes.length > 0 && (
                        <FilterMenu
                            ariaLabel="Lane filter"
                            emptyLabel="All lanes"
                            groups={laneGroups}
                            selected={prefs.lanes}
                            onToggle={(id) => setPrefs((p) => ({ ...p, lanes: toggle(p.lanes, id) }))}
                            onClear={() => setPrefs((p) => ({ ...p, lanes: [] }))}
                        />
                    )}

                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2"
                                style={{ color: 'var(--db-muted)' }}
                            />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search role, company, contact, or paste a link"
                                aria-label="Search role, company, contact or link"
                                className="w-full pl-9 pr-3 py-2 rounded-xl text-sm"
                            />
                        </div>
                        <button
                            onClick={() => setFilterSheetOpen(true)}
                            className="relative shrink-0 p-2.5 rounded-xl"
                            style={{ background: 'var(--db-surface-2)' }}
                            aria-label="Filters"
                        >
                            <SlidersHorizontal size={16} />
                            {activeChips.length > 0 && (
                                <span
                                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] flex items-center justify-center"
                                    style={{ background: 'var(--db-accent)', color: '#0b0e14' }}
                                >
                                    {activeChips.length}
                                </span>
                            )}
                        </button>
                    </div>

                    <div className="flex gap-1.5 flex-wrap items-center" role="group" aria-label="Sort">
                        <span className="text-xs mr-1" style={{ color: 'var(--db-muted)' }}>
                            Sort
                        </span>
                        {SORT_OPTIONS.map((o) => (
                            <button
                                key={o.value}
                                onClick={() => setPrefs((p) => ({ ...p, sort: o.value }))}
                                aria-pressed={prefs.sort === o.value}
                                className="px-2.5 py-1 rounded-lg text-xs font-medium"
                                style={chipStyle(prefs.sort === o.value)}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex gap-1.5 flex-wrap items-center" role="group" aria-label="Role type">
                        <button
                            onClick={() => setPrefs((p) => ({ ...p, vcOnly: !p.vcOnly }))}
                            aria-pressed={prefs.vcOnly}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold"
                            style={
                                prefs.vcOnly
                                    ? { minHeight: 32, background: 'var(--db-vc)', color: '#1a1206', border: '1px solid var(--db-vc)' }
                                    : { minHeight: 32, color: 'var(--db-vc)', border: '1px solid color-mix(in srgb, var(--db-vc) 55%, transparent)' }
                            }
                        >
                            ★ VC-backed {applications && <span className="opacity-70 tabular-nums">{vcCount}</span>}
                        </button>
                        {ROLE_KINDS.map((k) => {
                            const on = prefs.kinds.includes(k.id);
                            return (
                                <button
                                    key={k.id}
                                    onClick={() => setPrefs((p) => ({ ...p, kinds: toggle(p.kinds, k.id) }))}
                                    aria-pressed={on}
                                    className="px-2.5 py-1 rounded-lg text-xs font-medium"
                                    style={chipStyle(on)}
                                >
                                    {k.label}
                                    {applications && <span className="ml-1 opacity-70 tabular-nums">{kindCounts[k.id]}</span>}
                                </button>
                            );
                        })}
                    </div>

                    {activeChips.length > 0 && (
                        <div className="flex gap-2 flex-wrap">
                            {activeChips.map(({ key, label }) => (
                                <span
                                    key={key}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs"
                                    style={{ background: 'var(--db-surface-2)' }}
                                >
                                    {label}
                                    <button onClick={() => clearChip(key)} aria-label={`Remove ${label}`} style={{ minHeight: 0 }}>
                                        <X size={12} />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto">
                    {error && applications === null && (
                        <div className="p-4 text-sm flex items-center gap-3" style={{ color: 'var(--db-band-drop)' }}>
                            <span>Could not load applications.</span>
                            <button onClick={() => void reload()} className="underline" style={{ minHeight: 0 }}>
                                Retry
                            </button>
                        </div>
                    )}
                    {!error && applications === null && (
                        <div className="flex flex-col gap-2 p-4">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="dashboard-skeleton h-16" />
                            ))}
                        </div>
                    )}
                    {applications !== null && filtered.length === 0 && (
                        <div className="p-6 text-sm text-center flex flex-col gap-1" style={{ color: 'var(--db-muted)' }}>
                            {reviewCaughtUp ? (
                                <>
                                    <p style={{ color: 'var(--db-text)' }}>Nothing left to review.</p>
                                    <p>Pick another stage above to browse the rest.</p>
                                </>
                            ) : (
                                <p>Nothing matches these filters.</p>
                            )}
                        </div>
                    )}
                    {isTable && applications !== null && (
                        <TableView rows={filtered} sort={prefs.sort} selectedId={applicationId} onSaved={replace} />
                    )}
                    {!isTable && groupedSections.map(({ key, items }, i) => (
                        <div key={key} className={i > 0 ? 'mt-6' : undefined}>
                            <FreshnessHeader label={key} />
                            {items.map((app) => (
                                <ApplicationCard
                                    key={app.id}
                                    application={app}
                                    selected={app.id === applicationId}
                                    showBucket={prefs.buckets.length !== 1}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {isTable ? (
                hasDetail && (
                    <>
                        <div className="fixed inset-0 z-40" style={{ background: '#0008' }} onClick={() => navigate('/dashboard')} />
                        <aside
                            className="fixed top-0 right-0 bottom-0 z-50 overflow-y-auto"
                            style={{ width: 'min(860px, 100vw)', background: 'var(--db-bg)', borderLeft: '1px solid var(--db-border)' }}
                            aria-label="Role page"
                        >
                            <div className="flex justify-end px-4 pt-3">
                                <button onClick={() => navigate('/dashboard')} className="text-sm px-3 rounded-lg" style={{ minHeight: 32, background: 'var(--db-surface-2)' }}>
                                    Close
                                </button>
                            </div>
                            <Outlet context={outletContext} />
                        </aside>
                    </>
                )
            ) : (
                <div className={`${hasDetail ? 'block' : 'hidden lg:flex'} flex-1 lg:items-center lg:justify-center lg:overflow-y-auto`}>
                    {hasDetail ? (
                        <Outlet context={outletContext} />
                    ) : (
                        <p style={{ color: 'var(--db-muted)' }}>Select a role to see details.</p>
                    )}
                </div>
            )}

            {filterSheetOpen && (
                <FilterSheet
                    filters={sheetFilters}
                    sources={sources}
                    runs={runs}
                    onApply={applySheet}
                    onClose={() => setFilterSheetOpen(false)}
                />
            )}
        </div>
    );
}
