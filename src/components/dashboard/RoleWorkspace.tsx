import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { dashboardApi, type JobApplication } from '../../api/dashboardApi';
import { RowActions, SrcBadge, StatusPill, fmtDay } from './RoleBits';
import { statedSalary } from './cardText';
import { mountNotesEditor, type NotesDoc, type RoleRef } from './notesEditor';
import {
    LINK_KINDS,
    WS_STAGES,
    docOf,
    hasLink,
    lastActivity,
    legacyStageFor,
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
}

/**
 * The Notion-like part of the role drawer: properties (status, stage ladder with dates,
 * salary, links, timestamps), what was made for the role, the activity log and the notes
 * doc with sub-pages. Field edits save after a short pause; clicks save at once.
 */
export function RoleWorkspace({ app, roles, onSaved }: Props) {
    const navigate = useNavigate();
    const [ws, setWs] = useState<Workspace>(() => app.workspace ?? {});
    const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latest = useRef(ws);
    latest.current = ws;

    useEffect(() => setWs(app.workspace ?? {}), [app.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const listedPay = statedSalary(app.salary_text);
    const activity = [...(ws.activity ?? [])].sort((a, b) => b.date.localeCompare(a.date));
    const last = lastActivity(app);
    const label = 'text-xs pt-2' as const;
    const input = 'w-full px-2 py-1 rounded-lg text-sm';

    return (
        <div className="mt-4 flex flex-col gap-5">
            <div className="flex items-center gap-3 flex-wrap">
                <RowActions app={app} onSaved={(a) => { setWs(a.workspace ?? {}); onSaved(a); }} />
                <span className="text-xs" style={{ color: state === 'error' ? 'var(--db-band-drop)' : 'var(--db-muted)' }}>
                    {state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : state === 'error' ? 'Could not save' : ''}
                </span>
            </div>

            <div className="grid gap-x-4 gap-y-2" style={{ gridTemplateColumns: 'minmax(0,130px) minmax(0,1fr)' }}>
                <span className={label} style={{ color: 'var(--db-muted)' }}>Status</span>
                <div className="pt-1"><StatusPill app={app} /></div>

                <span className={label} style={{ color: 'var(--db-muted)' }}>Stage reached</span>
                <div className="flex gap-1 flex-wrap">
                    {WS_STAGES.map((s) => {
                        const d = ws.stage_dates?.[s];
                        return (
                            <button
                                key={s}
                                onClick={() => toggleStage(s)}
                                className="flex flex-col items-start px-2 py-1 rounded-lg text-xs"
                                style={{
                                    minHeight: 0,
                                    border: `1px solid ${d ? 'var(--db-score-high)' : 'var(--db-border)'}`,
                                    background: d ? 'color-mix(in srgb, var(--db-score-high) 15%, transparent)' : 'var(--db-surface-2)',
                                }}
                                title={d ? 'Click to remove this stage' : 'Click to mark reached today'}
                            >
                                <span className="font-semibold">{s}</span>
                                <span style={{ color: 'var(--db-muted)', fontSize: 10 }}>{d ? fmtDay(d) : 'not yet'}</span>
                            </button>
                        );
                    })}
                </div>

                <span className={label} style={{ color: 'var(--db-muted)' }}>Salary</span>
                <div className="flex flex-col gap-2 pt-1.5">
                    <p className="text-sm">
                        {listedPay ? (
                            <>Listed: <b>{listedPay}</b></>
                        ) : (
                            <span style={{ color: 'var(--db-muted)' }}>Not listed in the posting</span>
                        )}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(['offer', 'want', 'current'] as const).map((k) => (
                        <label key={k} className="text-[11px]" style={{ color: 'var(--db-muted)' }}>
                            {k === 'offer' ? 'They told you' : k === 'want' ? 'You want' : 'Current (if asked)'}
                            <input
                                className={input}
                                value={money[k] ?? ''}
                                onChange={(e) => change({ ...ws, money: { ...money, [k]: e.target.value } })}
                            />
                        </label>
                    ))}
                    </div>
                </div>

                <span className={label} style={{ color: 'var(--db-muted)' }}>Links</span>
                <div className="flex flex-col gap-1.5">
                    {app.jd_url && !hasLink(links, app.jd_url) && (
                        <div className="flex gap-1.5 items-center text-sm">
                            <span className="shrink-0 px-2 py-1">Posting</span>
                            <span className="flex-1 min-w-0 truncate" style={{ color: 'var(--db-muted)' }} title={app.jd_url}>
                                {app.jd_url.replace(/^https?:\/\/(www\.)?/, '')}
                            </span>
                            <OpenLink url={app.jd_url} />
                        </div>
                    )}
                    {links.map((l, i) => (
                        <div key={i} className="flex gap-1.5">
                            <select
                                className="px-2 py-1 rounded-lg text-sm"
                                value={l.kind}
                                onChange={(e) => change({ ...ws, links: links.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)) })}
                            >
                                {LINK_KINDS.map((k) => <option key={k}>{k}</option>)}
                            </select>
                            <input
                                className={input}
                                value={l.url}
                                onChange={(e) => change({ ...ws, links: links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })}
                            />
                            {l.url && <OpenLink url={l.url} />}
                            <button
                                onClick={() => change({ ...ws, links: links.filter((_, j) => j !== i) }, { now: true })}
                                aria-label={`Remove ${l.kind} link`}
                                title="Remove link"
                                className="shrink-0 px-1.5 rounded-lg"
                                style={{ minHeight: 32, color: 'var(--db-muted)' }}
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ))}
                    <button className="self-start text-xs px-2 py-1 rounded-lg" style={{ minHeight: 0, background: 'var(--db-surface-2)' }} onClick={() => change({ ...ws, links: [...links, { kind: 'LinkedIn', url: '' }] })}>
                        Add link
                    </button>
                </div>

                <span className={label} style={{ color: 'var(--db-muted)' }}>Created</span>
                <span className="text-sm pt-1.5">{fmtDay(app.created_at ?? app.first_seen)}</span>
                <span className={label} style={{ color: 'var(--db-muted)' }}>Last edited</span>
                <span className="text-sm pt-1.5">{fmtDay(app.updated_at)}</span>
                <span className={label} style={{ color: 'var(--db-muted)' }}>Last activity</span>
                <span className="text-sm pt-1.5">{last ? fmtDay(last.date) : '—'}</span>
            </div>

            <section>
                <h3 className="font-medium">Made for this role</h3>
                <p className="text-xs" style={{ color: 'var(--db-muted)' }}>CVs, form answers, emails and messages. Agents add these when they make them.</p>
                {(ws.artifacts ?? []).length === 0 && <p className="text-sm mt-1" style={{ color: 'var(--db-muted)' }}>Nothing yet.</p>}
                {(ws.artifacts ?? []).map((a) => (
                    <details key={a.id} className="mt-1.5 rounded-lg px-3 py-2 text-sm" style={{ border: '1px solid var(--db-border)' }}>
                        <summary className="cursor-pointer">
                            <SrcBadge src={a.src} /> <b>{a.kind}</b> {a.title} {a.to ? `· to ${a.to}` : ''}{' '}
                            <span className="text-xs" style={{ color: 'var(--db-muted)' }}>{a.state} · {fmtDay(a.date)}</span>
                        </summary>
                        {a.body && <pre className="whitespace-pre-wrap text-xs mt-2" style={{ color: 'var(--db-muted)' }}>{a.body}</pre>}
                    </details>
                ))}
            </section>

            <section>
                <h3 className="font-medium">Activity</h3>
                <div className="flex gap-1.5 mt-2 flex-wrap">
                    <input type="date" className="px-2 py-1 rounded-lg text-sm" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} aria-label="Date" />
                    <input
                        className="flex-1 px-2 py-1 rounded-lg text-sm"
                        style={{ minWidth: 200 }}
                        placeholder="What happened? Enter to save"
                        value={entry}
                        onChange={(e) => setEntry(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addEntry()}
                    />
                    <button className="px-3 py-1 rounded-lg text-sm font-semibold" style={{ minHeight: 0, background: 'var(--db-text)', color: 'var(--db-bg)' }} onClick={addEntry}>Add</button>
                </div>
                <div className="mt-2">
                    {activity.map((e) => (
                        <div key={e.id} className="flex gap-3 py-1.5 text-sm" style={{ borderBottom: '1px solid var(--db-border)' }}>
                            <span className="shrink-0 w-12" style={{ color: 'var(--db-score-top)' }}>{fmtDay(e.date)}</span>
                            <span><SrcBadge src={e.src} />{e.text}</span>
                        </div>
                    ))}
                    {!activity.length && <p className="text-sm" style={{ color: 'var(--db-muted)' }}>No activity yet.</p>}
                </div>
            </section>

            <section>
                <h3 className="font-medium">Notes and pages</h3>
                <p className="text-xs" style={{ color: 'var(--db-muted)' }}>For you: interview prep, transcripts, research.</p>
                <div ref={editorHost} className="mt-2" />
            </section>
        </div>
    );
}

function OpenLink({ url }: { url: string }) {
    return (
        <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
            style={{ background: 'var(--db-surface-2)', color: 'var(--db-accent)' }}
        >
            Open <ExternalLink size={12} />
        </a>
    );
}
