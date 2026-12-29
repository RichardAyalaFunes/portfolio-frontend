import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { dashboardApi, type JobApplication } from '../../api/dashboardApi';
import { SrcBadge, fmtDay } from './RoleBits';
import { laneLabel } from './queueBuckets';
import { mountNotesEditor, type NotesDoc, type RoleRef } from './notesEditor';
import {
    LINK_KINDS,
    WS_STAGES,
    docOf,
    hasLink,
    legacyStageFor,
    sectionOf,
    stageReached,
    today,
    withActivity,
    withStage,
    withoutStage,
    type Workspace,
    type WsStage,
} from './workspaceModel';

interface Props {
    app: JobApplication;
    roles: RoleRef[];
    onSaved: (a: JobApplication) => void;
    ref?: Ref<WorkspaceHandle>;
}

/** How the action bar works on the same copy he is editing, so an action never saves over unsaved typing. */
export interface WorkspaceHandle {
    /** The current workspace, unsaved edits included. A pending save is dropped: the caller saves next. */
    take: () => Workspace;
    latest: () => Workspace;
    apply: (next: Workspace) => void;
}

/**
 * What he tracks on a role: details (stages with dates, pay, links), the activity log, the notes
 * doc with sub-pages, and what was made for it. Field edits save after a short pause; clicks at once.
 */
export function RoleWorkspace({ app, roles, onSaved, ref }: Props) {
    const navigate = useNavigate();
    const [ws, setWs] = useState<Workspace>(() => app.workspace ?? {});
    const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latest = useRef(ws);
    latest.current = ws;

    useEffect(() => setWs(app.workspace ?? {}), [app.id]); // eslint-disable-line react-hooks/exhaustive-deps

    useImperativeHandle(ref, () => ({
        take: () => {
            if (timer.current) clearTimeout(timer.current);
            timer.current = null;
            return latest.current;
        },
        latest: () => latest.current,
        apply: (next) => {
            latest.current = next;
            setWs(next);
        },
    }), []);

    async function persist(next: Workspace, patch?: { stage?: string }) {
        setState('saving');
        try {
            if (patch && Object.keys(patch).length) await dashboardApi.updateApplication(app.id, patch);
            const saved = await dashboardApi.saveWorkspace(app.id, next);
            onSaved(saved);
            setState('saved');
        } catch {
            setState('error');
        }
    }
    function change(next: Workspace, { now = false, patch }: { now?: boolean; patch?: { stage?: string } } = {}) {
        setWs(next);
        if (timer.current) clearTimeout(timer.current);
        if (now) void persist(next, patch);
        else timer.current = setTimeout(() => void persist(latest.current), 800);
    }
    useEffect(() => () => {
        if (timer.current) {
            clearTimeout(timer.current);
            void dashboardApi.saveWorkspace(app.id, latest.current).then(onSaved).catch(() => {});
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── notes editor ──
    const editorHost = useRef<HTMLDivElement>(null);
    const rolesRef = useRef(roles);
    rolesRef.current = roles;
    useEffect(() => {
        if (!editorHost.current) return;
        return mountNotesEditor(editorHost.current, docOf(app.workspace ?? {}), {
            roles: () => rolesRef.current.filter((r) => r.id !== app.id),
            onChange: (doc: NotesDoc) => change({ ...latest.current, doc }),
            onOpenRole: (id) => navigate(`/dashboard/${id}`),
        });
    }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps

    function toggleStage(s: WsStage) {
        const dates = ws.stage_dates ?? {};
        if (dates[s]) {
            const next = withActivity(withoutStage(ws, s), `Removed stage ${s}`, 'stage');
            const prev = WS_STAGES[WS_STAGES.indexOf(s) - 1];
            change(next, { now: true, patch: { stage: prev ? legacyStageFor(prev) : 'Not applied' } });
        } else {
            change(withActivity(withStage(ws, s), `Reached ${s}`, 'stage'), { now: true, patch: { stage: legacyStageFor(s) } });
        }
    }

    const [entry, setEntry] = useState('');
    const [entryDate, setEntryDate] = useState(today());
    function addEntry() {
        if (!entry.trim()) return;
        change(withActivity(ws, entry.trim(), 'note', 'you', entryDate), { now: true });
        setEntry('');
    }

    const money = ws.money ?? {};
    const links = ws.links ?? [];
    const activity = [...(ws.activity ?? [])].sort((a, b) => b.date.localeCompare(a.date));
    const artifacts = ws.artifacts ?? [];
    // The stages say nothing until he applies; before that the action bar has the next step.
    // Older roles have a stage but no dates: the steps still show how far they got.
    const reached = stageReached({ ...app, workspace: ws })?.index ?? -1;
    const showStages = ['apply', 'active'].includes(sectionOf(app)) || Object.keys(ws.stage_dates ?? {}).length > 0;
    const lanes = [app.group, ...(app.secondary_lanes ?? [])].filter((l): l is string => Boolean(l)).map(laneLabel).join(', ');

    return (
        <div className="db-stack">
            <section>
                <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h2 className="db-heading">Details</h2>
                    <span className="db-meta" role="status" style={{ color: state === 'error' ? 'var(--db-band-drop)' : 'var(--db-faint)' }}>
                        {state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : state === 'error' ? 'Could not save' : ''}
                    </span>
                </div>
                <dl className="db-props">
                    {showStages && (
                        <>
                            <dt>Stages</dt>
                            <dd className="db-ladder">
                                {WS_STAGES.map((s, i) => {
                                    const d = ws.stage_dates?.[s];
                                    return (
                                        <button
                                            key={s}
                                            onClick={() => toggleStage(s)}
                                            aria-pressed={i <= reached}
                                            className="db-step"
                                            title={d ? 'Click to remove this stage' : 'Click to mark reached today'}
                                        >
                                            {s}
                                            {d && <small>{fmtDay(d)}</small>}
                                        </button>
                                    );
                                })}
                            </dd>
                        </>
                    )}

                    <dt>Pay</dt>
                    <dd className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
                        {(['offer', 'want', 'current'] as const).map((k) => (
                            <label key={k} className="db-field">
                                {k === 'offer' ? 'They told you' : k === 'want' ? 'You want' : 'Current (if asked)'}
                                <input
                                    className="db-input w-full"
                                    value={money[k] ?? ''}
                                    onChange={(e) => change({ ...ws, money: { ...money, [k]: e.target.value } })}
                                />
                            </label>
                        ))}
                    </dd>

                    <dt>Other links</dt>
                    <dd className="flex flex-col gap-2 items-start">
                        {links.map((l, i) =>
                            // The posting has its own button at the top of the drawer.
                            app.jd_url && hasLink([l], app.jd_url) ? null : (
                                <div key={i} className="flex gap-2 w-full items-center">
                                    <select
                                        className="db-input"
                                        aria-label="Link type"
                                        value={l.kind}
                                        onChange={(e) => change({ ...ws, links: links.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)) })}
                                    >
                                        {LINK_KINDS.map((k) => <option key={k}>{k}</option>)}
                                    </select>
                                    <input
                                        className="db-input flex-1"
                                        aria-label="Link address"
                                        value={l.url}
                                        onChange={(e) => change({ ...ws, links: links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })}
                                    />
                                    {l.url && <OpenLink url={l.url} />}
                                    <button
                                        onClick={() => change({ ...ws, links: links.filter((_, j) => j !== i) }, { now: true })}
                                        aria-label={`Remove ${l.kind} link`}
                                        title="Remove link"
                                        className="db-btn db-btn--quiet db-btn--icon"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ),
                        )}
                        <button className="db-btn" onClick={() => change({ ...ws, links: [...links, { kind: 'LinkedIn', url: '' }] })}>
                            Add link
                        </button>
                    </dd>
                </dl>
                <p className="db-meta mt-4 flex flex-wrap gap-x-4 gap-y-1" style={{ color: 'var(--db-faint)' }}>
                    {lanes && <span>{lanes}</span>}
                    {app.source && <span>Found on {app.source}</span>}
                    <span>Added {fmtDay(app.created_at ?? app.first_seen)}</span>
                    <span>Edited {fmtDay(app.updated_at)}</span>
                </p>
            </section>

            <section>
                <h2 className="db-heading">Activity</h2>
                <div className="flex gap-2 mt-2 flex-wrap">
                    <input type="date" className="db-input" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} aria-label="Date" />
                    <input
                        className="db-input flex-1"
                        style={{ minWidth: 200 }}
                        placeholder="What happened?"
                        aria-label="What happened?"
                        value={entry}
                        onChange={(e) => setEntry(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addEntry()}
                    />
                    <button className="db-btn" onClick={addEntry} disabled={!entry.trim()}>Add</button>
                </div>
                {activity.length > 0 && (
                    <ul className="mt-2">
                        {activity.map((e) => (
                            <li key={e.id} className="flex gap-4 py-2 db-body" style={{ borderBottom: '1px solid var(--db-line)' }}>
                                <span className="shrink-0 w-10 tabular-nums" style={{ color: 'var(--db-faint)' }}>{fmtDay(e.date)}</span>
                                <span><SrcBadge src={e.src} />{e.text}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section>
                <h2 className="db-heading">Notes and pages</h2>
                <p className="db-meta" style={{ color: 'var(--db-muted)' }}>For you: interview prep, transcripts, research.</p>
                <div ref={editorHost} className="mt-2" />
            </section>

            {artifacts.length > 0 && (
                <section>
                    <h2 className="db-heading">Made for this role</h2>
                    {artifacts.map((a) => (
                        <details key={a.id} className="py-2 db-body" style={{ borderBottom: '1px solid var(--db-line)' }}>
                            <summary className="cursor-pointer">
                                <SrcBadge src={a.src} /> <span className="font-medium">{a.title || a.kind}</span> {a.to ? `to ${a.to}` : ''}{' '}
                                <span className="db-meta" style={{ color: 'var(--db-faint)' }}>{a.kind}, {a.state} {fmtDay(a.date)}</span>
                            </summary>
                            {a.body && <pre className="whitespace-pre-wrap db-body mt-2" style={{ color: 'var(--db-muted)', fontFamily: 'inherit' }}>{a.body}</pre>}
                        </details>
                    ))}
                </section>
            )}
        </div>
    );
}

function OpenLink({ url }: { url: string }) {
    return (
        <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="db-btn db-btn--quiet shrink-0"
        >
            Open <ExternalLink size={16} />
        </a>
    );
}
